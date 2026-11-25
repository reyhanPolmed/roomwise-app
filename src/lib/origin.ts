/** Trust configured/project deployment domains, never an arbitrary Host header. */
export function allowedOrigins(
  env: Record<string, string | undefined> = process.env,
) {
  const values = [env.APP_ORIGIN];
  if (env.VERCEL === "1")
    values.push(
      ...[
        env.VERCEL_URL,
        env.VERCEL_BRANCH_URL,
        env.VERCEL_ENV === "production"
          ? env.VERCEL_PROJECT_PRODUCTION_URL
          : undefined,
      ]
        .filter(Boolean)
        .map((host) => "https://" + host),
    );
  const result = new Set<string>();
  for (const value of values)
    if (value) {
      try {
        const url = new URL(value);
        if (
          ["https:", "http:"].includes(url.protocol) &&
          !url.username &&
          !url.password
        )
          result.add(url.origin);
      } catch {}
    }
  return result;
}
