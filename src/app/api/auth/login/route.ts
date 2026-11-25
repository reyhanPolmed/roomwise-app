import { NextResponse } from "next/server";
import { login } from "@/lib/auth";
import { body, failure, sameOrigin } from "@/lib/http";
import { AppError } from "@/lib/errors";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const data = await body(request);
    if (
      typeof data.email !== "string" ||
      data.email.length > 254 ||
      typeof data.password !== "string" ||
      data.password.length > 256
    )
      throw new AppError(400, "Isi email dan kata sandi yang valid.");
    await login(data.email, data.password);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}
