import { NavLink } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { useAuth } from '../../features/auth/hooks/useAuth.js';

export function MobileMenu({ open, onClose, items }) {
  const { user } = useAuth();
  return (
    <div className={'fixed inset-0 z-50 ' + (open ? '' : 'pointer-events-none')}>
      <div
        className={'absolute inset-0 bg-black/40 transition-opacity ' + (open ? 'opacity-100' : 'opacity-0')}
        onClick={onClose}
      />
      <aside
        className={'absolute right-0 top-0 h-full w-80 max-w-full bg-cream-50 shadow-2xl transition-transform ' +
          (open ? 'translate-x-0' : 'translate-x-full')}
      >
        <div className="p-4 border-b border-cream-200 flex items-center justify-between">
          <span className="text-xl font-display text-forest-700">Menu</span>
          <button onClick={onClose} className="p-2" aria-label="Close">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 6l12 12M6 18L18 6" />
            </svg>
          </button>
        </div>
        <nav className="p-4 space-y-1">
          {items.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              onClick={onClose}
              className={({ isActive }) =>
                'block px-4 py-3 rounded-lg font-display uppercase tracking-[0.15em] text-base transition ' +
                (isActive ? 'bg-forest-50 text-forest-700 font-semibold' : 'text-charcoal-500 hover:bg-cream-100')
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-cream-200">
          {user && user.role === 'customer' ? (
            <Link to="/my-account" onClick={onClose} className="block px-4 py-3 mb-3 rounded-lg font-display uppercase tracking-[0.15em] text-base bg-forest-50 text-forest-700 font-semibold">My Trips</Link>
          ) : (
            <Link to="/account/login" onClick={onClose} className="block px-4 py-3 mb-3 rounded-lg font-display uppercase tracking-[0.15em] text-base text-charcoal-500 hover:bg-cream-100">Sign in</Link>
          )}
          <Link to="/trip-builder" onClick={onClose} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-earth-300 via-earth-400 to-earth-500 px-6 py-3 font-display text-sm font-semibold uppercase tracking-[0.15em] text-forest-900 shadow-lg transition">Customize Your Trip</Link>
        </div>
      </aside>
    </div>
  );
}
