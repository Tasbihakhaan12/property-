import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useUI } from '../context/UIContext';
import Badge from '../components/Badge';
import { Spinner, PageHead } from '../components/Spinner';

const ROLES = ['admin', 'owner', 'agent', 'tenant'];

export default function Users() {
  const { user: me } = useAuth(); const { toast, confirm } = useUI();
  const [users, setUsers] = useState(null); const [filter, setFilter] = useState('');
  const [show, setShow] = useState(false);
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', role: 'tenant' });

  const load = () => api(`/users${filter ? `?role=${filter}` : ''}`).then(setUsers).catch((e) => toast(e.message, 'error'));
  useEffect(() => { load(); }, [filter]); // eslint-disable-line

  const changeRole = async (u, role) => {
    if (!(await confirm({ title: 'Change role', message: `Change ${u.name} to ${role}?`, danger: false, confirmText: 'Change' }))) return;
    try { await api(`/users/${u._id}`, { method: 'PUT', body: { role } }); toast('Role updated'); load(); } catch (e) { toast(e.message, 'error'); }
  };
  const toggle = async (u) => {
    const to = !u.isActive;
    if (!(await confirm({ title: to ? 'Activate account' : 'Suspend account', message: `${to ? 'Activate' : 'Suspend'} ${u.name}?`, danger: !to, confirmText: to ? 'Activate' : 'Suspend' }))) return;
    try { await api(`/users/${u._id}/status`, { method: 'PATCH', body: { isActive: to } }); toast(to ? 'Account activated' : 'Account suspended'); load(); } catch (e) { toast(e.message, 'error'); }
  };
  const create = async (e) => {
    e.preventDefault();
    try { await api('/users', { method: 'POST', body: f }); toast('User created'); setShow(false); setF({ name: '', email: '', phone: '', password: '', role: 'tenant' }); load(); } catch (er) { toast(er.message, 'error'); }
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <PageHead title="Manage users" sub="Create users, change roles, activate or suspend accounts">
        <div className="flex gap-2">
          <select className="input w-40" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="">All roles</option>{ROLES.map((r) => <option key={r} value={r} className="capitalize">{r}</option>)}</select>
          <button className="btn btn-primary" onClick={() => setShow(!show)}>{show ? 'Close' : '+ Add user'}</button>
        </div>
      </PageHead>

      {show && (
        <form onSubmit={create} className="card pop mb-6 grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-5">
          <div><label className="label">Name</label><input className="input" required value={f.name} onChange={set('name')} /></div>
          <div><label className="label">Email</label><input className="input" type="email" required value={f.email} onChange={set('email')} /></div>
          <div><label className="label">Phone</label><input className="input" value={f.phone} onChange={set('phone')} /></div>
          <div><label className="label">Password</label><input className="input" type="text" required minLength={6} value={f.password} onChange={set('password')} /></div>
          <div><label className="label">Role</label><select className="input" value={f.role} onChange={set('role')}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select></div>
          <div className="sm:col-span-2 lg:col-span-5"><button className="btn btn-primary">Create user</button></div>
        </form>
      )}

      {!users ? <Spinner /> : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-4">User</th><th className="p-4">Phone</th><th className="p-4">Role</th><th className="p-4">Status</th><th className="p-4 text-right">Actions</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u._id} className="hover:bg-slate-50/60">
                  <td className="p-4"><div className="flex items-center gap-3"><img src={u.profileImageUrl || '/images/avatar.png'} alt="" className="h-9 w-9 rounded-full object-cover" /><div><p className="font-semibold">{u.name}</p><p className="text-xs text-slate-400">{u.email}</p></div></div></td>
                  <td className="p-4 text-slate-500">{u.phone || '—'}</td>
                  <td className="p-4">
                    <select className="input w-32 py-1.5" value={u.role} disabled={u._id === me._id} onChange={(e) => changeRole(u, e.target.value)}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select>
                  </td>
                  <td className="p-4"><span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${u.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{u.isActive ? 'Active' : 'Suspended'}</span></td>
                  <td className="p-4 text-right">{u._id !== me._id && <button className={`btn btn-sm ${u.isActive ? 'btn-danger' : 'btn-success'}`} onClick={() => toggle(u)}>{u.isActive ? 'Suspend' : 'Activate'}</button>}</td>
                </tr>
              ))}
              {users.length === 0 && <tr><td colSpan="5" className="p-8 text-center text-slate-400">No users found</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
