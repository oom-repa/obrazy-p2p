"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { DEMO_ACCOUNTS, DEMO_PASSWORD_LOGIN } from "@/lib/demo-account";

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function run(action: () => Promise<{ error?: unknown } | undefined>) {
    setPending(true);
    setError("");
    try {
      // @neon/auth při chybě (např. špatné heslo) výjimku vyhazuje, jindy ji vrací v `error`.
      const result = await action();
      if (result?.error) throw result.error;
      window.location.replace("/");
    } catch (e) {
      const message = (e as { message?: string } | null)?.message ?? "";
      setError(message === "Invalid email or password" ? "Špatný e-mail nebo heslo" : message || "Nepovedlo se");
      setPending(false);
    }
  }

  // onSubmit místo `action`: React po akci formulář vyprázdní a po špatném hesle by zmizel i e-mail.
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    run(() =>
      mode === "sign-up"
        ? authClient.signUp.email({ email, password, name: String(form.get("name")) })
        : authClient.signIn.email({ email, password }),
    );
  }

  // Jméno demo účtu + heslo `demo` přeloží server na demo účet dané role (lib/demo-account.ts).
  function tryAs(login: string) {
    run(() => authClient.signIn.email({ email: login, password: DEMO_PASSWORD_LOGIN }));
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-16 flex max-w-sm flex-col gap-3 px-4">
      <h1 className="text-2xl font-bold">{mode === "sign-up" ? "Registrace" : "Přihlášení"}</h1>
      {mode === "sign-up" && <input name="name" placeholder="Jméno" required className="input" />}
      <input
        name="email"
        type={mode === "sign-up" ? "email" : "text"}
        inputMode="email"
        autoComplete="username"
        placeholder="E-mail"
        required
        className="input"
      />
      <input name="password" type="password" placeholder="Heslo (aspoň 8 znaků)" minLength={mode === "sign-up" ? 8 : undefined} required className="input" />
      {error && <p className="text-red-600">{error}</p>}
      <button disabled={pending} className="btn-primary">
        {mode === "sign-up" ? "Zaregistrovat" : "Přihlásit"}
      </button>
      {mode === "sign-up" ? (
        <Link href="/auth/sign-in" className="text-sm text-stone-500">
          Už mám účet
        </Link>
      ) : (
        <>
          <Link href="/auth/sign-up" className="text-sm text-stone-500">
            Nemám účet – registrace
          </Link>
          <section className="mt-6 space-y-3 border-t border-stone-200 pt-6">
            <h2 className="font-serif text-lg">Vyzkoušet bez registrace</h2>
            <p className="text-sm text-stone-500">
              Jméno podle role (např. {DEMO_ACCOUNTS[0].login}), heslo vždy <b>{DEMO_PASSWORD_LOGIN}</b>. Co v demu
              funguje a jak ho předvést:{" "}
              <Link href="/o-demu" className="link">
                O tomto demu
              </Link>
              .
            </p>
            {DEMO_ACCOUNTS.map((account) => (
              <div key={account.login} className="space-y-1">
                <button type="button" disabled={pending} onClick={() => tryAs(account.login)} className="btn w-full">
                  Vyzkoušet jako {account.label}
                </button>
                <p className="text-sm text-stone-500">
                  <b>
                    {account.label.charAt(0).toUpperCase() + account.label.slice(1)} – {account.login}
                  </b>
                  : {account.description}
                </p>
              </div>
            ))}
          </section>
        </>
      )}
    </form>
  );
}
