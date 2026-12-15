import Link from "next/link";
import { ArtworkCard } from "@/components/artwork-card";
import { FeedbackQuestion } from "@/components/feedback";
import { currentUser } from "@/lib/auth";
import { ensureDemoData } from "@/lib/demo-data";
import { TECHNIQUES, VALUE_BANDS, parseFilters } from "@/lib/artworks";
import { catalogCities, searchArtworks } from "@/lib/queries";

export default async function CatalogPage({ searchParams }: { searchParams: Promise<Record<string, string | string[]>> }) {
  // Obrazy jsou veřejné jen pro přihlášené – nepřihlášený uvidí úvod.
  const user = await currentUser();
  if (!user) return <Intro />;
  await ensureDemoData(user.id, user.email);

  const filters = parseFilters(await searchParams);
  const [results, cities] = await Promise.all([searchArtworks(filters), catalogCities()]);

  return (
    <div>
      <form className="mb-8 grid grid-cols-2 gap-3 border-b border-stone-200 pb-6 sm:grid-cols-4 lg:grid-cols-8">
        <label className="label col-span-2">
          Město
          <input name="city" list="cities" defaultValue={filters.city} placeholder="kdekoli" className="input" />
          <datalist id="cities">
            {cities.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </label>
        <label className="label col-span-2 sm:col-span-1">
          Styl
          <select name="technique" defaultValue={filters.technique ?? ""} className="input">
            <option value="">Všechny</option>
            {Object.entries(TECHNIQUES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="label col-span-2 sm:col-span-1">
          Hodnota
          <select name="value" defaultValue={filters.valueBand ?? ""} className="input">
            <option value="">Jakákoli</option>
            {Object.entries(VALUE_BANDS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <fieldset className="label col-span-2">
          <legend className="mb-1">Šířka (cm)</legend>
          <div className="flex gap-2">
            <input name="wMin" type="number" min={1} placeholder="od" defaultValue={filters.widthMin} className="input" aria-label="Šířka od" />
            <input name="wMax" type="number" min={1} placeholder="do" defaultValue={filters.widthMax} className="input" aria-label="Šířka do" />
          </div>
        </fieldset>
        <fieldset className="label col-span-2">
          <legend className="mb-1">Výška (cm)</legend>
          <div className="flex gap-2">
            <input name="hMin" type="number" min={1} placeholder="od" defaultValue={filters.heightMin} className="input" aria-label="Výška od" />
            <input name="hMax" type="number" min={1} placeholder="do" defaultValue={filters.heightMax} className="input" aria-label="Výška do" />
          </div>
        </fieldset>
        <div className="col-span-2 flex flex-wrap items-center gap-3 sm:col-span-4 lg:col-span-8">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="volne" value="1" defaultChecked={filters.onlyAvailable} /> Jen volné k zapůjčení
          </label>
          <button className="btn-primary ml-auto">Hledat</button>
          <Link href="/" className="btn">
            Zrušit filtry
          </Link>
        </div>
      </form>

      <p className="muted mb-4">Obrazů: {results.length}</p>
      {results.length === 0 ? (
        <div className="mx-auto max-w-xl">
          <p className="py-16 text-center text-stone-500">Nic jsme nenašli. Zkuste uvolnit filtry.</p>
          <FeedbackQuestion question="empty_catalog" />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
          {results.map((artwork) => (
            <ArtworkCard key={artwork.id} artwork={artwork} />
          ))}
        </div>
      )}
    </div>
  );
}

function Intro() {
  return (
    <section className="mx-auto max-w-2xl py-16 text-center">
      <h1 className="font-serif text-4xl sm:text-5xl">Nekoukejte celý rok na stejný obraz</h1>
      <p className="mt-6 text-lg text-stone-600">
        Nabídněte svůj obraz, půjčte si jiný od lidí z okolí a za pár měsíců zase vyměňte. Bez plateb – žádost, domluva a
        předání mezi vámi.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/auth/sign-up" className="btn-primary">
          Zaregistrovat se
        </Link>
        <Link href="/auth/sign-in" className="btn">
          Přihlásit
        </Link>
      </div>
      <p className="muted mt-6">
        Katalog obrazů vidí jen přihlášení. Jde o demo –{" "}
        <Link href="/o-demu" className="link">
          co v něm funguje a jak ho vyzkoušet
        </Link>
        .
      </p>
    </section>
  );
}
