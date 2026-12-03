import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const DISCLAIMER = 'For study purposes only. Not legal advice. Always confirm with the official Gazette text.';

const NAV = [
  { to: '/', label: 'Search', end: true },
  { to: '/annotate', label: 'Annotator' },
  { to: '/decks', label: 'My decks' },
  { to: '/about', label: 'About' },
];

export default function Layout() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const linkClass = ({ isActive }) =>
    `block rounded px-3 py-2 text-sm ${isActive ? 'bg-navy-700 text-white' : 'text-navy-100 hover:bg-navy-700 hover:text-white'}`;

  const account = user ? (
    <>
      <span className="px-3 py-2 text-sm text-navy-100" title={user.email}>Hi, {user.name.split(' ')[0]}</span>
      <button
        onClick={() => { logout(); navigate('/'); }}
        className="block rounded px-3 py-2 text-left text-sm text-navy-100 hover:bg-navy-700 hover:text-white"
      >
        Log out
      </button>
    </>
  ) : (
    <>
      <NavLink to="/login" className={linkClass}>Log in</NavLink>
      <Link to="/register" className="block rounded bg-accent-500 px-3 py-2 text-sm font-medium text-navy-900 hover:bg-accent-100">
        Sign up
      </Link>
    </>
  );

  return (
    <div className="flex min-h-screen flex-col">
      <header className="bg-navy-900 text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" className="flex items-center gap-2 font-serif text-xl" onClick={() => setOpen(false)}>
            <img src="/favicon.svg" alt="" className="h-7 w-7" />
            CodeSwitch
          </Link>
          <button
            className="rounded p-2 text-navy-100 hover:bg-navy-700 md:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-label="Toggle menu"
            aria-expanded={open}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d={open ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16'} strokeLinecap="round" />
            </svg>
          </button>
          <nav className="hidden items-center gap-1 md:flex">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={linkClass}>
                {n.label}
              </NavLink>
            ))}
            <span className="mx-2 h-5 w-px bg-navy-700" aria-hidden />
            {account}
          </nav>
        </div>
        {open && (
          <nav className="space-y-1 border-t border-navy-700 px-4 py-3 md:hidden" onClick={() => setOpen(false)}>
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={linkClass}>
                {n.label}
              </NavLink>
            ))}
            <div className="border-t border-navy-700 pt-2">{account}</div>
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <Outlet />
      </main>

      <footer className="border-t border-navy-100 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-5 text-xs text-slate-600">
          <p className="font-medium text-navy-800">{DISCLAIMER}</p>
          <p className="mt-1">Mappings are summaries for revision, not statutory text.</p>
        </div>
      </footer>
    </div>
  );
}
