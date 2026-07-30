import mongoose, { Schema } from "mongoose";

export interface AuditLogEntry {
  provider: string;
  direction: "INBOUND" | "OUTBOUND";
  eventType: string;
  leadEmail?: string;
  payload: Record<string, unknown>;
  mappingUsed?: Record<string, unknown>;
  result: "SUCCESS" | "FAILED";
  error?: string;
  createdAt: Date;
}

const auditLogSchema = new Schema<AuditLogEntry>({
  provider: { type: String, required: true, index: true },
  direction: { type: String, required: true },
  eventType: { type: String, required: true },
  leadEmail: { type: String, index: true },
  payload: { type: Schema.Types.Mixed, required: true },
  mappingUsed: { type: Schema.Types.Mixed },
  result: { type: String, required: true },
  error: { type: String },
  createdAt: { type: Date, default: () => new Date(), index: true },
});

export const AuditLogModel = mongoose.model<AuditLogEntry>("AuditLog", auditLogSchema);

export async function recordAudit(entry: Omit<AuditLogEntry, "createdAt">): Promise<void> {
  await AuditLogModel.create({ ...entry, createdAt: new Date() });
}

export async function listAuditLogs(limit = 100, provider?: string): Promise<AuditLogEntry[]> {
  const query = provider ? { provider } : {};
  return AuditLogModel.find(query).sort({ createdAt: -1 }).limit(limit).lean();
}
