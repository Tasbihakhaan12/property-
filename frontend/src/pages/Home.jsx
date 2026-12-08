import { useEffect, useState } from 'react';
import { api } from '../api';
import PropertyCard from '../components/PropertyCard';
import { Empty } from '../components/Spinner';

const TYPES = ['House', 'Apartment', 'Flat', 'Room', 'Portion', 'Villa', 'Shop', 'Office'];
const blank = { location: '', minRent: '', maxRent: '', propertyType: '', bedrooms: '', sort: 'newest' };

export default function Home() {
  const [form, setForm] = useState(blank);
  const [applied, setApplied] = useState(blank);
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  useEffect(() => {
    setData(null); setErr('');
    const qs = new URLSearchParams({ ...Object.fromEntries(Object.entries(applied).filter(([, v]) => v !== '')), page, limit: 9 });
    api(`/properties?${qs}`).then(setData).catch((e) => { setErr(e.message); setData({ items: [], total: 0, pages: 1 }); });
  }, [applied, page]);

  const apply = (e) => { e?.preventDefault(); setPage(1); setApplied(form); };
  const reset = () => { setForm(blank); setApplied(blank); setPage(1); };

  return (
    <div>
      <section className="relative overflow-hidden">
        <img src="/images/hero.png" alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/60 via-indigo-950/45 to-slate-950/65" />
        <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-16 text-center text-white sm:pt-24">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl">Find a home you'll <span className="text-amber-300">love</span></h1>
          <p className="mx-auto mt-4 max-w-xl text-indigo-100">Browse verified rental properties across Pakistan. Send inquiries and book visits in a few clicks.</p>
          <form onSubmit={apply} className="mx-auto mt-8 flex max-w-2xl flex-col gap-2 rounded-2xl bg-white p-2 shadow-2xl sm:flex-row">
            <input className="flex-1 rounded-xl px-4 py-3 text-slate-800 outline-none" placeholder="Search by area, city or title (e.g. DHA, Lahore)" value={form.location} onChange={set('location')} />
            <button className="btn btn-primary px-8">🔍 Search</button>
          </form>
        </div>
      </section>

      <div className="mx-auto -mt-10 max-w-7xl px-4">
        <form onSubmit={apply} className="card relative grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
          <div><label className="label">Min rent</label><input className="input" type="number" min="0" placeholder="0" value={form.minRent} onChange={set('minRent')} /></div>
          <div><label className="label">Max rent</label><input className="input" type="number" min="0" placeholder="Any" value={form.maxRent} onChange={set('maxRent')} /></div>
          <div><label className="label">Type</label><select className="input" value={form.propertyType} onChange={set('propertyType')}><option value="">All types</option>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
          <div><label className="label">Bedrooms</label><select className="input" value={form.bedrooms} onChange={set('bedrooms')}><option value="">Any</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}+</option>)}</select></div>
          <div><label className="label">Sort by</label><select className="input" value={form.sort} onChange={set('sort')}><option value="newest">Newest</option><option value="rentAsc">Rent: low to high</option><option value="rentDesc">Rent: high to low</option></select></div>
          <div className="flex items-end gap-2"><button className="btn btn-primary flex-1">Apply</button><button type="button" className="btn btn-ghost" onClick={reset}>Reset</button></div>
        </form>

        <div className="mb-4 mt-8 flex items-center justify-between">
          <h2 className="text-xl font-bold">Available properties {data && <span className="text-sm font-normal text-slate-400">({data.total} found)</span>}</h2>
        </div>
        {err && <div className="mb-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{err}</div>}
        {!data ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map((i) => <div key={i} className="card h-80 animate-pulse bg-slate-100" />)}</div>
        ) : data.items.length === 0 ? (
          <Empty title="No properties found" text="Try changing or clearing your filters." ><button className="btn btn-primary" onClick={reset}>Clear filters</button></Empty>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{data.items.map((p) => <PropertyCard key={p._id} p={p} />)}</div>
        )}
        {data && data.pages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-3">
            <button className="btn btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Prev</button>
            <span className="text-sm text-slate-500">Page {data.page} of {data.pages}</span>
            <button className="btn btn-ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next →</button>
          </div>
        )}
      </div>
    </div>
  );
}
