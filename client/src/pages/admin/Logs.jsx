import { useEffect, useState } from 'react';
import { api } from '../../api.js';
import { Empty, PageHeader, Spinner } from '../../components/ui.jsx';
import { fmtStamp } from '../../lib/utils.js';

export default function Logs() {
  const [rows, setRows] = useState(null);
  const [q, setQ] = useState('');
  useEffect(() => { api.get('/logs?limit=300').then(setRows); }, []);
  if (!rows) return <Spinner />;
  const shown = rows.filter((r) => `${r.action} ${r.details} ${r.actor?.fullName}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <PageHeader title="System activity logs"><input className="input !w-64" placeholder="Filter by action, person or detail" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter logs" /></PageHeader>
      {shown.length === 0 ? <Empty>No log entries match.</Empty> : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full">
            <thead><tr>{['Time', 'Who', 'Action', 'Details'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              {shown.map((l) => (
                <tr key={l._id}>
                  <td className="td whitespace-nowrap text-slate-500">{fmtStamp(l.timestamp)}</td>
                  <td className="td">{l.actor ? <>{l.actor.fullName} <span className="text-xs text-slate-500">({l.actor.role})</span></> : <span className="text-slate-500">System</span>}</td>
                  <td className="td font-mono text-xs font-semibold">{l.action}</td>
                  <td className="td text-slate-600">{l.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
