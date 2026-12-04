import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useUI } from '../context/UIContext';
import PropertyCard from '../components/PropertyCard';
import AgentAssign from '../components/AgentAssign';
import { Spinner, Empty, PageHead } from '../components/Spinner';

const TABS = ['Pending', 'Approved', 'Rejected', 'All'];

export default function AdminListings() {
  const { toast, confirm } = useUI();
  const [list, setList] = useState(null); const [agents, setAgents] = useState([]); const [tab, setTab] = useState('Pending');
  const load = () => api('/properties/mine').then(setList).catch((e) => toast(e.message, 'error'));
  useEffect(() => { load(); api('/users/agents').then(setAgents).catch(() => {}); }, []); // eslint-disable-line

  const review = async (p, status) => {
    if (!(await confirm({ title: `${status === 'Approved' ? 'Approve' : 'Reject'} listing`, message: `${status === 'Approved' ? 'Approve' : 'Reject'} "${p.title}"?`, danger: status !== 'Approved', confirmText: status === 'Approved' ? 'Approve' : 'Reject' }))) return;
    try { await api(`/properties/${p._id}/review`, { method: 'PATCH', body: { status } }); toast(`Listing ${status.toLowerCase()}`); load(); } catch (e) { toast(e.message, 'error'); }
  };
  const remove = async (p) => {
    if (!(await confirm({ title: 'Delete listing', message: `Permanently delete "${p.title}" and its inquiries/visits?`, confirmText: 'Delete' }))) return;
    try { await api(`/properties/${p._id}`, { method: 'DELETE' }); toast('Listing deleted'); load(); } catch (e) { toast(e.message, 'error'); }
  };

  const shown = list?.filter((p) => tab === 'All' || p.status === tab);
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <PageHead title="Review listings" sub="Approve, reject or remove listings and assign agents" />
      <div className="mb-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`btn btn-sm ${tab === t ? 'btn-primary' : 'btn-ghost'}`}>
            {t}{list && ` (${t === 'All' ? list.length : list.filter((p) => p.status === t).length})`}
          </button>
        ))}
      </div>
      {!list ? <Spinner /> : shown.length === 0 ? <Empty title={`No ${tab.toLowerCase()} listings`} /> : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((p) => (
            <PropertyCard key={p._id} p={p} showStatus>
              <p className="text-xs text-slate-500">Owner: <b>{p.owner?.name}</b> • Agent: <b>{p.assignedAgent?.name || 'None'}</b></p>
              <div className="flex flex-wrap gap-2">
                {p.status !== 'Approved' && <button className="btn btn-success btn-sm" onClick={() => review(p, 'Approved')}>Approve</button>}
                {p.status !== 'Rejected' && <button className="btn btn-ghost btn-sm" onClick={() => review(p, 'Rejected')}>Reject</button>}
                <Link className="btn btn-ghost btn-sm" to={`/property/${p._id}`}>View</Link>
                <button className="btn btn-danger btn-sm" onClick={() => remove(p)}>Delete</button>
              </div>
              <AgentAssign key={p._id + (p.assignedAgent?._id || '')} property={p} agents={agents} onDone={load} />
            </PropertyCard>
          ))}
        </div>
      )}
    </div>
  );
}
