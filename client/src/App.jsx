import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import { Spinner } from './components/ui.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Book from './pages/student/Book.jsx';
import MyReservations from './pages/student/MyReservations.jsx';
import Dashboard from './pages/staff/Dashboard.jsx';
import Viewer from './pages/Viewer.jsx';
import Resources from './pages/admin/Resources.jsx';
import Users from './pages/admin/Users.jsx';
import Settings from './pages/admin/Settings.jsx';
import Reports from './pages/admin/Reports.jsx';
import Logs from './pages/admin/Logs.jsx';
import { homeFor } from './lib/utils.js';

function Guard({ roles }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return <Layout />;
}

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={homeFor(user.role)} replace /> : <Login />} />
      <Route element={<Guard roles={['student']} />}>
        <Route path="/book" element={<Book />} />
        <Route path="/reservations" element={<MyReservations />} />
      </Route>
      <Route element={<Guard roles={['staff', 'admin']} />}>
        <Route path="/staff" element={<Dashboard />} />
      </Route>
      <Route element={<Guard roles={['admin']} />}>
        <Route path="/admin/resources" element={<Resources />} />
        <Route path="/admin/users" element={<Users />} />
        <Route path="/admin/settings" element={<Settings />} />
        <Route path="/admin/reports" element={<Reports />} />
        <Route path="/admin/logs" element={<Logs />} />
      </Route>
      <Route element={<Guard roles={['viewer']} />}>
        <Route path="/viewer" element={<Viewer />} />
      </Route>
      <Route path="*" element={<Navigate to={user ? homeFor(user.role) : '/login'} replace />} />
    </Routes>
  );
}
