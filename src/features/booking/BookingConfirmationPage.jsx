import { Link, useParams } from 'react-router-dom';
import { BookingDetail } from './components/BookingDetail.jsx';

export default function BookingConfirmationPage() {
  const { reference } = useParams();

  return (
    <div className="max-w-4xl mx-auto py-10 px-4">
      <div className="bg-gradient-to-br from-forest-700 to-forest-900 text-cream-100 rounded-3xl p-8 sm:p-12 text-center mb-8">
        <div className="text-5xl mb-4">🎉</div>
        <h1 className="text-3xl sm:text-4xl font-display text-cream-50 mb-3">Request Submitted!</h1>
        <p className="text-cream-200 max-w-xl mx-auto mb-4">
          Thank you — your booking request is on its way to your guide. You'll receive a confirmation email shortly.
        </p>
        <div className="inline-block px-5 py-3 rounded-xl bg-forest-900/60 backdrop-blur">
          <div className="text-xs text-cream-300 uppercase tracking-wider mb-1">Your Booking Reference</div>
          <div className="text-2xl font-mono font-bold text-earth-300">{reference}</div>
        </div>
        <p className="text-xs text-cream-300 mt-4 max-w-md mx-auto">
          Save this reference — you can use it anytime to check your booking status.
        </p>
      </div>

      <BookingDetail reference={reference} />

      <div className="mt-10 flex justify-center gap-3 flex-wrap">
        <Link to="/" className="btn-secondary">← Back Home</Link>
        <Link to="/tours" className="btn-secondary">Browse More Tours</Link>
      </div>
    </div>
  );
}
