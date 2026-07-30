import { useEffect, useState } from "react";
import { api, AuditLog } from "../api/client";

export default function AuditLogPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .auditLogs(100)
      .then((res) => setLogs(res.logs))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load"));
  }, []);

  return (
    <div>
      <h2>Audit Log</h2>
      <p className="muted">Every inbound webhook and outbound sync attempt, most recent first.</p>

      <div className="card">
        {error && <div className="error-text">{error}</div>}
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>Provider</th>
              <th>Direction</th>
              <th>Event</th>
              <th>Lead</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log, i) => (
              <tr key={i}>
                <td>{new Date(log.createdAt).toLocaleString()}</td>
                <td>
                  <span className="badge badge-muted">{log.provider}</span>
                </td>
                <td>{log.direction}</td>
                <td>{log.eventType}</td>
                <td>{log.leadEmail ?? "—"}</td>
                <td>
                  <span className={`badge ${log.result === "SUCCESS" ? "badge-success" : "badge-danger"}`}>
                    {log.result}
                  </span>
                  {log.error && <div className="muted">{log.error}</div>}
                </td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr>
                <td colSpan={6} className="muted">
                  No activity yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
