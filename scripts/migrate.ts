import { readFile } from "node:fs/promises";
import type pg from "pg";
import { scriptPool, reportDatabaseFailure } from "./database";
export async function migrate(client: pg.PoolClient) {
  await client.query("BEGIN");
  try {
    await client.query("SELECT pg_advisory_xact_lock(881001)");
    await client.query(await readFile("db/001-init.sql", "utf8"));
    for (const [version, path] of [
      ["001", null],
      ["002", "db/002-active-rooms.sql"],
      ["003", "db/003-class-session-access.sql"],
    ] as const) {
      const exists = await client.query(
        "SELECT 1 FROM schema_migrations WHERE version=$1",
        [version],
      );
      if (!exists.rowCount) {
        if (path) await client.query(await readFile(path, "utf8"));
        await client.query(
          "INSERT INTO schema_migrations(version) VALUES($1)",
          [version],
        );
      }
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}
if (process.argv[1]?.replaceAll("\\", "/").endsWith("/migrate.ts")) {
  const pool = scriptPool();
  try {
    const client = await pool.connect();
    try {
      await migrate(client);
      console.log("Migrations 001–003 applied.");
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
