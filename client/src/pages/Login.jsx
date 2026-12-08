import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Library, Monitor, Users, Clock } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { Field } from '../components/ui.jsx';
import { homeFor } from '../lib/utils.js';

const DEMOS = [
  ['Student', '202210123', 'Student@12345'],
  ['Staff', 'STAFF-001', 'Staff@12345'],
  ['Admin', 'ADMIN-001', 'Admin@12345'],
  ['Viewer', 'VIEWER-001', 'Viewer@12345'],
];

export default function Login() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ studentNumber: '', password: '', fullName: '', email: '', course: '' });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const run = async (fn) => {
    setBusy(true);
    try { const u = await fn(); toast.success(`Welcome, ${u.fullName.split(' ')[0]}!`); navigate(homeFor(u.role)); }
    catch (err) { toast.error(err.message); }
    finally { setBusy(false); }
  };
  const submit = (e) => { e.preventDefault(); run(() => (mode === 'login' ? login(form.studentNumber, form.password) : register(form))); };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <section className="flex flex-col justify-between bg-forest px-8 py-10 text-white sm:px-14">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-md bg-white/15"><Library size={24} /></span>
          <p className="text-sm text-emerald-100">Cavite State University<br />Don Severino de las Alas Campus</p>
        </div>
        <div className="py-12">
          <h1 className="max-w-md font-display text-4xl font-bold leading-tight text-white sm:text-5xl">Reserve a PC or study space before you walk in.</h1>
          <p className="mt-5 max-w-md text-emerald-100">Pick an open station from the live floor grid, get a four-character code, and show it at the Main Library desk.</p>
          <ul className="mt-8 space-y-3 text-sm text-emerald-50">
            <li className="flex items-center gap-3"><Monitor size={18} className="text-gold" /> 10 computers in the E-Library Wing</li>
            <li className="flex items-center gap-3"><Users size={18} className="text-gold" /> Study rooms and quiet tables</li>
            <li className="flex items-center gap-3"><Clock size={18} className="text-gold" /> Unclaimed slots are released after the grace period</li>
          </ul>
        </div>
        <p className="text-xs text-emerald-200">CvSU Library Reserve</p>
      </section>

      <section className="flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-6 grid grid-cols-2 rounded-lg bg-slate-200 p-1 text-sm font-semibold" role="tablist">
            {[['login', 'Sign in'], ['register', 'Create account']].map(([k, l]) => (
              <button key={k} role="tab" aria-selected={mode === k} onClick={() => setMode(k)} className={`rounded-md py-2 ${mode === k ? 'bg-white text-forest shadow' : 'text-slate-600'}`}>{l}</button>
            ))}
          </div>
          <form onSubmit={submit} className="space-y-4">
            {mode === 'register' && <Field label="Full name"><input className="input" required value={form.fullName} onChange={set('fullName')} autoComplete="name" /></Field>}
            <Field label="Student number"><input className="input" required value={form.studentNumber} onChange={set('studentNumber')} placeholder="e.g. 202210123" autoComplete="username" /></Field>
            {mode === 'register' && (
              <>
                <Field label="CvSU email"><input type="email" className="input" required value={form.email} onChange={set('email')} autoComplete="email" /></Field>
                <Field label="Course"><input className="input" value={form.course} onChange={set('course')} placeholder="e.g. BSIT" /></Field>
              </>
            )}
            <Field label="Password"><input type="password" className="input" required minLength={mode === 'register' ? 8 : 1} value={form.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></Field>
            <button className="btn-primary w-full py-2.5" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
          </form>

          {import.meta.env.VITE_ENABLE_DEMO !== 'false' && (
            <div className="mt-8 border-t pt-5">
              <p className="mb-3 text-xs font-semibold text-slate-500">Try a demo account</p>
              <div className="grid grid-cols-2 gap-2">
                {DEMOS.map(([label, id, pw]) => <button key={label} className="btn-outline" disabled={busy} onClick={() => run(() => login(id, pw))}>{label}</button>)}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
