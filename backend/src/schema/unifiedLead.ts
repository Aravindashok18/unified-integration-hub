import { z } from "zod";

export const UnifiedLeadSchema = z.object({
  email: z.string().email(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  phone: z.string().optional(),
  company: z.string().optional(),
  status: z.string().default("NEW"),
});

export type UnifiedLead = z.infer<typeof UnifiedLeadSchema>;

export type CrmProviderName = "SALESFORCE" | "ZOHO" | "HUBSPOT";
