import { Link } from 'react-router-dom';
import Badge from './Badge';
import { imgUrl, money } from '../api';

export default function PropertyCard({ p, showStatus = false, children }) {
  return (
    <div className="card pop group flex flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-xl">
      <Link to={`/property/${p._id}`} className="relative block aspect-[3/2] overflow-hidden bg-slate-100">
        <img src={imgUrl(p.images?.[0]?.url)} alt={p.title} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-indigo-700 shadow">{p.propertyType}</span>
        <span className="absolute bottom-3 right-3 rounded-xl bg-indigo-600 px-3 py-1 text-sm font-bold text-white shadow">{money(p.rent)}<span className="text-xs font-normal opacity-80">/mo</span></span>
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <Link to={`/property/${p._id}`} className="line-clamp-1 text-lg font-bold hover:text-indigo-700">{p.title}</Link>
        <p className="mt-0.5 line-clamp-1 text-sm text-slate-500">📍 {p.location}</p>
        <div className="mt-3 flex flex-wrap gap-3 text-sm text-slate-600">
          <span>🛏 {p.bedrooms} Beds</span><span>🛁 {p.bathrooms} Baths</span><span>📐 {p.area} sqft</span>
        </div>
        {showStatus && <div className="mt-3 flex gap-2"><Badge>{p.status}</Badge><Badge>{p.availability}</Badge></div>}
        {children && <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">{children}</div>}
      </div>
    </div>
  );
}
