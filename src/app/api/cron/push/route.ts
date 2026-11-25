import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { pool } from "@/lib/db";
import { sendSessionPush } from "@/lib/push";
import { failure } from "@/lib/http";
import { AppError } from "@/lib/errors";
export async function POST(request: Request) {
  try {
    const expected = process.env.CRON_SECRET;
    const received = request.headers.get("authorization") ?? "";
    if (
      !expected ||
      expected.length < 32 ||
      received.length !== ("Bearer " + expected).length ||
      !timingSafeEqual(Buffer.from(received), Buffer.from("Bearer " + expected))
    )
      throw new AppError(401, "Tidak diizinkan.");
    const { rows } = await pool.query("SELECT clock_timestamp() AS now");
    return NextResponse.json(await sendSessionPush(rows[0].now));
  } catch (error) {
    return failure(error);
  }
}
export const GET = POST;
