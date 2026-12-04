import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useUI } from '../context/UIContext';
import PropertyCard from '../components/PropertyCard';
import AgentAssign from '../components/AgentAssign';
import { Spinner, Empty, PageHead } from '../components/Spinner';

export default function MyProperties() {
  const { user } = useAuth(); const { toast, confirm } = useUI();
  const isOwner = user.role === 'owner';
  const [list, setList] = useState(null); const [agents, setAgents] = useState([]);
  const load = () => api('/properties/mine').then(setList).catch((e) => toast(e.message, 'error'));
  useEffect(() => { load(); if (isOwner) api('/users/agents').then(setAgents).catch(() => {}); }, []); // eslint-disable-line

  const setAvail = async (p, availability) => {
    try { await api(`/properties/${p._id}/availability`, { method: 'PATCH', body: { availability } }); toast(`Marked as ${availability}`); load(); } catch (e) { toast(e.message, 'error'); }
  };
  const remove = async (p) => {
    if (!(await confirm({ title: 'Delete listing', message: `Delete "${p.title}"? Its photos, inquiries and visits will also be removed.`, confirmText: 'Delete' }))) return;
    try { await api(`/properties/${p._id}`, { method: 'DELETE' }); toast('Listing deleted'); load(); } catch (e) { toast(e.message, 'error'); }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <PageHead title={isOwner ? 'My properties' : 'Assigned properties'} sub={isOwner ? 'Manage your listings, agents and availability' : 'Properties assigned to you by owners/admin'}>
        {isOwner && <Link to="/properties/new" className="btn btn-primary">+ Add listing</Link>}
      </PageHead>
      {!list ? <Spinner /> : list.length === 0 ? (
        <Empty title={isOwner ? 'You have no listings yet' : 'No properties assigned yet'} text={isOwner ? 'Create your first listing and submit it for approval.' : 'When an owner or admin assigns you a property it will show here.'}>
          {isOwner && <Link to="/properties/new" className="btn btn-primary">Add listing</Link>}
        </Empty>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => (
            <PropertyCard key={p._id} p={p} showStatus>
              {isOwner ? (
                <>
                  {p.status === 'Pending' && <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-700">Waiting for admin approval — hidden from public search.</p>}
                  {p.status === 'Rejected' && <p className="rounded-lg bg-rose-50 p-2 text-xs text-rose-700">Rejected by admin. Edit and resubmit.</p>}
                  <div><label className="label">Availability</label>
                    <select className="input" value={p.availability} onChange={(e) => setAvail(p, e.target.value)}><option>Available</option><option>Rented</option><option>Unavailable</option></select></div>
                  <AgentAssign key={p._id + (p.assignedAgent?._id || '')} property={p} agents={agents} onDone={load} />
                  <div className="flex gap-2">
                    <Link className="btn btn-ghost btn-sm flex-1" to={`/properties/${p._id}/edit`}>Edit</Link>
                    <button className="btn btn-danger btn-sm flex-1" onClick={() => remove(p)}>Delete</button>
                  </div>
                </>
              ) : (
                <p className="text-xs text-slate-500">Owner: <b>{p.owner?.name}</b>{p.owner?.phone && ` • ${p.owner.phone}`}</p>
              )}
            </PropertyCard>
          ))}
        </div>
      )}
    </div>
  );
}
