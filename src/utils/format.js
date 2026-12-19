export function formatLkr(amount) {
  if (amount === null || amount === undefined) return '—';
  return 'LKR ' + Number(amount).toLocaleString();
}

export function formatMoney(amount, symbol) {
  if (amount === null || amount === undefined) return '—';
  return (symbol || '') + Number(amount).toLocaleString(undefined, { maximumFractionDigits: 0 });
}

export function formatDuration(days) {
  if (!days) return '—';
  return days + ' day' + (days === 1 ? '' : 's');
}

export function formatDate(d) {
  if (!d) return '';
  try {
    return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return d;
  }
}
