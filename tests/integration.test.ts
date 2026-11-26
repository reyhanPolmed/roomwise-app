import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import nextEnv from "@next/env";
const { loadEnvConfig } = nextEnv;
import type { Viewer } from "../src/lib/types";
loadEnvConfig(process.cwd());
if (
  !process.env.TEST_DATABASE_URL ||
  !new URL(process.env.TEST_DATABASE_URL).pathname.endsWith("/roomwise_test")
)
  throw new Error(
    "TEST_DATABASE_URL must target dedicated roomwise_test database.",
  );
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
Object.defineProperty(process.env, "NODE_ENV", {
  value: "test",
  writable: true,
  configurable: true,
  enumerable: true,
});
const { pool } = await import("../src/lib/db");
const { mutate, snapshot } = await import("../src/lib/rooms");
const { sendSessionPush } = await import("../src/lib/push");
const a: Viewer = {
  id: "a",
  classId: "a",
  name: "A",
  email: "a@example.test",
  className: "A",
  program: "Prodi A",
  shift: "MORNING",
};
const b: Viewer = { ...a, id: "b", classId: "b", className: "B" };
const at = (t: string, date = "2026-11-23") =>
  new Date(date + "T" + t + ":00+07:00");
before(async () => {
  await pool.query(await readFile("db/001-init.sql", "utf8"));
  await pool.query(await readFile("db/002-active-rooms.sql", "utf8"));
  await pool.query(await readFile("db/003-class-session-access.sql", "utf8"));
});
beforeEach(async () => {
  await pool.query(
    "TRUNCATE push_deliveries,push_subscriptions,sessions,auth_attempts,room_bookings,daily_confirmations,room_allocations,users,rooms,classes CASCADE",
  );
  for (const id of ["a", "b", "c"]) {
    await pool.query(
      "INSERT INTO classes(id,name,program,shift) VALUES($1,$1,'Prodi A','MORNING')",
      [id],
    );
    await pool.query(
      "INSERT INTO users(id,email,name,password_hash,role,class_id) VALUES($1,$1||'@example.test',$1,'unused',$2,$1)",
      [id, id === "c" ? "STUDENT" : "COMTING"],
    );
  }
  for (const id of ["r1", "r2", "r3", "r4"])
    await pool.query(
      "INSERT INTO rooms(id,code,floor,program) VALUES($1,$1,1,'Prodi C')",
      [id],
    );
  await pool.query(
    "INSERT INTO room_allocations(id,room_id,class_id,shift) VALUES('aa','r1','a','MORNING'),('ab','r2','b','MORNING')",
  );
});
after(async () => {
  await pool.end();
});
test("campus seed preserves history and is idempotent for the 19 supplied rooms", async () => {
  const { seed } = await import("../scripts/seed");
  const { campusFloors } = await import("../src/lib/campus");
  await pool.query(
    "INSERT INTO rooms(id,code,floor,program) VALUES('A1','A101',3,'Prodi A')",
  );
  const client = await pool.connect();
  try {
    await seed(client);
    await seed(client);
  } finally {
    client.release();
  }
  const actual = await pool.query(
    "SELECT code,floor,program FROM rooms WHERE active AND code=ANY($1)",
    [campusFloors.flatMap((floor) => [...floor.rooms])],
  );
  assert.equal(actual.rows.length, 19);
  for (const floor of campusFloors)
    assert.equal(
      actual.rows.filter(
        (row) => row.floor === floor.floor && row.program === floor.program,
      ).length,
      floor.rooms.length,
    );
  assert.equal(
    (await pool.query("SELECT active FROM rooms WHERE id='A1'")).rows[0].active,
    false,
  );
  assert.equal(
    (
      await pool.query(
        "SELECT count(*) FROM users WHERE email LIKE '%@example.test' AND id IN ('A-1A','A-1B','B-1A','B-1B','C-1A','C-1B')",
      )
    ).rows[0].count,
    "6",
  );
  const state = await snapshot(pool, a, at("07:05"));
  assert.ok(!state.rooms.some((room) => room.code === "A101"));
});
const state = (viewer = a, time = at("07:05")) => snapshot(pool, viewer, time);
test("public snapshot is read-only and excludes user and private class identifiers", async () => {
  const data = await snapshot(pool, null, at("07:05"));
  assert.equal(data.viewer, null);
  assert.equal(data.canAct, false);
  assert.equal(data.allocation, null);
  assert.equal(data.activeRoom, null);
  assert.equal(data.pushKey, null);
  assert.ok(
    data.rooms.every(
      (room) => room.classId === null && room.allocationId === null,
    ),
  );
  assert.equal(data.rooms.find((room) => room.id === "r1")?.status, "PENDING");
  assert.ok(!JSON.stringify(data).includes(a.email));
});
test("AC02-06: pending, YES, NO and exact timeout", async () => {
  assert.equal(
    (await state()).rooms.find((r) => r.id === "r1")?.status,
    "PENDING",
  );
  await mutate(a, { type: "confirm", decision: "YES" }, at("07:09"));
  assert.equal((await state()).activeRoom?.id, "r1");
  await mutate(b, { type: "confirm", decision: "NO" }, at("07:09"));
  assert.equal(
    (await state()).rooms.find((r) => r.id === "r2")?.status,
    "AVAILABLE",
  );
  await assert.rejects(
    mutate(b, { type: "confirm", decision: "YES" }, at("07:09")),
  );
});
test("AC05-06: timeout at deadline; cannot confirm but can borrow", async () => {
  const s = await state(a, at("07:10"));
  assert.equal(s.rooms.find((r) => r.id === "r1")?.status, "AVAILABLE");
  assert.match(
    s.rooms.find((r) => r.id === "r1")!.reason,
    /Belum terverifikasi/,
  );
  await assert.rejects(
    mutate(a, { type: "confirm", decision: "YES" }, at("07:10")),
  );
  await mutate(a, { type: "borrow", roomId: "r1" }, at("07:10"));
  assert.equal((await state(a, at("07:10"))).activeRoom?.source, "booking");
});
test("AC07: moving releases confirmed and unanswered origin atomically", async () => {
  await mutate(a, { type: "confirm", decision: "YES" }, at("07:05"));
  await mutate(a, { type: "borrow", roomId: "r3" }, at("07:06"));
  const s = await state();
  assert.equal(s.activeRoom?.id, "r3");
  assert.equal(s.rooms.find((r) => r.id === "r1")?.status, "AVAILABLE");
  assert.equal(s.allocation?.decision, "RELEASED");
  await mutate(b, { type: "borrow", roomId: "r4" }, at("07:06"));
  assert.equal((await state(b)).allocation?.decision, "RELEASED");
  await assert.rejects(
    mutate(b, { type: "confirm", decision: "YES" }, at("07:07")),
  );
});
test("AC08: two independent transactions compete for one room; one wins", async () => {
  const result = await Promise.allSettled([
    mutate(a, { type: "borrow", roomId: "r3" }, at("07:05")),
    mutate(b, { type: "borrow", roomId: "r3" }, at("07:05")),
  ]);
  assert.equal(result.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(
    Number(
      (
        await pool.query(
          "SELECT count(*) FROM room_bookings WHERE room_id='r3' AND released_at IS NULL",
        )
      ).rows[0].count,
    ),
    1,
  );
});
test("AC09: same class competing targets never has two active rooms", async () => {
  await Promise.all([
    mutate(a, { type: "borrow", roomId: "r3" }, at("07:05")),
    mutate(a, { type: "borrow", roomId: "r4" }, at("07:05")),
  ]);
  assert.equal(
    Number(
      (
        await pool.query(
          "SELECT count(*) FROM room_bookings WHERE class_id='a' AND released_at IS NULL",
        )
      ).rows[0].count,
    ),
    1,
  );
  const s = await state();
  assert.equal(
    s.rooms.filter((r) => r.classId === "a" && r.status === "OCCUPIED").length,
    1,
  );
});
test("AC09: confirmation versus borrowing shares the same lock", async () => {
  await Promise.allSettled([
    mutate(a, { type: "confirm", decision: "YES" }, at("07:05")),
    mutate(a, { type: "borrow", roomId: "r3" }, at("07:05")),
  ]);
  assert.equal(
    (await state()).rooms.filter(
      (r) => r.classId === "a" && r.status === "OCCUPIED",
    ).length,
    1,
  );
  const other = await Promise.allSettled([
    mutate(b, { type: "confirm", decision: "YES" }, at("07:05")),
    mutate(a, { type: "borrow", roomId: "r2" }, at("07:05")),
  ]);
  assert.equal(other[0].status, "fulfilled");
  assert.equal(other[1].status, "rejected");
  assert.equal((await state(b)).activeRoom?.id, "r2");
});
test("AC10: occupied destination keeps origin unchanged", async () => {
  await mutate(a, { type: "confirm", decision: "YES" }, at("07:05"));
  await mutate(b, { type: "confirm", decision: "YES" }, at("07:05"));
  await assert.rejects(
    mutate(a, { type: "borrow", roomId: "r2" }, at("07:06")),
  );
  assert.equal((await state()).activeRoom?.id, "r1");
  assert.equal((await state()).allocation?.decision, "YES");
});
test("AC10: failure after origin release rolls the entire transaction back", async () => {
  await mutate(a, { type: "confirm", decision: "YES" }, at("07:05"));
  await pool.query(
    `CREATE OR REPLACE FUNCTION test_reject_booking() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'injected booking failure'; END; $$; CREATE TRIGGER test_booking_failure BEFORE INSERT ON room_bookings FOR EACH ROW EXECUTE FUNCTION test_reject_booking();`,
  );
  try {
    await assert.rejects(
      mutate(a, { type: "borrow", roomId: "r3" }, at("07:06")),
    );
    assert.equal((await state()).activeRoom?.id, "r1");
    assert.equal((await state()).allocation?.decision, "YES");
  } finally {
    await pool.query(
      "DROP TRIGGER test_booking_failure ON room_bookings; DROP FUNCTION test_reject_booking()",
    );
  }
});
test("AC11: release is idempotent and never restores origin", async () => {
  await mutate(a, { type: "borrow", roomId: "r3" }, at("07:05"));
  await mutate(a, { type: "borrow", roomId: "r3" }, at("07:06"));
  assert.equal(
    Number(
      (await pool.query("SELECT count(*) FROM room_bookings")).rows[0].count,
    ),
    1,
  );
  await mutate(a, { type: "release" }, at("07:07"));
  await mutate(a, { type: "release" }, at("07:07"));
  assert.equal((await state()).activeRoom, null);
  assert.equal((await state()).allocation?.decision, "RELEASED");
  await assert.rejects(
    mutate(a, { type: "confirm", decision: "YES" }, at("07:08")),
  );
});
test("dual-session class can borrow in both sessions without carrying morning use into afternoon", async () => {
  await pool.query("UPDATE classes SET both_shifts=true WHERE id='a'");
  const both: Viewer = { ...a, allowedShifts: ["MORNING", "AFTERNOON"] };
  await mutate(a, { type: "borrow", roomId: "r3" }, at("07:15"));
  assert.equal((await snapshot(pool, both, at("07:16"))).activeRoom?.id, "r3");
  const afternoon = await snapshot(pool, both, at("13:15"));
  assert.equal(afternoon.canAct, true);
  assert.equal(afternoon.activeRoom, null);
  await Promise.all([
    mutate(a, { type: "borrow", roomId: "r3" }, at("13:15")),
    mutate(a, { type: "borrow", roomId: "r4" }, at("13:15")),
  ]);
  const active = await snapshot(pool, both, at("13:16"));
  assert.equal(
    active.rooms.filter(
      (room) => room.classId === "a" && room.status === "OCCUPIED",
    ).length,
    1,
  );
  await mutate(a, { type: "release" }, at("13:17"));
  assert.equal((await snapshot(pool, both, at("13:18"))).activeRoom, null);
  await assert.rejects(
    mutate(a, { type: "borrow", roomId: "r4" }, at("12:30")),
  );
  await assert.rejects(
    mutate(a, { type: "borrow", roomId: "r4" }, at("18:00")),
  );
  await assert.rejects(
    mutate(
      { ...b, allowedShifts: ["MORNING", "AFTERNOON"] },
      { type: "borrow", roomId: "r4" },
      at("13:18"),
    ),
  );
});

test("dual-session class confirms only the current session allocation", async () => {
  await pool.query("UPDATE classes SET both_shifts=true WHERE id='a'");
  await pool.query(
    "INSERT INTO room_allocations(id,room_id,class_id,shift) VALUES('a-afternoon','r4','a','AFTERNOON')",
  );
  await mutate(a, { type: "confirm", decision: "YES" }, at("13:05"));
  const data = await snapshot(
    pool,
    { ...a, allowedShifts: ["MORNING", "AFTERNOON"] },
    at("13:06"),
  );
  assert.equal(data.allocation?.id, "a-afternoon");
  assert.equal(data.activeRoom?.id, "r4");
  assert.equal(
    (
      await pool.query(
        "SELECT count(*) FROM daily_confirmations WHERE allocation_id='aa'",
      )
    ).rows[0].count,
    "0",
  );
});

test("AC12: end, break, wrong shift, next date and inactive days", async () => {
  await mutate(a, { type: "borrow", roomId: "r3" }, at("07:11"));
  assert.equal((await state(a, at("12:00"))).activeRoom, null);
  await assert.rejects(mutate(a, { type: "release" }, at("12:00")));
  await assert.rejects(
    mutate(a, { type: "borrow", roomId: "r4" }, at("13:01")),
  );
  assert.equal(
    (await state(a, at("07:05", "2026-11-24"))).rooms.find((r) => r.id === "r1")
      ?.status,
    "PENDING",
  );
  await assert.rejects(
    mutate(a, { type: "borrow", roomId: "r4" }, at("08:00", "2026-11-22")),
  );
});
test("AC13: forged class and STUDENT are rejected server-side", async () => {
  await assert.rejects(
    mutate({ ...a, classId: "b" }, { type: "release" }, at("07:05")),
  );
  await assert.rejects(
    mutate(
      { ...a, id: "c", classId: "c" },
      { type: "borrow", roomId: "r3" },
      at("07:05"),
    ),
  );
});
test("push scheduler claims one delivery even with parallel invocations", async () => {
  const { generateVAPIDKeys } = await import("../src/lib/web-push");
  const keys = generateVAPIDKeys();
  process.env.VAPID_PUBLIC_KEY = keys.publicKey;
  process.env.VAPID_PRIVATE_KEY = keys.privateKey;
  process.env.VAPID_SUBJECT = "mailto:test@example.test";
  await pool.query(
    "INSERT INTO push_subscriptions(endpoint,user_id,p256dh,auth) VALUES('https://fcm.googleapis.com/test','a','test','test')",
  );
  const original = globalThis.fetch;
  let sends = 0;
  globalThis.fetch = (async () => {
    sends++;
    return new Response(null, { status: 201 });
  }) as typeof fetch;
  try {
    await Promise.all([
      sendSessionPush(at("07:00")),
      sendSessionPush(at("07:00")),
    ]);
    assert.equal(sends, 1);
    assert.equal((await sendSessionPush(at("07:01"))).claimed, 0);
  } finally {
    globalThis.fetch = original;
  }
});
