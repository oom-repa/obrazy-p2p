import Link from "next/link";
import { notFound } from "next/navigation";
import { sendRequest } from "@/app/actions";
import { FeedbackQuestion } from "@/components/feedback";
import { SafetyAnswer } from "@/components/safety-answer";
import { UserBadge } from "@/components/user-badge";
import { requireProfile } from "@/lib/access";
import { ARTWORK_STATUS, DURATIONS, TECHNIQUES, VALUE_BANDS, formatDuration, formatSize } from "@/lib/artworks";
import { getArtwork, getMyAvailableArtworks, getSafetyAnswers, hasPendingRequest } from "@/lib/queries";
import { photoUrl } from "@/lib/storage";

export default async function ArtworkPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ novy?: string }>;
}) {
  const { id } = await params;
  const justAdded = Boolean((await searchParams).novy);
  const profile = await requireProfile();
  const artwork = await getArtwork(id, profile.userId);
  if (!artwork) notFound();
  const isOwner = profile.userId === artwork.ownerId;
  const [photos, myArtworks, alreadyAsked, answers] = await Promise.all([
    Promise.all(artwork.photoKeys.map(photoUrl)),
    isOwner ? [] : getMyAvailableArtworks(profile.userId),
    isOwner ? false : hasPendingRequest(artwork.id, profile.userId),
    isOwner ? getSafetyAnswers("artwork", [artwork.id], profile.userId) : null,
  ]);
  const answer = answers?.get(artwork.id);

  return (
    <div className="grid gap-10 lg:grid-cols-[3fr_2fr]">
      <div className="space-y-4">
        {photos.map((src, i) => (
          // eslint-disable-next-line @next/next/no-img-element -- krátkodobá presigned URL
          <img key={i} src={src} alt={`${artwork.title} – fotka ${i + 1}`} className="w-full bg-stone-100" />
        ))}
      </div>

      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-4xl leading-tight">{artwork.title}</h1>
          {artwork.author && <p className="mt-1 text-lg text-stone-600">{artwork.author}</p>}
          {artwork.status !== "available" && <p className="chip mt-3">{ARTWORK_STATUS[artwork.status]}</p>}
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          <dt className="text-stone-500">Technika</dt>
          <dd>{TECHNIQUES[artwork.technique]}</dd>
          <dt className="text-stone-500">Rozměry</dt>
          <dd>{formatSize(artwork)}</dd>
          <dt className="text-stone-500">Hodnota</dt>
          <dd>{VALUE_BANDS[artwork.valueBand]}</dd>
          <dt className="text-stone-500">Město</dt>
          <dd>{artwork.city}</dd>
          <dt className="text-stone-500">Vlastník</dt>
          <dd>
            <UserBadge userId={artwork.ownerId} />
          </dd>
        </dl>
        {artwork.description && <p className="whitespace-pre-line text-stone-700">{artwork.description}</p>}

        {isOwner ? (
          <div className="card space-y-2">
            <p>Toto je váš obraz.</p>
            {answer && <SafetyAnswer answer={answer} />}
            <Link href={`/moje-obrazy/${artwork.id}`} className="btn">
              Upravit
            </Link>
            {justAdded && !answer && <FeedbackQuestion question="safety_artwork" subjectType="artwork" subjectId={artwork.id} />}
          </div>
        ) : artwork.status !== "available" ? (
          <p className="card">Obraz je právě půjčený. Po vrácení bude znovu k zapůjčení.</p>
        ) : alreadyAsked ? (
          <p className="card">
            Žádost už jste poslali. Stav sledujte v <Link href="/zapujcky" className="link">Zápůjčkách</Link>.
          </p>
        ) : (
          <form action={sendRequest.bind(null, artwork.id)} className="card space-y-3">
            <h2 className="font-serif text-xl">Mám zájem</h2>
            <label className="label">
              Zpráva vlastníkovi
              <textarea name="message" rows={3} required placeholder="Kam byste obraz pověsili, kdy se hodí předání…" className="input" />
            </label>
            <label className="label">
              Na jak dlouho
              <select name="durationMonths" defaultValue="6" className="input">
                {DURATIONS.map((m) => (
                  <option key={m} value={m}>
                    {formatDuration(m)}
                  </option>
                ))}
              </select>
            </label>
            <label className="label">
              Nabídnout na výměnu můj obraz (nepovinné)
              <select name="offeredArtworkId" defaultValue="" className="input">
                <option value="">Bez výměny</option>
                {myArtworks.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title}
                  </option>
                ))}
              </select>
            </label>
            <button className="btn-primary w-full">Odeslat žádost</button>
            <p className="muted">Kontakty se oběma stranám zobrazí až po přijetí žádosti.</p>
          </form>
        )}
      </div>
    </div>
  );
}
