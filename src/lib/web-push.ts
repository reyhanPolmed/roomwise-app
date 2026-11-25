import { createECDH, createPrivateKey, sign } from "node:crypto";
/** RFC 8292 VAPID. Empty pushes carry no application payload (RFC 8030);
 * the service worker renders a fixed, non-sensitive session reminder.
 * No content-encryption implementation is needed for a payload-free push. */
export function generateVAPIDKeys() {
  const ec = createECDH("prime256v1");
  ec.generateKeys();
  return {
    publicKey: ec.getPublicKey().toString("base64url"),
    privateKey: ec.getPrivateKey().toString("base64url"),
  };
}
export function vapidAuthorization(
  endpoint: string,
  publicKey: string,
  privateKey: string,
  subject: string,
  now = Date.now(),
) {
  const raw = Buffer.from(publicKey, "base64url");
  if (
    raw.length !== 65 ||
    raw[0] !== 4 ||
    !/^mailto:|^https:\/\//.test(subject)
  )
    throw new Error("Invalid VAPID configuration");
  const key = createPrivateKey({
    format: "jwk",
    key: {
      kty: "EC",
      crv: "P-256",
      x: raw.subarray(1, 33).toString("base64url"),
      y: raw.subarray(33).toString("base64url"),
      d: privateKey,
    },
  });
  const encode = (value: unknown) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  const unsigned =
    encode({ typ: "JWT", alg: "ES256" }) +
    "." +
    encode({
      aud: new URL(endpoint).origin,
      exp: Math.floor(now / 1000) + 3600,
      sub: subject,
    });
  const signature = sign("sha256", Buffer.from(unsigned), {
    key,
    dsaEncoding: "ieee-p1363",
  }).toString("base64url");
  return "vapid t=" + unsigned + "." + signature + ", k=" + publicKey;
}
export async function sendNotification(
  endpoint: string,
  config: { publicKey: string; privateKey: string; subject: string },
) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: vapidAuthorization(
        endpoint,
        config.publicKey,
        config.privateKey,
        config.subject,
      ),
      TTL: "600",
      Urgency: "high",
    },
    body: "",
    signal: AbortSignal.timeout(10000),
    redirect: "error",
  });
  if (!response.ok) {
    const error = new Error(
      "Push service returned " + response.status,
    ) as Error & { statusCode: number };
    error.statusCode = response.status;
    throw error;
  }
  return response.status;
}
