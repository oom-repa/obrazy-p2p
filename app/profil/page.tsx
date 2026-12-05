import Link from "next/link";
import { saveProfile } from "@/app/actions";
import { requireProfile } from "@/lib/access";
import { getUserPublic } from "@/lib/queries";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ ulozeno?: string }> }) {
  const profile = await requireProfile();
  const saved = (await searchParams).ulozeno;
  const stats = await getUserPublic(profile.userId);
  return (
    <div className="max-w-md">
      <h1 className="h1 mb-2">Profil</h1>
      <p className="mb-6">
        Úspěšné zápůjčky: <b>{stats?.successfulLoans ?? 0}</b> · 👍 {stats?.thumbsUp ?? 0} · 👎 {stats?.thumbsDown ?? 0}
      </p>
      {saved && <p className="mb-3 rounded-md bg-stone-100 px-3 py-2">Uloženo.</p>}
      <form action={saveProfile} className="card space-y-3">
        <label className="label">
          Jméno
          <input name="name" required defaultValue={profile.name} className="input" />
        </label>
        <label className="label">
          Telefon
          <input name="phone" type="tel" defaultValue={profile.phone} placeholder="+420…" className="input" />
        </label>
        <p className="muted">
          E-mail {profile.email} a telefon uvidí jen druhá strana přijaté žádosti.
        </p>
        <button className="btn-primary">Uložit</button>
      </form>
      <Link href={`/uzivatel/${profile.userId}`} className="mt-4 inline-block text-sm link">
        Můj veřejný profil
      </Link>
    </div>
  );
}
