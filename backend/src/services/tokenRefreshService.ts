import { CrmProvider } from "@prisma/client";
import { prisma } from "../config/db";
import { getConnector } from "../connectors";
import { logger } from "../utils/logger";

const EXPIRY_SAFETY_MARGIN_MS = 60_000;

/**
 * Returns a valid access token for the given provider, refreshing it first
 * if it's expired or about to expire. Centralizing this means connectors
 * never have to think about token lifetime.
 */
export async function getValidAccessToken(
  provider: CrmProvider
): Promise<{ accessToken: string; instanceUrl?: string }> {
  const connection = await prisma.connection.findUnique({ where: { provider } });

  if (!connection || !connection.isActive) {
    throw new Error(`No active connection configured for ${provider}`);
  }

  const isExpiringSoon = connection.expiresAt.getTime() - Date.now() < EXPIRY_SAFETY_MARGIN_MS;
  if (!isExpiringSoon) {
    return { accessToken: connection.accessToken, instanceUrl: connection.instanceUrl ?? undefined };
  }

  logger.info("Refreshing expiring CRM access token", { provider });
  const connector = getConnector(provider);
  const tokens = await connector.refreshAccessToken(connection.refreshToken);

  await prisma.connection.update({
    where: { provider },
    data: {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresAt: tokens.expiresAt,
      instanceUrl: tokens.instanceUrl ?? connection.instanceUrl,
    },
  });

  return { accessToken: tokens.accessToken, instanceUrl: tokens.instanceUrl ?? connection.instanceUrl ?? undefined };
}
