import { useState } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../features/auth/hooks/useAuth.js';
import { api } from '../config/api.js';

const NAV = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: '◫' },
  { to: '/admin/bookings', label: 'Bookings', icon: '◉', badge: 'newRequests' },
  { section: 'Catalog' },
  { to: '/admin/tours', label: 'Tours', icon: '✦' },
  { to: '/admin/destinations', label: 'Destinations', icon: '◈' },
  { to: '/admin/activities', label: 'Activities', icon: '⌘' },
  { to: '/admin/transportation', label: 'Transportation', icon: '⛟' },
  { to: '/admin/starting-locations', label: 'Starting Locations', icon: '⌖' },
  { section: 'Pricing' },
  { to: '/admin/pricing', label: 'Pricing Rules', icon: '¤' },
  { to: '/admin/currencies', label: 'Currencies', icon: '◐' },
  { section: 'Operations' },
  { to: '/admin/availability', label: 'Availability', icon: '◇' },
  { to: '/admin/customers', label: 'Customers', icon: '◔' },
  { to: '/admin/whatsapp', label: 'WhatsApp', icon: '✆' },
  { to: '/admin/reports', label: 'Reports', icon: '◭' },
  { section: 'Content' },
  { to: '/admin/gallery', label: 'Gallery', icon: '⊞' },
  { to: '/admin/reviews', label: 'Reviews', icon: '★' },
  { to: '/admin/external-profiles', label: 'Travel Platforms', icon: '⊕' },
  { to: '/admin/guide-profile', label: 'Guide Profile', icon: '◑' },
  { section: 'System' },
  { to: '/admin/settings', label: 'Settings', icon: '⚙' },
];

const TITLES = {
  '/admin/dashboard': 'Dashboard',
  '/admin/bookings': 'Bookings',
  '/admin/tours': 'Tours',
  '/admin/destinations': 'Destinations',
  '/admin/activities': 'Activities',
  '/admin/transportation': 'Transportation',
  '/admin/starting-locations': 'Starting Locations',
  '/admin/pricing': 'Pricing Rules',
  '/admin/currencies': 'Currencies',
  '/admin/availability': 'Availability',
  '/admin/customers': 'Customers',
  '/admin/whatsapp': 'WhatsApp',
  '/admin/reports': 'Reports',
  '/admin/gallery': 'Gallery',
  '/admin/reviews': 'Reviews',
  '/admin/external-profiles': 'Travel Platforms',
  '/admin/guide-profile': 'Guide Profile',
  '/admin/settings': 'Settings',
};

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const statsQ = useQuery({
    queryKey: ['admin', 'dashboard', 'stats'],
    queryFn: async () => (await api.get('/admin/dashboard/stats')).data.data,
    refetchInterval: 30000,
  });
  const newRequests = (statsQ.data && statsQ.data.newRequests) || 0;
  const unread = (statsQ.data && statsQ.data.unreadNotifications) || 0;

  async function onLogout() {
    await logout();
    navigate('/admin/login', { replace: true });
  }

  const title = Object.keys(TITLES).find((k) => location.pathname.startsWith(k));
  const pageTitle = title ? TITLES[title] : 'Admin';

  return (
    <div className="min-h-screen bg-cream-50 flex">
      {menuOpen && (
        <button aria-label="Close menu" onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 lg:hidden" />
      )}
      <aside className={'fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-forest-800 text-cream-100 flex flex-col shadow-2xl transition-transform duration-300 lg:static lg:z-auto lg:w-64 lg:max-w-none lg:shadow-none lg:translate-x-0 ' + (menuOpen ? 'translate-x-0' : '-translate-x-full')}>
        <div className="p-6 border-b border-forest-700">
          <div className="flex items-center gap-2.5">
            <img src="/logo-light.png" alt="" className="h-9 w-9 object-contain" />
            <div>
              <div className="text-lg font-display text-white leading-tight">Sampa Ceylon Tours</div>
              <div className="text-xs text-cream-300">Admin</div>
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
          {NAV.map((item, i) => {
            if (item.section) {
              return (
                <div key={'s' + i} className="pt-4 pb-1 px-3 text-[10px] uppercase tracking-wider text-cream-400">
                  {item.section}
                </div>
              );
            }
            const showBadge = item.badge === 'newRequests' && newRequests > 0;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition ' +
                  (isActive ? 'bg-forest-700 text-white font-medium' : 'text-cream-200 hover:bg-forest-700/60')
                }
              >
                <span className="text-base opacity-70 w-4">{item.icon}</span>
                <span className="flex-1">{item.label}</span>
                {showBadge && (
                  <span className="bg-earth-500 text-forest-900 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                    {newRequests}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-forest-700 space-y-2 text-xs">
          <NavLink to="/" className="block text-cream-200 hover:text-white">← View site</NavLink>
          <div className="text-cream-400 truncate">{user && user.email}</div>
          <button onClick={onLogout} className="text-cream-200 hover:text-white">Logout</button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-cream-200 px-4 sm:px-8 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button aria-label="Open menu" onClick={() => setMenuOpen(true)}
              className="lg:hidden w-10 h-10 shrink-0 rounded-lg bg-forest-800 text-white flex items-center justify-center">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeWidth="2" d="M4 7h16M4 12h16M4 17h16" /></svg>
            </button>
            <h2 className="text-lg sm:text-xl font-display text-forest-700 truncate">{pageTitle}</h2>
          </div>
          <div className="flex items-center gap-4">
            {unread > 0 && (
              <span className="text-xs text-charcoal-400">{unread} unread</span>
            )}
            <div className="w-8 h-8 rounded-full bg-forest-700 text-cream-50 flex items-center justify-center text-sm font-medium">
              {(user && user.fullName ? user.fullName.charAt(0) : 'A').toUpperCase()}
            </div>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-8 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
