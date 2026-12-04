import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, imgUrl, fmtDate } from '../api';
import { useAuth } from '../context/AuthContext';
import { useUI } from '../context/UIContext';
import Badge from '../components/Badge';
import { Spinner, Empty, PageHead } from '../components/Spinner';

function Who({ r, isTenant }) {
  return (
    <div className="flex gap-3">
      <img src={imgUrl(r.property?.images?.[0]?.url)} alt="" className="h-16 w-24 shrink-0 rounded-lg object-cover" />
      <div className="min-w-0">
        <Link to={`/property/${r.property?._id}`} className="line-clamp-1 font-bold hover:text-indigo-700">{r.property?.title}</Link>
        <p className="line-clamp-1 text-xs text-slate-500">📍 {r.property?.location}</p>
        {!isTenant && <p className="mt-1 text-xs text-slate-600">👤 {r.tenant?.name} • {r.tenant?.email}{r.tenant?.phone && ` • ${r.tenant.phone}`}</p>}
      </div>
    </div>
  );
}

function InquiryCard({ q, canManage, isTenant, onChange }) {
  const { toast } = useUI();
  const [notes, setNotes] = useState(q.notes || '');
  const update = async (status) => {
    try { await api(`/inquiries/${q._id}/status`, { method: 'PATCH', body: { status, notes } }); toast('Inquiry updated'); onChange(); } catch (e) { toast(e.message, 'error'); }
  };
  return (
    <div className="card pop space-y-3 p-4">
      <div className="flex items-start justify-between gap-2"><Who r={q} isTenant={isTenant} /><Badge>{q.status}</Badge></div>
      <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-700">“{q.message}”</p>
      <p className="text-xs text-slate-400">Sent on {fmtDate(q.createdAt)}</p>
      {canManage && (
        <div className="space-y-2 border-t border-slate-100 pt-3">
          <textarea className="input" rows={2} placeholder="Internal notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            {['New', 'Contacted', 'Closed'].map((s) => <button key={s} disabled={q.status === s && notes === (q.notes || '')} className={`btn btn-sm ${q.status === s ? 'btn-primary' : 'btn-ghost'}`} onClick={() => update(s)}>{q.status === s ? 'Save note' : `Mark ${s}`}</button>)}
          </div>
        </div>
      )}
      {isTenant && q.notes && <p className="text-xs text-slate-500">Reply note: {q.notes}</p>}
    </div>
  );
}

function VisitCard({ v, canManage, isTenant, onChange }) {
  const { toast, confirm } = useUI();
  const [notes, setNotes] = useState(v.notes || '');
  const [re, setRe] = useState(false);
  const [slot, setSlot] = useState({ preferredDate: '', preferredTime: '' });
  const today = new Date().toISOString().slice(0, 10);
  const closed = ['Rejected', 'Cancelled', 'Completed'].includes(v.status);

  const act = async (status, extra = {}) => {
    try { await api(`/visits/${v._id}/status`, { method: 'PATCH', body: { status, notes, ...extra } }); toast(`Visit ${status.toLowerCase()}`); setRe(false); onChange(); } catch (e) { toast(e.message, 'error'); }
  };
  const cancel = async () => {
    if (await confirm({ title: 'Cancel visit request', message: 'Do you really want to cancel this visit request?', confirmText: 'Yes, cancel' })) act('Cancelled');
  };
  const reject = async () => {
    if (await confirm({ title: 'Reject visit', message: 'Reject this visit request?', confirmText: 'Reject' })) act('Rejected');
  };

  return (
    <div className="card pop space-y-3 p-4">
      <div className="flex items-start justify-between gap-2"><Who r={v} isTenant={isTenant} /><Badge>{v.status}</Badge></div>
      <div className="flex flex-wrap gap-3 rounded-xl bg-indigo-50 p-3 text-sm font-semibold text-indigo-800"><span>📅 {fmtDate(v.preferredDate)}</span><span>🕒 {v.preferredTime}</span></div>
      {v.message && <p className="text-sm text-slate-600">“{v.message}”</p>}
      {v.reviewedBy && <p className="text-xs text-slate-400">Handled by {v.reviewedBy.name}</p>}
      {isTenant && v.notes && <p className="text-xs text-slate-500">Note from agent/owner: {v.notes}</p>}
      {isTenant && v.status === 'Pending' && <button className="btn btn-ghost btn-sm w-full" onClick={cancel}>Cancel request</button>}
      {canManage && !closed && (
        <div className="space-y-2 border-t border-slate-100 pt-3">
          <textarea className="input" rows={2} placeholder="Internal notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-success btn-sm" onClick={() => act('Confirmed')}>Confirm</button>
            <button className="btn btn-ghost btn-sm" onClick={() => setRe(!re)}>Reschedule</button>
            <button className="btn btn-danger btn-sm" onClick={reject}>Reject</button>
            {['Confirmed', 'Rescheduled'].includes(v.status) && <button className="btn btn-primary btn-sm" onClick={() => act('Completed')}>Mark completed</button>}
          </div>
          {re && (
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3">
              <input className="input" type="date" min={today} value={slot.preferredDate} onChange={(e) => setSlot({ ...slot, preferredDate: e.target.value })} />
              <input className="input" type="time" value={slot.preferredTime} onChange={(e) => setSlot({ ...slot, preferredTime: e.target.value })} />
              <button className="btn btn-primary btn-sm col-span-2" disabled={!slot.preferredDate || !slot.preferredTime} onClick={() => act('Rescheduled', slot)}>Save new time</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function Requests() {
  const { user } = useAuth(); const { toast } = useUI();
  const [tab, setTab] = useState('visits');
  const [inq, setInq] = useState(null); const [vis, setVis] = useState(null);
  const isTenant = user.role === 'tenant';
  const canManage = user.role === 'owner' || user.role === 'agent';
  const load = async () => {
    try { const [a, b] = await Promise.all([api('/inquiries'), api('/visits')]); setInq(a); setVis(b); } catch (e) { toast(e.message, 'error'); }
  };
  useEffect(() => { load(); }, []); // eslint-disable-line

  const list = tab === 'visits' ? vis : inq;
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <PageHead title={isTenant ? 'My inquiries & visits' : 'Inquiries & visit requests'} sub={isTenant ? 'Track your messages and visit requests' : user.role === 'admin' ? 'All inquiries and visit requests on the platform' : 'Respond to tenant requests for your properties'} />
      <div className="mb-6 flex gap-2">
        <button className={`btn btn-sm ${tab === 'visits' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('visits')}>📅 Visit requests {vis && `(${vis.length})`}</button>
        <button className={`btn btn-sm ${tab === 'inquiries' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('inquiries')}>💬 Inquiries {inq && `(${inq.length})`}</button>
      </div>
      {!list ? <Spinner /> : list.length === 0 ? (
        <Empty title="Nothing here yet" text={isTenant ? 'Open a property and send an inquiry or request a visit.' : 'New requests from tenants will appear here.'}>
          {isTenant && <Link to="/" className="btn btn-primary">Browse properties</Link>}
        </Empty>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {tab === 'visits'
            ? list.map((v) => <VisitCard key={v._id + v.status + v.preferredTime} v={v} canManage={canManage} isTenant={isTenant} onChange={load} />)
            : list.map((q) => <InquiryCard key={q._id + q.status} q={q} canManage={canManage} isTenant={isTenant} onChange={load} />)}
        </div>
      )}
    </div>
  );
}
