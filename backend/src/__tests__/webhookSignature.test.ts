import { signPayload, verifyHmacSignature } from "../connectors/base/webhookSignature";

describe("webhook signature", () => {
  const secret = "test-secret";
  const body = JSON.stringify({ id: "123", eventType: "updated" });

  it("verifies a correctly signed payload", () => {
    const signature = signPayload(secret, body);
    expect(verifyHmacSignature(secret, body, signature)).toBe(true);
  });

  it("rejects a payload signed with the wrong secret", () => {
    const signature = signPayload("wrong-secret", body);
    expect(verifyHmacSignature(secret, body, signature)).toBe(false);
  });

  it("rejects a tampered body", () => {
    const signature = signPayload(secret, body);
    const tamperedBody = JSON.stringify({ id: "999", eventType: "updated" });
    expect(verifyHmacSignature(secret, tamperedBody, signature)).toBe(false);
  });

  it("rejects a missing signature", () => {
    expect(verifyHmacSignature(secret, body, undefined)).toBe(false);
  });
});
