const map = {
  Pending: 'bg-amber-100 text-amber-700', Approved: 'bg-emerald-100 text-emerald-700', Rejected: 'bg-rose-100 text-rose-700',
  Available: 'bg-emerald-100 text-emerald-700', Rented: 'bg-sky-100 text-sky-700', Unavailable: 'bg-slate-200 text-slate-600',
  New: 'bg-indigo-100 text-indigo-700', Contacted: 'bg-amber-100 text-amber-700', Closed: 'bg-slate-200 text-slate-600',
  Confirmed: 'bg-emerald-100 text-emerald-700', Rescheduled: 'bg-violet-100 text-violet-700', Cancelled: 'bg-slate-200 text-slate-600',
  Completed: 'bg-teal-100 text-teal-700', admin: 'bg-rose-100 text-rose-700', owner: 'bg-indigo-100 text-indigo-700',
  agent: 'bg-amber-100 text-amber-700', tenant: 'bg-emerald-100 text-emerald-700',
};
export default function Badge({ children }) {
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${map[children] || 'bg-slate-100 text-slate-600'}`}>{children}</span>;
}
