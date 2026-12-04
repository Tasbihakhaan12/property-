import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Badge from './Badge';

const links = {
  admin: [['/dashboard', 'Dashboard'], ['/admin/users', 'Users'], ['/admin/listings', 'Review Listings'], ['/requests', 'Inquiries & Visits'], ['/', 'Browse']],
  owner: [['/dashboard', 'Dashboard'], ['/my-properties', 'My Properties'], ['/properties/new', 'Add Listing'], ['/requests', 'Inquiries & Visits'], ['/', 'Browse']],
  agent: [['/dashboard', 'Dashboard'], ['/my-properties', 'Assigned'], ['/requests', 'Inquiries & Visits']],
  tenant: [['/', 'Browse'], ['/requests', 'My Requests'], ['/dashboard', 'Dashboard']],
  guest: [['/', 'Browse']],
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const items = links[user?.role || 'guest'];
  const cls = ({ isActive }) => `rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'}`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2 text-xl font-extrabold text-indigo-700">
          <img src="/images/logo.png" alt="logo" className="h-8 w-8" /> RentEase
        </Link>
        <nav className="hidden items-center gap-1 lg:flex">
          {items.map(([to, label]) => <NavLink key={to + label} to={to} end className={cls}>{label}</NavLink>)}
        </nav>
        <div className="hidden items-center gap-3 lg:flex">
          {user ? (
            <>
              <Link to="/profile" className="flex items-center gap-2">
                <img src={user.profileImageUrl || '/images/avatar.png'} alt="" className="h-9 w-9 rounded-full object-cover ring-2 ring-indigo-100" />
                <div className="leading-tight"><p className="text-sm font-semibold">{user.name}</p><Badge>{user.role}</Badge></div>
              </Link>
              <button className="btn btn-ghost btn-sm" onClick={() => { logout(); nav('/'); }}>Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost">Login</Link>
              <Link to="/register" className="btn btn-primary">Sign up</Link>
            </>
          )}
        </div>
        <button className="rounded-lg p-2 hover:bg-slate-100 lg:hidden" onClick={() => setOpen(!open)} aria-label="menu">
          <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2"><path d={open ? 'M6 6l12 12M18 6L6 18' : 'M4 6h16M4 12h16M4 18h16'} /></svg>
        </button>
      </div>
      {open && (
        <div className="space-y-1 border-t border-slate-100 bg-white px-4 py-3 lg:hidden" onClick={() => setOpen(false)}>
          {items.map(([to, label]) => <NavLink key={to + label} to={to} end className={cls}>{label}</NavLink>)}
          {user ? (
            <>
              <NavLink to="/profile" className={cls}>My Profile ({user.name})</NavLink>
              <button className="btn btn-ghost w-full" onClick={() => { logout(); nav('/'); }}>Logout</button>
            </>
          ) : (
            <div className="flex gap-2 pt-2"><Link to="/login" className="btn btn-ghost flex-1">Login</Link><Link to="/register" className="btn btn-primary flex-1">Sign up</Link></div>
          )}
        </div>
      )}
    </header>
  );
}
