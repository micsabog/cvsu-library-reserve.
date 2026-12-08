import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { MapPin, Users, Cpu } from 'lucide-react';
import { api } from '../../api.js';
import { Modal, Spinner, PageHeader, Field, Empty } from '../../components/ui.jsx';
import ResourceTile, { Legend } from '../../components/ResourceTile.jsx';
import { todayStr, addDays, toMin, fromMin, t12, fmtDate, TYPE_LABEL } from '../../lib/utils.js';

const PURPOSES = ['Thesis Research', 'Coding / Capstone', 'Online Class', 'Group Study', 'Review / Self-study', 'Other'];

export default function Book() {
  const [settings, setSettings] = useState(null);
  const [type, setType] = useState('computer');
  const [date, setDate] = useState(todayStr());
  const [start, setStart] = useState('');
  const [duration, setDuration] = useState(60);
  const [items, setItems] = useState(null);
  const [selected, setSelected] = useState(null);

  useEffect(() => { api.get('/settings').then(setSettings); }, []);

  const durations = useMemo(() => {
    if (!settings) return [];
    const out = [];
    for (let m = 30; m <= settings.maxHoursPerReservation * 60; m += 30) out.push(m);
    return out;
  }, [settings]);

  const startOptions = useMemo(() => {
    if (!settings) return [];
    const open = toMin(settings.openTime), close = toMin(settings.closeTime);
    const nowM = new Date().getHours() * 60 + new Date().getMinutes();
    const out = [];
    for (let m = open; m + duration <= close; m += 30) if (date !== todayStr() || m + duration > nowM) out.push(fromMin(m));
    return out;
  }, [settings, duration, date]);

  useEffect(() => {
    if (!startOptions.length) setStart('');
    else if (!startOptions.includes(start)) setStart(startOptions[0]);
  }, [startOptions, start]);

  const end = start ? fromMin(toMin(start) + duration) : '';
  const load = useCallback(() => {
    if (!start) { setItems([]); return; }
    setItems(null);
    api.get(`/resources/availability?type=${type}&date=${date}&startTime=${start}&endTime=${end}`).then(setItems).catch((e) => { toast.error(e.message); setItems([]); });
  }, [type, date, start, end]);
  useEffect(() => { load(); }, [load]);

  if (!settings) return <Spinner />;
  const free = items?.filter((i) => i.state === 'free').length ?? 0;

  return (
    <>
      <PageHeader title="Book a slot" />
      <div className="card mb-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Resource type">
          <select className="input" value={type} onChange={(e) => setType(e.target.value)}>
            {Object.entries(TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
        <Field label="Date"><input type="date" className="input" value={date} min={todayStr()} max={addDays(todayStr(), settings.advanceBookingDays)} onChange={(e) => e.target.value && setDate(e.target.value)} /></Field>
        <Field label="Start time">
          <select className="input" value={start} onChange={(e) => setStart(e.target.value)}>
            {startOptions.map((s) => <option key={s} value={s}>{t12(s)}</option>)}
          </select>
        </Field>
        <Field label="Length">
          <select className="input" value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
            {durations.map((m) => <option key={m} value={m}>{m >= 60 ? `${Math.floor(m / 60)} hr${m % 60 ? ' 30 min' : ''}` : '30 min'}</option>)}
          </select>
        </Field>
      </div>

      {!startOptions.length ? <Empty>No time slots are left on {fmtDate(date)}. Try another date.</Empty> : (
        <>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-slate-600">{fmtDate(date)} · {t12(start)} to {t12(end)} · <strong>{items ? `${free} free` : '…'}</strong></p>
            <Legend />
          </div>
          {!items ? <Spinner /> : items.length === 0 ? <Empty>No {TYPE_LABEL[type].toLowerCase()}s have been added yet.</Empty> : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {items.map((i) => <ResourceTile key={i._id} item={i} onClick={() => setSelected(i)} />)}
            </div>
          )}
        </>
      )}

      {selected && <BookingModal item={selected} slot={{ date, startTime: start, endTime: end }} onClose={() => setSelected(null)} onDone={() => { setSelected(null); load(); }} />}
    </>
  );
}

function BookingModal({ item, slot, onClose, onDone }) {
  const [groupSize, setGroupSize] = useState(1);
  const [purpose, setPurpose] = useState(PURPOSES[0]);
  const [busy, setBusy] = useState(false);
  const free = item.state === 'free';

  const confirm = async () => {
    setBusy(true);
    try {
      const r = await api.post('/reservations', { resource: item._id, ...slot, groupSize, purpose });
      toast.success(`Request sent. Your code is ${r.code}`, { duration: 6000 });
      onDone();
    } catch (e) { toast.error(e.message); setBusy(false); }
  };

  return (
    <Modal title={item.name} onClose={onClose}>
      <div className="space-y-2 text-sm text-slate-700">
        <p className="flex items-center gap-2"><MapPin size={15} /> {item.floorOrLocation || 'Main Library'}</p>
        <p className="flex items-center gap-2"><Users size={15} /> Fits {item.capacity} {item.capacity === 1 ? 'person' : 'people'}</p>
        {item.features?.length > 0 && <p className="flex items-start gap-2"><Cpu size={15} className="mt-0.5 shrink-0" /> {item.features.join(' · ')}</p>}
      </div>
      <div className="my-4 rounded-md bg-slate-100 px-3 py-2 text-sm font-semibold">{fmtDate(slot.date)}, {t12(slot.startTime)} to {t12(slot.endTime)}</div>

      {!free ? (
        <p className="rounded-md bg-slate-100 p-3 text-sm text-slate-700">
          {item.state === 'taken' ? 'Someone has already reserved this for your chosen time. Pick another station or change the time.' : 'This resource is under maintenance and cannot be booked.'}
        </p>
      ) : (
        <div className="space-y-3">
          {item.capacity > 1 && <Field label="Group size"><input type="number" className="input" min={1} max={item.capacity} value={groupSize} onChange={(e) => setGroupSize(Math.max(1, Math.min(item.capacity, Number(e.target.value) || 1)))} /></Field>}
          <Field label="Purpose"><select className="input" value={purpose} onChange={(e) => setPurpose(e.target.value)}>{PURPOSES.map((p) => <option key={p}>{p}</option>)}</select></Field>
          <p className="text-xs text-slate-500">Library staff approve requests. You'll get a notification and a code to show at the desk.</p>
          <div className="flex justify-end gap-2 pt-1">
            <button className="btn-outline" onClick={onClose}>Back</button>
            <button className="btn-primary" disabled={busy} onClick={confirm}>{busy ? 'Booking…' : 'Confirm booking'}</button>
          </div>
        </div>
      )}
    </Modal>
  );
}
