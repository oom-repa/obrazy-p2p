import { notFound } from "next/navigation";
import { updateArtwork } from "@/app/actions";
import { ArtworkForm } from "@/components/artwork-form";
import { requireProfile } from "@/lib/access";
import { getOwnArtwork } from "@/lib/queries";

export default async function EditArtworkPage({ params }: { params: Promise<{ id: string }> }) {
  const profile = await requireProfile();
  const artwork = await getOwnArtwork((await params).id, profile.userId);
  if (!artwork) notFound();
  return (
    <div className="max-w-2xl">
      <h1 className="h1">Upravit obraz</h1>
      <ArtworkForm artwork={artwork} update={updateArtwork.bind(null, artwork.id)} />
    </div>
  );
}
