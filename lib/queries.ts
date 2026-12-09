import { and, asc, count, desc, eq, gte, inArray, lte, ne, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { CatalogFilters } from "@/lib/artworks";
import { db } from "@/lib/db";
import type { SubjectType } from "@/lib/feedback";
import { artworkPhotos, artworks, feedback, loanRequests, loans, profiles, reviews } from "@/lib/schema";

// Čtení dat. Pravidlo soukromí: kontakty (e-mail, telefon) se čtou jen v getLoanForParty,
// tedy jen pro dvě strany přijaté žádosti. Obrazy vidí jen přihlášení (proxy.ts).

const isUuid = (id: string) => /^[0-9a-f-]{36}$/.test(id);

const firstPhoto = sql<string | null>`(
  SELECT storage_key FROM artwork_photos p WHERE p.artwork_id = ${artworks.id} ORDER BY p.position LIMIT 1
)`;

const cardColumns = {
  id: artworks.id,
  ownerId: artworks.ownerId,
  title: artworks.title,
  author: artworks.author,
  widthCm: artworks.widthCm,
  heightCm: artworks.heightCm,
  technique: artworks.technique,
  valueBand: artworks.valueBand,
  city: artworks.city,
  status: artworks.status,
  photoKey: firstPhoto,
};

/** Katalog: všechny neskryté obrazy; půjčené zůstávají vidět s označením „právě půjčeno“. */
export async function searchArtworks(f: CatalogFilters) {
  const where = [f.onlyAvailable ? eq(artworks.status, "available") : ne(artworks.status, "hidden")];
  if (f.city) where.push(sql`unaccent(${artworks.city}) ILIKE unaccent(${`%${f.city}%`})`);
  if (f.technique) where.push(eq(artworks.technique, f.technique));
  if (f.valueBand) where.push(eq(artworks.valueBand, f.valueBand));
  if (f.widthMin) where.push(gte(artworks.widthCm, f.widthMin));
  if (f.widthMax) where.push(lte(artworks.widthCm, f.widthMax));
  if (f.heightMin) where.push(gte(artworks.heightCm, f.heightMin));
  if (f.heightMax) where.push(lte(artworks.heightCm, f.heightMax));
  return db()
    .select(cardColumns)
    .from(artworks)
    .where(and(...where))
    .orderBy(asc(artworks.status), desc(artworks.createdAt)); // „available“ před „lent“
}

/** Města s obrazy (nabídka ve filtru). */
export async function catalogCities() {
  const rows = await db()
    .selectDistinct({ city: artworks.city })
    .from(artworks)
    .where(ne(artworks.status, "hidden"))
    .orderBy(artworks.city);
  return rows.map((r) => r.city);
}

/** Detail obrazu. Skrytý vidí jen vlastník. */
export async function getArtwork(id: string, viewerId: string) {
  if (!isUuid(id)) return null;
  const [artwork] = await db().select().from(artworks).where(eq(artworks.id, id));
  if (!artwork || (artwork.status === "hidden" && artwork.ownerId !== viewerId)) return null;
  const photos = await db()
    .select({ key: artworkPhotos.storageKey })
    .from(artworkPhotos)
    .where(eq(artworkPhotos.artworkId, id))
    .orderBy(artworkPhotos.position);
  return { ...artwork, photoKeys: photos.map((p) => p.key) };
}

/** Vlastní obraz (pro úpravu). */
export async function getOwnArtwork(id: string, ownerId: string) {
  if (!isUuid(id)) return null;
  const [artwork] = await db()
    .select()
    .from(artworks)
    .where(and(eq(artworks.id, id), eq(artworks.ownerId, ownerId)));
  return artwork ?? null;
}

/** Moje obrazy (všechny stavy). */
export function getMyArtworks(userId: string) {
  return db().select(cardColumns).from(artworks).where(eq(artworks.ownerId, userId)).orderBy(desc(artworks.createdAt));
}

/** Moje obrazy, které můžu nabídnout k výměně. */
export function getMyAvailableArtworks(userId: string) {
  return db()
    .select({ id: artworks.id, title: artworks.title })
    .from(artworks)
    .where(and(eq(artworks.ownerId, userId), eq(artworks.status, "available")))
    .orderBy(artworks.title);
}

/** Veřejné údaje uživatele: jméno, počet úspěšných zápůjček a hodnocení. */
export async function getUserPublic(userId: string) {
  const [profile] = await db()
    .select({ userId: profiles.userId, name: profiles.name, createdAt: profiles.createdAt })
    .from(profiles)
    .where(eq(profiles.userId, userId));
  if (!profile) return null;
  const [{ done }] = await db()
    .select({ done: count() })
    .from(loans)
    .where(and(eq(loans.status, "returned"), or(eq(loans.lenderId, userId), eq(loans.borrowerId, userId))));
  const received = await db()
    .select({ thumbsUp: reviews.thumbsUp, comment: reviews.comment, createdAt: reviews.createdAt, authorName: profiles.name })
    .from(reviews)
    .leftJoin(profiles, eq(profiles.userId, reviews.fromUser))
    .where(eq(reviews.toUser, userId))
    .orderBy(desc(reviews.createdAt));
  return {
    ...profile,
    successfulLoans: done,
    thumbsUp: received.filter((r) => r.thumbsUp).length,
    thumbsDown: received.filter((r) => !r.thumbsUp).length,
    reviews: received,
  };
}

const requested = alias(artworks, "requested");
const offered = alias(artworks, "offered");
const exchanged = alias(artworks, "exchanged");
const requester = alias(profiles, "requester");
const owner = alias(profiles, "owner");
const lender = alias(profiles, "lender");
const borrower = alias(profiles, "borrower");

const requestColumns = {
  id: loanRequests.id,
  status: loanRequests.status,
  message: loanRequests.message,
  durationMonths: loanRequests.durationMonths,
  createdAt: loanRequests.createdAt,
  artworkId: requested.id,
  artworkTitle: requested.title,
  offeredId: offered.id,
  offeredTitle: offered.title,
};

/** Přehled zápůjček: příchozí čekající žádosti, mnou odeslané žádosti a všechny zápůjčky (i historie). */
export async function getLoansOverview(userId: string) {
  const incoming = await db()
    .select({ ...requestColumns, requesterId: loanRequests.requesterId, requesterName: requester.name })
    .from(loanRequests)
    .innerJoin(requested, eq(requested.id, loanRequests.artworkId))
    .leftJoin(offered, eq(offered.id, loanRequests.offeredArtworkId))
    .leftJoin(requester, eq(requester.userId, loanRequests.requesterId))
    .where(and(eq(requested.ownerId, userId), eq(loanRequests.status, "pending")))
    .orderBy(asc(loanRequests.createdAt));
  const outgoing = await db()
    .select({ ...requestColumns, ownerName: owner.name })
    .from(loanRequests)
    .innerJoin(requested, eq(requested.id, loanRequests.artworkId))
    .leftJoin(offered, eq(offered.id, loanRequests.offeredArtworkId))
    .leftJoin(owner, eq(owner.userId, requested.ownerId))
    .where(eq(loanRequests.requesterId, userId))
    .orderBy(desc(loanRequests.createdAt));
  const myLoans = await db()
    .select({
      id: loans.id,
      status: loans.status,
      durationMonths: loans.durationMonths,
      agreedAt: loans.agreedAt,
      handedOverAt: loans.handedOverAt,
      returnedAt: loans.returnedAt,
      lenderId: loans.lenderId,
      artworkTitle: requested.title,
      exchangedTitle: exchanged.title,
      lenderName: lender.name,
      borrowerName: borrower.name,
    })
    .from(loans)
    .innerJoin(requested, eq(requested.id, loans.artworkId))
    .leftJoin(exchanged, eq(exchanged.id, loans.exchangedArtworkId))
    .leftJoin(lender, eq(lender.userId, loans.lenderId))
    .leftJoin(borrower, eq(borrower.userId, loans.borrowerId))
    .where(or(eq(loans.lenderId, userId), eq(loans.borrowerId, userId)))
    .orderBy(desc(loans.createdAt));
  return { incoming, outgoing, loans: myLoans };
}

/** Zápůjčka s kontakty obou stran – jen pro vlastníka nebo vypůjčitele, jinak null. */
export async function getLoanForParty(id: string, userId: string) {
  if (!isUuid(id)) return null;
  const [row] = await db()
    .select({
      loan: loans,
      artwork: { id: requested.id, title: requested.title, author: requested.author },
      exchanged: { id: exchanged.id, title: exchanged.title, author: exchanged.author },
      lender: { name: lender.name, email: lender.email, phone: lender.phone },
      borrower: { name: borrower.name, email: borrower.email, phone: borrower.phone },
      message: loanRequests.message,
    })
    .from(loans)
    .innerJoin(requested, eq(requested.id, loans.artworkId))
    .leftJoin(exchanged, eq(exchanged.id, loans.exchangedArtworkId))
    .leftJoin(lender, eq(lender.userId, loans.lenderId))
    .leftJoin(borrower, eq(borrower.userId, loans.borrowerId))
    .leftJoin(loanRequests, eq(loanRequests.id, loans.requestId))
    .where(and(eq(loans.id, id), or(eq(loans.lenderId, userId), eq(loans.borrowerId, userId))));
  if (!row) return null;
  const loanReviews = await db().select().from(reviews).where(eq(reviews.loanId, id));
  return { ...row, reviews: loanReviews };
}

/** Moje čekající žádost o daný obraz (ať se neposílá dvakrát). */
export async function hasPendingRequest(artworkId: string, userId: string) {
  const rows = await db()
    .select({ id: loanRequests.id })
    .from(loanRequests)
    .where(and(eq(loanRequests.artworkId, artworkId), eq(loanRequests.requesterId, userId), eq(loanRequests.status, "pending")));
  return rows.length > 0;
}


/**
 * Moje odpovědi na otázku o jistotě (kauce, pojištění, protokol) u žádostí nebo obrazů: id → poslední odpověď.
 * Vidí je jen autor; celé znění jde i do repa se zpětnou vazbou.
 */
export async function getSafetyAnswers(subjectType: SubjectType, subjectIds: string[], userId: string) {
  const answers = new Map<string, { thumbsUp: boolean | null; message: string }>();
  const ids = subjectIds.filter(isUuid);
  if (ids.length === 0) return answers;
  const rows = await db()
    .select({ subjectId: feedback.subjectId, thumbsUp: feedback.thumbsUp, message: feedback.message })
    .from(feedback)
    .where(and(eq(feedback.subjectType, subjectType), inArray(feedback.subjectId, ids), eq(feedback.userId, userId)))
    .orderBy(asc(feedback.createdAt)); // novější přepíše starší
  for (const r of rows) if (r.subjectId) answers.set(r.subjectId, { thumbsUp: r.thumbsUp, message: r.message });
  return answers;
}
