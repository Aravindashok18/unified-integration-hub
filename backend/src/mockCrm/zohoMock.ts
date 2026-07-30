import { createMockApp, MockCrmStore, issueToken, dispatchWebhook } from "./shared";
import { env } from "../config/env";
import { logger } from "../utils/logger";

const app = createMockApp();
const store = new MockCrmStore();
const PORT = 4102;
const HUB_WEBHOOK_URL = process.env.HUB_WEBHOOK_URL_ZOHO ?? "http://backend:4000/webhooks/zoho";

app.post("/oauth/v2/token", (_req, res) => {
  res.json(issueToken());
});

app.post("/crm/v6/Leads/upsert", (req, res) => {
  const record = req.body.data?.[0] ?? {};
  const email = String(record.Email ?? "");
  const saved = store.upsert(email, { ...record, Email: email });
  res.json({ data: [{ code: "SUCCESS", details: { id: saved.id } }] });
});

app.get("/crm/v6/Leads/:id", (req, res) => {
  const record = store.get(req.params.id);
  if (!record) return res.status(404).json({ error: "not_found" });
  res.json({ data: [record] });
});

app.get("/_leads", (_req, res) => res.json(store.all()));

app.post("/_simulate/change", async (req, res) => {
  const email = String(req.body.Email ?? req.body.email ?? "");
  const record = store.upsert(email, { ...req.body, Email: email });
  await dispatchWebhook(HUB_WEBHOOK_URL, env.crm.zoho.webhookSecret, {
    eventType: "updated",
    data: [record],
  });
  res.json({ dispatched: true, record });
});

app.listen(PORT, () => logger.info(`Zoho mock listening on :${PORT}`));
