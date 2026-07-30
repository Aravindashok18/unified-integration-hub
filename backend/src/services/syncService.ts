import { v4 as uuid } from "uuid";
import { CrmProvider, SyncStatus } from "@prisma/client";
import { prisma } from "../config/db";
import { getConnector, allConnectors } from "../connectors";
import { normalizeWithMapping } from "../schema/mappers/normalize";
import { UnifiedLead } from "../schema/unifiedLead";
import { WebhookEvent } from "../connectors/base/CrmConnector";
import { getValidAccessToken } from "./tokenRefreshService";
import { enqueueOutboundSync } from "../queue/retryQueue";
import { OutboundSyncJobData } from "../queue/types";
import { recordAudit } from "./auditService";
import { acquireProviderToken } from "../middleware/rateLimit";
import { logger } from "../utils/logger";

const providerIdField: Record<CrmProvider, "salesforceId" | "zohoId" | "hubspotId"> = {
  SALESFORCE: "salesforceId",
  ZOHO: "zohoId",
  HUBSPOT: "hubspotId",
};

async function loadMappings(provider: CrmProvider) {
  const rows = await prisma.fieldMapping.findMany({ where: { provider } });
  return rows.map((row) => ({
    sourceField: row.sourceField,
    canonicalField: row.canonicalField,
    transform: row.transform,
  }));
}

/**
 * Applies an inbound webhook: normalizes the payload, upserts the canonical
 * lead, records the audit trail, then fans the change out to every other
 * connected CRM via the retry queue.
 */
export async function handleInboundWebhook(provider: CrmProvider, event: WebhookEvent): Promise<void> {
  const mappings = await loadMappings(provider);
  let unified: UnifiedLead;

  try {
    unified = normalizeWithMapping(event.raw, mappings);
  } catch (err) {
    await recordAudit({
      provider,
      direction: "INBOUND",
      eventType: event.eventType,
      payload: event.raw,
      result: "FAILED",
      error: err instanceof Error ? err.message : "normalization_failed",
    });
    throw err;
  }

  const lead = await upsertCanonicalLead(unified, provider, event.externalId);

  await recordAudit({
    provider,
    direction: "INBOUND",
    eventType: event.eventType,
    leadEmail: unified.email,
    payload: event.raw,
    mappingUsed: Object.fromEntries(mappings.map((m) => [m.sourceField, m.canonicalField])),
    result: "SUCCESS",
  });

  await propagateToOtherProviders(lead.id, provider);
}

async function upsertCanonicalLead(unified: UnifiedLead, sourceProvider: CrmProvider, externalId: string) {
  const idField = providerIdField[sourceProvider];

  return prisma.lead.upsert({
    where: { email: unified.email },
    create: {
      email: unified.email,
      firstName: unified.firstName,
      lastName: unified.lastName,
      phone: unified.phone,
      company: unified.company,
      status: unified.status,
      [idField]: externalId,
    },
    update: {
      firstName: unified.firstName,
      lastName: unified.lastName,
      phone: unified.phone,
      company: unified.company,
      status: unified.status,
      [idField]: externalId,
    },
  });
}

/** Enqueues one outbound sync job per connected CRM other than the one the change came from. */
export async function propagateToOtherProviders(leadId: string, sourceProvider?: CrmProvider): Promise<void> {
  const targets = allConnectors()
    .map((c) => c.provider)
    .filter((provider) => provider !== sourceProvider);

  for (const provider of targets) {
    const connection = await prisma.connection.findUnique({ where: { provider } });
    if (!connection?.isActive) continue;

    const data: OutboundSyncJobData = {
      leadId,
      provider,
      idempotencyKey: uuid(),
      sourceProvider,
    };
    await enqueueOutboundSync(data);
  }
}

/** The BullMQ worker's job processor: pushes one lead's canonical state to one CRM. */
export async function performOutboundSync(data: OutboundSyncJobData): Promise<void> {
  const lead = await prisma.lead.findUnique({ where: { id: data.leadId } });
  if (!lead) {
    throw new Error(`Lead ${data.leadId} not found`);
  }

  const throttle = await acquireProviderToken(data.provider);
  if (!throttle.allowed) {
    throw new Error(`rate_limited: retry after ${throttle.retryAfterMs}ms`);
  }

  const syncJob = await prisma.syncJob.upsert({
    where: { idempotencyKey: data.idempotencyKey },
    create: {
      leadId: lead.id,
      provider: data.provider,
      direction: "OUTBOUND",
      status: SyncStatus.PENDING,
      idempotencyKey: data.idempotencyKey,
      attempts: 1,
    },
    update: { attempts: { increment: 1 } },
  });

  const unified: UnifiedLead = {
    email: lead.email,
    firstName: lead.firstName ?? undefined,
    lastName: lead.lastName ?? undefined,
    phone: lead.phone ?? undefined,
    company: lead.company ?? undefined,
    status: lead.status,
  };

  try {
    const connector = getConnector(data.provider);
    const { accessToken, instanceUrl } = await getValidAccessToken(data.provider);
    const idField = providerIdField[data.provider];
    const externalId = lead[idField] ?? undefined;

    const remote = await connector.upsertLead(accessToken, instanceUrl, unified, externalId ?? undefined);

    await prisma.lead.update({ where: { id: lead.id }, data: { [idField]: remote.id } });
    await prisma.syncJob.update({ where: { id: syncJob.id }, data: { status: SyncStatus.SUCCESS } });

    await recordAudit({
      provider: data.provider,
      direction: "OUTBOUND",
      eventType: "sync",
      leadEmail: lead.email,
      payload: unified,
      result: "SUCCESS",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown_error";
    await prisma.syncJob.update({
      where: { id: syncJob.id },
      data: { status: SyncStatus.FAILED, lastError: message },
    });
    await recordAudit({
      provider: data.provider,
      direction: "OUTBOUND",
      eventType: "sync",
      leadEmail: lead.email,
      payload: unified,
      result: "FAILED",
      error: message,
    });
    logger.warn("Outbound sync attempt failed", { provider: data.provider, leadId: lead.id, error: message });
    throw err;
  }
}
