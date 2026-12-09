import { pool } from "@/lib/db";
import { ensureDemoAccounts } from "@/lib/demo-provision.mjs";

// Pojistka k založení při buildu: před přihlášením demo účtu ověříme, že existuje a má heslo
// z DEMO_PASSWORD. V rámci jedné instance serveru stačí jednou na účet.
const ensured = new Set<string>();

export async function ensureDemoAccountOnce(email: string, password: string) {
  if (ensured.has(email)) return;
  const client = await pool().connect();
  try {
    await ensureDemoAccounts(client, password, [email]);
    ensured.add(email);
  } catch (error) {
    // Přihlášení necháme proběhnout; když účet opravdu chybí, Neon Auth vrátí špatné heslo.
    console.error("demo účet:", error);
  } finally {
    client.release();
  }
}
