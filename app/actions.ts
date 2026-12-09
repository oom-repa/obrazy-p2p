"use server";

import { and, eq, inArray, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/access";
import { DURATIONS, isTechnique, isValueBand, nextLoanStatus } from "@/lib/artworks";
import { db } from "@/lib/db";
import { artworkPhotos, artworks, loanRequests, loans, profiles, reviews } from "@/lib/schema";
import { newPhotoKey, uploadUrl } from "@/lib/storage";

// Zápisy. Oprávnění („RLS“ ze zadání) se kontrolují tady: vlastník mění jen své obrazy
// a žádosti o ně, zápůjčku posouvají a hodnotí jen její dvě strany.

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const today = () => new Date().toISOString().slice(0, 10);
const MAX_PHOTOS = 5;

// --- Profil ---

export async function saveProfile(form: FormData) {
  const profile = await requireProfile();
  await db()
    .update(profiles)
    .set({ name: text(form, "name") || profile.name, phone: text(form, "phone") })
    .where(eq(profiles.userId, profile.userId));
  revalidatePath("/", "layout");
  redirect("/profil?ulozeno=1");
}

// --- Obrazy ---

/** Presigned URL pro nahrání fotek přímo z prohlížeče do Object Storage. */
export async function photoUploads(howMany: number) {
  const profile = await requireProfile();
  const keys = Array.from({ length: Math.min(howMany, MAX_PHOTOS) }, () => newPhotoKey(profile.userId));
  return Promise.all(keys.map(async (key) => ({ key, url: await uploadUrl(key) })));
}

function artworkValues(form: FormData) {
  const technique = text(form, "technique");
  const valueBand = text(form, "valueBand");
  if (!isTechnique(technique) || !isValueBand(valueBand)) throw new Error("Neplatná technika nebo hodnota");
  return {
    title: text(form, "title"),
    author: text(form, "author"),
    widthCm: Math.round(Number(text(form, "widthCm"))),
    heightCm: Math.round(Number(text(form, "heightCm"))),
    technique,
    valueBand,
    city: text(form, "city"),
    description: text(form, "description"),
  };
}

export async function createArtwork(form: FormData) {
  const profile = await requireProfile();
  // Fotky už jsou nahrané; přijmeme jen klíče pod složkou tohoto uživatele.
  const photoKeys = form
    .getAll("photoKeys")
    .map(String)
    .filter((key) => key.startsWith(`${profile.userId}/`))
    .slice(0, MAX_PHOTOS);
  if (photoKeys.length === 0) throw new Error("Přidejte aspoň jednu fotku");
  const [artwork] = await db()
    .insert(artworks)
    .values({ ownerId: profile.userId, status: "available", ...artworkValues(form) })
    .returning({ id: artworks.id });
  await db()
    .insert(artworkPhotos)
    .values(photoKeys.map((storageKey, position) => ({ artworkId: artwork.id, storageKey, position })));
  return artwork.id;
}

export async function updateArtwork(artworkId: string, form: FormData) {
  const profile = await requireProfile();
  const [artwork] = await db()
    .select({ status: artworks.status })
    .from(artworks)
    .where(and(eq(artworks.id, artworkId), eq(artworks.ownerId, profile.userId)));
  if (!artwork) throw new Error("Obraz nenalezen");
  // Půjčený obraz zůstává „právě půjčeno“, dokud se zápůjčka nevrátí.
  const wanted = text(form, "status") === "hidden" ? "hidden" : "available";
  const status = artwork.status === "lent" ? "lent" : wanted;
  await db()
    .update(artworks)
    .set({ ...artworkValues(form), status })
    .where(eq(artworks.id, artworkId));
  redirect("/moje-obrazy");
}

// --- Žádosti ---

export async function sendRequest(artworkId: string, form: FormData) {
  const profile = await requireProfile();
  const [artwork] = await db()
    .select({ ownerId: artworks.ownerId, status: artworks.status })
    .from(artworks)
    .where(eq(artworks.id, artworkId));
  if (!artwork || artwork.status !== "available") throw new Error("Obraz teď není k zapůjčení");
  if (artwork.ownerId === profile.userId) throw new Error("O vlastní obraz žádat nelze");

  // Nabídka výměny: jen vlastní obraz, který je k zapůjčení.
  let offeredArtworkId: string | null = text(form, "offeredArtworkId") || null;
  if (offeredArtworkId) {
    const [own] = await db()
      .select({ id: artworks.id })
      .from(artworks)
      .where(and(eq(artworks.id, offeredArtworkId), eq(artworks.ownerId, profile.userId), eq(artworks.status, "available")));
    offeredArtworkId = own?.id ?? null;
  }
  const duration = Number(text(form, "durationMonths"));
  const [request] = await db()
    .insert(loanRequests)
    .values({
      artworkId,
      requesterId: profile.userId,
      message: text(form, "message"),
      offeredArtworkId,
      durationMonths: (DURATIONS as readonly number[]).includes(duration) ? duration : 3,
    })
    .returning({ id: loanRequests.id });
  redirect(`/zapujcky?odeslano=${request.id}`); // id pro otázku o jistotě (components/feedback.tsx)
}

/** Čekající žádost o můj obraz, jinak chyba. */
async function ownPendingRequest(requestId: string, userId: string) {
  const [row] = await db()
    .select({ request: loanRequests, artwork: artworks })
    .from(loanRequests)
    .innerJoin(artworks, eq(artworks.id, loanRequests.artworkId))
    .where(and(eq(loanRequests.id, requestId), eq(artworks.ownerId, userId), eq(loanRequests.status, "pending")));
  if (!row) throw new Error("Žádost nenalezena");
  return row;
}

/**
 * Přijetí žádosti: vznikne zápůjčka, obraz (a u výměny i nabídnutý obraz) je „právě půjčeno“
 * a ostatní čekající žádosti o tyto obrazy se odmítnou. Obě strany pak uvidí kontakty.
 */
export async function acceptRequest(requestId: string) {
  const profile = await requireProfile();
  const { request, artwork } = await ownPendingRequest(requestId, profile.userId);
  if (artwork.status !== "available") throw new Error("Obraz už je půjčený");

  let exchangedId = request.offeredArtworkId;
  if (exchangedId) {
    const [offered] = await db().select({ status: artworks.status }).from(artworks).where(eq(artworks.id, exchangedId));
    if (offered?.status !== "available") exchangedId = null; // nabídnutý obraz mezitím zmizel – zůstane prostá zápůjčka
  }
  const lentIds = exchangedId ? [artwork.id, exchangedId] : [artwork.id];

  const loanId = await db().transaction(async (tx) => {
    const [loan] = await tx
      .insert(loans) // unikátní index hlídá jedinou běžící zápůjčku na obraz
      .values({
        artworkId: artwork.id,
        requestId: request.id,
        lenderId: artwork.ownerId,
        borrowerId: request.requesterId,
        exchangedArtworkId: exchangedId,
        durationMonths: request.durationMonths,
        agreedAt: today(),
      })
      .returning({ id: loans.id });
    await tx.update(loanRequests).set({ status: "accepted" }).where(eq(loanRequests.id, request.id));
    await tx
      .update(loanRequests)
      .set({ status: "rejected" })
      .where(and(inArray(loanRequests.artworkId, lentIds), eq(loanRequests.status, "pending"), ne(loanRequests.id, request.id)));
    await tx.update(artworks).set({ status: "lent" }).where(inArray(artworks.id, lentIds));
    return loan.id;
  });
  redirect(`/zapujcka/${loanId}`);
}

export async function rejectRequest(requestId: string) {
  const profile = await requireProfile();
  const { request } = await ownPendingRequest(requestId, profile.userId);
  await db().update(loanRequests).set({ status: "rejected" }).where(eq(loanRequests.id, request.id));
  revalidatePath("/zapujcky");
}

// --- Zápůjčky ---

async function partyLoan(loanId: string, userId: string) {
  const [loan] = await db().select().from(loans).where(eq(loans.id, loanId));
  if (!loan || (loan.lenderId !== userId && loan.borrowerId !== userId)) throw new Error("Zápůjčka nenalezena");
  return loan;
}

/** Posune zápůjčku o stav dál; po vrácení jsou obrazy znovu k zapůjčení. */
export async function advanceLoan(loanId: string) {
  const profile = await requireProfile();
  const loan = await partyLoan(loanId, profile.userId);
  const next = nextLoanStatus(loan.status);
  if (!next) return;
  await db().transaction(async (tx) => {
    await tx
      .update(loans)
      .set(next === "handed_over" ? { status: next, handedOverAt: today() } : { status: next, returnedAt: today() })
      .where(eq(loans.id, loan.id));
    if (next === "returned") {
      const ids = loan.exchangedArtworkId ? [loan.artworkId, loan.exchangedArtworkId] : [loan.artworkId];
      await tx
        .update(artworks)
        .set({ status: "available" })
        .where(and(inArray(artworks.id, ids), eq(artworks.status, "lent")));
    }
  });
  revalidatePath(`/zapujcka/${loan.id}`);
}

export async function addReview(loanId: string, form: FormData) {
  const profile = await requireProfile();
  const loan = await partyLoan(loanId, profile.userId);
  if (loan.status !== "returned") throw new Error("Hodnotit lze až po vrácení");
  await db()
    .insert(reviews)
    .values({
      loanId: loan.id,
      fromUser: profile.userId,
      toUser: loan.lenderId === profile.userId ? loan.borrowerId : loan.lenderId,
      thumbsUp: text(form, "thumbs") === "up",
      comment: text(form, "comment"),
    })
    .onConflictDoNothing();
  revalidatePath(`/zapujcka/${loan.id}`);
}
