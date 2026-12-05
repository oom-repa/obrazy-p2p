import Link from "next/link";
import { notFound } from "next/navigation";
import { addReview, advanceLoan } from "@/app/actions";
import { Disclaimer } from "@/components/disclaimer";
import { requireProfile } from "@/lib/access";
import { LOAN_STATUS, formatDate, formatDuration, isEndingSoon, loanDueDate, nextLoanStatus, type LoanStatus } from "@/lib/artworks";
import { getLoanForParty } from "@/lib/queries";

const NEXT_LABEL: Record<LoanStatus, string> = { agreed: "", handed_over: "Obraz je předaný", returned: "Obraz je vrácený" };

export default async function LoanPage({ params }: { params: Promise<{ id: string }> }) {
  const profile = await requireProfile();
  const data = await getLoanForParty((await params).id, profile.userId);
  if (!data) notFound();
  const { loan, artwork, exchanged, lender, borrower, message, reviews } = data;
  const next = nextLoanStatus(loan.status);
  const isLender = loan.lenderId === profile.userId;
  const myReview = reviews.find((r) => r.fromUser === profile.userId);
  const theirReview = reviews.find((r) => r.fromUser !== profile.userId);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="max-w-3xl space-y-5">
      <h1 className="h1 mb-2">
        Zápůjčka: <Link href={`/obraz/${artwork.id}`} className="link">{artwork.title}</Link>
      </h1>
      {exchanged?.id && (
        <p>
          Výměna – naopak se půjčuje <Link href={`/obraz/${exchanged.id}`} className="link font-medium">{exchanged.title}</Link>.
        </p>
      )}

      <ol className="flex gap-2 text-sm">
        {(["agreed", "handed_over", "returned"] as const).map((s) => (
          <li key={s} className={`rounded-full px-3 py-1 ${s === loan.status ? "bg-stone-900 text-white" : "bg-stone-100"}`}>
            {LOAN_STATUS[s]}
          </li>
        ))}
      </ol>

      <div className="card grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
        <span className="text-stone-500">Doba</span>
        <span>{formatDuration(loan.durationMonths)}</span>
        <span className="text-stone-500">Domluveno</span>
        <span>{formatDate(loan.agreedAt)}</span>
        <span className="text-stone-500">Předáno</span>
        <span>{formatDate(loan.handedOverAt)}</span>
        <span className="text-stone-500">{loan.returnedAt ? "Vráceno" : "Vrátit do"}</span>
        <span className="flex items-center gap-2">
          {formatDate(loan.returnedAt ?? loanDueDate(loan))}
          {isEndingSoon(loan, today) && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">Blíží se konec</span>
          )}
        </span>
        {message && (
          <>
            <span className="text-stone-500">Žádost</span>
            <span className="whitespace-pre-line">„{message}“</span>
          </>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Contact label="Vlastník obrazu" person={lender} />
        <Contact label="Vypůjčitel" person={borrower} />
      </div>

      <Disclaimer />

      {next && (
        <form action={advanceLoan.bind(null, loan.id)}>
          <button className="btn-primary">{NEXT_LABEL[next]}</button>
        </form>
      )}

      {loan.status === "returned" && (
        <section>
          <h2 className="h2">Hodnocení</h2>
          {theirReview && (
            <p className="card mb-3">
              {isLender ? "Vypůjčitel" : "Vlastník"} vás hodnotil: {theirReview.thumbsUp ? "👍" : "👎"} {theirReview.comment}
            </p>
          )}
          {myReview ? (
            <p className="card">
              Vaše hodnocení: {myReview.thumbsUp ? "👍" : "👎"} {myReview.comment}
            </p>
          ) : (
            <form action={addReview.bind(null, loan.id)} className="card space-y-3">
              <p>Jak to proběhlo s {isLender ? "vypůjčitelem" : "vlastníkem"}?</p>
              <div className="flex gap-4 text-2xl">
                <label className="flex items-center gap-1">
                  <input type="radio" name="thumbs" value="up" required defaultChecked /> 👍
                </label>
                <label className="flex items-center gap-1">
                  <input type="radio" name="thumbs" value="down" /> 👎
                </label>
              </div>
              <textarea name="comment" rows={2} placeholder="Komentář (nepovinný)" className="input" />
              <button className="btn-primary">Odeslat hodnocení</button>
            </form>
          )}
        </section>
      )}
    </div>
  );
}

type Person = { name: string; email: string; phone: string } | null;

/** Kontakt strany zápůjčky – zobrazuje se jen tady, po přijetí žádosti. */
function Contact({ label, person }: { label: string; person: Person }) {
  if (!person) return null;
  return (
    <div className="card text-sm">
      <div className="text-stone-500">{label}</div>
      <div className="font-semibold">{person.name}</div>
      <a href={`mailto:${person.email}`} className="link block">
        {person.email}
      </a>
      {person.phone ? <a href={`tel:${person.phone}`}>{person.phone}</a> : <span className="muted">telefon nevyplněn</span>}
    </div>
  );
}
