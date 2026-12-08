import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CalendarClock, MapPin } from 'lucide-react';
import { api } from '../../api.js';
import { Modal, Spinner, PageHeader, StatusBadge, Empty, Field } from '../../components/ui.jsx';
import { fmtDate, t12, todayStr, addDays } from '../../lib/utils.js';

const LIVE = ['pending', 'confirmed', 'checked_in'];

export default function MyReservations() {
  const [items, setItems] = useState(null);
  const [settings, setSettings] = useState(null);
  const [moving, setMoving] = useState(null);

  const load = useCallback(() => api.get('/reservations/mine').then(setItems), []);
  useEffect(() => { load(); api.get('/settings').then(setSettings); }, [load]);

  const cancel = async (r) => {
    if (!window.confirm(`Cancel ${r.resource?.name} on ${fmtDate(r.date)}?`)) return;
    try { await api.patch(`/reservations/${r._id}/cancel`); toast.success('Reservation cancelled'); load(); }
    catch (e) { toast.error(e.message); }
  };

  if (!items) return <Spinner />;
  const live = items.filter((r) => LIVE.includes(r.status));
  const past = items.filter((r) => !LIVE.includes(r.status));

  return (
    <>
      <PageHeader title="My reservations" />
      <h2 className="mb-3 text-lg font-bold">Upcoming and active</h2>
      {live.length === 0 ? <Empty>You have no active reservations. Head to Book a Slot to reserve a PC or study space.</Empty> : (
        <div className="grid gap-4 md:grid-cols-2">{live.map((r) => <Card key={r._id} r={r} onCancel={cancel} onMove={setMoving} />)}</div>
      )}
      {past.length > 0 && (
        <>
          <h2 className="mb-3 mt-8 text-lg font-bold">History</h2>
          <div className="grid gap-4 md:grid-cols-2">{past.map((r) => <Card key={r._id} r={r} />)}</div>
        </>
      )}
      {moving && settings && <Reschedule r={moving} settings={settings} onClose={() => setMoving(null)} onDone={() => { setMoving(null); load(); }} />}
    </>
  );
}

function Card({ r, onCancel, onMove }) {
  const editable = ['pending', 'confirmed'].includes(r.status);
  return (
    <article className="card flex items-stretch justify-between gap-4">
      <div className="min-w-0">
        <div className="mb-2 flex items-center gap-2"><h3 className="truncate text-lg font-bold">{r.resource?.name || 'Removed resource'}</h3><StatusBadge status={r.status} /></div>
        <p className="flex items-center gap-1.5 text-sm text-slate-600"><CalendarClock size={14} /> {fmtDate(r.date)}, {t12(r.startTime)} to {t12(r.endTime)}</p>
        {r.resource?.floorOrLocation && <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500"><MapPin size={14} /> {r.resource.floorOrLocation}</p>}
        {r.purpose && <p className="mt-1 text-sm text-slate-500">{r.purpose}</p>}
        {editable && (
          <div className="mt-3 flex gap-2">
            <button className="btn-outline btn-sm" onClick={() => onMove(r)}>Reschedule</button>
            <button className="btn-danger btn-sm" onClick={() => onCancel(r)}>Cancel</button>
          </div>
        )}
      </div>
      <div className={`flex shrink-0 flex-col items-center justify-center rounded-md border-2 border-dashed px-4 ${editable || r.status === 'checked_in' ? 'border-forest bg-forest-tint' : 'border-slate-300 bg-slate-50 text-slate-400'}`}>
        <span className="text-xs font-semibold">Desk code</span>
        <span className="font-mono text-3xl font-bold tracking-widest">{r.code}</span>
      </div>
    </article>
  );
}

function Reschedule({ r, settings, onClose, onDone }) {
  const [form, setForm] = useState({ date: r.date, startTime: r.startTime, endTime: r.endTime });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await api.patch(`/reservations/${r._id}/reschedule`, form); toast.success('Rescheduled. Staff will approve the new time.'); onDone(); }
    catch (err) { toast.error(err.message); setBusy(false); }
  };
  return (
    <Modal title={`Reschedule ${r.resource?.name}`} onClose={onClose}>
      <form onSubmit={save} className="space-y-3">
        <Field label="Date"><input type="date" required className="input" value={form.date} min={todayStr()} max={addDays(todayStr(), settings.advanceBookingDays)} onChange={set('date')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Start"><input type="time" required step={1800} className="input" value={form.startTime} min={settings.openTime} max={settings.closeTime} onChange={set('startTime')} /></Field>
          <Field label="End"><input type="time" required step={1800} className="input" value={form.endTime} min={settings.openTime} max={settings.closeTime} onChange={set('endTime')} /></Field>
        </div>
        <p className="text-xs text-slate-500">Open {t12(settings.openTime)} to {t12(settings.closeTime)}, up to {settings.maxHoursPerReservation} hr. A new time needs staff approval again.</p>
        <div className="flex justify-end gap-2"><button type="button" className="btn-outline" onClick={onClose}>Keep current time</button><button className="btn-primary" disabled={busy}>Save new time</button></div>
      </form>
    </Modal>
  );
}
