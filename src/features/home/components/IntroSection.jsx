import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../../../config/api.js';

export function IntroSection() {
  const profileQ = useQuery({
    queryKey: ['guide-profile', 'public'],
    queryFn: async () => (await api.get('/public/guide-profile')).data.data,
  });
  const p = profileQ.data;

  if (!p) {
    return (
      <section className="py-20 px-4 max-w-3xl mx-auto text-center">
        <p className="text-charcoal-400">Profile loading…</p>
      </section>
    );
  }

  return (
    <section className="py-20 px-4 bg-cream-50">
      <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-5 gap-10 items-center">
        <div className="md:col-span-2 aspect-[4/5] rounded-3xl bg-forest-100 flex items-center justify-center text-forest-500 overflow-hidden">
          {p.profilePhotoUrl ? (
            <img src={p.profilePhotoUrl} alt={p.fullName} className="w-full h-full object-cover" />
          ) : (
            <span className="text-sm">Guide photo</span>
          )}
        </div>
        <div className="md:col-span-3">
          <p className="text-earth-600 uppercase tracking-widest text-xs mb-3">Meet your guide</p>
          <h2 className="text-4xl font-display text-forest-700 mb-4">{p.fullName}</h2>
          {p.tagline && <p className="text-lg text-charcoal-500 italic mb-4">{p.tagline}</p>}
          {p.bio && <p className="text-charcoal-500 mb-6 leading-relaxed line-clamp-5">{p.bio}</p>}
          <Link to="/about" className="text-forest-700 font-medium hover:underline">Read more →</Link>
        </div>
      </div>
    </section>
  );
}
