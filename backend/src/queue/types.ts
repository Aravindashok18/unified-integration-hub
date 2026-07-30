import { CrmProvider } from "@prisma/client";

export interface OutboundSyncJobData {
  leadId: string;
  provider: CrmProvider;
  idempotencyKey: string;
  sourceProvider?: CrmProvider;
}
