import { NextResponse } from "next/server";
import { getViewer } from "@/lib/auth";
import { mutate, type Action } from "@/lib/rooms";
import { body, failure, sameOrigin } from "@/lib/http";
import { AppError } from "@/lib/errors";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const viewer = await getViewer();
    const data = await body(request);
    let action: Action;
    if (
      data.type === "confirm" &&
      (data.decision === "YES" || data.decision === "NO")
    )
      action = { type: "confirm", decision: data.decision };
    else if (
      data.type === "borrow" &&
      typeof data.roomId === "string" &&
      data.roomId.length <= 64
    )
      action = { type: "borrow", roomId: data.roomId };
    else if (data.type === "release") action = { type: "release" };
    else throw new AppError(400, "Tindakan tidak valid.");
    return NextResponse.json({ message: await mutate(viewer, action) });
  } catch (error) {
    return failure(error);
  }
}
