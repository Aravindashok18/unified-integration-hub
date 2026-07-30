import { Request, Response, NextFunction } from "express";
import { redisConnection } from "../queue/connection";

const IDEMPOTENCY_TTL_SECONDS = 60 * 60 * 24; // 24h

interface CachedResponse {
  status: number;
  body: unknown;
}

/**
 * Requires an `Idempotency-Key` header on mutating requests and replays the
 * cached response for a key seen before, instead of re-executing the write.
 * This is what makes retried webhooks/API calls safe to receive twice.
 */
export async function idempotencyMiddleware(req: Request, res: Response, next: NextFunction): Promise<void> {
  const key = req.header("Idempotency-Key");

  if (!key) {
    res.status(400).json({ error: "missing_idempotency_key", message: "Idempotency-Key header is required" });
    return;
  }

  const cacheKey = `idem:${req.method}:${req.path}:${key}`;
  const cached = await redisConnection.get(cacheKey);

  if (cached) {
    const parsed: CachedResponse = JSON.parse(cached);
    res.status(parsed.status).json({ ...(parsed.body as object), replayed: true });
    return;
  }

  const originalJson = res.json.bind(res);
  res.json = (body: unknown) => {
    const entry: CachedResponse = { status: res.statusCode, body };
    redisConnection.set(cacheKey, JSON.stringify(entry), "EX", IDEMPOTENCY_TTL_SECONDS).catch(() => undefined);
    return originalJson(body);
  };

  next();
}
