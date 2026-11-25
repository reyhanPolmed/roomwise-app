import test from "node:test";
import assert from "node:assert/strict";
import { createPublicKey, verify } from "node:crypto";
import { generateVAPIDKeys, vapidAuthorization } from "../src/lib/web-push";
test("VAPID token uses ES256, correct audience and one-hour expiry", () => {
  const keys = generateVAPIDKeys(),
    now = 1800000000000;
  const authorization = vapidAuthorization(
    "https://fcm.googleapis.com/example",
    keys.publicKey,
    keys.privateKey,
    "mailto:test@example.test",
    now,
  );
  const token = authorization.split("t=")[1].split(",")[0],
    parts = token.split(".");
  const claims = JSON.parse(Buffer.from(parts[1], "base64url").toString());
  assert.equal(claims.aud, "https://fcm.googleapis.com");
  assert.equal(claims.exp, now / 1000 + 3600);
  assert.equal(claims.sub, "mailto:test@example.test");
  const raw = Buffer.from(keys.publicKey, "base64url");
  const key = createPublicKey({
    format: "jwk",
    key: {
      kty: "EC",
      crv: "P-256",
      x: raw.subarray(1, 33).toString("base64url"),
      y: raw.subarray(33).toString("base64url"),
    },
  });
  assert.ok(
    verify(
      "sha256",
      Buffer.from(parts[0] + "." + parts[1]),
      { key, dsaEncoding: "ieee-p1363" },
      Buffer.from(parts[2], "base64url"),
    ),
  );
});
