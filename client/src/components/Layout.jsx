import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LogOut, Library } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import NotificationBell from './NotificationBell.jsx';

const NAV = {
  student: [['/book', 'Book a Slot'], ['/reservations', 'My Reservations']],
  staff: [['/staff', 'Dashboard']],
  admin: [['/staff', 'Dashboard'], ['/admin/resources', 'Resources'], ['/admin/users', 'Users'], ['/admin/settings', 'Rules & Schedule'], ['/admin/reports', 'Reports'], ['/admin/logs', 'Activity Logs']],
  viewer: [['/viewer', 'Overview']],
};
const ROLE_LABEL = { student: 'Student', staff: 'Library Staff', admin: 'Administrator', viewer: 'Viewer' };

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="min-h-screen">
      <header className="no-print bg-forest text-white shadow">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-white/15"><Library size={20} /></span>
            <div className="leading-tight">
              <p className="font-display text-lg font-bold">CvSU Library Reserve</p>
              <p className="hidden text-xs text-emerald-100 sm:block">Don Severino de las Alas Campus · Main Library</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="mr-1 hidden text-right leading-tight sm:block">
              <p className="text-sm font-semibold">{user.fullName}</p>
              <p className="text-xs text-emerald-100">{ROLE_LABEL[user.role]}</p>
            </div>
            <NotificationBell />
            <button onClick={() => { logout(); navigate('/login'); }} className="rounded-full p-2 hover:bg-white/10" aria-label="Sign out"><LogOut size={20} /></button>
          </div>
        </div>
        <nav className="bg-forest-light/60" aria-label="Main">
          <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-3">
            {NAV[user.role].map(([to, label]) => (
              <NavLink key={to} to={to} className={({ isActive }) => `whitespace-nowrap border-b-4 px-3 py-2.5 text-sm font-semibold ${isActive ? 'border-gold text-white' : 'border-transparent text-emerald-100 hover:text-white'}`}>{label}</NavLink>
            ))}
          </div>
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6"><Outlet /></main>
    </div>
  );
}
