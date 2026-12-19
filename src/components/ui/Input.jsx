import clsx from 'clsx';

export function Input({ label, error, className, ...props }) {
  return (
    <div className="w-full">
      {label && <label className="block text-sm font-medium text-charcoal-700 mb-1.5">{label}</label>}
      <input className={clsx('input-base', error && '!border-red-400', className)} {...props} />
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  );
}
