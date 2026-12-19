export function AdminTable({ columns, rows, keyField = 'id', loading, emptyMessage, actions }) {
  if (loading) {
    return <div className="p-8 text-center text-charcoal-400 text-sm">Loading…</div>;
  }
  if (!rows || rows.length === 0) {
    return <div className="p-12 text-center text-charcoal-400 text-sm">{emptyMessage || 'No items yet.'}</div>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-cream-50 border-b border-cream-200">
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                className={
                  'px-4 py-3 text-xs uppercase tracking-wider text-charcoal-400 font-medium ' +
                  (c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : 'text-left')
                }
              >
                {c.label}
              </th>
            ))}
            {actions && <th className="px-4 py-3 w-24"></th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-cream-100">
          {rows.map((row) => (
            <tr key={row[keyField]} className="hover:bg-cream-50 transition">
              {columns.map((c) => (
                <td
                  key={c.key}
                  className={
                    'px-4 py-3 ' +
                    (c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : 'text-left')
                  }
                >
                  {c.render ? c.render(row) : row[c.key]}
                </td>
              ))}
              {actions && <td className="px-4 py-3 text-right">{actions(row)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
