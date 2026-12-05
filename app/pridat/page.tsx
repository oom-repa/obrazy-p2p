import { ArtworkForm } from "@/components/artwork-form";

export default function NewArtworkPage() {
  return (
    <div className="max-w-2xl">
      <h1 className="h1">Nabídnout obraz</h1>
      <p className="mb-6 text-stone-600">
        Obraz uvidí přihlášení uživatelé v katalogu. Váš e-mail a telefon uvidí jen ten, jehož žádost přijmete.
      </p>
      <ArtworkForm />
    </div>
  );
}
