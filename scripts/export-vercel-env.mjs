import fs from "node:fs/promises";
import nextEnv from "@next/env";
nextEnv.loadEnvConfig(process.cwd());
const keys = [
  "DATABASE_URL",
  "ACTIVE_DAYS",
  "VAPID_PUBLIC_KEY",
  "VAPID_PRIVATE_KEY",
  "VAPID_SUBJECT",
  "CRON_SECRET",
];
if (!process.env.DATABASE_URL)
  throw new Error("DATABASE_URL is not configured");
await fs.mkdir(".scratch", { recursive: true });
await fs.writeFile(
  ".scratch/vercel-production.env",
  keys
    .filter((key) => process.env[key])
    .map((key) => key + "=" + JSON.stringify(process.env[key]))
    .join("\n") + "\n",
  { mode: 0o600 },
);
console.log(
  "Private environment export created: .scratch/vercel-production.env. Import it in Vercel Environment Variables. Never commit or share this file.",
);
