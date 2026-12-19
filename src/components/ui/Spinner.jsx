export function Spinner({ size = 'md' }) {
  const s = size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-10 h-10' : 'w-8 h-8';
  return (
    <div className="flex items-center justify-center py-12">
      <div className={s + ' border-4 border-forest-100 border-t-forest-700 rounded-full animate-spin'} />
    </div>
  );
}
