import { Router } from "express";
import { CrmProvider } from "@prisma/client";
import { prisma } from "../config/db";
import { requireAuth } from "../middleware/auth";

export const connectionsRouter = Router();
connectionsRouter.use(requireAuth);

connectionsRouter.get("/", async (_req, res) => {
  const connections = await prisma.connection.findMany();
  res.json({
    connections: connections.map((c) => ({
      provider: c.provider,
      isActive: c.isActive,
      expiresAt: c.expiresAt,
      instanceUrl: c.instanceUrl,
    })),
  });
});

// In production this would be the OAuth2 authorization-code callback. For the local/demo
// flow (mock CRMs with no real user-consent screen) we accept tokens directly.
connectionsRouter.post("/:provider", async (req, res) => {
  const provider = req.params.provider.toUpperCase() as CrmProvider;
  const { accessToken, refreshToken, expiresIn, instanceUrl } = req.body ?? {};

  if (!accessToken || !refreshToken) {
    res.status(400).json({ error: "accessToken and refreshToken are required" });
    return;
  }

  const connection = await prisma.connection.upsert({
    where: { provider },
    create: {
      provider,
      accessToken,
      refreshToken,
      instanceUrl,
      expiresAt: new Date(Date.now() + (expiresIn ?? 3600) * 1000),
    },
    update: {
      accessToken,
      refreshToken,
      instanceUrl,
      isActive: true,
      expiresAt: new Date(Date.now() + (expiresIn ?? 3600) * 1000),
    },
  });

  res.status(201).json({ connection: { provider: connection.provider, isActive: connection.isActive } });
});

connectionsRouter.delete("/:provider", async (req, res) => {
  const provider = req.params.provider.toUpperCase() as CrmProvider;
  await prisma.connection.update({ where: { provider }, data: { isActive: false } });
  res.status(204).send();
});
