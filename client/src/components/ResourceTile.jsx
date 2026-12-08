import { Monitor, Users, Armchair } from 'lucide-react';

const ICON = { computer: Monitor, study_room: Users, study_table: Armchair };
const STATE = {
  free: ['Free', 'border-free bg-emerald-50 text-emerald-900 hover:bg-emerald-100'],
  taken: ['Taken', 'border-taken bg-red-50 text-red-900 hover:bg-red-100'],
  maintenance: ['Maintenance', 'border-slate-300 bg-slate-200 text-slate-600 hover:bg-slate-300'],
};
const DOT = { free: 'bg-free', taken: 'bg-taken', maintenance: 'bg-slate-400' };

export function Legend() {
  return (
    <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-600">
      {Object.entries(STATE).map(([k, [label]]) => <span key={k} className="flex items-center gap-1.5"><span className={`h-3 w-3 rounded-sm ${DOT[k]}`} />{label}</span>)}
    </div>
  );
}

export default function ResourceTile({ item, onClick }) {
  const [label, cls] = STATE[item.state];
  const Icon = ICON[item.type];
  return (
    <button onClick={onClick} className={`flex min-h-[104px] flex-col items-start justify-between rounded-lg border-2 p-3 text-left transition-colors ${cls}`} aria-label={`${item.name}, ${label}`}>
      <div className="flex w-full items-start justify-between">
        <Icon size={22} />
        <span className="text-[11px] font-bold">{label}</span>
      </div>
      <div>
        <p className="font-display text-base font-bold leading-tight">{item.name}</p>
        <p className="text-xs opacity-80">{item.occupant ? item.occupant : `Seats ${item.capacity}`}</p>
      </div>
    </button>
  );
}
