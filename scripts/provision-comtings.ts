import { randomUUID } from "node:crypto";
import { scriptPool, reportDatabaseFailure } from "./database";
import { hashPassword, verifyPassword } from "../src/lib/password";
type Account = {
  email: string;
  password: string;
  className: string;
  program: string;
  shift?: "MORNING" | "AFTERNOON";
};
let input = "";
for await (const chunk of process.stdin) {
  input += chunk;
  if (input.length > 32768) throw new Error("Account input too large.");
}
let accounts: Account[];
try {
  accounts = JSON.parse(input);
} catch {
  throw new Error("Invalid account JSON. Input was not logged.");
}
if (!Array.isArray(accounts) || !accounts.length || accounts.length > 100)
  throw new Error("Provide an account array on stdin.");
for (const a of accounts)
  if (
    typeof a.email !== "string" ||
    !/^\S+@\S+\.\S+$/.test(a.email) ||
    typeof a.password !== "string" ||
    a.password.length < 8 ||
    a.password.length > 256 ||
    !a.className ||
    !a.program ||
    (a.shift && !["MORNING", "AFTERNOON"].includes(a.shift))
  )
    throw new Error("Invalid account input.");
const pool = scriptPool();
try {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(881002)");
    const result = [];
    for (const a of accounts) {
      const email = a.email.trim().toLowerCase();
      const classId = a.className.trim().toUpperCase();
      const current = await client.query(
        "SELECT id FROM classes WHERE name=$1",
        [classId],
      );
      let id = current.rows[0]?.id;
      if (!id) {
        id = classId;
        await client.query(
          "INSERT INTO classes(id,name,program,shift) VALUES($1,$1,$2,$3)",
          [id, a.program, a.shift ?? "MORNING"],
        );
      } else if (a.shift)
        await client.query("UPDATE classes SET shift=$1 WHERE id=$2", [
          a.shift,
          id,
        ]);
      const hash = await hashPassword(a.password);
      const { rows } = await client.query(
        `INSERT INTO users(id,email,name,password_hash,role,class_id,active) VALUES($1,$2,$3,$4,'COMTING',$5,true) ON CONFLICT(email) DO UPDATE SET name=EXCLUDED.name,password_hash=EXCLUDED.password_hash,role='COMTING',class_id=EXCLUDED.class_id,active=true RETURNING id,password_hash`,
        [randomUUID(), email, "Komting " + classId, hash, id],
      );
      if (!(await verifyPassword(a.password, rows[0].password_hash)))
        throw new Error("Password verification failed.");
      await client.query("DELETE FROM sessions WHERE user_id=$1", [rows[0].id]);
      const { rows: classes } = await client.query(
        "SELECT shift FROM classes WHERE id=$1",
        [id],
      );
      result.push({
        email,
        className: classId,
        role: "COMTING",
        shift: classes[0].shift,
        passwordVerified: true,
      });
    }
    await client.query("COMMIT");
    console.log(JSON.stringify({ createdOrUpdated: result }, null, 2));
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
} catch (error) {
  reportDatabaseFailure(error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
