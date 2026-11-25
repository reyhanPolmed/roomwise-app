import test from "node:test";
import assert from "node:assert/strict";
import { allowedOrigins } from "../src/lib/origin";
test("Vercel origins include trusted production and preview domains only", () => {
  const env = {
    VERCEL: "1",
    VERCEL_ENV: "production",
    VERCEL_URL: "demo-123.vercel.app",
    VERCEL_PROJECT_PRODUCTION_URL: "demo.vercel.app",
    APP_ORIGIN: "https://rooms.example.com",
  };
  const origins = allowedOrigins(env);
  assert.ok(origins.has("https://demo-123.vercel.app"));
  assert.ok(origins.has("https://demo.vercel.app"));
  assert.ok(origins.has("https://rooms.example.com"));
  assert.ok(!origins.has("https://attacker.example"));
  assert.ok(
    !allowedOrigins({ ...env, VERCEL_ENV: "preview" }).has(
      "https://demo.vercel.app",
    ),
  );
  assert.equal(allowedOrigins({ APP_ORIGIN: "invalid" }).size, 0);
  assert.equal(allowedOrigins({ VERCEL_URL: "untrusted.example" }).size, 0);
});
