import assert from "node:assert/strict";
import { test } from "node:test";
import { isEndingSoon, loanDueDate, nextLoanStatus, parseFilters } from "../lib/artworks.ts";

test("zápůjčka prochází stavy domluveno → předáno → vráceno", () => {
  assert.equal(nextLoanStatus("agreed"), "handed_over");
  assert.equal(nextLoanStatus("handed_over"), "returned");
  assert.equal(nextLoanStatus("returned"), null);
});

test("konec zápůjčky se počítá od předání, jinak od domluvy", () => {
  assert.equal(loanDueDate({ agreedAt: "2026-01-10", handedOverAt: null, durationMonths: 3 }), "2026-04-10");
  assert.equal(loanDueDate({ agreedAt: "2026-01-10", handedOverAt: "2026-02-01", durationMonths: 6 }), "2026-08-01");
});

test("badge „blíží se konec“ jen u běžící zápůjčky do 14 dní", () => {
  const loan = { status: "handed_over" as const, agreedAt: "2026-06-01", handedOverAt: "2026-06-10", durationMonths: 6 };
  assert.equal(isEndingSoon(loan, "2026-11-20"), false);
  assert.equal(isEndingSoon(loan, "2026-11-30"), true);
  assert.equal(isEndingSoon({ ...loan, status: "returned" }, "2026-12-09"), false);
});

test("filtry z URL: neplatné hodnoty se ignorují", () => {
  const f = parseFilters({ city: " Brno ", technique: "olej", value: "5-20", wMin: "30", hMax: "abc", volne: "1" });
  assert.deepEqual(f, {
    city: "Brno",
    technique: "olej",
    valueBand: "5-20",
    widthMin: 30,
    widthMax: undefined,
    heightMin: undefined,
    heightMax: undefined,
    onlyAvailable: true,
  });
  assert.equal(parseFilters({ technique: "freska" }).technique, undefined);
});
