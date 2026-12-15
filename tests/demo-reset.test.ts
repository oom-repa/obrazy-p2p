import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { DEMO_DATA_TABLES, resetDemoData } from "../lib/demo-reset.mjs";

// Testy běží bez databáze (falešný klient), takže po sobě nenechávají v demo datech nic.

const seedSql = await readFile(new URL("../seed.sql", import.meta.url), "utf8");

function fakeClient(failOn?: string) {
  const queries: string[] = [];
  return {
    queries,
    async query(sql: string) {
      queries.push(sql.trim());
      if (failOn && sql.includes(failOn)) throw new Error("selhalo");
      return { rows: [] };
    },
  };
}

test("přegenerování smaže data appky a v jedné transakci nahraje seed", async () => {
  const client = fakeClient();
  await resetDemoData(client, { seedSql });
  assert.equal(client.queries[0], "BEGIN");
  assert.match(client.queries[1], /pg_advisory_xact_lock/);
  assert.deepEqual(
    client.queries.slice(2, 2 + DEMO_DATA_TABLES.length),
    DEMO_DATA_TABLES.map((t) => `DELETE FROM ${t}`),
  );
  assert.equal(client.queries.at(-2), seedSql.trim());
  assert.equal(client.queries.at(-1), "COMMIT");
});

test("mazání respektuje cizí klíče a nesahá na zpětnou vazbu ani účty", () => {
  const order = (t: string) => DEMO_DATA_TABLES.indexOf(t);
  assert.ok(order("reviews") < order("loans"));
  assert.ok(order("loans") < order("loan_requests"));
  assert.ok(order("loan_requests") < order("artworks"));
  assert.ok(order("artwork_photos") < order("artworks"));
  assert.ok(!DEMO_DATA_TABLES.includes("feedback"));
  assert.ok(DEMO_DATA_TABLES.every((t) => !t.includes("neon_auth")));
});

test("když seed selže, nic se nesmaže (ROLLBACK)", async () => {
  const client = fakeClient("DO $$");
  await assert.rejects(resetDemoData(client, { seedSql }));
  assert.equal(client.queries.at(-1), "ROLLBACK");
  assert.ok(!client.queries.includes("COMMIT"));
});

test("seed má data relativní k dnešku a žádné testovací zbytky", () => {
  assert.doesNotMatch(seedSql, /'\d{4}-\d{2}-\d{2}'/, "pevné datum v seed.sql");
  const data = seedSql.replace(/--.*$/gm, ""); // bez komentářů
  assert.doesNotMatch(data, /\b(TEST|E2E|lorem|asdf|xxx)\b/i);
  assert.match(seedSql, /current_date - \d+/);
});
