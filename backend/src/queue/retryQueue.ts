import { Queue } from "bullmq";
import { redisConnection } from "./connection";
import { OutboundSyncJobData } from "./types";

export const OUTBOUND_SYNC_QUEUE = "crm-outbound-sync";
export const MAX_SYNC_ATTEMPTS = 5;

export const outboundSyncQueue = new Queue<OutboundSyncJobData>(OUTBOUND_SYNC_QUEUE, {
  connection: redisConnection,
});

/**
 * Enqueues an outbound sync job. Using the idempotency key as the BullMQ
 * jobId means a duplicate enqueue (e.g. the same webhook retried) is a no-op
 * instead of creating a second job.
 */
export async function enqueueOutboundSync(data: OutboundSyncJobData): Promise<void> {
  await outboundSyncQueue.add("sync", data, {
    jobId: data.idempotencyKey,
    attempts: MAX_SYNC_ATTEMPTS,
    backoff: { type: "exponential", delay: 2000 },
    removeOnComplete: { count: 500 },
    removeOnFail: false,
  });
}
