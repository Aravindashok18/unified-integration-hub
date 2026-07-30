import express, { Express, Request } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { apiRateLimiter } from "./middleware/rateLimit";
import { errorHandler } from "./middleware/errorHandler";
import { authRouter } from "./routes/auth.routes";
import { webhooksRouter } from "./routes/webhooks.routes";
import { leadsRouter } from "./routes/leads.routes";
import { connectionsRouter } from "./routes/connections.routes";
import { fieldMappingRouter } from "./routes/fieldMapping.routes";
import { auditRouter } from "./routes/audit.routes";
import { deadLetterRouter } from "./routes/deadLetter.routes";

interface RawBodyRequest extends Request {
  rawBody?: string;
}

export function createApp(): Express {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(morgan("combined"));
  app.use(
    express.json({
      verify: (req: RawBodyRequest, _res, buf) => {
        req.rawBody = buf.toString("utf8");
      },
    })
  );
  app.use(apiRateLimiter);

  app.get("/health", (_req, res) => res.json({ status: "ok" }));

  app.use("/auth", authRouter);
  app.use("/webhooks", webhooksRouter);
  app.use("/leads", leadsRouter);
  app.use("/connections", connectionsRouter);
  app.use("/field-mappings", fieldMappingRouter);
  app.use("/audit-logs", auditRouter);
  app.use("/dead-letters", deadLetterRouter);

  app.use(errorHandler);

  return app;
}
