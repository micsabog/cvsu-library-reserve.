import { X, Loader2 } from 'lucide-react';
import { useEffect } from 'react';

export const STATUS = {
  pending: ['Pending', 'bg-amber-100 text-amber-800 ring-amber-300'],
  confirmed: ['Confirmed', 'bg-emerald-100 text-emerald-800 ring-emerald-300'],
  checked_in: ['Checked In', 'bg-sky-100 text-sky-800 ring-sky-300'],
  completed: ['Completed', 'bg-slate-100 text-slate-700 ring-slate-300'],
  cancelled: ['Cancelled', 'bg-red-100 text-red-700 ring-red-300'],
  no_show: ['No-show', 'bg-orange-100 text-orange-800 ring-orange-300'],
};

export const StatusBadge = ({ status }) => {
  const [label, cls] = STATUS[status] || [status, 'bg-slate-100 text-slate-700 ring-slate-300'];
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${cls}`}>{label}</span>;
};

export const Spinner = () => <div className="flex justify-center py-12 text-forest"><Loader2 className="animate-spin" size={28} aria-label="Loading" /></div>;

export const Empty = ({ children }) => <div className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">{children}</div>;

export const PageHeader = ({ title, children }) => (
  <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
    <h1 className="text-2xl font-bold">{title}</h1>
    <div className="no-print flex flex-wrap gap-2">{children}</div>
  </div>
);

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`max-h-[92vh] w-full overflow-y-auto rounded-t-xl bg-white shadow-xl sm:rounded-xl ${wide ? 'sm:max-w-2xl' : 'sm:max-w-md'}`}>
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <h2 className="text-lg font-bold">{title}</h2>
          <button onClick={onClose} className="rounded p-1 text-slate-500 hover:bg-slate-100" aria-label="Close"><X size={18} /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export const Field = ({ label, children }) => <label className="block"><span className="label">{label}</span>{children}</label>;
