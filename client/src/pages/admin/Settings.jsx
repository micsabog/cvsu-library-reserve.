import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { api } from '../../api.js';
import { Field, PageHeader, Spinner } from '../../components/ui.jsx';

export default function Settings() {
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.get('/settings').then(setF); }, []);
  if (!f) return <Spinner />;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      const { openTime, closeTime, maxHoursPerReservation, maxActiveBookingsPerUser, gracePeriodMinutes, advanceBookingDays } = f;
      setF(await api.put('/settings', { openTime, closeTime, maxHoursPerReservation, maxActiveBookingsPerUser, gracePeriodMinutes, advanceBookingDays }));
      toast.success('Rules saved. They apply to new bookings right away.');
    } catch (err) { toast.error(err.message); }
    setBusy(false);
  };

  return (
    <>
      <PageHeader title="Library rules and schedule" />
      <form onSubmit={save} className="card max-w-2xl space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Opens at"><input type="time" className="input" required value={f.openTime} onChange={set('openTime')} /></Field>
          <Field label="Closes at"><input type="time" className="input" required value={f.closeTime} onChange={set('closeTime')} /></Field>
          <Field label="Longest reservation (hours)"><input type="number" step="0.5" min="0.5" className="input" required value={f.maxHoursPerReservation} onChange={set('maxHoursPerReservation')} /></Field>
          <Field label="Active bookings per student"><input type="number" min="1" className="input" required value={f.maxActiveBookingsPerUser} onChange={set('maxActiveBookingsPerUser')} /></Field>
          <Field label="No-show grace period (minutes)"><input type="number" min="0" className="input" required value={f.gracePeriodMinutes} onChange={set('gracePeriodMinutes')} /></Field>
          <Field label="Book up to (days ahead)"><input type="number" min="0" className="input" required value={f.advanceBookingDays} onChange={set('advanceBookingDays')} /></Field>
        </div>
        <p className="text-sm text-slate-500">Confirmed reservations that nobody checks in within the grace period are marked as no-shows and the slot opens up again.</p>
        <button className="btn-primary" disabled={busy}>Save rules</button>
      </form>
    </>
  );
}
