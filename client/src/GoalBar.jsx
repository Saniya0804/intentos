import { useState } from 'react';
import { useIntentRunner } from './useIntentRunner';

const EXAMPLES = [
  'Show failed transactions from today',
  'Why did payment 3 fail?',
  'Export today\'s failed transactions',
  'Refund transaction 4',
];

export default function GoalBar() {
  const run = useIntentRunner();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [clarify, setClarify] = useState(null); // { goal, question }
  const [outcome, setOutcome] = useState(null); // { type, message }
  const [lastGoal, setLastGoal] = useState('');

  async function execute(goal) {
    setBusy(true);
    setOutcome(null);
    setLastGoal(goal);
    const r = await run(goal);
    setBusy(false);

    if (r.clarification) setClarify({ goal, question: r.clarification });
    else setClarify(null);

    if (r.error) setOutcome({ type: 'error', message: r.error });
    else if (r.stopped) setOutcome({ type: 'stopped', message: r.reason });
    else if (r.done) setOutcome({ type: 'done', message: 'Goal completed' });
  }

  function submit(e) {
    e.preventDefault();
    const value = text.trim();
    if (!value || busy) return;
    // If we asked a clarifying question, merge the answer into the original goal
    const goal = clarify ? `${clarify.goal}. ${value}` : value;
    setText('');
    execute(goal);
  }

  return (
    <div className="goalbar">
      <form onSubmit={submit}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={clarify ? 'Type your answer…' : 'Tell me what you want to do, e.g. "Why did payment 3 fail?"'}
          disabled={busy}
        />
        <button type="submit" disabled={busy || !text.trim()}>
          {busy ? 'Working…' : clarify ? 'Answer' : 'Go'}
        </button>
      </form>

      {clarify && <p className="clarify">🤔 {clarify.question}</p>}

      {outcome && (
        <p className={`outcome ${outcome.type}`}>
          {outcome.type === 'done' ? '✅ ' : outcome.type === 'stopped' ? '⚠️ ' : '❌ '}
          {outcome.message}
          {outcome.type !== 'done' && (
            <button className="link" onClick={() => execute(lastGoal)}>Retry</button>
          )}
        </p>
      )}

      {!busy && !clarify && !outcome && (
        <div className="examples">
          {EXAMPLES.map((ex) => (
            <button key={ex} className="chip" onClick={() => execute(ex)}>{ex}</button>
          ))}
        </div>
      )}
    </div>
  );
}