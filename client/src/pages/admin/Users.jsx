import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { UserPlus, Search } from 'lucide-react';
import { api } from '../../api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Empty, Field, Modal, PageHeader, Spinner } from '../../components/ui.jsx';

const ROLES = ['student', 'staff', 'admin', 'viewer'];

export default function Users() {
  const { user: me } = useAuth();
  const [rows, setRows] = useState(null);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [adding, setAdding] = useState(false);

  const load = useCallback(() => {
    const q = new URLSearchParams(Object.entries({ search, role }).filter(([, v]) => v)).toString();
    api.get(`/users?${q}`).then(setRows).catch((e) => toast.error(e.message));
  }, [search, role]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const patch = async (u, body, msg) => {
    try { await api.patch(`/users/${u._id}`, body); toast.success(msg); load(); } catch (e) { toast.error(e.message); }
  };

  return (
    <>
      <PageHeader title="Users and roles"><button className="btn-primary" onClick={() => setAdding(true)}><UserPlus size={16} /> Create account</button></PageHeader>
      <div className="mb-3 grid gap-3 sm:grid-cols-[1fr_180px]">
        <div className="relative"><Search size={15} className="absolute left-3 top-3 text-slate-400" /><input className="input pl-9" placeholder="Search name, ID or email" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search users" /></div>
        <select className="input" value={role} onChange={(e) => setRole(e.target.value)} aria-label="Filter by role"><option value="">All roles</option>{ROLES.map((r) => <option key={r}>{r}</option>)}</select>
      </div>
      {!rows ? <Spinner /> : rows.length === 0 ? <Empty>No users match your search.</Empty> : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full">
            <thead><tr>{['ID', 'Name', 'Email', 'Course', 'Role', 'Account'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((u) => {
                const self = u._id === me.id;
                return (
                  <tr key={u._id} className={u.isActive ? '' : 'bg-slate-50 text-slate-400'}>
                    <td className="td font-mono text-xs">{u.studentNumber}</td>
                    <td className="td font-semibold">{u.fullName}</td>
                    <td className="td">{u.email}</td>
                    <td className="td">{u.course}</td>
                    <td className="td">
                      <select className="input !w-28 !py-1" value={u.role} disabled={self} aria-label={`Role for ${u.fullName}`} onChange={(e) => patch(u, { role: e.target.value }, `${u.fullName} is now ${e.target.value}`)}>
                        {ROLES.map((r) => <option key={r}>{r}</option>)}
                      </select>
                    </td>
                    <td className="td">
                      <button className={u.isActive ? 'btn-danger btn-sm' : 'btn-outline btn-sm'} disabled={self} onClick={() => patch(u, { isActive: !u.isActive }, u.isActive ? 'Account deactivated' : 'Account activated')}>{u.isActive ? 'Deactivate' : 'Activate'}</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {adding && <Create onClose={() => setAdding(false)} onDone={() => { setAdding(false); load(); }} />}
    </>
  );
}

function Create({ onClose, onDone }) {
  const [f, setF] = useState({ studentNumber: '', fullName: '', email: '', course: '', role: 'staff', password: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await api.post('/users', f); toast.success('Account created'); onDone(); } catch (err) { toast.error(err.message); setBusy(false); }
  };
  return (
    <Modal title="Create account" onClose={onClose}>
      <form onSubmit={save} className="space-y-3">
        <Field label="Student or staff ID"><input className="input" required value={f.studentNumber} onChange={set('studentNumber')} /></Field>
        <Field label="Full name"><input className="input" required value={f.fullName} onChange={set('fullName')} /></Field>
        <Field label="Email"><input type="email" className="input" required value={f.email} onChange={set('email')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Role"><select className="input" value={f.role} onChange={set('role')}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select></Field>
          <Field label="Course or office"><input className="input" value={f.course} onChange={set('course')} /></Field>
        </div>
        <Field label="Temporary password (8+ characters)"><input type="password" minLength={8} className="input" required value={f.password} onChange={set('password')} autoComplete="new-password" /></Field>
        <div className="flex justify-end gap-2"><button type="button" className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={busy}>Create account</button></div>
      </form>
    </Modal>
  );
}
