import test from "node:test";
import assert from "node:assert/strict";
import { operationalNow, sessionAt } from "../src/lib/time";

test("local demo clock applies to development only", () => {
  const real = new Date("2026-11-25T22:00:00+07:00");
  const override = "2026-11-25T07:05:00+07:00";
  const demo = operationalNow(real, override, "development");
  assert.equal(sessionAt(demo).shift, "MORNING");
  assert.equal(sessionAt(demo).deadlinePassed, false);
  assert.equal(operationalNow(real, override, "production"), real);
  assert.equal(operationalNow(real, override, "test"), real);
  assert.equal(operationalNow(real, "", "development"), real);
  assert.throws(() => operationalNow(real, "invalid", "development"));
});
test("WIB session boundaries and deadline are exact", () => {
  const at = (time: string, date = "2026-11-23") =>
    sessionAt(new Date(date + "T" + time + ":00+07:00"), "1,2,3,4,5");
  assert.equal(at("06:59").shift, null);
  assert.equal(at("07:00").shift, "MORNING");
  assert.equal(at("07:09").deadlinePassed, false);
  assert.equal(at("07:10").deadlinePassed, true);
  assert.equal(at("11:59").shift, "MORNING");
  assert.equal(at("12:00").shift, null);
  assert.equal(at("12:59").shift, null);
  assert.equal(at("13:00").shift, "AFTERNOON");
  assert.equal(at("13:10").deadlinePassed, true);
  assert.equal(at("18:00").shift, null);
  assert.equal(at("08:00", "2026-11-22").activeDay, false);
  assert.equal(at("08:00", "2026-11-22").shift, null);
  assert.equal(sessionAt(new Date("2026-11-22T17:00:00Z")).date, "2026-11-23");
  assert.equal(at("07:09").nextChange, "2026-11-23T00:10:00.000Z");
});
