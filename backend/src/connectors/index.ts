import { CrmProvider } from "@prisma/client";
import { CrmConnector } from "./base/CrmConnector";
import { SalesforceConnector } from "./salesforce/SalesforceConnector";
import { ZohoConnector } from "./zoho/ZohoConnector";
import { HubspotConnector } from "./hubspot/HubspotConnector";

const connectors: Record<CrmProvider, CrmConnector> = {
  SALESFORCE: new SalesforceConnector(),
  ZOHO: new ZohoConnector(),
  HUBSPOT: new HubspotConnector(),
};

export function getConnector(provider: CrmProvider): CrmConnector {
  return connectors[provider];
}

export function allConnectors(): CrmConnector[] {
  return Object.values(connectors);
}
