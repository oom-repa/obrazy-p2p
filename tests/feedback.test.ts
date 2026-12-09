import assert from "node:assert/strict";
import { test } from "node:test";
import { buildIssue, cleanRef, isQuestionKey, type FeedbackRecord } from "../lib/feedback.ts";

const base: FeedbackRecord = {
  kind: "bug",
  question: null,
  thumbsUp: null,
  subjectType: null,
  subjectId: null,
  message: "Nejde nahrát fotka",
  who: "Jana",
  ref: "jana",
  pageUrl: "https://example.test/pridat",
  appVersion: "abc123",
  userEmail: "demo@obrazy-p2p-demo.cz",
  userRole: "demo účet",
  userAgent: "Firefox",
  viewport: "390×844",
  lastError: "TypeError: x is undefined",
};

test("issue má štítek appky, typ v titulku a technické údaje v těle", () => {
  const issue = buildIssue(base);
  assert.deepEqual(issue.labels, ["obrazy-p2p"]);
  assert.equal(issue.title, "[obrazy-p2p] Chyba: Nejde nahrát fotka");
  assert.match(issue.body, /\| Stránka \| https:\/\/example.test\/pridat \|/);
  assert.match(issue.body, /\| Odkaz \?od= \| jana \|/);
  assert.match(issue.body, /TypeError: x is undefined/);
});

test("odpověď na otázku o jistotě: palec v titulku, otázka a žádost v těle", () => {
  const issue = buildIssue({
    ...base,
    kind: "question",
    question: "safety_request",
    thumbsUp: false,
    subjectType: "request",
    subjectId: "00000000-0000-0000-0000-000000000001",
    message: "Protokol s fotkami při předání",
    lastError: "",
  });
  assert.equal(issue.title, "[obrazy-p2p] Odpověď na otázku: 👎 Protokol s fotkami při předání");
  assert.match(issue.body, /kauce, pojištění, protokol/);
  assert.match(issue.body, /žádost 00000000-0000-0000-0000-000000000001/);
  assert.doesNotMatch(issue.body, /Poslední chyba/);
});

test("?od= jen krátké jméno bez divných znaků", () => {
  assert.equal(cleanRef(" Jana Nováková "), "Jana Nováková");
  assert.equal(cleanRef("<script>x</script>"), "scriptxscript");
  assert.equal(cleanRef(null), "");
  assert.equal(isQuestionKey("safety_artwork"), true);
  assert.equal(isQuestionKey("toString"), false);
});
