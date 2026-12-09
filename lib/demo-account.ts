/**
 * Demo účty pro zájemce, jeden pro každou roli (seznam v lib/demo-accounts.mjs).
 * Přihlašuje se jménem `vlastnik.vera`, `zajemce.zbynek`, `provozovatel` a heslem „demo“; skryté aliasy:
 * `demo` (provozovatel) a dřívější `demo1`–`demo3`.
 * Neon Auth chce e-mail a heslo aspoň 8 znaků, proto server (app/api/auth) dvojici přeloží
 * na technický e-mail a heslo z env `DEMO_PASSWORD`. Účty se zakládají samy (lib/demo-provision.mjs):
 * při buildu a pojistně při prvním přihlášení. Data mají ze seed.sql.
 */
import { DEMO_ACCOUNTS, DEMO_LEGACY_LOGIN, DEMO_PASSWORD_LOGIN } from "./demo-accounts.mjs";

export { DEMO_ACCOUNTS, DEMO_LEGACY_LOGIN, DEMO_PASSWORD_LOGIN };

export type DemoRole = "vlastnik" | "zajemce" | "provozovatel";
export type DemoAccount = (typeof DEMO_ACCOUNTS)[number];

/** Provozovatel (administrace) = poslední demo účet. */
export const DEMO_OPERATOR = DEMO_ACCOUNTS[DEMO_ACCOUNTS.length - 1];
export const DEMO_EMAIL = DEMO_OPERATOR.email;

const normalize = (email: string) => email.trim().toLowerCase();

/** Demo účet podle přihlašovacího jména (`vlastnik.vera`, …, aliasy `demo` = provozovatel a `demoN`). */
export function findDemoAccount(login: string): DemoAccount | undefined {
  const name = normalize(login);
  if (name === DEMO_LEGACY_LOGIN) return DEMO_OPERATOR;
  return DEMO_ACCOUNTS.find((a) => a.login === name || a.aliases.includes(name));
}

/** Jméno demo účtu (i alias) → technický e-mail demo účtu a `demoPassword`; jinak (i bez `demoPassword`) beze změny. */
export function resolveDemoLogin(
  email: string,
  password: string,
  demoPassword: string | undefined,
): { email: string; password: string } {
  const account = findDemoAccount(email);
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
