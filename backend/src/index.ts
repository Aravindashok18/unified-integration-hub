import { createApp } from "./app";
import { env } from "./config/env";
import { connectMongo } from "./config/db";
import { startOutboundSyncWorker } from "./queue/worker";
import { logger } from "./utils/logger";

async function main(): Promise<void> {
  await connectMongo();
  startOutboundSyncWorker();

  const app = createApp();
  app.listen(env.port, () => {
    logger.info(`Integration hub listening on :${env.port}`);
  });
}

main().catch((err) => {
  logger.error("Fatal startup error", { message: err instanceof Error ? err.message : String(err) });
  process.exit(1);
});
