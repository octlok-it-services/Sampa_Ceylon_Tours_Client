const STATUS_MAP = {
  new_request: { label: 'New Request', cls: 'bg-blue-100 text-blue-700' },
  under_review: { label: 'Under Review', cls: 'bg-yellow-100 text-yellow-800' },
  quotation_sent: { label: 'Quotation Sent', cls: 'bg-purple-100 text-purple-700' },
  awaiting_customer_approval: { label: 'Awaiting Your Approval', cls: 'bg-amber-100 text-amber-800' },
  confirmed: { label: 'Confirmed', cls: 'bg-green-100 text-green-700' },
  payment_pending: { label: 'Payment Pending', cls: 'bg-orange-100 text-orange-800' },
  partially_paid: { label: 'Partially Paid', cls: 'bg-orange-100 text-orange-800' },
  fully_paid: { label: 'Fully Paid', cls: 'bg-green-100 text-green-800' },
  completed: { label: 'Completed', cls: 'bg-emerald-100 text-emerald-800' },
  cancelled: { label: 'Cancelled', cls: 'bg-gray-200 text-gray-600' },
  rejected: { label: 'Declined', cls: 'bg-red-100 text-red-700' },
};

export function BookingStatusBadge({ status }) {
  const s = STATUS_MAP[status] || { label: status, cls: 'bg-gray-100 text-gray-700' };
  return (
    <span className={'inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ' + s.cls}>
      {s.label}
    </span>
  );
}
