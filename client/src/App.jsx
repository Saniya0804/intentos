import { Routes, Route, Navigate } from 'react-router-dom';
import { useApp } from './store';
import Layout from './Layout';
import Login from './pages/Login';
import Transactions from './pages/Transactions';
import TransactionDetail from './pages/TransactionDetail';
import Audit from './pages/Audit';
// ...
<Route path="/audit" element={<Audit />} />
function Protected({ children }) {
  const user = useApp((s) => s.user);
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Protected><Layout /></Protected>}>
        <Route path="/transactions" element={<Transactions />} />
        <Route path="/transactions/:id" element={<TransactionDetail />} />
      </Route>
      <Route path="*" element={<Navigate to="/transactions" replace />} />
    </Routes>
  );
}