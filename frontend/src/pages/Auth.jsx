import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useUI } from '../context/UIContext';

const demos = [
  ['Admin', 'admin@rental.com', 'Admin@123'], ['Owner', 'owner@rental.com', 'Owner@123'],
  ['Agent', 'agent@rental.com', 'Agent@123'], ['Tenant', 'tenant@rental.com', 'Tenant@123'],
];

function Shell({ title, sub, children }) {
  return (
    <div className="mx-auto grid max-w-5xl items-stretch gap-0 px-4 py-10 md:grid-cols-2">
      <div className="relative hidden overflow-hidden rounded-l-3xl md:block">
        <img src="/images/hero.png" alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-indigo-950/45 to-slate-950/30" />
        <div className="relative flex h-full flex-col justify-end p-8 text-white">
          <img src="/images/logo.png" alt="" className="mb-4 h-14 w-14" />
          <h2 className="text-3xl font-extrabold">Find your perfect rental</h2>
          <p className="mt-2 text-indigo-100">Owners, agents and tenants — all in one portal.</p>
        </div>
      </div>
      <div className="card rounded-3xl p-6 sm:p-8 md:rounded-l-none">
        <h1 className="text-2xl font-extrabold">{title}</h1>
        <p className="mb-6 mt-1 text-sm text-slate-500">{sub}</p>
        {children}
      </div>
    </div>
  );
}

export function Login() {
  const { login } = useAuth(); const { toast } = useUI();
  const nav = useNavigate(); const loc = useLocation();
  const [f, setF] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      const u = await login(f.email, f.password);
      toast(`Welcome back, ${u.name}!`);
      nav(loc.state?.from || (u.role === 'tenant' ? '/' : '/dashboard'), { replace: true });
    } catch (err) { toast(err.message, 'error'); } finally { setBusy(false); }
  };
  return (
    <Shell title="Welcome back" sub="Login to manage your rentals">
      <form onSubmit={submit} className="space-y-4">
        <div><label className="label">Email</label><input className="input" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="you@example.com" /></div>
        <div><label className="label">Password</label><input className="input" type="password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} placeholder="••••••••" /></div>
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'Signing in...' : 'Login'}</button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-500">No account? <Link className="font-semibold text-indigo-600" to="/register">Sign up</Link></p>
      <div className="mt-6 rounded-xl bg-slate-50 p-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Demo accounts (click to fill)</p>
        <div className="grid grid-cols-2 gap-2">
          {demos.map(([n, email, password]) => (
            <button key={n} type="button" className="btn btn-ghost btn-sm" onClick={() => setF({ email, password })}>{n}</button>
          ))}
        </div>
      </div>
    </Shell>
  );
}

export function Register() {
  const { register } = useAuth(); const { toast } = useUI(); const nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', role: 'tenant' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try { const u = await register(f); toast('Account created!'); nav(u.role === 'tenant' ? '/' : '/dashboard', { replace: true }); }
    catch (err) { toast(err.message, 'error'); } finally { setBusy(false); }
  };
  return (
    <Shell title="Create account" sub="Join as a tenant, owner or agent">
      <form onSubmit={submit} className="space-y-4">
        <div><label className="label">Full name</label><input className="input" required minLength={2} value={f.name} onChange={set('name')} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">Email</label><input className="input" type="email" required value={f.email} onChange={set('email')} /></div>
          <div><label className="label">Phone</label><input className="input" value={f.phone} onChange={set('phone')} placeholder="03xx-xxxxxxx" /></div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">Password</label><input className="input" type="password" required minLength={6} value={f.password} onChange={set('password')} /></div>
          <div><label className="label">I am a</label>
            <select className="input" value={f.role} onChange={set('role')}><option value="tenant">Tenant</option><option value="owner">Property Owner</option><option value="agent">Agent</option></select></div>
        </div>
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'Creating...' : 'Sign up'}</button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-500">Already registered? <Link className="font-semibold text-indigo-600" to="/login">Login</Link></p>
    </Shell>
  );
}
