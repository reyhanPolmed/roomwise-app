// Run in a persistent, trusted Node.js process, or call the endpoint from a cron every minute.
import nextEnv from "@next/env";
const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());
let last = "";
async function tick() {
  const key = process.env.CRON_SECRET,
    origin = process.env.APP_ORIGIN;
  if (!key || key.length < 32 || !origin)
    throw new Error("Set CRON_SECRET (32+ chars) and APP_ORIGIN");
  const minute = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date());
  const stamp = new Date().toISOString().slice(0, 16);
  if (!["07:00", "13:00"].includes(minute) || last === stamp) return;
  last = stamp;
  const response = await fetch(new URL("/api/cron/push", origin), {
    method: "POST",
    headers: { Authorization: "Bearer " + key },
  });
  console.log("Push scheduler", response.status, await response.json());
}
await tick();
setInterval(() => tick().catch((error) => console.error(error.message)), 15000);
