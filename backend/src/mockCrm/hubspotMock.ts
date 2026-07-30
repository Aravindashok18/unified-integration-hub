import { createMockApp, MockCrmStore, issueToken, dispatchWebhook } from "./shared";
import { env } from "../config/env";
import { logger } from "../utils/logger";

const app = createMockApp();
const store = new MockCrmStore();
const PORT = 4103;
const HUB_WEBHOOK_URL = process.env.HUB_WEBHOOK_URL_HUBSPOT ?? "http://backend:4000/webhooks/hubspot";

app.post("/oauth/v1/token", (_req, res) => {
  res.json(issueToken());
});

app.put("/crm/v3/objects/contacts/:email", (req, res) => {
  const email = decodeURIComponent(req.params.email);
  const properties = { ...req.body.properties, email };
  const record = store.upsert(email, properties);
  res.json({ id: record.id, properties });
});

app.get("/crm/v3/objects/contacts/:id", (req, res) => {
  const record = store.get(req.params.id);
  if (!record) return res.status(404).json({ error: "not_found" });
  res.json({ id: record.id, properties: record });
});

app.get("/_leads", (_req, res) => res.json(store.all()));

app.post("/_simulate/change", async (req, res) => {
  const email = String(req.body.email ?? "");
  const record = store.upsert(email, { ...req.body, email });
  await dispatchWebhook(HUB_WEBHOOK_URL, env.crm.hubspot.webhookSecret, {
    objectId: record.id,
    eventType: "updated",
    properties: record,
  });
  res.json({ dispatched: true, record });
});

app.listen(PORT, () => logger.info(`HubSpot mock listening on :${PORT}`));
