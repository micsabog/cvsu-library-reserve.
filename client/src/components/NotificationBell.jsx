import { useEffect, useRef, useState, useCallback } from 'react';
import { Bell } from 'lucide-react';
import { api } from '../api.js';
import { fmtStamp } from '../lib/utils.js';

export default function NotificationBell() {
  const [data, setData] = useState({ items: [], unread: 0 });
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  const load = useCallback(() => api.get('/notifications').then(setData).catch(() => {}), []);
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, [load]);
  useEffect(() => {
    const close = (e) => box.current && !box.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const toggle = () => { setOpen((o) => !o); if (!open) load(); };
  const markAll = async () => { await api.patch('/notifications/read-all'); load(); };

  return (
    <div className="relative" ref={box}>
      <button onClick={toggle} className="relative rounded-full p-2 text-white hover:bg-white/10" aria-label={`Notifications, ${data.unread} unread`}>
        <Bell size={20} />
        {data.unread > 0 && <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-slate-900">{data.unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 max-w-[90vw] rounded-lg border border-slate-200 bg-white text-slate-800 shadow-xl">
          <div className="flex items-center justify-between border-b px-4 py-2.5">
            <span className="text-sm font-bold">Notifications</span>
            {data.unread > 0 && <button onClick={markAll} className="text-xs font-semibold text-forest hover:underline">Mark all read</button>}
          </div>
          <ul className="max-h-80 divide-y overflow-y-auto">
            {data.items.length === 0 && <li className="px-4 py-8 text-center text-sm text-slate-500">Nothing new. Booking updates show up here.</li>}
            {data.items.map((n) => (
              <li key={n._id} className={`px-4 py-3 text-sm ${n.isRead ? '' : 'bg-amber-50'}`}>
                <p>{n.message}</p>
                <p className="mt-1 text-xs text-slate-500">{fmtStamp(n.createdAt)}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
