import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { api, imgUrl, money } from '../api';
import { useAuth } from '../context/AuthContext';
import { useUI } from '../context/UIContext';
import Badge from '../components/Badge';
import { Spinner, Empty } from '../components/Spinner';

export default function PropertyDetails() {
  const { id } = useParams();
  const { user } = useAuth(); const { toast } = useUI(); const nav = useNavigate();
  const [p, setP] = useState(null); const [err, setErr] = useState('');
  const [active, setActive] = useState(0);
  const [msg, setMsg] = useState('');
  const [visit, setVisit] = useState({ preferredDate: '', preferredTime: '', message: '' });
  const [busy, setBusy] = useState('');

  useEffect(() => { setP(null); api(`/properties/${id}`).then(setP).catch((e) => setErr(e.message)); }, [id, user?._id]);

  if (err) return <div className="mx-auto max-w-xl px-4 py-16"><Empty title="Property not found" text={err}><Link className="btn btn-primary" to="/">Browse properties</Link></Empty></div>;
  if (!p) return <Spinner />;

  const open = p.status === 'Approved' && p.availability === 'Available';
  const imgs = p.images?.length ? p.images : [{ url: '' }];
  const today = new Date().toISOString().slice(0, 10);

  const sendInquiry = async (e) => {
    e.preventDefault(); setBusy('inq');
    try { await api('/inquiries', { method: 'POST', body: { propertyId: p._id, message: msg } }); toast('Inquiry sent!'); setMsg(''); nav('/requests'); }
    catch (er) { toast(er.message, 'error'); } finally { setBusy(''); }
  };
  const sendVisit = async (e) => {
    e.preventDefault(); setBusy('vis');
    try { await api('/visits', { method: 'POST', body: { propertyId: p._id, ...visit } }); toast('Visit requested! Status: Pending'); nav('/requests'); }
    catch (er) { toast(er.message, 'error'); } finally { setBusy(''); }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <Link to="/" className="text-sm font-medium text-indigo-600">← Back to listings</Link>
      <div className="mt-4 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="card overflow-hidden">
            <div className="aspect-[3/2] bg-slate-100"><img src={imgUrl(imgs[active]?.url)} alt={p.title} className="h-full w-full object-cover" /></div>
            {imgs.length > 1 && (
              <div className="flex gap-2 overflow-x-auto p-3">
                {imgs.map((im, i) => (
                  <button key={im.url} onClick={() => setActive(i)} className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 ${i === active ? 'border-indigo-600' : 'border-transparent opacity-70 hover:opacity-100'}`}>
                    <img src={imgUrl(im.url)} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="card mt-6 p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h1 className="text-2xl font-extrabold">{p.title}</h1><p className="mt-1 text-slate-500">📍 {p.location}</p></div>
              <div className="text-right"><p className="text-3xl font-extrabold text-indigo-600">{money(p.rent)}</p><p className="text-sm text-slate-400">per month</p></div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2"><Badge>{p.status}</Badge><Badge>{p.availability}</Badge></div>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[['🏠', 'Type', p.propertyType], ['🛏', 'Bedrooms', p.bedrooms], ['🛁', 'Bathrooms', p.bathrooms], ['📐', 'Area', `${p.area} sqft`]].map(([i, l, v]) => (
                <div key={l} className="rounded-xl bg-slate-50 p-3 text-center"><div className="text-xl">{i}</div><p className="text-xs text-slate-400">{l}</p><p className="font-bold">{v}</p></div>
              ))}
            </div>
            <h3 className="mb-2 mt-6 font-bold">Description</h3>
            <p className="whitespace-pre-line text-slate-600">{p.description}</p>
            {p.amenities?.length > 0 && (<><h3 className="mb-2 mt-6 font-bold">Amenities</h3>
              <div className="flex flex-wrap gap-2">{p.amenities.map((a) => <span key={a} className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-700">✓ {a}</span>)}</div></>)}
          </div>
        </div>

        <aside className="space-y-6">
          <div className="card p-5">
            <h3 className="font-bold">Listed by</h3>
            <p className="mt-2 text-sm"><span className="text-slate-400">Owner:</span> {p.owner?.name || '—'}</p>
            {p.assignedAgent && <p className="text-sm"><span className="text-slate-400">Agent:</span> {p.assignedAgent.name}</p>}
            {user && p.owner?.phone && <p className="text-sm"><span className="text-slate-400">Phone:</span> {p.owner.phone}</p>}
          </div>

          {!open ? (
            <div className="card bg-amber-50 p-5 text-sm text-amber-800">This property is not open for inquiries right now ({p.status === 'Approved' ? p.availability : p.status}).</div>
          ) : !user ? (
            <div className="card p-5 text-center"><p className="mb-3 text-sm text-slate-500">Login as a tenant to send an inquiry or request a visit.</p>
              <Link className="btn btn-primary w-full" to="/login" state={{ from: `/property/${p._id}` }}>Login</Link></div>
          ) : user.role !== 'tenant' ? (
            <div className="card p-5 text-sm text-slate-500">Only tenants can send inquiries and visit requests.</div>
          ) : (
            <>
              <form onSubmit={sendInquiry} className="card space-y-3 p-5">
                <h3 className="font-bold">💬 Send an inquiry</h3>
                <textarea className="input" rows={3} required minLength={5} placeholder="Hi, I'm interested in this property..." value={msg} onChange={(e) => setMsg(e.target.value)} />
                <button className="btn btn-primary w-full" disabled={busy === 'inq'}>{busy === 'inq' ? 'Sending...' : 'Send inquiry'}</button>
              </form>
              <form onSubmit={sendVisit} className="card space-y-3 p-5">
                <h3 className="font-bold">📅 Request a visit</h3>
                <div className="grid grid-cols-2 gap-2">
                  <div><label className="label">Date</label><input className="input" type="date" min={today} required value={visit.preferredDate} onChange={(e) => setVisit({ ...visit, preferredDate: e.target.value })} /></div>
                  <div><label className="label">Time</label><input className="input" type="time" required value={visit.preferredTime} onChange={(e) => setVisit({ ...visit, preferredTime: e.target.value })} /></div>
                </div>
                <textarea className="input" rows={2} placeholder="Message (optional)" value={visit.message} onChange={(e) => setVisit({ ...visit, message: e.target.value })} />
                <button className="btn btn-success w-full" disabled={busy === 'vis'}>{busy === 'vis' ? 'Requesting...' : 'Request visit'}</button>
              </form>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
