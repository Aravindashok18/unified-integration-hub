import { Router, Request } from "express";
import { CrmProvider } from "@prisma/client";
import { getConnector } from "../connectors";
import { handleInboundWebhook } from "../services/syncService";
import { logger } from "../utils/logger";

export const webhooksRouter = Router();

interface RawBodyRequest extends Request {
  rawBody?: string;
}

const providerParamMap: Record<string, CrmProvider> = {
  salesforce: "SALESFORCE",
  zoho: "ZOHO",
  hubspot: "HUBSPOT",
};

/**
 * Inbound webhook receiver, one route for all three CRMs. Each provider signs
 * its payload with a shared secret (see connectors/base/webhookSignature.ts);
 * an unsigned or badly-signed request is rejected before it touches the sync engine.
 */
webhooksRouter.post("/:provider", async (req: RawBodyRequest, res) => {
  const provider = providerParamMap[req.params.provider];
  if (!provider) {
    res.status(404).json({ error: "unknown_provider" });
    return;
  }

  const connector = getConnector(provider);
  const signature = req.header("X-Hub-Signature") ?? req.header("X-SF-Signature") ?? req.header("X-Zoho-Signature") ?? req.header("X-HubSpot-Signature");
  const rawBody = req.rawBody ?? JSON.stringify(req.body);

  if (!connector.verifyWebhookSignature(signature, rawBody)) {
    logger.warn("Rejected webhook with invalid signature", { provider });
    res.status(401).json({ error: "invalid_signature" });
    return;
  }

  const event = connector.parseWebhookEvent(req.body);

  try {
    await handleInboundWebhook(provider, event);
    res.status(202).json({ accepted: true });
  } catch (err) {
    res.status(422).json({ error: "processing_failed", message: err instanceof Error ? err.message : "unknown" });
  }
});
