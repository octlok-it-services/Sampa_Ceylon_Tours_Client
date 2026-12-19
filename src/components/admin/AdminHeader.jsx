export function AdminHeader({ title, subtitle, action }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
      <div>
        <h3 className="text-lg font-display text-forest-700">{title}</h3>
        {subtitle && <p className="text-sm text-charcoal-400 mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
