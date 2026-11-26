import test from "node:test";
import assert from "node:assert/strict";
import { canUseSession } from "../src/lib/session-access";
import type { Viewer } from "../src/lib/types";

test("dual-session access includes both operating sessions, never a closed session or guest", () => {
  const viewer: Viewer = {
    id: "test",
    name: "Test",
    email: "test@example.test",
    classId: "test",
    className: "Test",
    program: "Test",
    shift: "MORNING",
  };
  assert.equal(canUseSession(viewer, "MORNING"), true);
  assert.equal(canUseSession(viewer, "AFTERNOON"), false);
  const both = {
    ...viewer,
    allowedShifts: ["MORNING", "AFTERNOON"] as Viewer["allowedShifts"],
  };
  assert.equal(canUseSession(both, "MORNING"), true);
  assert.equal(canUseSession(both, "AFTERNOON"), true);
  assert.equal(canUseSession(both, null), false);
  assert.equal(canUseSession(null, "MORNING"), false);
});
