import { NextResponse } from "next/server";
import { AppError } from "./errors";
import { allowedOrigins } from "./origin";
export function sameOrigin(request: Request) {
  const origins = allowedOrigins();
  if (!origins.size) throw new AppError(503, "APP_ORIGIN belum dikonfigurasi.");
  if (!origins.has(request.headers.get("origin") ?? ""))
    throw new AppError(403, "Asal permintaan tidak diizinkan.");
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    throw new AppError(415, "Gunakan permintaan JSON.");
}
export async function body(request: Request): Promise<Record<string, unknown>> {
  const text = await request.text();
  if (text.length > 8192) throw new AppError(413, "Permintaan terlalu besar.");
  try {
    const value = JSON.parse(text);
    if (!value || typeof value !== "object" || Array.isArray(value))
      throw new Error();
    return value;
  } catch {
    throw new AppError(400, "Permintaan tidak valid.");
  }
}
export function failure(error: unknown) {
  if (error instanceof AppError)
    return NextResponse.json(
      { error: error.message },
      { status: error.status },
    );
  console.error(
    "Request failed:",
    error instanceof Error ? error.message : "Unknown failure",
  );
  return NextResponse.json(
    { error: "Layanan belum dapat dihubungi. Silakan coba kembali." },
    { status: 503 },
  );
}
