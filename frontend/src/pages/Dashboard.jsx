import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { Spinner, PageHead } from '../components/Spinner';

const quick = {
  admin: [['/admin/listings', '🏘 Review listings'], ['/admin/users', '👥 Manage users'], ['/requests', '📨 Inquiries & visits']],
  owner: [['/properties/new', '➕ Add new listing'], ['/my-properties', '🏠 My properties'], ['/requests', '📨 Inquiries & visits']],
  agent: [['/my-properties', '🏠 Assigned properties'], ['/requests', '📨 Manage requests']],
  tenant: [['/', '🔍 Search properties'], ['/requests', '📅 My inquiries & visits']],
};
const colors = ['from-indigo-500 to-indigo-700', 'from-emerald-500 to-teal-600', 'from-amber-500 to-orange-600', 'from-rose-500 to-pink-600', 'from-sky-500 to-blue-600', 'from-violet-500 to-purple-600'];

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null); const [err, setErr] = useState('');
  useEffect(() => { api('/stats').then(setStats).catch((e) => setErr(e.message)); }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <PageHead title={`Welcome, ${user.name} 👋`} sub={`You are logged in as ${user.role}.`} />
      {err && <div className="mb-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{err}</div>}
      {!stats ? <Spinner /> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.cards.map((c, i) => (
            <div key={c.label} className={`pop rounded-2xl bg-gradient-to-br ${colors[i % colors.length]} p-5 text-white shadow-lg`}>
              <p className="text-sm font-medium opacity-90">{c.label}</p>
              <p className="mt-2 text-4xl font-extrabold">{c.value}</p>
            </div>
          ))}
        </div>
      )}
      <h2 className="mb-3 mt-10 text-lg font-bold">Quick actions</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        {quick[user.role].map(([to, label]) => (
          <Link key={to} to={to} className="card p-5 text-center font-semibold transition hover:-translate-y-1 hover:shadow-lg hover:text-indigo-700">{label}</Link>
        ))}
      </div>
    </div>
  );
}
