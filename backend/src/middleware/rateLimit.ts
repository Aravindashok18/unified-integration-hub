import rateLimit from "express-rate-limit";
import { redisConnection } from "../queue/connection";

/** Basic abuse protection on the public-facing hub API. */
export const apiRateLimiter = rateLimit({
  windowMs: 60_000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
});

interface BucketConfig {
  capacity: number;
  refillPerSecond: number;
}

/**
 * Redis-backed token bucket used to stay under each CRM's own API quota
 * (Salesforce/Zoho/HubSpot all rate-limit per org). One bucket per provider,
 * shared across all backend instances since state lives in Redis.
 */
const bucketConfig: Record<string, BucketConfig> = {
  SALESFORCE: { capacity: 20, refillPerSecond: 5 },
  ZOHO: { capacity: 15, refillPerSecond: 3 },
  HUBSPOT: { capacity: 25, refillPerSecond: 8 },
};

export async function acquireProviderToken(provider: string): Promise<{ allowed: boolean; retryAfterMs: number }> {
  const config = bucketConfig[provider] ?? { capacity: 10, refillPerSecond: 2 };
  const key = `ratebucket:${provider}`;
  const now = Date.now();

  const raw = await redisConnection.hgetall(key);
  const tokens = raw.tokens ? Number(raw.tokens) : config.capacity;
  const lastRefill = raw.lastRefill ? Number(raw.lastRefill) : now;

  const elapsedSeconds = Math.max(0, (now - lastRefill) / 1000);
  const refilled = Math.min(config.capacity, tokens + elapsedSeconds * config.refillPerSecond);

  if (refilled < 1) {
    const deficitSeconds = (1 - refilled) / config.refillPerSecond;
    return { allowed: false, retryAfterMs: Math.ceil(deficitSeconds * 1000) };
  }

  await redisConnection.hset(key, { tokens: String(refilled - 1), lastRefill: String(now) });
  await redisConnection.expire(key, 3600);

  return { allowed: true, retryAfterMs: 0 };
}
