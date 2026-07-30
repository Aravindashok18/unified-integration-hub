import IORedis from "ioredis";
import { env } from "../config/env";

/**
 * BullMQ requires maxRetriesPerRequest: null on the connection it's handed.
 * lazyConnect defers the actual TCP connection until the first command, so
 * importing this module (e.g. transitively, in tests that never touch Redis)
 * doesn't block on a Redis server being reachable.
 */
export const redisConnection = new IORedis(env.redisUrl, {
  maxRetriesPerRequest: null,
  lazyConnect: true,
});
