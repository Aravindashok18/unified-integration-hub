import { Request, Response, NextFunction } from "express";
import { logger } from "../utils/logger";

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  const message = err instanceof Error ? err.message : "Unknown error";
  logger.error("Unhandled request error", { path: req.path, method: req.method, message });
  res.status(500).json({ error: "internal_error", message });
}
