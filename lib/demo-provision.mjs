// Idempotentní založení demo účtů přímo ve schématu neon_auth (Neon Auth = Managed Better Auth,
// uživatelé i hesla žijí v naší databázi: neon_auth."user" a neon_auth.account).
// Proč přímý zápis a ne sign-up přes Neon Auth API: nezávisí na trusted domains (Origin),
// na blokujícím webhooku user.before_create (při buildu ještě běží předchozí verze appky)
// ani na ověřování e-mailu – účet rovnou označíme jako ověřený.
// Heslo ukládáme stejně jako Better Auth (credential účet, scrypt „salt:hash“ v hexu,
// N=16384 r=16 p=1 dkLen=64, heslo v NFKC – @better-auth/utils/password).
// Volá se: (a) při buildu ze scripts/demo-setup.mjs, (b) jako pojistka při přihlášení demo účtu.
import { randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { DEMO_ACCOUNTS, SEED_USERS } from "./demo-accounts.mjs";

const SCRYPT = { N: 16384, r: 16, p: 1, dkLen: 64 };

function scryptKey(password, salt) {
  return new Promise((resolve, reject) => {
    scrypt(
      password.normalize("NFKC"),
      salt,
      SCRYPT.dkLen,
      { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p, maxmem: 128 * SCRYPT.N * SCRYPT.r * 2 },
      (err, key) => (err ? reject(err) : resolve(key)),
    );
  });
}

/** Hash hesla ve formátu Better Auth: `salt:klíč` (obojí hex). */
export async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await scryptKey(password, salt)).toString("hex")}`;
}

/** Ověří heslo proti hashi ve formátu Better Auth; neplatný hash = false. */
export async function verifyPassword(hash, password) {
  const [salt, key] = String(hash ?? "").split(":");
  if (!salt || !key) return false;
  const actual = Buffer.from((await scryptKey(password, salt)).toString("hex"));
  const expected = Buffer.from(key);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

async function columns(client, table) {
  const { rows } = await client.query(
    `SELECT column_name FROM information_schema.columns WHERE table_schema = 'neon_auth' AND table_name = $1`,
    [table],
  );
  return new Set(rows.map((r) => r.column_name));
}

/** INSERT jen se sloupci, které v tabulce opravdu jsou (schéma spravuje Neon Auth). */
async function insert(client, table, existing, values) {
  const entries = Object.entries(values).filter(([column]) => existing.has(column));
  const names = entries.map(([column]) => `"${column}"`).join(", ");
  const params = entries.map((_, i) => `$${i + 1}`).join(", ");
  await client.query(`INSERT INTO neon_auth."${table}" (${names}) VALUES (${params})`, entries.map(([, v]) => v));
}

/**
 * Zajistí demo účty (všechny, nebo jen `onlyEmails`): chybějící založí jako ověřené,
 * existujícím doplní ověření e-mailu, credential účet a heslo = `password`.
 * Bez `onlyEmails` založí i fiktivní sousedy ze seedu (SEED_USERS) – jen uživatele, bez hesla.
 * `client` je připojený pg.Client / PoolClient (kvůli transakci). Vrací e-maily nově založených účtů.
 */
export async function ensureDemoAccounts(client, password, onlyEmails) {
  if (!password) throw new Error("Chybí DEMO_PASSWORD");
  const accounts = DEMO_ACCOUNTS.filter((a) => !onlyEmails || onlyEmails.includes(a.email));
  const created = [];
  await client.query("BEGIN");
  try {
    await client.query("SELECT pg_advisory_xact_lock(hashtext('demo-accounts'))");
    const userColumns = await columns(client, "user");
    const accountColumns = await columns(client, "account");
    if (!userColumns.has("email") || !accountColumns.has("password")) {
      throw new Error("Schéma neon_auth nemá očekávané tabulky user/account – je Neon Auth zapnutý?");
    }
    for (const seedUser of onlyEmails ? [] : SEED_USERS) {
      const { rows } = await client.query(`SELECT 1 FROM neon_auth."user" WHERE lower(email) = $1`, [seedUser.email]);
      if (rows[0]) continue;
      const now = new Date();
      await insert(client, "user", userColumns, {
        id: randomUUID(),
        name: seedUser.name,
        email: seedUser.email,
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
      });
      created.push(seedUser.email);
    }
    for (const demo of accounts) {
      const now = new Date();
      let { rows } = await client.query(`SELECT id::text AS id FROM neon_auth."user" WHERE lower(email) = $1`, [
        demo.email,
      ]);
      let userId = rows[0]?.id;
      if (!userId) {
        userId = randomUUID();
        await insert(client, "user", userColumns, {
          id: userId,
          name: demo.name,
          email: demo.email,
          emailVerified: true,
          createdAt: now,
          updatedAt: now,
        });
        created.push(demo.email);
      } else if (userColumns.has("emailVerified")) {
        await client.query(`UPDATE neon_auth."user" SET "emailVerified" = true WHERE id::text = $1 AND NOT "emailVerified"`, [
          userId,
        ]);
      }

      ({ rows } = await client.query(
        `SELECT id::text AS id, password FROM neon_auth.account WHERE "userId"::text = $1 AND "providerId" = 'credential'`,
        [userId],
      ));
      if (!rows[0]) {
        await insert(client, "account", accountColumns, {
          id: randomUUID(),
          accountId: userId,
          providerId: "credential",
          userId,
          password: await hashPassword(password),
          createdAt: now,
          updatedAt: now,
        });
      } else if (!(await verifyPassword(rows[0].password, password))) {
        // DEMO_PASSWORD se změnilo (nebo účet vznikl dřív s jiným heslem) → srovnáme.
        await client.query(`UPDATE neon_auth.account SET password = $1 WHERE id::text = $2`, [
          await hashPassword(password),
          rows[0].id,
        ]);
      }
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
  return created;
}
