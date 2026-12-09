import { and, eq, inArray, sql } from "drizzle-orm";
import { isDemoEmail } from "@/lib/demo-account";
import { db } from "@/lib/db";
import { artworkPhotos, artworks, loanRequests, profiles } from "@/lib/schema";

// Ukázková data pro každého uživatele: kdo ještě nemá žádný vlastní obraz, dostane dva fiktivní
// obrazy (s fotkami ze seedu), jednu příchozí žádost od Jana a jednu svou žádost o obraz od Evy.
// Katalog ostatních obrazů je sdílený ze seed.sql. Demo účty rolí mají vlastní data ze seed.sql, tady se přeskočí.

const DEMO_ARTWORKS = [
  {
    title: "Řeka v podvečer",
    author: "Neznámý autor",
    widthCm: 80,
    heightCm: 60,
    technique: "olej",
    valueBand: "5-20",
    description: "Klidná krajina v teplých tónech, rám z tmavého dřeva. (Ukázkový obraz – můžete ho upravit nebo skrýt.)",
    photo: "seed/03-krajina-u-reky.jpg",
  },
  {
    title: "Ulice v mlze",
    author: "",
    widthCm: 50,
    heightCm: 40,
    technique: "fotografie",
    valueBand: "do5",
    description: "Černobílá fotografie v paspartě, hodí se do pracovny. (Ukázkový obraz.)",
    photo: "seed/07-mesto-v-mlze.jpg",
  },
] as const;

/** Idempotentní: zámek podle uživatele + kontrola v jedné transakci, takže ani souběžné načtení nezdvojí data. */
export async function ensureDemoData(userId: string, email: string) {
  if (isDemoEmail(email)) return;
  const [own] = await db().select({ id: artworks.id }).from(artworks).where(eq(artworks.ownerId, userId)).limit(1);
  if (own) return;

  await db().transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${userId}))`);
    const [again] = await tx.select({ id: artworks.id }).from(artworks).where(eq(artworks.ownerId, userId)).limit(1);
    if (again) return;

    const created = [];
    for (const { photo, ...artwork } of DEMO_ARTWORKS) {
      const [row] = await tx
        .insert(artworks)
        .values({ ...artwork, ownerId: userId, city: "Praha", status: "available" })
        .returning({ id: artworks.id });
      await tx.insert(artworkPhotos).values({ artworkId: row.id, storageKey: photo, position: 0 });
      created.push(row.id);
    }

    // Fiktivní sousedé ze seedu (když v databázi nejsou, žádosti se přeskočí).
    const neighbours = await tx
      .select({ userId: profiles.userId, email: profiles.email })
      .from(profiles)
      .where(inArray(profiles.email, ["jan@obrazy-p2p-demo.cz", "eva@obrazy-p2p-demo.cz"]));
    const jan = neighbours.find((n) => n.email.startsWith("jan@"));
    const eva = neighbours.find((n) => n.email.startsWith("eva@"));

    if (jan && jan.userId !== userId) {
      await tx.insert(loanRequests).values({
        artworkId: created[0],
        requesterId: jan.userId,
        message: "Dobrý den, rád bych si krajinu pověsil na tři měsíce do obýváku. Vyzvednu kdykoli po domluvě.",
        durationMonths: 3,
      });
    }
    if (eva && eva.userId !== userId) {
      const [flowers] = await tx
        .select({ id: artworks.id })
        .from(artworks)
        .where(and(eq(artworks.ownerId, eva.userId), eq(artworks.status, "available")))
        .limit(1);
      if (flowers) {
        await tx.insert(loanRequests).values({
          artworkId: flowers.id,
          requesterId: userId,
          message: "Moc se mi líbí, ráda bych ho měla na jaře do ložnice.",
          offeredArtworkId: created[1],
          durationMonths: 1,
        });
      }
    }
  });
}
