import { NextResponse } from "next/server";
import { getViewer } from "@/lib/auth";
import { pool } from "@/lib/db";
import { body, failure, sameOrigin } from "@/lib/http";
import { AppError } from "@/lib/errors";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const viewer = await getViewer();
    const data = await body(request);
    if (!process.env.VAPID_PUBLIC_KEY)
      throw new AppError(503, "Notifikasi belum dikonfigurasi.");
    const endpoint = typeof data.endpoint === "string" ? data.endpoint : "";
    const keys = data.keys as { p256dh?: string; auth?: string } | undefined;
    let url: URL;
    try {
      url = new URL(endpoint);
    } catch {
      throw new AppError(400, "Subscription tidak valid.");
    }
    const allowed = [
      "fcm.googleapis.com",
      "updates.push.services.mozilla.com",
      "web.push.apple.com",
    ];
    if (
      url.protocol !== "https:" ||
      url.port ||
      !(
        allowed.includes(url.hostname) ||
        url.hostname.endsWith(".notify.windows.com")
      ) ||
      !keys ||
      typeof keys.p256dh !== "string" ||
      typeof keys.auth !== "string" ||
      !/^[A-Za-z0-9_-]{80,100}$/.test(keys.p256dh) ||
      !/^[A-Za-z0-9_-]{20,30}$/.test(keys.auth)
    )
      throw new AppError(400, "Subscription tidak didukung.");
    await pool.query(
      `INSERT INTO push_subscriptions(endpoint,user_id,p256dh,auth) VALUES($1,$2,$3,$4) ON CONFLICT(endpoint) DO UPDATE SET user_id=EXCLUDED.user_id,p256dh=EXCLUDED.p256dh,auth=EXCLUDED.auth,updated_at=now()`,
      [endpoint, viewer.id, keys.p256dh, keys.auth],
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}
