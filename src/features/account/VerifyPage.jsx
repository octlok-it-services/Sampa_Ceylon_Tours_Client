// Sampa Ceylon Tours tourist account — emailed link lands here.
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../config/api.js';
import { useAuth } from '../auth/hooks/useAuth.js';

export default function VerifyPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const [error, setError] = useState('');
  const started = useRef(false);

  useEffect(function () {
    if (started.current) return;
    started.current = true;
    const email = params.get('email') || '';
    const token = params.get('token') || '';
    api.post('/account/verify', { email: email, token: token })
      .then(function (r) {
        setSession(r.data.data.user, r.data.data.accessToken);
        const pendingTour = localStorage.getItem('sltg.pendingTour');
        navigate(pendingTour ? '/tours/' + pendingTour : '/my-account', { replace: true });
      })
      .catch(function (err) {
        const msg = err.response && err.response.data && err.response.data.error && err.response.data.error.message;
        setError(msg || 'This sign-in link is invalid or has expired.');
      });
  }, []);

  return (
    <section className="py-16 px-4 bg-cream-50">
      <div className="max-w-md mx-auto bg-white rounded-2xl border border-cream-200 p-8 text-center">
        {error ? (
          <div>
            <div className="text-4xl mb-3">⏰</div>
            <h1 className="font-display text-2xl text-forest-700 mb-2">Link expired</h1>
            <p className="text-charcoal-500 text-sm mb-6">{error}</p>
            <Link to="/account/login" className="btn-primary inline-block">Request a new link</Link>
          </div>
        ) : (
          <div>
            <div className="text-4xl mb-3">🌴</div>
            <h1 className="font-display text-2xl text-forest-700 mb-2">Signing you in…</h1>
            <p className="text-charcoal-500 text-sm">One moment.</p>
          </div>
        )}
      </div>
    </section>
  );
}
