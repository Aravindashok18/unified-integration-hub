import axios from "axios";
import { env } from "../../config/env";
import { UnifiedLead } from "../../schema/unifiedLead";
import { CrmConnector, OAuthTokens, RemoteLead, WebhookEvent } from "../base/CrmConnector";
import { verifyHmacSignature } from "../base/webhookSignature";

export class HubspotConnector implements CrmConnector {
  readonly provider = "HUBSPOT" as const;

  async refreshAccessToken(refreshToken: string): Promise<OAuthTokens> {
    const { data } = await axios.post(
      `${env.crm.hubspot.baseUrl}/oauth/v1/token`,
      new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: refreshToken,
        client_id: env.crm.hubspot.clientId,
        client_secret: env.crm.hubspot.clientSecret,
      })
    );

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
    const properties = {
      email: lead.email,
      firstname: lead.firstName,
      lastname: lead.lastName,
      phone: lead.phone,
      company: lead.company,
      hs_lead_status: lead.status,
    };

    // HubSpot upserts contacts by an idProperty — email works because it's unique on the object.
    const { data } = await axios.put(
      `${env.crm.hubspot.baseUrl}/crm/v3/objects/contacts/${encodeURIComponent(lead.email)}`,
      { properties },
      { headers: { Authorization: `Bearer ${accessToken}` }, params: { idProperty: "email" } }
    );

    return { id: data.id ?? lead.email, raw: { properties, id: data.id } };
  }

  async fetchLead(accessToken: string, _instanceUrl: string | undefined, externalId: string): Promise<RemoteLead> {
    const { data } = await axios.get(`${env.crm.hubspot.baseUrl}/crm/v3/objects/contacts/${externalId}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return { id: externalId, raw: data.properties ?? data };
  }

  verifyWebhookSignature(signatureHeader: string | undefined, rawBody: string): boolean {
    return verifyHmacSignature(env.crm.hubspot.webhookSecret, rawBody, signatureHeader);
  }

  parseWebhookEvent(body: Record<string, unknown>): WebhookEvent {
    const properties = (body.properties as Record<string, unknown>) ?? body;
    return {
      externalId: String(body.objectId ?? body.id ?? ""),
      raw: properties,
      eventType: (body.eventType as WebhookEvent["eventType"]) ?? "updated",
    };
  }
}
