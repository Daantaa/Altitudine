import test from "node:test";
import assert from "node:assert/strict";
import {
  profile,
  local,
  period,
  money,
  date,
  estimate,
} from "../src/lib/domain.ts";
test("MD, E.164, adult", () => {
  for (const phone of ["069 123 456", "+373 69 123456", "00373 69123456"])
    assert.equal(profile.shape.phone.parse(phone), "+37369123456");
  for (const phone of ["+373", "+401234567", "bad"])
    assert.equal(profile.shape.phone.safeParse(phone).success, false);
  assert.equal(profile.shape.birth_date.safeParse("2020-01-01").success, false);
  assert.equal(profile.shape.birth_date.safeParse("1990-01-01").success, true);
});
test("Chisinau DST, invalid intervals and exact prices", () => {
  assert.equal(date("2026-01-01T12:00Z"), "01.01.2026 14:00");
  assert.equal(date("2026-07-01T12:00Z"), "01.07.2026 15:00");
  for (const day of ["2026-03-29", "2026-10-25"]) {
    const transition = ["02", "03"].map((h) => day + "T" + h + ":30");
    assert.equal(transition.filter((v) => !local(v)).length, 1);
    assert.equal(
      period(day + "T01:30", day + "T04:30", 0).seconds,
      day.includes("-03-") ? 7200 : 14400,
    );
  }
  assert.equal(period("2026-01-01T15:00", "2026-01-01T14:00", 0), undefined);
  assert.equal(money("1500.00"), "1 500 MDL");
  assert.equal(estimate(100.01, 1800), "50,01 MDL");
});
