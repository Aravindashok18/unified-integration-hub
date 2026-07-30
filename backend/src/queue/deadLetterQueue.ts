import { Queue } from "bullmq";
import { redisConnection } from "./connection";
import { OutboundSyncJobData } from "./types";
import { enqueueOutboundSync } from "./retryQueue";

export const DLQ_NAME = "crm-outbound-sync-dlq";

export const deadLetterQueue = new Queue<OutboundSyncJobData & { lastError: string }>(DLQ_NAME, {
  connection: redisConnection,
});

export async function moveToDeadLetter(data: OutboundSyncJobData, lastError: string): Promise<void> {
  await deadLetterQueue.add("dead-letter", { ...data, lastError }, { jobId: data.idempotencyKey });
}

export async function listDeadLetters(limit = 100) {
  const jobs = await deadLetterQueue.getJobs(["waiting", "delayed", "failed", "completed"], 0, limit);
  return jobs.map((job) => ({ id: job.id, data: job.data, timestamp: job.timestamp }));
}

/** Ops-triggered manual retry: re-enqueues the job on the live sync queue and drops it from the DLQ. */
export async function replayDeadLetter(jobId: string): Promise<boolean> {
  const job = await deadLetterQueue.getJob(jobId);
  if (!job) return false;

  const { lastError: _lastError, ...data } = job.data;
  await enqueueOutboundSync({ ...data, idempotencyKey: `${data.idempotencyKey}-replay-${Date.now()}` });
  await job.remove();
  return true;
}
