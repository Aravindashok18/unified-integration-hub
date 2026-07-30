import { useEffect, useState } from "react";
import { api, Connection, Lead } from "../api/client";

function statusBadge(isActive: boolean) {
  return <span className={`badge ${isActive ? "badge-success" : "badge-muted"}`}>{isActive ? "Connected" : "Disconnected"}</span>;
}

export default function Dashboard() {
  const [connections, setConnections] = useState<Connection[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.connections(), api.leads()])
      .then(([c, l]) => {
        setConnections(c.connections);
        setLeads(l.leads);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load"));
  }, []);

  const synced = leads.filter((l) => l.salesforceId && l.zohoId && l.hubspotId).length;

  return (
    <div>
      <h2>Dashboard</h2>
      {error && <div className="error-text">{error}</div>}

      <div className="grid" style={{ marginBottom: 16 }}>
        {connections.map((c) => (
          <div className="card" key={c.provider}>
            <div className="muted">{c.provider}</div>
            <div style={{ marginTop: 8 }}>{statusBadge(c.isActive)}</div>
          </div>
        ))}
        <div className="card">
          <div className="muted">Total Leads</div>
          <div style={{ fontSize: 28, fontWeight: 700 }}>{leads.length}</div>
        </div>
        <div className="card">
          <div className="muted">Fully Synced (all 3 CRMs)</div>
          <div style={{ fontSize: 28, fontWeight: 700 }}>{synced}</div>
        </div>
      </div>

      <div className="card">
        <h3>Recent leads</h3>
        <table>
          <thead>
            <tr>
              <th>Email</th>
              <th>Name</th>
              <th>Company</th>
              <th>Status</th>
              <th>Salesforce</th>
              <th>Zoho</th>
              <th>HubSpot</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => (
              <tr key={lead.id}>
                <td>{lead.email}</td>
                <td>
                  {lead.firstName} {lead.lastName}
                </td>
                <td>{lead.company}</td>
                <td>
                  <span className="badge badge-muted">{lead.status}</span>
                </td>
                <td>{lead.salesforceId ? "✓" : "—"}</td>
                <td>{lead.zohoId ? "✓" : "—"}</td>
                <td>{lead.hubspotId ? "✓" : "—"}</td>
              </tr>
            ))}
            {leads.length === 0 && (
              <tr>
                <td colSpan={7} className="muted">
                  No leads yet — create one via the API or trigger a mock CRM webhook to see sync in action.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
