import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { MobileMenu } from './MobileMenu.jsx';
import { useAuth } from '../../features/auth/hooks/useAuth.js';

const NAV = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/tours', label: 'Tours' },
  { to: '/destinations', label: 'Destinations' },
  { to: '/trip-builder', label: 'Trip Builder' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/contact', label: 'Contact' },
];

export function Header() {
  const [open, setOpen] = useState(false);
  const isHome = useLocation().pathname === '/';
  const { user } = useAuth();

  const headerCls = isHome
    ? 'absolute top-0 inset-x-0 z-40 bg-transparent text-white'
    : 'sticky top-0 z-40 bg-cream-50/95 backdrop-blur border-b border-cream-200';
  const brandCls = isHome ? 'text-white' : 'text-forest-700';
  const subCls = isHome ? 'text-white/60' : 'text-charcoal-400';
  const linkCls = (isActive) =>
    'px-2 xl:px-2.5 py-2 whitespace-nowrap font-display uppercase text-[13px] tracking-[0.1em] xl:tracking-[0.14em] border-b-2 transition ' +
    (isHome
      ? isActive ? 'text-white font-semibold border-earth-400' : 'text-white/90 font-medium border-transparent hover:text-white hover:border-white/60'
      : isActive ? 'text-forest-700 font-semibold border-forest-600' : 'text-charcoal-700 font-medium border-transparent hover:text-forest-700 hover:border-forest-300');

  return (
    <>
      <header className={headerCls}>
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 sm:h-20 items-center justify-between">
            <Link to="/" className="flex items-center gap-2.5">
              <img src={isHome ? '/logo-light.png' : '/logo.png'} alt="Sampa Ceylon Tours" className="h-10 w-10 object-contain" />
              <span className={'text-lg sm:text-xl font-display font-bold whitespace-nowrap ' + brandCls}>Sampa Ceylon Tours</span>
              <span className={'hidden 2xl:inline whitespace-nowrap text-xs ' + subCls}>Sri Lanka Tour Guide</span>
            </Link>
            <nav className="hidden lg:flex items-center gap-1">
              {NAV.map((n) => (
                <NavLink key={n.to} to={n.to} className={({ isActive }) => linkCls(isActive)}>{n.label}</NavLink>
              ))}
            </nav>
            <div className="hidden lg:flex items-center gap-2">
              {user && user.role === 'customer' ? (
                <Link to="/my-account" className={'px-2.5 py-2 whitespace-nowrap font-display uppercase text-[13px] tracking-[0.14em] font-medium transition ' + (isHome ? 'text-white/90 hover:text-white' : 'text-charcoal-700 hover:text-forest-700')}>My Trips</Link>
              ) : (
                <Link to="/account/login" className={'px-2.5 py-2 whitespace-nowrap font-display uppercase text-[13px] tracking-[0.14em] font-medium transition ' + (isHome ? 'text-white/90 hover:text-white' : 'text-charcoal-700 hover:text-forest-700')}>Sign in</Link>
              )}
              <Link to="/trip-builder" className="group inline-flex items-center gap-2.5 whitespace-nowrap rounded-full bg-gradient-to-r from-earth-300 via-earth-400 to-earth-500 px-4 xl:px-5 py-3 font-display text-[13px] font-semibold uppercase tracking-[0.12em] text-forest-900 shadow-[0_0_30px_rgba(198,160,111,0.6)] ring-2 ring-earth-200/80 transition-all duration-300 hover:scale-[1.05] hover:shadow-[0_0_42px_rgba(198,160,111,0.85)]">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-forest-900 opacity-40" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-forest-900" />
                </span>
                Customize Your Trip
                <svg className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </Link>
            </div>
            <button onClick={() => setOpen(true)} className="lg:hidden p-2" aria-label="Menu">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>
      </header>
      <MobileMenu open={open} onClose={() => setOpen(false)} items={NAV} />
    </>
  );
}
