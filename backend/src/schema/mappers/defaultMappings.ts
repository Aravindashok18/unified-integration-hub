import { CrmProviderName } from "../unifiedLead";

export interface DefaultMappingEntry {
  provider: CrmProviderName;
  sourceField: string;
  canonicalField: string;
  transform?: string;
}

/**
 * Seed data for the FieldMapping table. Each provider's REST API names lead
 * fields differently; this is the starting mapping an ops user can then edit
 * from the field-mapping UI without redeploying the hub.
 */
export const defaultFieldMappings: DefaultMappingEntry[] = [
  // Salesforce (Lead object field names)
  { provider: "SALESFORCE", sourceField: "Email", canonicalField: "email", transform: "trimLower" },
  { provider: "SALESFORCE", sourceField: "FirstName", canonicalField: "firstName", transform: "trim" },
  { provider: "SALESFORCE", sourceField: "LastName", canonicalField: "lastName", transform: "trim" },
  { provider: "SALESFORCE", sourceField: "Phone", canonicalField: "phone", transform: "e164Phone" },
  { provider: "SALESFORCE", sourceField: "Company", canonicalField: "company", transform: "trim" },
  { provider: "SALESFORCE", sourceField: "Status", canonicalField: "status", transform: "upperStatus" },

  // Zoho CRM (Leads module field names)
  { provider: "ZOHO", sourceField: "Email", canonicalField: "email", transform: "trimLower" },
  { provider: "ZOHO", sourceField: "First_Name", canonicalField: "firstName", transform: "trim" },
  { provider: "ZOHO", sourceField: "Last_Name", canonicalField: "lastName", transform: "trim" },
  { provider: "ZOHO", sourceField: "Phone", canonicalField: "phone", transform: "e164Phone" },
  { provider: "ZOHO", sourceField: "Company", canonicalField: "company", transform: "trim" },
  { provider: "ZOHO", sourceField: "Lead_Status", canonicalField: "status", transform: "upperStatus" },

  // HubSpot (contact property internal names)
  { provider: "HUBSPOT", sourceField: "email", canonicalField: "email", transform: "trimLower" },
  { provider: "HUBSPOT", sourceField: "firstname", canonicalField: "firstName", transform: "trim" },
  { provider: "HUBSPOT", sourceField: "lastname", canonicalField: "lastName", transform: "trim" },
  { provider: "HUBSPOT", sourceField: "phone", canonicalField: "phone", transform: "e164Phone" },
  { provider: "HUBSPOT", sourceField: "company", canonicalField: "company", transform: "trim" },
  { provider: "HUBSPOT", sourceField: "hs_lead_status", canonicalField: "status", transform: "upperStatus" },
];
