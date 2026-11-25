import { NextResponse } from "next/server";
import { logout } from "@/lib/auth";
import { failure, sameOrigin } from "@/lib/http";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    await logout();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}
