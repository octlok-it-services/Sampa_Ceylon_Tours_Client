import { useEffect } from 'react';

export function AdminModal({ open, onClose, title, children, width = 'max-w-lg' }) {
  useEffect(() => {
    if (!open) return;
    function onKey(e) { if (e.key === 'Escape') onClose(); }
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className={'relative bg-white rounded-2xl shadow-xl w-full ' + width + ' max-h-[90vh] overflow-hidden flex flex-col'}>
        <div className="p-5 border-b border-cream-200 flex items-center justify-between">
          <h3 className="text-lg font-display text-forest-700">{title}</h3>
          <button onClick={onClose} className="text-charcoal-400 hover:text-charcoal-600 p-1">✕</button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}
