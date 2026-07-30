import { Router } from "express";
import { prisma } from "../config/db";
import { requireAuth } from "../middleware/auth";
import { idempotencyMiddleware } from "../middleware/idempotency";
import { UnifiedLeadSchema } from "../schema/unifiedLead";
import { propagateToOtherProviders } from "../services/syncService";

export const leadsRouter = Router();

leadsRouter.use(requireAuth);

leadsRouter.get("/", async (_req, res) => {
  const leads = await prisma.lead.findMany({ orderBy: { updatedAt: "desc" }, take: 200 });
  res.json({ leads });
});

leadsRouter.get("/:id", async (req, res) => {
  const lead = await prisma.lead.findUnique({
    where: { id: req.params.id },
    include: { syncJobs: { orderBy: { createdAt: "desc" }, take: 20 } },
  });
  if (!lead) {
    res.status(404).json({ error: "not_found" });
    return;
  }
  res.json({ lead });
});

// Creating a lead directly in the hub (vs. via a CRM webhook) is the manual/API entry point,
// e.g. from an internal signup form. It fans out to every connected CRM exactly like a webhook would.
leadsRouter.post("/", idempotencyMiddleware, async (req, res) => {
  const parsed = UnifiedLeadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "invalid_lead", details: parsed.error.flatten() });
    return;
  }

  const lead = await prisma.lead.upsert({
    where: { email: parsed.data.email },
    create: parsed.data,
    update: parsed.data,
  });

  await propagateToOtherProviders(lead.id);

  res.status(201).json({ lead });
});
