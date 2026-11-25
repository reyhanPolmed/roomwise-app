import { NextResponse } from "next/server";
import { getViewer } from "@/lib/auth";
import { getSnapshot } from "@/lib/rooms";
import { failure } from "@/lib/http";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    return NextResponse.json(await getSnapshot(await getViewer()));
  } catch (error) {
    return failure(error);
  }
}
