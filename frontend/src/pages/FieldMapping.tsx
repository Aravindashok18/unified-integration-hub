import { useEffect, useState } from "react";
import { api, FieldMapping } from "../api/client";

const TRANSFORMS = ["", "trim", "trimLower", "e164Phone", "upperStatus"];

export default function FieldMappingPage() {
  const [mappings, setMappings] = useState<FieldMapping[]>([]);
  const [provider, setProvider] = useState<string>("");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function load(filterProvider: string) {
    api
      .fieldMappings(filterProvider || undefined)
      .then((res) => setMappings(res.mappings))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load"));
  }

  useEffect(() => load(provider), [provider]);

  async function handleTransformChange(mapping: FieldMapping, transform: string) {
    setSavingId(mapping.id);
    try {
      await api.updateFieldMapping(mapping.id, mapping.canonicalField, transform || null);
      load(provider);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div>
      <h2>Field Mapping</h2>
      <p className="muted">
        Editable at runtime — change how a CRM's field maps to the canonical lead schema without a deploy.
      </p>

      <div className="card">
        <div className="field" style={{ maxWidth: 240 }}>
          <label htmlFor="provider-filter">Provider</label>
          <select id="provider-filter" value={provider} onChange={(e) => setProvider(e.target.value)}>
            <option value="">All providers</option>
            <option value="SALESFORCE">Salesforce</option>
            <option value="ZOHO">Zoho</option>
            <option value="HUBSPOT">HubSpot</option>
          </select>
        </div>

        {error && <div className="error-text">{error}</div>}

        <table>
          <thead>
            <tr>
              <th>Provider</th>
              <th>Source field</th>
              <th>Canonical field</th>
              <th>Transform</th>
            </tr>
          </thead>
          <tbody>
            {mappings.map((m) => (
              <tr key={m.id}>
                <td>
                  <span className="badge badge-muted">{m.provider}</span>
                </td>
                <td>{m.sourceField}</td>
                <td>{m.canonicalField}</td>
                <td>
                  <select
                    value={m.transform ?? ""}
                    disabled={savingId === m.id}
                    onChange={(e) => handleTransformChange(m, e.target.value)}
                  >
                    {TRANSFORMS.map((t) => (
                      <option key={t} value={t}>
                        {t || "none"}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
