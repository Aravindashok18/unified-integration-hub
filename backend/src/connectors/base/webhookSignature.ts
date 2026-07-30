import crypto from "crypto";

/**
 * All three mock/real CRMs sign webhooks the same way in this hub:
 * HMAC-SHA256 of the raw request body, hex-encoded, sent in a provider-specific header.
 * Using timingSafeEqual avoids leaking the secret via response-time side channels.
 */
export function verifyHmacSignature(secret: string, rawBody: string, signature: string | undefined): boolean {
  if (!signature) return false;

  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");

  const expectedBuf = Buffer.from(expected, "hex");
  const actualBuf = Buffer.from(signature, "hex");

  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function signPayload(secret: string, rawBody: string): string {
  return crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
}
