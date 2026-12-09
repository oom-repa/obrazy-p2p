import assert from "node:assert/strict";
import { test } from "node:test";
// Better Auth (Neon Auth) ověřuje hesla tímto kódem; náš hash musí být kompatibilní oběma směry.
import * as betterAuth from "@better-auth/utils/password";
import { hashPassword, verifyPassword } from "../lib/demo-provision.mjs";

test("hash demo hesla ověří Better Auth a naopak", async () => {
  const ours = await hashPassword("tajne-demo-heslo");
  assert.match(ours, /^[0-9a-f]{32}:[0-9a-f]{128}$/);
  assert.equal(await betterAuth.verifyPassword(ours, "tajne-demo-heslo"), true);
  assert.equal(await betterAuth.verifyPassword(ours, "jine"), false);

  const theirs = await betterAuth.hashPassword("tajne-demo-heslo");
  assert.equal(await verifyPassword(theirs, "tajne-demo-heslo"), true);
  assert.equal(await verifyPassword(theirs, "jine"), false);
});

test("neplatný hash se bere jako nesouhlasící heslo", async () => {
  assert.equal(await verifyPassword(null, "x"), false);
  assert.equal(await verifyPassword("bez-dvojtecky", "x"), false);
});
