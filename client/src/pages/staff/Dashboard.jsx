import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Search, TimerReset } from 'lucide-react';
import { api } from '../../api.js';
import { Empty, PageHeader, Spinner, StatusBadge } from '../../components/ui.jsx';
import ResourceMonitor from '../../components/ResourceMonitor.jsx';
import { fmtDate, t12 } from '../../lib/utils.js';

const ACTIONS = {
  pending: [['approve', 'Approve', 'btn-primary'], ['reject', 'Reject', 'btn-danger']],
  confirmed: [['checkin', 'Check in', 'btn-primary'], ['noshow', 'No-show', 'btn-danger']],
  checked_in: [['complete', 'Mark complete', 'btn-primary']],
};
const KPI = [['todays', "Today's reservations", 'border-forest'], ['checkedIn', 'Checked in', 'border-sky-500'], ['pending', 'Pending approvals', 'border-gold'], ['noShows', 'No-shows today', 'border-taken']];

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [rows, setRows] = useState(null);
  const [f, setF] = useState({ search: '', status: '', date: '' });

  const loadStats = useCallback(async () => {
    try { setStats(await api.get('/reservations/stats')); }
    catch (e) { toast.error(e.message); }
  }, []);
  const loadRows = useCallback(() => {
    const q = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
    api.get(`/reservations?${q}`).then(setRows).catch((e) => toast.error(e.message));
  }, [f]);

  useEffect(() => { const t = setTimeout(loadRows, 250); return () => clearTimeout(t); }, [loadRows]);
  useEffect(() => { loadStats(); const t = setInterval(() => { loadStats(); loadRows(); }, 30000); return () => clearInterval(t); }, [loadStats, loadRows]);

  const act = async (r, action, label) => {
    try { await api.patch(`/reservations/${r._id}/status`, { action }); toast.success(`${label}: ${r.code}`); await Promise.all([loadRows(), loadStats()]); }
    catch (e) { toast.error(e.message); }
  };
  const release = async () => {
    try { const { released } = await api.post('/reservations/release'); await Promise.all([loadRows(), loadStats()]); toast.success(released ? `${released} unclaimed slot(s) released` : 'Nothing to release right now'); }
    catch (e) { toast.error(e.message); }
  };

  return (
    <>
      <PageHeader title="Staff dashboard"><button className="btn-outline" onClick={release}><TimerReset size={16} /> Release unclaimed slots</button></PageHeader>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {KPI.map(([k, label, border]) => (
          <div key={k} className={`card border-l-4 ${border}`}>
            <p className="text-sm text-slate-500">{label}</p>
            <p className="font-display text-3xl font-bold text-slate-800">{stats ? stats[k] : '–'}</p>
          </div>
        ))}
      </div>

      <section className="mb-8">
        <h2 className="mb-3 text-xl font-bold">Reservations</h2>
        <div className="mb-3 grid gap-3 sm:grid-cols-[1fr_180px_170px_auto]">
          <div className="relative"><Search size={15} className="absolute left-3 top-3 text-slate-400" /><input className="input pl-9" placeholder="Search code, student name or number" value={f.search} onChange={(e) => setF({ ...f, search: e.target.value })} aria-label="Search reservations" /></div>
          <select className="input" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })} aria-label="Filter by status">
            <option value="">All statuses</option>
            {['pending', 'confirmed', 'checked_in', 'completed', 'cancelled', 'no_show'].map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <input type="date" className="input" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} aria-label="Filter by date" />
          <button className="btn-outline" onClick={() => setF({ search: '', status: '', date: '' })}>Clear</button>
        </div>
        {!rows ? <Spinner /> : rows.length === 0 ? <Empty>No reservations match these filters.</Empty> : (
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
            <table className="w-full">
              <thead><tr>{['Code', 'Student', 'Resource', 'When', 'Status', 'Actions'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50">
                    <td className="td font-mono text-base font-bold tracking-wider">{r.code}</td>
                    <td className="td"><p className="font-semibold">{r.user?.fullName}</p><p className="text-xs text-slate-500">{r.user?.studentNumber} · {r.user?.course}</p></td>
                    <td className="td">{r.resource?.name}{r.groupSize > 1 && <span className="text-xs text-slate-500"> · {r.groupSize} people</span>}</td>
                    <td className="td whitespace-nowrap">{fmtDate(r.date)}<br /><span className="text-xs text-slate-500">{t12(r.startTime)} to {t12(r.endTime)}</span></td>
                    <td className="td"><StatusBadge status={r.status} /></td>
                    <td className="td"><div className="flex flex-wrap gap-1.5">{(ACTIONS[r.status] || []).map(([a, l, c]) => <button key={a} className={`${c} btn-sm`} onClick={() => act(r, a, l)}>{l}</button>)}</div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ResourceMonitor />
    </>
  );
}
