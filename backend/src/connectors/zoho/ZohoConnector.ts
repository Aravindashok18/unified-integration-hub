import axios from "axios";
import { env } from "../../config/env";
import { UnifiedLead } from "../../schema/unifiedLead";
import { CrmConnector, OAuthTokens, RemoteLead, WebhookEvent } from "../base/CrmConnector";
import { verifyHmacSignature } from "../base/webhookSignature";

export class ZohoConnector implements CrmConnector {
  readonly provider = "ZOHO" as const;

  async refreshAccessToken(refreshToken: string): Promise<OAuthTokens> {
    const { data } = await axios.post(`${env.crm.zoho.baseUrl}/oauth/v2/token`, null, {
      params: {
        grant_type: "refresh_token",
        refresh_token: refreshToken,
        client_id: env.crm.zoho.clientId,
        client_secret: env.crm.zoho.clientSecret,
      },
    });

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token ?? refreshToken,
      expiresAt: new Date(Date.now() + data.expires_in * 1000),
    };
  }

  async upsertLead(
    accessToken: string,
    _instanceUrl: string | undefined,
    lead: UnifiedLead,
    _externalId?: string
  ): Promise<RemoteLead> {
    const record = {
      Email: lead.email,
      First_Name: lead.firstName,
      Last_Name: lead.lastName,
      Phone: lead.phone,
      Company: lead.company,
      Lead_Status: lead.status,
    };

    // Zoho's bulk upsert endpoint dedupes on the fields listed in `duplicate_check_fields`.
    const { data } = await axios.post(
      `${env.crm.zoho.baseUrl}/crm/v6/Leads/upsert`,
      { data: [record], duplicate_check_fields: ["Email"] },
      { headers: { Authorization: `Zoho-oauthtoken ${accessToken}` } }
    );

    const result = data.data?.[0];
    return { id: result?.details?.id ?? lead.email, raw: { ...record, id: result?.details?.id } };
  }

  async fetchLead(accessToken: string, _instanceUrl: string | undefined, externalId: string): Promise<RemoteLead> {
    const { data } = await axios.get(`${env.crm.zoho.baseUrl}/crm/v6/Leads/${externalId}`, {
      headers: { Authorization: `Zoho-oauthtoken ${accessToken}` },
    });
    return { id: externalId, raw: data.data?.[0] ?? data };
  }

  verifyWebhookSignature(signatureHeader: string | undefined, rawBody: string): boolean {
    return verifyHmacSignature(env.crm.zoho.webhookSecret, rawBody, signatureHeader);
  }

  parseWebhookEvent(body: Record<string, unknown>): WebhookEvent {
    const record = (body.data as Record<string, unknown>[] | undefined)?.[0] ?? body;
    return {
      externalId: String((record as Record<string, unknown>).id ?? ""),
      raw: record as Record<string, unknown>,
      eventType: (body.eventType as WebhookEvent["eventType"]) ?? "updated",
    };
  }
}
