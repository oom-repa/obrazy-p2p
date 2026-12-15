import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Disclaimer } from "@/components/disclaimer";
import { FeedbackButton } from "@/components/feedback";
import { SignOutButton } from "@/components/sign-out-button";
import { currentProfile } from "@/lib/access";
import { profileIsOperator } from "@/lib/admin";
import "./globals.css";

export const metadata: Metadata = {
  title: "Obrazy na půl roku – půjčte si umění od sousedů",
  description: "Nabídněte svůj obraz, půjčte si jiný a za pár měsíců zase vyměňte.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const profile = await currentProfile();

  return (
    <html lang="cs">
      <body className="min-h-screen bg-white text-stone-900 antialiased">
        <header>
          <nav className="mx-auto flex max-w-6xl flex-wrap items-baseline gap-x-5 gap-y-2 px-4 py-5 text-sm">
            <Link href="/" className="mr-2 font-serif text-xl">
              Obrazy na půl roku
            </Link>
            {profile && (
              <>
                <Link href="/">Katalog</Link>
                <Link href="/pridat">Nabídnout obraz</Link>
                <Link href="/moje-obrazy">Moje obrazy</Link>
                <Link href="/zapujcky">Zápůjčky</Link>
                {profileIsOperator(profile) && <Link href="/administrace">Administrace</Link>}
              </>
            )}
            <span className="ml-auto flex gap-4">
              <Link href="/o-demu" className="text-stone-500">
                O tomto demu
              </Link>
              {profile ? (
                <>
                  <Link href="/profil" className="text-stone-500">
                    {profile.name}
                  </Link>
                  <SignOutButton />
                </>
              ) : (
                <>
                  <Link href="/auth/sign-in">Přihlásit</Link>
                  <Link href="/auth/sign-up" className="font-medium">
                    Registrace
                  </Link>
                </>
              )}
            </span>
          </nav>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 pt-6 pb-20">
          <Disclaimer />
        </footer>
        <FeedbackButton />
      </body>
    </html>
  );
}
