import Link from "next/link";
import { ArtworkCard } from "@/components/artwork-card";
import { requireProfile } from "@/lib/access";
import { ARTWORK_STATUS } from "@/lib/artworks";
import { getMyArtworks } from "@/lib/queries";

export default async function MyArtworksPage() {
  const profile = await requireProfile();
  const artworks = await getMyArtworks(profile.userId);

  return (
    <div>
      <div className="mb-6 flex items-baseline justify-between">
        <h1 className="h1 mb-0">Moje obrazy</h1>
        <Link href="/pridat" className="btn-primary">
          Nabídnout obraz
        </Link>
      </div>
      {artworks.length === 0 ? (
        <p className="py-16 text-center text-stone-500">Zatím žádné. Nabídněte svůj první obraz.</p>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
          {artworks.map((a) => (
            <div key={a.id}>
              <ArtworkCard artwork={a} />
              <div className="mt-1 flex items-center justify-between text-sm">
                <span className="chip">{ARTWORK_STATUS[a.status]}</span>
                <Link href={`/moje-obrazy/${a.id}`} className="link">
                  Upravit
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
