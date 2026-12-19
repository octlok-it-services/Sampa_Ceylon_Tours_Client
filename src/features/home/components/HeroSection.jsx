import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../../config/api.js';

const FALLBACK = [
  { id: 'fb1', name: 'Sigiriya', region: 'Cultural Triangle', slug: 'sigiriya', mainImageUrl: null, shortDescription: 'Climb the ancient rock fortress rising above the jungle — Sri Lanka at its most iconic.' },
  { id: 'fb2', name: 'Kandy', region: 'Central Province', slug: 'kandy', mainImageUrl: null, shortDescription: 'The sacred city of the Temple of the Tooth, wrapped around a peaceful lake.' },
  { id: 'fb3', name: 'Ella', region: 'Badulla District', slug: 'ella', mainImageUrl: null, shortDescription: 'Misty mountains, tea fields and the famous Nine Arch Bridge in the hill country.' },
  { id: 'fb4', name: 'Nuwara Eliya', region: 'Central Province', slug: 'nuwara-eliya', mainImageUrl: null, shortDescription: 'Little England — rolling green tea estates, cool air and colonial charm.' },
];

export function HeroSection() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  const destQ = useQuery({
    queryKey: ['destinations', 'featured', 'hero-slider'],
    queryFn: async () => {
      const r = await api.get('/public/destinations', { params: { featured: 'true', limit: 6 } });
      return r.data.data;
    },
  });

  const slides = useMemo(() => {
    const fromApi = (destQ.data || []).filter((d) => d && d.name);
    return fromApi.length >= 2 ? fromApi : FALLBACK;
  }, [destQ.data]);

  const current = slides[Math.min(active, slides.length - 1)];

  useEffect(() => {
    if (paused || slides.length < 2) return;
    const t = setInterval(() => setActive((a) => (a + 1) % slides.length), 6000);
    return () => clearInterval(t);
  }, [paused, slides.length]);

  const go = (i) => setActive(((i % slides.length) + slides.length) % slides.length);

  const cards = [];
  for (let k = 1; k <= Math.min(3, slides.length - 1); k++) {
    const idx = (active + k) % slides.length;
    cards.push({ d: slides[idx], idx });
  }

  const len = (current.name || '').length;
  const vw = len > 9 ? '4.6vw' : len > 6 ? '6vw' : '7.5vw';
  const maxRem = len > 9 ? '4.8rem' : len > 6 ? '6rem' : '7rem';
  const titleStyle = { fontSize: 'clamp(2.4rem, ' + vw + ', ' + maxRem + ')', letterSpacing: '0.05em' };

  return (
    <section
      className="relative min-h-screen w-full flex items-center overflow-hidden bg-[#0C2B21]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {slides.map((d, i) => (
        <div key={d.id} className={'absolute inset-0 transition-opacity duration-1000 ' + (i === active ? 'opacity-100' : 'opacity-0')}>
          {d.mainImageUrl ? (
            <img src={d.mainImageUrl} alt={d.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-forest-600 via-forest-800 to-forest-950" />
          )}
        </div>
      ))}
      <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/25 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/30" />

      <div className="absolute left-5 xl:left-8 top-1/2 -translate-y-1/2 z-20 hidden lg:flex flex-col items-center gap-3 text-xs font-semibold tracking-widest">
        {slides.map((d, i) => (
          <div key={d.id} className="flex flex-col items-center gap-3">
            <button onClick={() => go(i)} className={i === active ? 'text-white' : 'text-white/40 hover:text-white/80'}>
              {'0' + (i + 1)}
            </button>
            {i < slides.length - 1 && <span className={'w-px h-8 ' + (i === active ? 'bg-white/70' : 'bg-white/20')} />}
          </div>
        ))}
      </div>

      <div className="relative z-10 w-full max-w-[1600px] mx-auto px-6 sm:px-10 lg:pl-20 xl:pl-24 flex flex-col lg:flex-row lg:items-center gap-10 lg:gap-6 xl:gap-8 pt-28 pb-24">
        <div className="lg:w-[34%] xl:w-[36%] lg:shrink-0 min-w-0 flex flex-col items-start">
          {current.region && (
            <p className="text-white/70 uppercase tracking-[0.25em] text-xs font-semibold mb-4">{current.region} — Sri Lanka</p>
          )}
          <h1 style={titleStyle} className="font-display font-light text-white uppercase leading-[1.08] mb-5">
            {current.name}
          </h1>
          <p className="text-white/75 text-base sm:text-lg max-w-md mb-9 leading-relaxed">
            {current.shortDescription || 'Discover personalized private tours with a local guide — your journey, your way.'}
          </p>
          <div className="flex items-center gap-4">
            <Link
              to={current.slug ? '/destinations/' + current.slug : '/destinations'}
              className="group inline-flex items-center gap-3 bg-blue-600 hover:bg-blue-500 text-white pl-7 pr-2.5 py-2.5 rounded-md shadow-xl transition-all duration-300"
            >
              <span className="font-medium tracking-wide py-1.5">Explore</span>
              <span className="w-9 h-9 rounded bg-white/15 flex items-center justify-center group-hover:translate-x-0.5 transition-transform">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </span>
            </Link>
            <div className="flex lg:hidden items-center gap-2">
              <button onClick={() => go(active - 1)} aria-label="Previous" className="w-10 h-10 rounded-full bg-white/15 border border-white/30 text-white flex items-center justify-center">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
              </button>
              <button onClick={() => go(active + 1)} aria-label="Next" className="w-10 h-10 rounded-full bg-white/15 border border-white/30 text-white flex items-center justify-center">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 min-w-0 flex items-start gap-4 overflow-x-auto lg:justify-end pb-2">
          {cards.map(({ d, idx }) => (
            <button key={d.id} onClick={() => go(idx)} className="group shrink-0 w-40 sm:w-48 lg:w-40 xl:w-52 2xl:w-60 text-left">
              <div className="mb-2 px-0.5 min-w-0">
                <p className="text-white font-display font-semibold text-sm uppercase tracking-wider drop-shadow truncate">{d.name}</p>
                <p className="text-white/50 text-[11px] tracking-widest">. . . . .</p>
              </div>
              <div className="relative aspect-[3/4] rounded-xl overflow-hidden shadow-2xl ring-1 ring-white/25">
                {d.mainImageUrl ? (
                  <img src={d.mainImageUrl} alt={d.name} className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-forest-500 via-forest-700 to-forest-900" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                <div className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white text-forest-900 flex items-center justify-center shadow group-hover:rotate-45 transition-transform duration-300">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M7 17L17 7M9 7h8v8" />
                  </svg>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="absolute bottom-7 left-1/2 -translate-x-1/2 z-20 hidden lg:flex items-center gap-3">
        <button onClick={() => go(active - 1)} aria-label="Previous" className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/30 backdrop-blur border border-white/30 text-white flex items-center justify-center transition">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
        </button>
        <button onClick={() => go(active + 1)} aria-label="Next" className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/30 backdrop-blur border border-white/30 text-white flex items-center justify-center transition">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
        </button>
      </div>

      <div className="absolute bottom-7 right-6 sm:right-28 z-20 text-white/80 font-display text-lg">
        {'0' + (active + 1)} <span className="text-white/35 text-sm">/ {'0' + slides.length}</span>
      </div>
    </section>
  );
}
