import { CrmProviderName, UnifiedLead } from "../../schema/unifiedLead";

export interface OAuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
  instanceUrl?: string;
}

export interface RemoteLead {
  id: string;
  raw: Record<string, unknown>;
}

export interface WebhookEvent {
  externalId: string;
  raw: Record<string, unknown>;
  eventType: "created" | "updated" | "deleted";
}

/**
 * Every CRM connector implements this contract. The sync core and webhook
 * routes only ever talk to this interface, never to a provider SDK directly,
 * so adding a fourth CRM means implementing this interface once.
 */
export interface CrmConnector {
  readonly provider: CrmProviderName;

  /** Exchange a refresh token for a fresh access token. */
  refreshAccessToken(refreshToken: string): Promise<OAuthTokens>;

  /** Create or update a lead in the remote CRM. Must be safe to call twice with the same lead. */
  upsertLead(accessToken: string, instanceUrl: string | undefined, lead: UnifiedLead, externalId?: string): Promise<RemoteLead>;

  /** Fetch a single lead by its provider-native id. */
  fetchLead(accessToken: string, instanceUrl: string | undefined, externalId: string): Promise<RemoteLead>;

  /** Verify an inbound webhook's signature against the shared secret. */
  verifyWebhookSignature(signatureHeader: string | undefined, rawBody: string): boolean;

  /** Turn a verified webhook payload into a provider-agnostic event. */
  parseWebhookEvent(body: Record<string, unknown>): WebhookEvent;
}
