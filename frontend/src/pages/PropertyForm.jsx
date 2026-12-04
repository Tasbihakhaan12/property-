import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useUI } from '../context/UIContext';
import ImageUploader from '../components/ImageUploader';
import { Spinner, PageHead } from '../components/Spinner';

const TYPES = ['House', 'Apartment', 'Flat', 'Room', 'Portion', 'Villa', 'Shop', 'Office'];
const AMEN = ['Parking', 'Gas', 'Electricity Backup', 'Security', 'Lift', 'Furnished', 'AC', 'Balcony', 'Garden', 'Internet', 'Water Supply'];
const blank = { title: '', description: '', propertyType: 'Apartment', rent: '', location: '', bedrooms: '', bathrooms: '', area: '', amenities: [], images: [] };

export default function PropertyForm() {
  const { id } = useParams(); const nav = useNavigate(); const { toast } = useUI();
  const [f, setF] = useState(blank); const [loading, setLoading] = useState(!!id); const [busy, setBusy] = useState(false);
  const [custom, setCustom] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  useEffect(() => {
    if (!id) return;
    api(`/properties/${id}`).then((p) => setF({ ...blank, ...p, images: p.images || [], amenities: p.amenities || [] }))
      .catch((e) => { toast(e.message, 'error'); nav('/my-properties'); }).finally(() => setLoading(false));
  }, [id]); // eslint-disable-line

  const toggle = (a) => setF({ ...f, amenities: f.amenities.includes(a) ? f.amenities.filter((x) => x !== a) : [...f.amenities, a] });
  const addCustom = () => { const v = custom.trim(); if (v && !f.amenities.includes(v)) setF({ ...f, amenities: [...f.amenities, v] }); setCustom(''); };

  const submit = async (e) => {
    e.preventDefault();
    if (!f.images.length) return toast('Please add at least one property photo', 'error');
    setBusy(true);
    try {
      const body = { title: f.title, description: f.description, propertyType: f.propertyType, rent: f.rent, location: f.location, bedrooms: f.bedrooms, bathrooms: f.bathrooms, area: f.area, amenities: f.amenities, images: f.images };
      await api(id ? `/properties/${id}` : '/properties', { method: id ? 'PUT' : 'POST', body });
      toast(id ? 'Listing updated and sent for approval' : 'Listing created! Waiting for admin approval');
      nav('/my-properties');
    } catch (er) { toast(er.message, 'error'); } finally { setBusy(false); }
  };

  if (loading) return <Spinner />;
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <PageHead title={id ? 'Edit listing' : 'Add new listing'} sub="New and edited listings are reviewed by admin before they go public" />
      <form onSubmit={submit} className="space-y-6">
        <div className="card grid gap-4 p-6 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="label">Title</label><input className="input" required minLength={3} value={f.title} onChange={set('title')} placeholder="e.g. Modern 3 Bed Apartment in DHA" /></div>
          <div><label className="label">Property type</label><select className="input" value={f.propertyType} onChange={set('propertyType')}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
          <div><label className="label">Monthly rent (Rs.)</label><input className="input" type="number" min="1" required value={f.rent} onChange={set('rent')} placeholder="45000" /></div>
          <div className="sm:col-span-2"><label className="label">Location</label><input className="input" required value={f.location} onChange={set('location')} placeholder="Area, City" /></div>
          <div><label className="label">Bedrooms</label><input className="input" type="number" min="0" step="1" required value={f.bedrooms} onChange={set('bedrooms')} /></div>
          <div><label className="label">Bathrooms</label><input className="input" type="number" min="0" step="1" required value={f.bathrooms} onChange={set('bathrooms')} /></div>
          <div className="sm:col-span-2"><label className="label">Area (sqft)</label><input className="input" type="number" min="1" required value={f.area} onChange={set('area')} /></div>
          <div className="sm:col-span-2"><label className="label">Description</label><textarea className="input" rows={4} required minLength={10} value={f.description} onChange={set('description')} placeholder="Describe the property..." /></div>
        </div>

        <div className="card p-6">
          <h3 className="mb-3 font-bold">Amenities</h3>
          <div className="flex flex-wrap gap-2">
            {[...new Set([...AMEN, ...f.amenities])].map((a) => (
              <button type="button" key={a} onClick={() => toggle(a)} className={`rounded-full border px-3 py-1.5 text-sm font-medium transition ${f.amenities.includes(a) ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}>{a}</button>
            ))}
          </div>
          <div className="mt-3 flex gap-2"><input className="input" placeholder="Other amenity" value={custom} onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustom(); } }} /><button type="button" className="btn btn-ghost" onClick={addCustom}>Add</button></div>
        </div>

        <div className="card p-6">
          <h3 className="mb-3 font-bold">Photos</h3>
          <ImageUploader images={f.images} onChange={(images) => setF({ ...f, images })} />
        </div>

        <div className="flex justify-end gap-3">
          <button type="button" className="btn btn-ghost" onClick={() => nav('/my-properties')}>Cancel</button>
          <button className="btn btn-primary px-8" disabled={busy}>{busy ? 'Saving...' : id ? 'Save changes' : 'Submit for approval'}</button>
        </div>
      </form>
    </div>
  );
}
