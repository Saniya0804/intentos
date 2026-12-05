import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useApp } from './store';
import GoalBar from './GoalBar';
import Timeline from './Timeline';

export default function Layout() {
  const { user, logout } = useApp();
  const navigate = useNavigate();

  return (
    <div>
      <header className="header">
        <strong>IntentOS Payments</strong>
        <nav>
          <Link to="/transactions">Transactions</Link>
          <Link to="/audit">Audit log</Link>
        </nav>
        <span className="spacer" />
        <span className="badge">{user.role}</span>
        <span>{user.email}</span>
        <button onClick={() => { logout(); navigate('/login'); }}>Logout</button>
      </header>
<div className="main">
  <GoalBar />
  <Timeline />
</div>

      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}