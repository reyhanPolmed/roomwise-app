import type pg from "pg";
import { scriptPool, reportDatabaseFailure } from "./database";
import { campusFloors } from "../src/lib/campus";
import { hashPassword } from "../src/lib/password";
export async function seed(client: pg.PoolClient) {
  const password = process.env.SEED_PASSWORD;
  if (!password || password.length < 12)
    throw new Error(
      "Set SEED_PASSWORD (minimum 12 characters) for demo accounts.",
    );
  const hash = await hashPassword(password);
  await client.query("BEGIN");
  try {
    await client.query("SELECT pg_advisory_xact_lock(881002)");
    for (const floor of campusFloors) {
      for (const code of floor.rooms)
        await client.query(
          `INSERT INTO rooms(id,code,floor,program,active) VALUES($1,$1,$2,$3,true) ON CONFLICT(code) DO UPDATE SET floor=EXCLUDED.floor,program=EXCLUDED.program,active=true`,
          [code, floor.floor, floor.program],
        );
      for (const [suffix, shift] of [
        ["1A", "MORNING"],
        ["1B", "AFTERNOON"],
      ] as const) {
        const id = floor.demoPrefix + "-" + suffix;
        await client.query(
          `INSERT INTO classes(id,name,program,shift) VALUES($1,$2,$3,$4) ON CONFLICT(id) DO UPDATE SET name=EXCLUDED.name,program=EXCLUDED.program,shift=EXCLUDED.shift`,
          [id, "Demo " + id, floor.program, shift],
        );
        await client.query(
          `INSERT INTO users(id,email,name,password_hash,role,class_id) VALUES($1,$2,$3,$4,'COMTING',$1) ON CONFLICT(id) DO NOTHING`,
          [id, id.toLowerCase() + "@example.test", "Komting Demo " + id, hash],
        );
        const room = await client.query("SELECT id FROM rooms WHERE code=$1", [
          floor.rooms[0],
        ]);
        await client.query(
          `INSERT INTO room_allocations(id,room_id,class_id,shift) VALUES($1,$2,$3,$4) ON CONFLICT(id) DO UPDATE SET room_id=EXCLUDED.room_id`,
          ["alloc-" + id, room.rows[0].id, id, shift],
        );
      }
    }
    for (const prefix of ["A", "B", "C"])
      for (let n = 1; n <= 4; n++)
        await client.query(
          "UPDATE rooms SET active=false WHERE id=$1 AND code=$2",
          [prefix + n, prefix + (100 + n)],
        );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}
if (process.argv[1]?.replaceAll("\\", "/").endsWith("/seed.ts")) {
  const pool = scriptPool();
  try {
    const client = await pool.connect();
    try {
      await seed(client);
      console.log(
        "Inventory seeded: 19 rooms; 6 clearly marked demo classes/accounts. Existing passwords unchanged.",
      );
    } finally {
      client.release();
    }
  } catch (error) {
    reportDatabaseFailure(error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}
