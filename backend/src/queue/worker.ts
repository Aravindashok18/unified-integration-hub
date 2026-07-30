import { Job, Worker } from "bullmq";
import { redisConnection } from "./connection";
import { OUTBOUND_SYNC_QUEUE, MAX_SYNC_ATTEMPTS } from "./retryQueue";
import { OutboundSyncJobData } from "./types";
import { performOutboundSync } from "../services/syncService";
import { moveToDeadLetter } from "./deadLetterQueue";
import { logger } from "../utils/logger";

export function startOutboundSyncWorker(): Worker<OutboundSyncJobData> {
  const worker = new Worker<OutboundSyncJobData>(
    OUTBOUND_SYNC_QUEUE,
    async (job: Job<OutboundSyncJobData>) => {
      await performOutboundSync(job.data);
    },
    { connection: redisConnection, concurrency: 5 }
  );

  worker.on("completed", (job) => {
    logger.info("Outbound sync job completed", { jobId: job.id, provider: job.data.provider });
  });

  worker.on("failed", async (job, err) => {
    if (!job) return;
    const attemptsMade = job.attemptsMade;
    const maxAttempts = job.opts.attempts ?? MAX_SYNC_ATTEMPTS;

    logger.warn("Outbound sync job failed", {
      jobId: job.id,
      attemptsMade,
      maxAttempts,
      error: err?.message,
    });

    if (attemptsMade >= maxAttempts) {
      await moveToDeadLetter(job.data, err?.message ?? "unknown_error");
      logger.error("Outbound sync job moved to dead-letter queue", { jobId: job.id, provider: job.data.provider });
    }
  });

  return worker;
}
