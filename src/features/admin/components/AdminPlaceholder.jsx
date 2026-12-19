export function AdminPlaceholder({ title, description }) {
  return (
    <div className="bg-white rounded-2xl border border-cream-200 p-10 text-center">
      <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-cream-100 text-2xl mb-4">🚧</div>
      <h3 className="text-xl font-display text-forest-700 mb-2">{title}</h3>
      <p className="text-sm text-charcoal-500 max-w-md mx-auto">{description || 'This page will be built in the next update.'}</p>
    </div>
  );
}
