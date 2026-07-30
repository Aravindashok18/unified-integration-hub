import express, { Express } from "express";
import crypto from "crypto";

/**
 * In-memory store + signed-webhook dispatcher shared by all three mock CRM
 * servers. These stand in for real Salesforce/Zoho/HubSpot sandboxes so the
 * whole hub can be exercised end-to-end without live accounts — point the
 * connectors at real base URLs via .env to swap in the genuine APIs.
 */
export interface MockRecord {
  id: string;
  [key: string]: unknown;
}

export class MockCrmStore {
  private records = new Map<string, MockRecord>();
  private byEmail = new Map<string, string>();
  private nextId = 1;

  upsert(email: string, fields: Record<string, unknown>): MockRecord {
    const existingId = this.byEmail.get(email);
    const id = existingId ?? `mock-${this.nextId++}`;
    const record: MockRecord = { id, ...fields };
    this.records.set(id, record);
    this.byEmail.set(email, id);
    return record;
  }

  get(id: string): MockRecord | undefined {
    return this.records.get(id);
  }

  all(): MockRecord[] {
    return Array.from(this.records.values());
  }
}

export function signBody(secret: string, rawBody: string): string {
  return crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
}

/** Fires a signed webhook back at the hub, simulating the CRM notifying us of a change. */
export async function dispatchWebhook(
  hubWebhookUrl: string,
  secret: string,
  payload: Record<string, unknown>
): Promise<void> {
  const axios = (await import("axios")).default;
  const rawBody = JSON.stringify(payload);
  const signature = signBody(secret, rawBody);
  try {
    await axios.post(hubWebhookUrl, payload, {
      headers: { "Content-Type": "application/json", "X-Hub-Signature": signature },
      timeout: 3000,
    });
  } catch {
    // Best-effort in local/demo mode — the hub's own retry queue covers real delivery failures.
  }
}

export function createMockApp(): Express {
  const app = express();
  app.use(express.json());
  return app;
}

export function issueToken(): { access_token: string; refresh_token: string; expires_in: number } {
  return {
    access_token: `mock-access-${crypto.randomBytes(8).toString("hex")}`,
    refresh_token: `mock-refresh-${crypto.randomBytes(8).toString("hex")}`,
    expires_in: 3600,
  };
}
