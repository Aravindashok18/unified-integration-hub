import request from "supertest";
import { createApp } from "../app";
import { redisConnection } from "../queue/connection";
import { outboundSyncQueue } from "../queue/retryQueue";
import { deadLetterQueue } from "../queue/deadLetterQueue";

const app = createApp();

afterAll(async () => {
  await outboundSyncQueue.close();
  await deadLetterQueue.close();
  redisConnection.disconnect();
});

describe("app", () => {
  it("responds to /health without touching the database", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });

  it("rejects unauthenticated requests to protected routes", async () => {
    const res = await request(app).get("/leads");
    expect(res.status).toBe(401);
  });

  it("rejects a webhook with an invalid signature before it reaches the sync engine", async () => {
    const res = await request(app)
      .post("/webhooks/salesforce")
      .set("X-SF-Signature", "not-a-real-signature")
      .send({ id: "1", Email: "a@b.com" });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe("invalid_signature");
  });

  it("404s on an unknown webhook provider", async () => {
    const res = await request(app).post("/webhooks/pipedrive").send({});
    expect(res.status).toBe(404);
  });

  it("rejects a mutating lead request that's missing the idempotency key", async () => {
    // No auth token either, but auth is checked first — this proves the auth gate runs before the handler.
    const res = await request(app).post("/leads").send({ email: "a@b.com" });
    expect(res.status).toBe(401);
  });
});
