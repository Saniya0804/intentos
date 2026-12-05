import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api';
import { useApp } from '../store';
import { formatDateTime, formatTime } from '../format';

export default function TransactionDetail() {
  const { id } = useParams();
  const refreshKey = useApp((s) => s.refreshKey);
  const bump = useApp((s) => s.bump);
  const [t, setT] = useState(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState({ text: '', ok: true });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setError('');
    api(`/transactions/${id}`).then(setT).catch((e) => setError(e.message));
  }, [id, refreshKey]);

  // Clear the old button message when the user opens a different transaction
  useEffect(() => {
    setMsg({ text: '', ok: true });
  }, [id]);

  async function refund() {
    setBusy(true);
    setMsg({ text: '', ok: true });
    try {
      const runId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const res = await api('/intent/step', {
        method: 'POST',
        body: {
          runId,
          goal: `Refund transaction #${t.id} (button)`,
          action: 'refundTransaction',
          params: { id: t.id },
        },
      });
      setMsg({ text: res.message, ok: res.status === 'SUCCESS' });
      bump();
    } catch (e) {
      setMsg({ text: e.message, ok: false });
    }
    setBusy(false);
  }

  if (error) return <p className="error">{error}</p>;
  if (!t) return <p>Loading...</p>;

  return (
    <div>
      <Link to="/transactions">← Back</Link>
      <h2>Transaction #{t.id} <span className={`status ${t.status}`}>{t.status}</span></h2>
      <p><b>Customer:</b> {t.customerName}</p>
      <p><b>Amount:</b> ₹{t.amount.toFixed(2)}</p>
      <p><b>Created:</b> {formatDateTime(t.createdAt)}</p>
      {t.failureReason && <p><b>Failure reason:</b> {t.failureReason}</p>}

      <h3>Event timeline</h3>
      <ul className="events">
        {t.events.map((e) => (
          <li key={e.id}>{formatTime(e.createdAt)} — {e.message}</li>
        ))}
      </ul>

      <div className="actions">
        <button onClick={refund} disabled={busy || t.status !== 'SUCCESS'}>
          {busy ? 'Refunding…' : 'Refund'}
        </button>
        {t.status !== 'SUCCESS' && <span className="hint"> Only successful payments can be refunded.</span>}
        {msg.text && (
          <p className={`outcome ${msg.ok ? 'done' : 'stopped'}`}>
            {msg.ok ? '✅ ' : '🚫 '}{msg.text}
          </p>
        )}
      </div>
    </div>
  );
}