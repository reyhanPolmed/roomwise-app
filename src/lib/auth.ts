import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { pool } from "./db";
import { AppError } from "./errors";
import { tokenHash, verifyPassword } from "./password";
import type { Viewer } from "./types";
export const cookieName =
  process.env.NODE_ENV === "production" ? "__Host-roomwise" : "roomwise";
export async function getViewer(): Promise<Viewer> {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token) throw new AppError(401, "Silakan masuk kembali.");
  const { rows } = await pool.query(
    `SELECT u.id,u.name,u.email,u.class_id AS "classId",c.name AS "className",c.program,c.shift,CASE WHEN c.both_shifts THEN ARRAY['MORNING','AFTERNOON']::text[] ELSE ARRAY[c.shift] END AS "allowedShifts" FROM sessions s JOIN users u ON u.id=s.user_id JOIN classes c ON c.id=u.class_id WHERE s.token_hash=$1 AND s.expires_at>now() AND u.active AND u.role='COMTING'`,
    [tokenHash(token)],
  );
  if (!rows[0])
    throw new AppError(401, "Sesi Anda berakhir. Silakan masuk kembali.");
  return rows[0];
}
export async function getOptionalViewer(): Promise<Viewer | null> {
  try {
    return await getViewer();
  } catch (error) {
    if (error instanceof AppError && error.status === 401) return null;
    throw error;
  }
}
export async function login(email: string, password: string) {
  const normalized = email.trim().toLowerCase();
  const { rows: attempts } = await pool.query(
    `INSERT INTO auth_attempts(email) VALUES($1) ON CONFLICT(email) DO UPDATE SET attempts=CASE WHEN auth_attempts.window_start < now()-interval '15 minutes' THEN 1 ELSE auth_attempts.attempts+1 END, window_start=CASE WHEN auth_attempts.window_start < now()-interval '15 minutes' THEN now() ELSE auth_attempts.window_start END RETURNING attempts`,
    [normalized],
  );
  if (attempts[0].attempts > 10)
    throw new AppError(
      429,
      "Terlalu banyak percobaan. Coba lagi dalam 15 menit.",
    );
  const { rows } = await pool.query(
    "SELECT id,password_hash,role,active FROM users WHERE email=$1",
    [normalized],
  );
  const u = rows[0];
  // Equal work for unknown identities; no account-existence disclosure.
  const valid = await verifyPassword(
    password,
    u?.password_hash ?? "00000000000000000000000000000000:" + "00".repeat(64),
  );
  if (!u || !valid || !u.active || u.role !== "COMTING")
    throw new AppError(401, "Email atau kata sandi tidak sesuai.");
  const token = randomBytes(32).toString("hex");
  await pool.query(
    "INSERT INTO sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval '7 days')",
    [tokenHash(token), u.id],
  );
  await pool.query("DELETE FROM auth_attempts WHERE email=$1", [normalized]);
  (await cookies()).set(cookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 86400,
  });
}
export async function logout() {
  const jar = await cookies();
  const token = jar.get(cookieName)?.value;
  if (token)
    await pool.query("DELETE FROM sessions WHERE token_hash=$1", [
      tokenHash(token),
    ]);
  jar.delete(cookieName);
}
