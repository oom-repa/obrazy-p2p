// „Přegenerovat demo data“: smaže všechna data appky a nahraje znovu výchozí sadu ze seed.sql.
// Čistý JS (jako lib/demo-provision.mjs), aby ho šlo volat ze server action (tlačítko v administraci
// a na stránce O tomto demu) i z build skriptu (`npm run db:reset` = scripts/demo-setup.mjs --reset).
//
// Co se smaže: hodnocení, zápůjčky, žádosti, fotky obrazů (záznamy), obrazy a profily – tedy i vše, co
// při zkoušení vzniklo (testovací obrazy, rozpracované žádosti, změněné ukázkové položky).
// Co zůstane: účty v neon_auth (přihlášení dál funguje, profil se znovu založí při další návštěvě)
// a tabulka feedback (zpětná vazba není demo data). Soubory fotek v Object Storage se nemažou:
// ukázkové fotky mají pevné klíče seed/…, nahrané fotky zůstanou jen jako nepoužité soubory.
import { ensureDemoAccounts } from "./demo-provision.mjs";

/** Tabulky s daty appky v pořadí, které nevadí cizím klíčům. */
export const DEMO_DATA_TABLES = ["reviews", "loans", "loan_requests", "artwork_photos", "artworks", "profiles"];

/**
 * Smaže demo data a nahraje výchozí sadu (`seedSql` = obsah seed.sql) v jedné transakci.
 * Předtím zajistí demo účty všech rolí (když je `password`, tj. env DEMO_PASSWORD).
 * `client` je připojený pg.Client / PoolClient.
 * @param {{ query: (sql: string) => Promise<unknown> }} client
 * @param {{ password?: string; seedSql: string }} options
 */
export async function resetDemoData(client, { password, seedSql }) {
  if (!seedSql) throw new Error("Chybí seed.sql");
  if (password) await ensureDemoAccounts(client, password);
  await client.query("BEGIN");
  try {
    await client.query("SELECT pg_advisory_xact_lock(hashtext('demo-reset'))");
    for (const table of DEMO_DATA_TABLES) await client.query(`DELETE FROM ${table}`);
    await client.query(seedSql);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}
