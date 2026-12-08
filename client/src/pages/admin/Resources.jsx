import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Pencil, Wrench, Trash2 } from 'lucide-react';
import { api } from '../../api.js';
import { Empty, Field, Modal, PageHeader, Spinner } from '../../components/ui.jsx';
import { TYPE_LABEL } from '../../lib/utils.js';

const BLANK = { name: '', type: 'computer', floorOrLocation: '', capacity: 1, status: 'available', features: '' };

export default function Resources() {
  const [items, setItems] = useState(null);
  const [edit, setEdit] = useState(null); // null | resource | BLANK
  const load = useCallback(() => api.get('/resources').then(setItems), []);
  useEffect(() => { load(); }, [load]);

  const toggle = async (r) => {
    const status = r.status === 'available' ? 'maintenance' : 'available';
    try { await api.put(`/resources/${r._id}`, { ...r, status }); toast.success(`${r.name} is now ${status}`); load(); } catch (e) { toast.error(e.message); }
  };
  const remove = async (r) => {
    if (!window.confirm(`Delete ${r.name}? This cannot be undone.`)) return;
    try { await api.del(`/resources/${r._id}`); toast.success(`${r.name} deleted`); load(); } catch (e) { toast.error(e.message); }
  };

  if (!items) return <Spinner />;
  return (
    <>
      <PageHeader title="Resources"><button className="btn-primary" onClick={() => setEdit(BLANK)}><Plus size={16} /> Add resource</button></PageHeader>
      {items.length === 0 ? <Empty>No resources yet. Add the first computer or study area.</Empty> : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full">
            <thead><tr>{['Name', 'Type', 'Location', 'Capacity', 'Features', 'Status', ''].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((r) => (
                <tr key={r._id}>
                  <td className="td font-semibold">{r.name}</td>
                  <td className="td">{TYPE_LABEL[r.type]}</td>
                  <td className="td">{r.floorOrLocation}</td>
                  <td className="td">{r.capacity}</td>
                  <td className="td max-w-xs text-xs text-slate-500">{r.features.join(', ')}</td>
                  <td className="td"><span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${r.status === 'available' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}>{r.status === 'available' ? 'Available' : 'Maintenance'}</span></td>
                  <td className="td"><div className="flex gap-1.5">
                    <button className="btn-outline btn-sm" onClick={() => setEdit({ ...r, features: r.features.join(', ') })}><Pencil size={13} /> Edit</button>
                    <button className="btn-outline btn-sm" onClick={() => toggle(r)}><Wrench size={13} /> {r.status === 'available' ? 'Maintenance' : 'Restore'}</button>
                    <button className="btn-danger btn-sm" onClick={() => remove(r)} aria-label={`Delete ${r.name}`}><Trash2 size={13} /></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {edit && <Form initial={edit} onClose={() => setEdit(null)} onDone={() => { setEdit(null); load(); }} />}
    </>
  );
}

function Form({ initial, onClose, onDone }) {
  const [f, setF] = useState(initial);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    const body = { name: f.name, type: f.type, floorOrLocation: f.floorOrLocation, status: f.status, capacity: Number(f.capacity),
      features: String(f.features).split(',').map((s) => s.trim()).filter(Boolean) };
    try {
      if (f._id) await api.put(`/resources/${f._id}`, body); else await api.post('/resources', body);
      toast.success(f._id ? 'Resource updated' : 'Resource added'); onDone();
    } catch (err) { toast.error(err.message); setBusy(false); }
  };
  return (
    <Modal title={f._id ? `Edit ${initial.name}` : 'Add resource'} onClose={onClose}>
      <form onSubmit={save} className="space-y-3">
        <Field label="Name"><input className="input" required value={f.name} onChange={set('name')} placeholder="PC-11, Study Room 5, Quiet Table 4" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Type"><select className="input" value={f.type} onChange={set('type')}>{Object.entries(TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Capacity"><input type="number" min={1} className="input" value={f.capacity} onChange={set('capacity')} /></Field>
        </div>
        <Field label="Floor or location"><input className="input" value={f.floorOrLocation} onChange={set('floorOrLocation')} placeholder="2nd Floor - E-Library Wing" /></Field>
        <Field label="Features (comma-separated)"><input className="input" value={f.features} onChange={set('features')} placeholder="Core i7, 16GB RAM, VS Code" /></Field>
        <Field label="Status"><select className="input" value={f.status} onChange={set('status')}><option value="available">Available</option><option value="maintenance">Maintenance</option></select></Field>
        <div className="flex justify-end gap-2 pt-1"><button type="button" className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={busy}>Save resource</button></div>
      </form>
    </Modal>
  );
}
