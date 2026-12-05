import { useApp } from './store';

const ICON = { pending: '○', running: '⏳', SUCCESS: '✅', DENIED: '🚫', FAILED: '❌' };

export default function Timeline() {
  const timeline = useApp((s) => s.timeline);
  if (timeline.length === 0) return null;

  return (
    <div className="timeline">
      <h4>Workflow</h4>
      <ol>
        {timeline.map((s, i) => (
          <li key={i} className={`step ${s.state}`}>
            <span className="icon">{ICON[s.state] ?? '○'}</span>
            <div>
              <div className="step-title">
                {s.action}
                <code>{JSON.stringify(s.params)}</code>
              </div>
              {s.message && <div className="step-msg">{s.message}</div>}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}