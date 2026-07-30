import axios from "axios";
import { env } from "../../config/env";
import { UnifiedLead } from "../../schema/unifiedLead";
import { CrmConnector, OAuthTokens, RemoteLead, WebhookEvent } from "../base/CrmConnector";
import { verifyHmacSignature } from "../base/webhookSignature";

const API_VERSION = "v59.0";

export class SalesforceConnector implements CrmConnector {
  readonly provider = "SALESFORCE" as const;

  async refreshAccessToken(refreshToken: string): Promise<OAuthTokens> {
    const { data } = await axios.post(`${env.crm.salesforce.baseUrl}/services/oauth2/token`, {
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      client_id: env.crm.salesforce.clientId,
      client_secret: env.crm.salesforce.clientSecret,
    });

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token ?? refreshToken,
      expiresAt: new Date(Date.now() + data.expires_in * 1000),
      instanceUrl: data.instance_url,
    };
  }

  async upsertLead(
    accessToken: string,
    instanceUrl: string | undefined,
    lead: UnifiedLead,
    externalId?: string
  ): Promise<RemoteLead> {
    const base = instanceUrl ?? env.crm.salesforce.baseUrl;
    const body = {
      Email: lead.email,
      FirstName: lead.firstName,
      LastName: lead.lastName,
      Phone: lead.phone,
      Company: lead.company,
      Status: lead.status,
    };

    // Upsert on the Email external-id field, Salesforce's standard "PATCH by external id" pattern.
    const { data } = await axios.patch(
      `${base}/services/data/${API_VERSION}/sobjects/Lead/Email/${encodeURIComponent(lead.email)}`,
      body,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );

    return { id: data.id ?? externalId ?? lead.email, raw: { ...body, id: data.id } };
  }

  async fetchLead(accessToken: string, instanceUrl: string | undefined, externalId: string): Promise<RemoteLead> {
    const base = instanceUrl ?? env.crm.salesforce.baseUrl;
    const { data } = await axios.get(`${base}/services/data/${API_VERSION}/sobjects/Lead/${externalId}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return { id: externalId, raw: data };
  }

  verifyWebhookSignature(signatureHeader: string | undefined, rawBody: string): boolean {
    return verifyHmacSignature(env.crm.salesforce.webhookSecret, rawBody, signatureHeader);
  }

  parseWebhookEvent(body: Record<string, unknown>): WebhookEvent {
    return {
      externalId: String(body.id ?? body.Id ?? ""),
      raw: body,
      eventType: (body.eventType as WebhookEvent["eventType"]) ?? "updated",
    };
  }
}
