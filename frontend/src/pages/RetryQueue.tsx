import { useEffect, useState } from "react";
import { api, DeadLetterJob } from "../api/client";

export default function RetryQueuePage() {
  const [jobs, setJobs] = useState<DeadLetterJob[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [replayingId, setReplayingId] = useState<string | null>(null);

  function load() {
    api
      .deadLetters()
      .then((res) => setJobs(res.jobs))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load"));
  }

  useEffect(load, []);

  async function handleReplay(id: string) {
    setReplayingId(id);
    try {
      await api.replayDeadLetter(id);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Replay failed");
    } finally {
      setReplayingId(null);
    }
  }

  return (
    <div>
      <h2>Retry Queue / Dead Letters</h2>
      <p className="muted">
        Outbound syncs retry automatically with exponential backoff. Jobs that exhaust all attempts land here for
        manual review and replay.
      </p>

      <div className="card">
        {error && <div className="error-text">{error}</div>}
        <table>
          <thead>
            <tr>
              <th>Job ID</th>
              <th>Provider</th>
              <th>Lead ID</th>
              <th>Last error</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((job) => (
              <tr key={job.id}>
                <td>{job.id}</td>
                <td>
                  <span className="badge badge-muted">{job.data.provider}</span>
                </td>
                <td>{job.data.leadId}</td>
                <td className="error-text">{job.data.lastError}</td>
                <td>
                  <button className="btn" disabled={replayingId === job.id} onClick={() => handleReplay(job.id!)}>
                    {replayingId === job.id ? "Replaying…" : "Replay"}
                  </button>
                </td>
              </tr>
            ))}
            {jobs.length === 0 && (
              <tr>
                <td colSpan={5} className="muted">
                  No dead-lettered jobs. Everything is syncing cleanly.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
