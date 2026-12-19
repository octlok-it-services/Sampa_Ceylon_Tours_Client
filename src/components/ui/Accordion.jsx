import { useState } from 'react';

export function Accordion({ items }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="divide-y divide-cream-200 border-y border-cream-200">
      {items.map((item, i) => (
        <div key={i}>
          <button
            type="button"
            onClick={() => setOpen(open === i ? -1 : i)}
            className="w-full flex items-center justify-between py-4 text-left gap-4"
          >
            <span className="font-medium text-forest-700">{item.q}</span>
            <svg
              className={'w-5 h-5 flex-shrink-0 transition-transform ' + (open === i ? 'rotate-180' : '')}
              fill="none" stroke="currentColor" viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          {open === i && (
            <div className="pb-4 pr-10 text-charcoal-500 leading-relaxed whitespace-pre-line">
              {item.a}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
