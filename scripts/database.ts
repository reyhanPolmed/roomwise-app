import nextEnv from "@next/env";
import pg from "pg";
nextEnv.loadEnvConfig(process.cwd());
export function databaseUrl() {
  const source =
    process.env.DATABASE_URL_UNPOOLED ||
    process.env.DIRECT_DATABASE_URL ||
    process.env.DATABASE_URL;
  if (!source) throw new Error("DATABASE_URL is not configured.");
  const url = new URL(source);
  if (url.hostname.endsWith(".neon.tech")) {
    url.hostname = url.hostname.replace("-pooler.", ".");
    if (
      ["require", "verify-ca", "prefer"].includes(
        url.searchParams.get("sslmode") ?? "",
      )
    )
      url.searchParams.set("sslmode", "verify-full");
  }
  return url.toString();
}
export function scriptPool() {
  return new pg.Pool({
    connectionString: databaseUrl(),
    max: 2,
    connectionTimeoutMillis: 15000,
    idleTimeoutMillis: 5000,
  });
}
export function reportDatabaseFailure(error: unknown) {
  const code = (error as { code?: string })?.code;
  console.error(
    "Database operation failed" +
      (code ? " (" + code + ")" : "") +
      ". Credentials were not printed. Check connectivity, DATABASE_URL and permissions.",
  );
}
