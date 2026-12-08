import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { api } from '../api.js';
import { todayStr, nowHHmm, fromMin, toMin, TYPE_LABEL } from '../lib/utils.js';
import ResourceTile, { Legend } from './ResourceTile.jsx';
import { Modal, Spinner } from './ui.jsx';

/** Live view of what is occupied right now. Refreshes every 30 seconds. */
export default function ResourceMonitor() {
  const [items, setItems] = useState(null);
  const [sel, setSel] = useState(null);

  const load = useCallback(() => {
    const now = nowHHmm();
    const end = fromMin(Math.min(toMin(now) + 1, 23 * 60 + 59));
    const start = end === now ? fromMin(toMin(now) - 1) : now;
    api.get(`/resources/availability?date=${todayStr()}&startTime=${start}&endTime=${end}`).then(setItems).catch(() => setItems([]));
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, [load]);

  if (!items) return <Spinner />;
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Live facility monitor</h2>
        <div className="flex items-center gap-4"><Legend /><button className="btn-outline btn-sm" onClick={load}><RefreshCw size={13} /> Refresh</button></div>
      </div>
      {Object.keys(TYPE_LABEL).map((type) => {
        const group = items.filter((i) => i.type === type);
        if (!group.length) return null;
        const free = group.filter((i) => i.state === 'free').length;
        return (
          <div key={type} className="mb-5">
            <p className="mb-2 text-sm font-semibold text-slate-600">{TYPE_LABEL[type]}s · {free} of {group.length} free right now</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
              {group.map((i) => <ResourceTile key={i._id} item={i} onClick={() => setSel(i)} />)}
            </div>
          </div>
        );
      })}
      {sel && (
        <Modal title={sel.name} onClose={() => setSel(null)}>
          <dl className="space-y-2 text-sm">
            <Row k="Type" v={TYPE_LABEL[sel.type]} />
            <Row k="Location" v={sel.floorOrLocation || 'Not set'} />
            <Row k="Capacity" v={sel.capacity} />
            <Row k="Right now" v={{ free: 'Free', taken: 'In use or reserved', maintenance: 'Under maintenance' }[sel.state]} />
            {sel.occupant && <Row k="Reserved by" v={`${sel.occupant} (${sel.code})`} />}
            <Row k="Features" v={sel.features?.join(', ') || 'None listed'} />
          </dl>
        </Modal>
      )}
    </section>
  );
}

const Row = ({ k, v }) => <div className="flex justify-between gap-4 border-b border-slate-100 pb-2"><dt className="text-slate-500">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>;
