import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../config/api.js';
import { Seo } from '../../components/common/Seo.jsx';
import { Spinner } from '../../components/ui/Spinner.jsx';

export default function GalleryPage() {
  const [category, setCategory] = useState('All');
  const [lightbox, setLightbox] = useState(null);

  const q = useQuery({
    queryKey: ['gallery', 'public'],
    queryFn: async () => (await api.get('/public/gallery')).data.data,
  });

  const allItems = q.data || [];
  const items = allItems.filter((g) => category === 'All' || g.category === category);
  const categories = ['All'].concat(Array.from(new Set(allItems.map((g) => g.category).filter(Boolean))));

  function next() {
    if (!lightbox || items.length === 0) return;
    const idx = items.findIndex((g) => g.id === lightbox.id);
    setLightbox(items[(idx + 1) % items.length]);
  }
  function prev() {
    if (!lightbox || items.length === 0) return;
    const idx = items.findIndex((g) => g.id === lightbox.id);
    setLightbox(items[(idx - 1 + items.length) % items.length]);
  }

  return (
    <div>
      <Seo
        title="Travel Gallery"
        description="Photos and videos from real Sri Lankan tours — cultural landmarks, mountain hikes, waterfalls, and hidden gems."
      />
      <section className="py-16 px-4 bg-cream-50 border-b border-cream-200">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-5xl font-display text-forest-700 mb-3">Travel Gallery</h1>
          <p className="text-lg text-charcoal-500 max-w-2xl">
            Photos and videos from real tours, hikes, and cultural experiences across Sri Lanka.
          </p>
        </div>
      </section>

      <section className="py-10 px-4 max-w-7xl mx-auto">
        {categories.length > 1 && (
          <div className="flex flex-wrap gap-2 mb-8">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={
                  'px-4 py-2 rounded-full text-sm transition ' +
                  (category === c ? 'bg-forest-700 text-white' : 'bg-white border border-cream-200 text-charcoal-500 hover:border-forest-300')
                }
              >
                {c}
              </button>
            ))}
          </div>
        )}

        {q.isLoading && <Spinner />}

        {!q.isLoading && items.length === 0 && (
          <div className="text-center py-16 text-charcoal-400">
            {allItems.length === 0 ? 'No photos yet. Check back soon.' : 'No photos in this category.'}
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {items.map((g, i) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setLightbox(g)}
              className={
                'group relative aspect-square bg-cream-100 rounded-xl overflow-hidden ' +
                (i % 7 === 0 ? 'md:col-span-2 md:row-span-2 md:aspect-auto' : '')
              }
            >
              {g.mediaType === 'video' ? (
                <video src={g.imageUrl} className="w-full h-full object-cover" muted />
              ) : (
                <img src={g.imageUrl} alt={g.altText || g.title || ''} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />
              )}
              {g.title && (
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-3 text-left">
                  <div className="text-white text-sm font-medium truncate">{g.title}</div>
                </div>
              )}
              {g.mediaType === 'video' && (
                <div className="absolute top-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded">▶ Video</div>
              )}
            </button>
          ))}
        </div>
      </section>

      {lightbox && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4">
          <button onClick={() => setLightbox(null)} className="absolute top-4 right-4 text-white text-3xl p-2 hover:opacity-70" aria-label="Close">✕</button>
          {items.length > 1 && (
            <>
              <button onClick={prev} className="absolute left-4 top-1/2 -translate-y-1/2 text-white text-5xl p-2 hover:opacity-70" aria-label="Previous">‹</button>
              <button onClick={next} className="absolute right-4 top-1/2 -translate-y-1/2 text-white text-5xl p-2 hover:opacity-70" aria-label="Next">›</button>
            </>
          )}
          <div className="max-w-5xl w-full max-h-[85vh] flex flex-col">
            {lightbox.mediaType === 'video' ? (
              <video src={lightbox.imageUrl} controls autoPlay className="w-full max-h-[75vh] object-contain rounded" />
            ) : (
              <img src={lightbox.imageUrl} alt={lightbox.altText || lightbox.title || ''} className="w-full max-h-[75vh] object-contain rounded" />
            )}
            {(lightbox.title || lightbox.description) && (
              <div className="mt-4 text-center text-cream-100">
                {lightbox.title && <div className="text-xl font-display mb-1">{lightbox.title}</div>}
                {lightbox.description && <p className="text-sm text-cream-300 max-w-2xl mx-auto">{lightbox.description}</p>}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
