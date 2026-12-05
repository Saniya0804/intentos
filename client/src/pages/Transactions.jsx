import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useApp } from '../store';
import { formatDateTime } from '../format';

export default function Transactions() {
  const { filters, setFilters, refreshKey } = useApp();                        // <-- refreshKey added
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.status) params.set('status', filters.status);
    if (filters.date) params.set('date', filters.date);
    api('/transactions?' + params.toString())
      .then(setRows)
      .catch((e) => setError(e.message));
  }, [filters, refreshKey]);                                                   // <-- refreshKey added

  return (
    <div>
      <h2>Transactions <small>({rows.length})</small></h2>

      <div className="filters">
        <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
          <option value="">All statuses</option>
          <option>SUCCESS</option>
          <option>FAILED</option>
          <option>PENDING</option>
          <option>REFUNDED</option>
        </select>
        <select value={filters.date} onChange={(e) => setFilters({ ...filters, date: e.target.value })}>
          <option value="">All dates</option>
          <option value="today">Today</option>
        </select>
      </div>

      {error && <p className="error">{error}</p>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>ID</th><th>Customer</th><th>Amount</th><th>Status</th><th>Created</th></tr>
          </thead>
          <tbody>
            {rows.map((t) => (
              <tr key={t.id}>
                <td><Link to={`/transactions/${t.id}`}>#{t.id}</Link></td>
                <td>{t.customerName}</td>
                <td>₹{t.amount.toFixed(2)}</td>
                <td><span className={`status ${t.status}`}>{t.status}</span></td>
                <td className="nowrap">{formatDateTime(t.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}