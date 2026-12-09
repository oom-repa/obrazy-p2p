// Seznam demo účtů – jeden pro každou roli. Čistý JS bez závislostí, aby ho šlo načíst
// v prohlížeči (přihlašovací stránka), v Next.js i v build skriptu (scripts/demo-setup.mjs).
// Přihlašuje se jménem role.křestní jméno (provozovatel jen `provozovatel`) a heslem „demo“;
// e-mail je technický a uživatel ho nikdy nevidí. Pořadí: vlastník, zájemce, provozovatel (administrace) poslední.
// `aliases` = dřívější jména (`demo1`–`demo3`), fungují dál, ale na stránce se neukazují.

/** Heslo, které se zadává na přihlašovací stránce (skutečné heslo účtů je v env DEMO_PASSWORD). */
export const DEMO_PASSWORD_LOGIN = "demo";

/** Původní jméno „demo“ – skrytý alias pro provozovatele (poslední účet). */
export const DEMO_LEGACY_LOGIN = "demo";

export const DEMO_ACCOUNTS = [
  {
    login: "vlastnik.vera",
    aliases: ["demo1"],
    email: "vlastnik@obrazy-p2p-demo.cz",
    name: "Věra Vlastníková",
    role: "vlastnik",
    label: "vlastnice Věra",
    description: "Má několik obrazů a čekající žádost – přijměte ji a uvidíte kontakt.",
  },
  {
    login: "zajemce.zbynek",
    aliases: ["demo2"],
    email: "zajemce@obrazy-p2p-demo.cz",
    name: "Zbyněk Zájemný",
    role: "zajemce",
    label: "zájemce Zbyněk",
    description: "Má jednu schválenou zápůjčku – požádejte o další obraz z katalogu.",
  },
  {
    login: "provozovatel",
    aliases: ["demo3"],
    email: "demo@obrazy-p2p-demo.cz",
    name: "Dana Demová",
    role: "provozovatel",
    label: "provozovatelka Dana",
    description: "Administrace: přehled uživatelů, obrazů, žádostí a zápůjček.",
  },
];

/**
 * Fiktivní sousedé ze seed.sql (vlastní katalog obrazů, žádosti demo účtům). Zakládají se spolu
 * s demo účty, ale bez hesla – přihlásit se za ně nejde.
 */
export const SEED_USERS = [
  { email: "jan@obrazy-p2p-demo.cz", name: "Jan Vymyšlený" },
  { email: "eva@obrazy-p2p-demo.cz", name: "Eva Ukázková" },
];
