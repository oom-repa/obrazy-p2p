import Link from "next/link";
import { notFound } from "next/navigation";
import { RegenerateDemoButton } from "@/components/regenerate-demo-button";
import { requireProfile } from "@/lib/access";
import { getAdminOverview, profileIsOperator } from "@/lib/admin";
import { ARTWORK_STATUS, LOAN_STATUS, REQUEST_STATUS, formatDate, formatDuration } from "@/lib/artworks";

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ demo?: string }> }) {
  const { demo } = await searchParams;
  const profile = await requireProfile();
  if (!profileIsOperator(profile)) notFound();
  const data = await getAdminOverview();
  const pending = data.requests.filter((r) => r.status === "pending").length;
  const running = data.loans.filter((l) => l.status !== "returned").length;

  return (
    <div className="space-y-2">
      <h1 className="h1">Administrace</h1>
      <p className="muted">Přehled celé platformy pro provozovatele (jen čtení).</p>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Uživatelé" value={data.users.length} />
        <Stat label="Obrazy" value={data.artworks.length} />
        <Stat label="Čekající žádosti" value={pending} />
        <Stat label="Běžící zápůjčky" value={running} />
      </dl>

      <h2 className="h2">Demo data</h2>
      <RegenerateDemoButton from="/administrace" status={demo} />

      <h2 className="h2">Uživatelé</h2>
      <Table head={["Jméno", "E-mail", "Obrazů", "Zápůjček", "Od"]}>
        {data.users.map((u) => (
          <tr key={u.userId}>
            <td>
              <Link href={`/uzivatel/${u.userId}`} className="link">
                {u.name}
              </Link>
            </td>
            <td>{u.email}</td>
            <td>{u.artworkCount}</td>
            <td>{u.loanCount}</td>
            <td>{u.createdAt.toLocaleDateString("cs-CZ")}</td>
          </tr>
        ))}
      </Table>

      <h2 className="h2">Obrazy</h2>
      <Table head={["Název", "Vlastník", "Město", "Stav"]}>
        {data.artworks.map((a) => (
          <tr key={a.id}>
            <td>
              {a.status === "hidden" ? (
                a.title
              ) : (
                <Link href={`/obraz/${a.id}`} className="link">
                  {a.title}
                </Link>
              )}
            </td>
            <td>{a.ownerName}</td>
            <td>{a.city}</td>
            <td>{ARTWORK_STATUS[a.status]}</td>
          </tr>
        ))}
      </Table>

      <h2 className="h2">Žádosti</h2>
      <Table head={["Obraz", "Zájemce", "Vlastník", "Doba", "Stav", "Odesláno"]}>
        {data.requests.map((r) => (
          <tr key={r.id}>
            <td>{r.artworkTitle}</td>
            <td>{r.requesterName}</td>
            <td>{r.ownerName}</td>
            <td>{formatDuration(r.durationMonths)}</td>
            <td>{REQUEST_STATUS[r.status]}</td>
            <td>{r.createdAt.toLocaleDateString("cs-CZ")}</td>
          </tr>
        ))}
      </Table>

      <h2 className="h2">Zápůjčky</h2>
      <Table head={["Obraz", "Půjčuje", "Vypůjčitel", "Doba", "Stav", "Domluveno"]}>
        {data.loans.map((l) => (
          <tr key={l.id}>
            <td>{l.artworkTitle}</td>
            <td>{l.lenderName}</td>
            <td>{l.borrowerName}</td>
            <td>{formatDuration(l.durationMonths)}</td>
            <td>{LOAN_STATUS[l.status]}</td>
            <td>{formatDate(l.agreedAt)}</td>
          </tr>
        ))}
      </Table>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="card">
      <dt className="muted">{label}</dt>
      <dd className="font-serif text-3xl">{value}</dd>
    </div>
  );
}

function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm [&_td]:border-t [&_td]:border-stone-200 [&_td]:py-2 [&_td]:pr-4 [&_th]:pr-4 [&_th]:pb-2 [&_th]:font-medium [&_th]:text-stone-500">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
