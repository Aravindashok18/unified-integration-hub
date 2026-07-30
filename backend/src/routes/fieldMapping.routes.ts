import { Router } from "express";
import { CrmProvider } from "@prisma/client";
import { prisma } from "../config/db";
import { requireAuth } from "../middleware/auth";

export const fieldMappingRouter = Router();
fieldMappingRouter.use(requireAuth);

fieldMappingRouter.get("/", async (req, res) => {
  const provider = req.query.provider as CrmProvider | undefined;
  const mappings = await prisma.fieldMapping.findMany({
    where: provider ? { provider } : undefined,
    orderBy: [{ provider: "asc" }, { canonicalField: "asc" }],
  });
  res.json({ mappings });
});

// Ops-editable: change how a provider's field maps to the canonical schema without a deploy.
fieldMappingRouter.put("/:id", async (req, res) => {
  const { canonicalField, transform } = req.body ?? {};
  if (!canonicalField) {
    res.status(400).json({ error: "canonicalField is required" });
    return;
  }

  const mapping = await prisma.fieldMapping.update({
    where: { id: req.params.id },
    data: { canonicalField, transform: transform ?? null },
  });
  res.json({ mapping });
});

fieldMappingRouter.post("/", async (req, res) => {
  const { provider, sourceField, canonicalField, transform } = req.body ?? {};
  if (!provider || !sourceField || !canonicalField) {
    res.status(400).json({ error: "provider, sourceField and canonicalField are required" });
    return;
  }

  const mapping = await prisma.fieldMapping.create({
    data: { provider, sourceField, canonicalField, transform: transform ?? null },
  });
  res.status(201).json({ mapping });
});

fieldMappingRouter.delete("/:id", async (req, res) => {
  await prisma.fieldMapping.delete({ where: { id: req.params.id } });
  res.status(204).send();
});
