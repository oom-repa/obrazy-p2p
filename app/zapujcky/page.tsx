import Link from "next/link";
import { acceptRequest, rejectRequest } from "@/app/actions";
import { FeedbackQuestion } from "@/components/feedback";
import { SafetyAnswer } from "@/components/safety-answer";
import { UserBadge } from "@/components/user-badge";
import { requireProfile } from "@/lib/access";
import { LOAN_STATUS, REQUEST_STATUS, formatDate, formatDuration, isEndingSoon, loanDueDate } from "@/lib/artworks";
import { getLoansOverview, getSafetyAnswers } from "@/lib/queries";

export default async function LoansPage({ searchParams }: { searchParams: Promise<{ odeslano?: string }> }) {
  const profile = await requireProfile();
  const { incoming, outgoing, loans } = await getLoansOverview(profile.userId);
  const sent = (await searchParams).odeslano; // id právě odeslané žádosti
  const answers = await getSafetyAnswers("request", [...outgoing.map((r) => r.id), ...(sent ? [sent] : [])], profile.userId);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="max-w-4xl">
      <h1 className="h1">Zápůjčky</h1>
      {sent && <p className="mb-4 rounded-md bg-stone-100 px-3 py-2">Žádost odeslána. Vlastník ji teď přijme, nebo odmítne.</p>}
      {sent && !answers.has(sent) && <FeedbackQuestion question="safety_request" subjectType="request" subjectId={sent} />}

      <h2 className="h2">Žádosti o moje obrazy ({incoming.length})</h2>
      {incoming.length === 0 ? (
        <p className="muted">Žádné nové žádosti.</p>
      ) : (
        <ul className="space-y-3">
          {incoming.map((r) => (
            <li key={r.id} className="card space-y-2">
              <div>
                <Link href={`/obraz/${r.artworkId}`} className="font-serif text-lg link">
                  {r.artworkTitle}
                </Link>{" "}
                · na {formatDuration(r.durationMonths)}
              </div>
              {r.offeredId && (
                <div className="text-sm">
                  Nabízí výměnou:{" "}
                  <Link href={`/obraz/${r.offeredId}`} className="link font-medium">
                    {r.offeredTitle}
                  </Link>
                </div>
              )}
              {r.message && <p className="whitespace-pre-line text-stone-700">„{r.message}“</p>}
              <div className="text-sm">
                Zájemce: <UserBadge userId={r.requesterId} />
              </div>
              <div className="flex gap-2">
                <form action={acceptRequest.bind(null, r.id)}>
                  <button className="btn-primary">Přijmout</button>
                </form>
                <form action={rejectRequest.bind(null, r.id)}>
                  <button className="btn">Odmítnout</button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}

      <h2 className="h2">Zápůjčky</h2>
      {loans.length === 0 ? (
        <p className="muted">Zatím žádné.</p>
      ) : (
        <ul className="divide-y divide-stone-200 border-y border-stone-200">
          {loans.map((l) => {
            const iLend = l.lenderId === profile.userId;
            return (
              <li key={l.id}>
                <Link href={`/zapujcka/${l.id}`} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-3 hover:bg-stone-50">
                  <span className="font-serif text-lg">{l.artworkTitle}</span>
                  {l.exchangedTitle && <span className="muted">⇄ {l.exchangedTitle}</span>}
                  <span className="muted">
                    {iLend ? `půjčuji → ${l.borrowerName}` : `půjčuji si od ${l.lenderName}`}
                  </span>
                  <span className="ml-auto flex items-center gap-2 text-sm">
                    {l.status === "returned" ? `vráceno ${formatDate(l.returnedAt)}` : `do ${formatDate(loanDueDate(l))}`}
                    {isEndingSoon(l, today) && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">Blíží se konec</span>
                    )}
                    <span className="chip">{LOAN_STATUS[l.status]}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <h2 className="h2">Moje žádosti</h2>
      {outgoing.length === 0 ? (
        <p className="muted">
          Zatím žádné. <Link href="/" className="link">Projít katalog</Link>
        </p>
      ) : (
        <ul className="space-y-2">
          {outgoing.map((r) => (
            <li key={r.id} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-stone-100 pb-2">
              <span className="space-y-1">
                <Link href={`/obraz/${r.artworkId}`} className="link font-medium">
                  {r.artworkTitle}
                </Link>{" "}
                <span className="muted">
                  od {r.ownerName} · {formatDuration(r.durationMonths)}
                  {r.offeredTitle && ` · výměnou za ${r.offeredTitle}`}
                </span>
                {answers.get(r.id) && <SafetyAnswer answer={answers.get(r.id)!} />}
              </span>
              <span className="chip">{REQUEST_STATUS[r.status]}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
