import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEMO_ACCOUNTS,
  DEMO_EMAIL,
  findDemoAccount,
  isDemoEmail,
  isOperator,
  resolveDemoLogin,
} from "../lib/demo-account.ts";
import { SEED_USERS } from "../lib/demo-accounts.mjs";

const [vlastnik, zajemce, provozovatel] = DEMO_ACCOUNTS;

test("personalizovaná jména: vlastnik.vera, zajemce.zbynek, poslední provozovatel", () => {
  assert.deepEqual(
    DEMO_ACCOUNTS.map((a) => a.login),
    ["vlastnik.vera", "zajemce.zbynek", "provozovatel"],
  );
  for (const a of DEMO_ACCOUNTS) assert.match(a.login, /^[a-z]+(\.[a-z]+)?$/);
  // křestní jméno v přihlašovacím jménu odpovídá zobrazovanému jménu
  assert.ok(vlastnik.name.startsWith("Věra ") && zajemce.name.startsWith("Zbyněk "));
  assert.deepEqual(
    DEMO_ACCOUNTS.flatMap((a) => a.aliases),
    DEMO_ACCOUNTS.map((_, i) => `demo${i + 1}`),
  );
  assert.deepEqual(
    DEMO_ACCOUNTS.map((a) => a.role),
    ["vlastnik", "zajemce", "provozovatel"],
  );
  assert.equal(DEMO_EMAIL, provozovatel.email);
  assert.equal(new Set(DEMO_ACCOUNTS.map((a) => a.email)).size, DEMO_ACCOUNTS.length);
});

test("personalizované jméno se přeloží na technický e-mail a heslo z env", () => {
  assert.deepEqual(resolveDemoLogin("vlastnik.vera", "demo", "smyslene-heslo"), {
    email: vlastnik.email,
    password: "smyslene-heslo",
  });
  assert.deepEqual(resolveDemoLogin(" Zajemce.Zbynek ", "demo", "x"), { email: zajemce.email, password: "x" });
  assert.deepEqual(resolveDemoLogin("provozovatel", "demo", "x"), { email: provozovatel.email, password: "x" });
});

test("skryté aliasy demo1–demo3 fungují dál", () => {
  assert.deepEqual(resolveDemoLogin("demo1", "demo", "x"), { email: vlastnik.email, password: "x" });
  assert.deepEqual(resolveDemoLogin(" Demo2 ", "demo", "x"), { email: zajemce.email, password: "x" });
  assert.deepEqual(resolveDemoLogin("demo3", "demo", "x"), { email: provozovatel.email, password: "x" });
});

test("původní demo / demo je alias pro provozovatele", () => {
  assert.equal(findDemoAccount("demo"), provozovatel);
  assert.deepEqual(resolveDemoLogin(" Demo ", "demo", "x"), { email: DEMO_EMAIL, password: "x" });
});

test("bez hesla v env nebo s jinými údaji beze změny", () => {
  assert.deepEqual(resolveDemoLogin("vlastnik.vera", "demo", undefined), { email: "vlastnik.vera", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo", "demo", ""), { email: "demo", password: "demo" });
  assert.deepEqual(resolveDemoLogin("vlastnik.vera", "jine", "x"), { email: "vlastnik.vera", password: "jine" });
  assert.deepEqual(resolveDemoLogin("vlastnik", "demo", "x"), { email: "vlastnik", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo9", "demo", "x"), { email: "demo9", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo-vlastnik", "demo", "x"), { email: "demo-vlastnik", password: "demo" });
  assert.deepEqual(resolveDemoLogin("jan@firma.cz", "tajneheslo", "x"), { email: "jan@firma.cz", password: "tajneheslo" });
});

test("demo e-maily a provozovatel", () => {
  assert.equal(isDemoEmail(" Vlastnik@obrazy-p2p-demo.cz"), true);
  assert.equal(isDemoEmail("jan@obrazy-p2p-demo.cz"), false);
  assert.equal(isOperator(DEMO_EMAIL, undefined), true);
  assert.equal(isOperator(vlastnik.email, undefined), false);
  assert.equal(isOperator("Admin@firma.cz", "jan@firma.cz; admin@firma.cz"), true);
  assert.equal(isOperator("eva@firma.cz", ""), false);
});

test("fiktivní sousedé ze seedu nejsou demo účty", () => {
  for (const user of SEED_USERS) assert.equal(isDemoEmail(user.email), false);
});
