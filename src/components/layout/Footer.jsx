import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../config/api.js';

const ICONS = {
  facebook: 'M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.5 1.6-1.5h1.3V4.9c-.3 0-1.1-.1-2-.1-2 0-3.4 1.2-3.4 3.5V11H8.5v3H11v7h2.5z',
  instagram: 'M12 8.8A3.2 3.2 0 1 0 12 15.2 3.2 3.2 0 0 0 12 8.8zm0-2.1a5.3 5.3 0 1 1 0 10.6 5.3 5.3 0 0 1 0-10.6zm6.9-.3a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 0 1 2.4 0zM12 4.2c2.5 0 2.8 0 3.8.1 2.6.1 3.8 1.4 3.9 3.9 0 1 .1 1.3.1 3.8s0 2.8-.1 3.8c-.1 2.5-1.3 3.8-3.9 3.9-1 .1-1.3.1-3.8.1s-2.8 0-3.8-.1c-2.6-.1-3.8-1.4-3.9-3.9-.1-1-.1-1.3-.1-3.8s0-2.8.1-3.8c.1-2.5 1.3-3.8 3.9-3.9 1-.1 1.3-.1 3.8-.1z',
  youtube: 'M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8c1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15.2V8.8L15.5 12 10 15.2z',
  tiktok: 'M16.6 3c.4 2.2 1.8 3.6 4.1 3.8v3c-1.6 0-3-.5-4.1-1.3v6.3c0 3.6-2.5 6.2-6 6.2A5.9 5.9 0 0 1 4.5 15c0-3.4 2.8-6 6.3-5.8v3.1c-1.7-.3-3.2.9-3.2 2.7 0 1.6 1.3 2.9 2.9 2.9 1.8 0 3-1.3 3-3.4V3h3.1z',
  whatsapp: 'M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.4 1.8 2.2 1.2 1.1 2.3 1.5 2.6 1.6.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.3z',
};

function SocialIcon({ href, label, path }) {
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noreferrer" aria-label={label} title={label}
      className="w-10 h-10 rounded-full bg-white/10 ring-1 ring-white/15 flex items-center justify-center text-cream-100 hover:bg-earth-400 hover:text-[#123B2C] hover:-translate-y-0.5 transition">
      <svg className="w-[18px] h-[18px]" fill="currentColor" viewBox="0 0 24 24"><path d={path} /></svg>
    </a>
  );
}

export function Footer() {
  const settingsQ = useQuery({
    queryKey: ['settings', 'public'],
    queryFn: async () => (await api.get('/public/settings')).data.data,
  });
  const s = settingsQ.data || {};
  const waDigits = String(s.contact_whatsapp || '').replace(/[^0-9]/g, '');
  const waLink = waDigits ? 'https://wa.me/' + waDigits : '';
  const phoneDigits = String(s.contact_phone || '').replace(/[^0-9]/g, '');
  const showPhone = phoneDigits && phoneDigits !== waDigits;

  return (
    <footer className="bg-forest-800 text-cream-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <div className="flex items-center gap-2.5 mb-2">
            <img src="/logo-light.png" alt="" className="h-10 w-10 object-contain" />
            <div className="text-2xl font-display text-white">Sampa Ceylon Tours</div>
          </div>
          <p className="text-sm text-cream-300">{s.site_tagline || 'Your Journey. Your Way.'}</p>
          <div className="flex items-center gap-2.5 mt-5">
            <SocialIcon href={s.social_facebook} label="Facebook" path={ICONS.facebook} />
            <SocialIcon href={s.social_instagram} label="Instagram" path={ICONS.instagram} />
            <SocialIcon href={s.social_youtube} label="YouTube" path={ICONS.youtube} />
            <SocialIcon href={s.social_tiktok} label="TikTok" path={ICONS.tiktok} />
            <SocialIcon href={waLink} label="WhatsApp" path={ICONS.whatsapp} />
          </div>
        </div>
        <div>
          <div className="font-semibold text-white mb-3">Explore</div>
          <ul className="space-y-2 text-sm">
            <li><Link to="/tours" className="hover:text-white">Tours</Link></li>
            <li><Link to="/destinations" className="hover:text-white">Destinations</Link></li>
            <li><Link to="/gallery" className="hover:text-white">Gallery</Link></li>
            <li><Link to="/trip-builder" className="hover:text-white">Trip Builder</Link></li>
          </ul>
        </div>
        <div>
          <div className="font-semibold text-white mb-3">Contact</div>
          <ul className="space-y-2 text-sm">
            <li>{s.contact_email || 'hello@sampaceylontour.com'}</li>
            {showPhone && <li>{s.contact_phone}</li>}
            {s.contact_whatsapp && (
              <li>
                <a href={waLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 hover:text-white">
                  <svg className="w-4 h-4 text-[#25D366]" fill="currentColor" viewBox="0 0 24 24"><path d={ICONS.whatsapp} /></svg>
                  {s.contact_whatsapp}
                </a>
              </li>
            )}
            <li>{s.contact_address || 'Kandy, Sri Lanka'}</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-forest-700 py-4 text-center text-xs text-cream-400">
        © {new Date().getFullYear()} Sampa Ceylon Tours. All rights reserved.
            <span className="block mt-1">Website by 
              <a href="https://www.octlok.com" target="_blank" rel="noopener noreferrer" className="text-gold-400 hover:text-gold-300 font-medium">OCTLOK IT SERVICES</a>
            </span>
      </div>
    </footer>
  );
}
