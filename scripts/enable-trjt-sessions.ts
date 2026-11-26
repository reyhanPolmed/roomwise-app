import { scriptPool, reportDatabaseFailure } from "./database";
import { migrate } from "./migrate";

const pool = scriptPool();
try {
  const client = await pool.connect();
  try {
    await migrate(client);
    await client.query("BEGIN");
    try {
      await client.query("SELECT pg_advisory_xact_lock(881002)");
      const { rows } = await client.query(`UPDATE classes c SET both_shifts=true
        WHERE EXISTS (SELECT 1 FROM users u WHERE u.class_id=c.id AND u.active AND u.role='COMTING'
          AND ((u.email='trjt23a@polmed.ac.id' AND c.name='TRJT23A') OR (u.email='trjt23c@polmed.ac.id' AND c.name='TRJT23C')))
        RETURNING c.name,c.both_shifts`);
      if (rows.length !== 2)
        throw new Error(
          "Both expected TRJT classes must exist; no account changes committed.",
        );
      await client.query("COMMIT");
      console.log(
        JSON.stringify(
          {
            verified: true,
            classes: rows,
            allowedSessions: ["MORNING", "AFTERNOON"],
            passwordsChanged: false,
          },
          null,
          2,
        ),
      );
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  } finally {
    client.release();
  }
} catch (error) {
  reportDatabaseFailure(error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
