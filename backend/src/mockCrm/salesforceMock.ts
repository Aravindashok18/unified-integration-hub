import { createMockApp, MockCrmStore, issueToken, dispatchWebhook } from "./shared";
import { env } from "../config/env";
import { logger } from "../utils/logger";

const app = createMockApp();
const store = new MockCrmStore();
const PORT = 4101;
const HUB_WEBHOOK_URL = process.env.HUB_WEBHOOK_URL_SALESFORCE ?? "http://backend:4000/webhooks/salesforce";

app.post("/services/oauth2/token", (req, res) => {
  res.json({ ...issueToken(), instance_url: `http://localhost:${PORT}` });
});

app.patch("/services/data/v59.0/sobjects/Lead/Email/:email", (req, res) => {
  const email = decodeURIComponent(req.params.email);
  const record = store.upsert(email, { ...req.body, Email: email });
  res.json({ id: record.id, success: true });
});

app.get("/services/data/:version/sobjects/Lead/:id", (req, res) => {
  const record = store.get(req.params.id);
  if (!record) return res.status(404).json({ error: "not_found" });
  res.json(record);
});

app.get("/_leads", (_req, res) => res.json(store.all()));

// Demo helper: simulate a rep editing a lead directly in Salesforce, which should fan out via webhook.
app.post("/_simulate/change", async (req, res) => {
  const email = String(req.body.Email ?? req.body.email ?? "");
  const record = store.upsert(email, { ...req.body, Email: email });
  await dispatchWebhook(HUB_WEBHOOK_URL, env.crm.salesforce.webhookSecret, {
    ...record,
    eventType: "updated",
  });
  res.json({ dispatched: true, record });
});

app.listen(PORT, () => logger.info(`Salesforce mock listening on :${PORT}`));
