import { useEffect, useState } from 'react';
import { api } from '../api';
import { useApp } from '../store';
import { formatDateTime } from '../format';

function overallStatus(steps) {
  const s = steps.map((x) => x.status);
  if (s.includes('DENIED')) return 'DENIED';
  if (s.includes('FAILED')) return 'FAILED';
  if (s.includes('CLARIFY')) return 'CLARIFY';
  return 'SUCCESS';
}

export default function Audit() {
  const role = useApp((s) => s.user.role);
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');

  function load() {
    api('/audit').then(setRows).catch((e) => setError(e.message));
  }
  useEffect(load, []);

  // Group rows by runId: one goal = one run = several steps
  const runs = [];
  const index = {};
  for (const r of rows) {
    if (!(r.runId in index)) {
      index[r.runId] = runs.length;
      runs.push({ runId: r.runId, goal: r.goal, user: r.userEmail, time: r.createdAt, steps: [] });
    }
    runs[index[r.runId]].steps.push(r);
  }
  // rows arrive newest-first, so put the steps of each run in time order
  runs.forEach((run) => run.steps.reverse());

  return (
    <div>
      <div className="audit-head">
        <h2>Audit log <small>({runs.length} runs)</small></h2>
        <button onClick={load}>Refresh</button>
      </div>
      <p className="hint">
        {role === 'ADMIN' ? 'Showing actions by all users.' : 'Showing only your own actions.'}
      </p>
      {error && <p className="error">{error}</p>}
      {runs.length === 0 && !error && <p>No actions recorded yet. Try a goal from the goal bar.</p>}

      {runs.map((run) => {
        const status = overallStatus(run.steps);
        return (
          <div key={run.runId} className="run">
            <div className="run-head">
              <span className={`status ${status}`}>{status}</span>
              <strong>{run.goal}</strong>
              <span className="run-meta">{run.user} · {formatDateTime(run.time)}</span>
            </div>
            <table>
              <thead>
                <tr><th>Action</th><th>Params</th><th>Result</th><th>Detail</th></tr>
              </thead>
              <tbody>
                {run.steps.map((s) => (
                  <tr key={s.id}>
                    <td>{s.action}</td>
                    <td><code>{JSON.stringify(s.params)}</code></td>
                    <td><span className={`status ${s.status}`}>{s.status}</span></td>
                    <td>{s.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}