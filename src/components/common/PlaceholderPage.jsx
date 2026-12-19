import { Link } from 'react-router-dom';
import { Button } from '../ui/Button.jsx';

export function PlaceholderPage({ title, subtitle, note }) {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4">
      <div className="max-w-2xl text-center">
        <h1 className="text-5xl font-display text-forest-700 mb-4">{title}</h1>
        {subtitle && <p className="text-lg text-charcoal-500 mb-8">{subtitle}</p>}
        {note && <div className="inline-block px-4 py-2 rounded-full bg-cream-200 text-forest-600 text-sm mb-8">{note}</div>}
        <div className="flex justify-center gap-3">
          <Link to="/"><Button variant="secondary">← Back Home</Button></Link>
          <Link to="/tours"><Button>Browse Tours</Button></Link>
        </div>
      </div>
    </div>
  );
}
