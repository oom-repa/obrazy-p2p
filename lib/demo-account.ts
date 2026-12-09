/**
 * Demo účty pro zájemce, jeden pro každou roli: přihlášení demo jménem a heslem `demo`.
 * Neon Auth chce e-mail a heslo aspoň 8 znaků, proto server (app/api/auth) před přihlášením
 * přeloží demo jméno + `demo` na e-mail demo účtu. Heslo všech demo účtů je jen v env `DEMO_PASSWORD`.
 * Každý demo účet má vlastní data ze seedu (seed.sql).
 */
export type DemoRole = "vlastnik" | "zajemce" | "provozovatel";

export type DemoAccount = { login: string; email: string; role: DemoRole; label: string; description: string };

export const DEMO_PASSWORD_LOGIN = "demo";
export const DEMO_LOGIN = "demo";
/** Provozovatel (administrace). */
export const DEMO_EMAIL = "demo@obrazy-p2p-demo.cz";

export const DEMO_ACCOUNTS: readonly DemoAccount[] = [
  {
    login: "demo-vlastnik",
    email: "vlastnik@obrazy-p2p-demo.cz",
    role: "vlastnik",
    label: "vlastník",
    description: "Má několik obrazů a čekající žádost – přijměte ji a uvidíte kontakt.",
  },
  {
    login: "demo-zajemce",
    email: "zajemce@obrazy-p2p-demo.cz",
    role: "zajemce",
    label: "zájemce",
    description: "Má jednu schválenou zápůjčku – požádejte o další obraz z katalogu.",
  },
  {
    login: DEMO_LOGIN,
    email: DEMO_EMAIL,
    role: "provozovatel",
    label: "provozovatel",
    description: "Administrace: přehled uživatelů, obrazů, žádostí a zápůjček.",
  },
];

const normalize = (email: string) => email.trim().toLowerCase();

/** Demo jméno + `demo` → e-mail demo účtu a `demoPassword`; jinak (i bez `demoPassword`) beze změny. */
export function resolveDemoLogin(
  email: string,
  password: string,
  demoPassword: string | undefined,
): { email: string; password: string } {
  const account = DEMO_ACCOUNTS.find((a) => a.login === normalize(email));
  if (demoPassword && account && password === DEMO_PASSWORD_LOGIN) {
    return { email: account.email, password: demoPassword };
  }
  return { email, password };
}

/** Je e-mail některý z demo účtů? */
export function isDemoEmail(email: string): boolean {
  return DEMO_ACCOUNTS.some((a) => a.email === normalize(email));
}

/**
 * Smí uživatel do administrace? Demo provozovatel vždy, další provozovatelé podle env `OPERATOR_EMAILS`
 * (čárkami nebo středníky oddělené e-maily). Role se odvozuje jen z e-mailu, v appce ji nejde změnit.
 */
export function isOperator(email: string, operatorEmails: string | undefined): boolean {
  const address = normalize(email);
  if (address === DEMO_EMAIL) return true;
  return (operatorEmails ?? "")
    .split(/[,;]/)
    .map(normalize)
    .some((item) => item !== "" && item === address);
}
