import { useQuery } from '@tanstack/react-query';
import { api } from '../../config/api.js';

export function WhatsAppFloat() {
  const settingsQ = useQuery({
    queryKey: ['settings', 'public'],
    queryFn: async () => (await api.get('/public/settings')).data.data,
  });
  const s = settingsQ.data || {};
  const digits = String(s.contact_whatsapp || '').replace(/[^0-9]/g, '');
  if (!digits) return null;
  const href = 'https://wa.me/' + digits + '?text=' + encodeURIComponent('Hello Sampa Ceylon Tours! I would like to plan a trip to Sri Lanka.');

  return (
    <a href={href} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp" title="Chat on WhatsApp"
      className="group fixed bottom-5 right-5 z-50 flex items-center gap-0 rounded-full bg-[#25D366] text-white shadow-[0_10px_30px_rgba(18,140,74,0.45)] ring-1 ring-black/10 transition hover:bg-[#1EBE5D] hover:-translate-y-0.5"
      style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
      <span className="relative flex w-14 h-14 items-center justify-center">
        <span className="absolute inset-0 rounded-full bg-[#25D366] animate-ping opacity-25" />
        <svg className="relative w-7 h-7" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.4 1.8 2.2 1.2 1.1 2.3 1.5 2.6 1.6.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.3z" /></svg>
      </span>
      <span className="hidden sm:block max-w-0 overflow-hidden whitespace-nowrap text-sm font-semibold transition-all duration-300 group-hover:max-w-[150px] group-hover:pr-5">Chat with us</span>
    </a>
  );
}
