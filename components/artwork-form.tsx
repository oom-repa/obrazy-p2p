"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createArtwork, photoUploads } from "@/app/actions";
import { TECHNIQUES, VALUE_BANDS, type ArtworkStatus, type Technique, type ValueBand } from "@/lib/artworks";

type Artwork = {
  title: string;
  author: string;
  widthCm: number;
  heightCm: number;
  technique: Technique;
  valueBand: ValueBand;
  city: string;
  description: string;
  status: ArtworkStatus;
};

/**
 * Formulář obrazu. Nový obraz: fotky se zmenší v prohlížeči, nahrají přes presigned URL
 * do Object Storage a server dostane jen jejich klíče. Úprava (`update`): bez fotek, se stavem.
 */
export function ArtworkForm({ artwork, update }: { artwork?: Artwork; update?: (form: FormData) => Promise<void> }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [progress, setProgress] = useState("");

  function submit(form: FormData) {
    setError("");
    startTransition(async () => {
      try {
        if (update) return await update(form);
        const files = form.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0).slice(0, 5);
        form.delete("photos");
        setProgress("Nahrávám fotky…");
        const uploads = await photoUploads(files.length);
        const keys = await Promise.all(
          uploads.map(async ({ key, url }, i) => {
            const res = await fetch(url, { method: "PUT", body: await shrinkImage(files[i]), headers: { "Content-Type": "image/jpeg" } });
            if (!res.ok) throw new Error("Nahrání fotky se nepovedlo");
            return key;
          }),
        );
        keys.forEach((key) => form.append("photoKeys", key)); // v pořadí, v jakém byly vybrané
        setProgress("Ukládám obraz…");
        router.push(`/obraz/${await createArtwork(form)}?novy=1`); // novy = otázka o jistotě
      } catch (e) {
        setError(e instanceof Error ? e.message : "Nepovedlo se");
        setProgress("");
      }
    });
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit(new FormData(event.currentTarget));
      }}
      className="space-y-4"
    >
      {!update && (
        <label className="label">
          Fotky (1–5, první bude titulní)
          <input name="photos" type="file" accept="image/*" multiple required className="input" />
        </label>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="label">
          Název
          <input name="title" required defaultValue={artwork?.title} className="input" />
        </label>
        <label className="label">
          Autor (nepovinné)
          <input name="author" defaultValue={artwork?.author} className="input" />
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-4">
        <label className="label">
          Šířka (cm)
          <input name="widthCm" type="number" min={1} required defaultValue={artwork?.widthCm} className="input" />
        </label>
        <label className="label">
          Výška (cm)
          <input name="heightCm" type="number" min={1} required defaultValue={artwork?.heightCm} className="input" />
        </label>
        <label className="label sm:col-span-2">
          Technika / styl
          <select name="technique" defaultValue={artwork?.technique ?? "olej"} className="input">
            {Object.entries(TECHNIQUES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="label">
          Orientační hodnota
          <select name="valueBand" defaultValue={artwork?.valueBand ?? "5-20"} className="input">
            {Object.entries(VALUE_BANDS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="label">
          Město
          <input name="city" required defaultValue={artwork?.city} placeholder="např. Praha" className="input" />
        </label>
      </div>
      <label className="label">
        Popis
        <textarea name="description" rows={4} defaultValue={artwork?.description} className="input" />
      </label>

      {update && (
        <label className="label">
          Stav
          {artwork?.status === "lent" ? (
            <span className="font-normal">Právě půjčeno – po vrácení bude obraz znovu k zapůjčení.</span>
          ) : (
            <select name="status" defaultValue={artwork?.status} className="input">
              <option value="available">K zapůjčení</option>
              <option value="hidden">Skryto</option>
            </select>
          )}
        </label>
      )}

      {error && <p className="text-red-600">{error}</p>}
      <button disabled={pending} className="btn-primary">
        {pending ? progress || "Ukládám…" : update ? "Uložit změny" : "Nabídnout obraz"}
      </button>
    </form>
  );
}

/** Zmenší fotku na nejvýš 1600 px (JPEG), ať se rychle nahraje i z mobilu. */
async function shrinkImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob!), "image/jpeg", 0.82));
}
