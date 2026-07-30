import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { listAuditLogs } from "../services/auditService";

export const auditRouter = Router();
auditRouter.use(requireAuth);

auditRouter.get("/", async (req, res) => {
  const limit = req.query.limit ? Number(req.query.limit) : 100;
  const provider = req.query.provider as string | undefined;
  const logs = await listAuditLogs(limit, provider);
  res.json({ logs });
});
