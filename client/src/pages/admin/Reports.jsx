import { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { api } from '../../api.js';
import { PageHeader, Spinner } from '../../components/ui.jsx';
import { TYPE_LABEL, downloadCSV, t12, todayStr } from '../../lib/utils.js';

export default function Reports({ embedded }) {
  const [days, setDays] = useState(30);
  const [d, setD] = useState(null);
  useEffect(() => { setD(null); api.get(`/reports/summary?days=${days}`).then(setD); }, [days]);

  const exportCsv = () => downloadCSV(`cvsu-library-report-${todayStr()}.csv`, [
    ['CvSU Library Reserve usage report', `Last ${d.days} days`], [],
    ['Summary'], ['Total reservations', d.total], ['No-show rate (%)', d.noShowRate],
    ...Object.entries(d.byStatus).map(([k, v]) => [`Status: ${k}`, v]), [],
    ['Busiest hours'], ['Hour', 'Bookings'], ...d.busiestHours.map((h) => [t12(`${h.hour}:00`), h.count]), [],
    ['Most-used resources'], ['Resource', 'Type', 'Bookings'], ...d.mostUsed.map((r) => [r.name, TYPE_LABEL[r.type] || '', r.count]),
  ]);

  const controls = (
    <>
      <select className="input !w-36" value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Report period">
        {[7, 14, 30, 90].map((n) => <option key={n} value={n}>Last {n} days</option>)}
      </select>
      <button className="btn-outline" onClick={() => window.print()}><Printer size={16} /> Print</button>
      <button className="btn-primary" disabled={!d} onClick={exportCsv}><Download size={16} /> Export CSV</button>
    </>
  );

  if (!d) return <>{embedded ? <h2 className="mb-3 text-xl font-bold">Usage report</h2> : <PageHeader title="Usage reports and analytics" />}<Spinner /></>;
  const peak = Math.max(1, ...d.busiestHours.map((h) => h.count));
  const maxUse = Math.max(1, ...d.mostUsed.map((r) => r.count));
  const inv = (type, status) => d.inventory.filter((i) => i.type === type && (!status || i.status === status)).reduce((s, i) => s + i.count, 0);

  return (
    <>
      {embedded ? <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><h2 className="text-xl font-bold">Usage report</h2><div className="no-print flex gap-2">{controls}</div></div>
        : <PageHeader title="Usage reports and analytics">{controls}</PageHeader>}

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label={`Reservations, last ${d.days} days`} value={d.total} />
        <Stat label="Completed" value={d.byStatus.completed || 0} />
        <Stat label="No-show rate" value={`${d.noShowRate}%`} tone="text-taken" />
        <Stat label="Cancelled" value={d.byStatus.cancelled || 0} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <h3 className="mb-4 text-lg font-bold">Busiest hours</h3>
          <div className="flex h-48 items-end gap-1.5" role="img" aria-label="Bookings per hour of the day">
            {d.busiestHours.map((h) => (
              <div key={h.hour} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="text-[10px] text-slate-500">{h.count || ''}</span>
                <div className="flex w-full flex-1 items-end">
                  <div className="w-full rounded-t bg-forest-light" style={{ height: `${(h.count / peak) * 100}%`, minHeight: h.count ? 3 : 0 }} />
                </div>
                <span className="text-[10px] text-slate-500">{h.hour % 12 || 12}{h.hour < 12 ? 'a' : 'p'}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="card">
          <h3 className="mb-4 text-lg font-bold">Most-used resources</h3>
          {d.mostUsed.length === 0 ? <p className="text-sm text-slate-500">No bookings in this period.</p> : (
            <ul className="space-y-2.5">
              {d.mostUsed.map((r) => (
                <li key={r.name} className="grid grid-cols-[110px_1fr_36px] items-center gap-3 text-sm">
                  <span className="truncate font-semibold">{r.name}</span>
                  <span className="h-3 rounded bg-slate-100"><span className="block h-3 rounded bg-gold" style={{ width: `${(r.count / maxUse) * 100}%` }} /></span>
                  <span className="text-right text-slate-600">{r.count}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card lg:col-span-2">
          <h3 className="mb-3 text-lg font-bold">Inventory</h3>
          <table className="w-full">
            <thead><tr>{['Type', 'Total', 'Available', 'Under maintenance'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              {Object.entries(TYPE_LABEL).map(([t, label]) => <tr key={t}><td className="td font-semibold">{label}s</td><td className="td">{inv(t)}</td><td className="td">{inv(t, 'available')}</td><td className="td">{inv(t, 'maintenance')}</td></tr>)}
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}

const Stat = ({ label, value, tone = 'text-slate-800' }) => (
  <div className="card"><p className="text-sm text-slate-500">{label}</p><p className={`font-display text-3xl font-bold ${tone}`}>{value}</p></div>
);
