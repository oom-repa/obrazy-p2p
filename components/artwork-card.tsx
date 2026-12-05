import Link from "next/link";
import { ARTWORK_STATUS, TECHNIQUES, formatSize, type ArtworkStatus, type Technique } from "@/lib/artworks";
import { photoUrl } from "@/lib/storage";

type Props = {
  artwork: {
    id: string;
    title: string;
    author: string;
    widthCm: number;
    heightCm: number;
    technique: Technique;
    city: string;
    status: ArtworkStatus;
    photoKey: string | null;
  };
};

/** Karta v galerii: velká fotka, pod ní decentně název, autor, technika a město. */
export async function ArtworkCard({ artwork }: Props) {
  const photo = artwork.photoKey ? await photoUrl(artwork.photoKey) : null;
  return (
    <Link href={`/obraz/${artwork.id}`} className="group block">
      <div className="relative flex aspect-[4/5] items-center justify-center overflow-hidden bg-stone-100">
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element -- krátkodobá presigned URL, bez optimalizace
          <img src={photo} alt={artwork.title} className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]" />
        )}
        {artwork.status !== "available" && (
          <span className="absolute top-2 left-2 rounded-full bg-white/90 px-2 py-0.5 text-xs font-medium">
            {ARTWORK_STATUS[artwork.status]}
          </span>
        )}
      </div>
      <div className="pt-2">
        <div className="font-serif text-lg leading-tight">{artwork.title}</div>
        <div className="muted">
          {artwork.author && `${artwork.author} · `}
          {TECHNIQUES[artwork.technique]} · {formatSize(artwork)} · {artwork.city}
        </div>
      </div>
    </Link>
  );
}
