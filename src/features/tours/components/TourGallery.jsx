export function TourGallery({ images }) {
  if (!images || images.length === 0) return null;
  return (
    <section className="my-12">
      <h2 className="text-2xl font-display text-forest-700 mb-4">Gallery</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {images.map((img) => (
          <div key={img.id} className="aspect-[4/3] bg-forest-100 rounded-xl overflow-hidden">
            <img
              src={img.imageUrl}
              alt={img.altText || img.caption || 'Tour image'}
              className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
              loading="lazy"
            />
          </div>
        ))}
      </div>
    </section>
  );
}
