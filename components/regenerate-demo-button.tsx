"use client";

import { useFormStatus } from "react-dom";
import { regenerateDemoData } from "@/app/demo-actions";

/** Tlačítko „Přegenerovat demo data“ s potvrzením; `from` = stránka, kam se po přegenerování vrátit. */
export function RegenerateDemoButton({ from, status }: { from: "/administrace" | "/o-demu"; status?: string }) {
  return (
    <form
      action={regenerateDemoData}
      onSubmit={(event) => {
        const ok = window.confirm(
          "Opravdu přegenerovat demo data? Smažou se všechny obrazy, žádosti, zápůjčky a hodnocení – i to, co jste v demu vytvořili – a nahraje se výchozí ukázková sada.",
        );
        if (!ok) event.preventDefault();
      }}
      className="card space-y-2"
    >
      <input type="hidden" name="from" value={from} />
      <p className="text-sm">
        Vrátí demo do výchozího stavu: smaže všechny obrazy, žádosti, zápůjčky a hodnocení a nahraje znovu ukázková data
        včetně demo účtů všech rolí. Data se vygenerují k dnešnímu dni. Jde to opakovat kdykoli.
      </p>
      {status === "pregenerovano" && <p className="rounded-md bg-stone-100 px-3 py-2 text-sm">Demo data jsou přegenerovaná.</p>}
      {status === "chyba" && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">Přegenerování se nepovedlo, zkuste to znovu.</p>
      )}
      <Submit />
    </form>
  );
}

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className="btn">
      {pending ? "Přegenerovávám…" : "Přegenerovat demo data"}
    </button>
  );
}
