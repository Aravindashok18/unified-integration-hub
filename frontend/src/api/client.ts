const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000";

function getToken(): string | null {
  return localStorage.getItem("hub_token");
}

export function setToken(token: string): void {
  localStorage.setItem("hub_token", token);
}

export function clearToken(): void {
  localStorage.removeItem("hub_token");
}

export function isAuthenticated(): boolean {
  return Boolean(getToken());
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message ?? body.error ?? `Request failed with ${res.status}`);
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

export interface Connection {
  provider: string;
  isActive: boolean;
  expiresAt: string;
  instanceUrl?: string;
}

export interface FieldMapping {
  id: string;
  provider: string;
  sourceField: string;
  canonicalField: string;
  transform: string | null;
}

export interface Lead {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  company: string | null;
  status: string;
  salesforceId: string | null;
  zohoId: string | null;
  hubspotId: string | null;
  updatedAt: string;
}

export interface AuditLog {
  provider: string;
  direction: "INBOUND" | "OUTBOUND";
  eventType: string;
  leadEmail?: string;
  result: "SUCCESS" | "FAILED";
  error?: string;
  createdAt: string;
}

export interface DeadLetterJob {
  id: string;
  data: { leadId: string; provider: string; lastError: string };
  timestamp: number;
}

export const api = {
  login: (email: string, password: string) =>
    request<{ token: string }>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),

  connections: () => request<{ connections: Connection[] }>("/connections"),

  leads: () => request<{ leads: Lead[] }>("/leads"),

  fieldMappings: (provider?: string) =>
    request<{ mappings: FieldMapping[] }>(`/field-mappings${provider ? `?provider=${provider}` : ""}`),

  updateFieldMapping: (id: string, canonicalField: string, transform: string | null) =>
    request<{ mapping: FieldMapping }>(`/field-mappings/${id}`, {
      method: "PUT",
      body: JSON.stringify({ canonicalField, transform }),
    }),

  auditLogs: (limit = 50) => request<{ logs: AuditLog[] }>(`/audit-logs?limit=${limit}`),

  deadLetters: () => request<{ jobs: DeadLetterJob[] }>("/dead-letters"),

  replayDeadLetter: (id: string) => request<{ replayed: boolean }>(`/dead-letters/${id}/replay`, { method: "POST" }),
};
