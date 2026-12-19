import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from './hooks/useAuth.js';
import { getApiError } from '../../config/api.js';
import { Button } from '../../components/ui/Button.jsx';
import { Input } from '../../components/ui/Input.jsx';

export default function LoginPage() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@srilankatourguide.lk');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user && user.role === 'admin') {
    navigate('/admin/dashboard', { replace: true });
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      <div className="bg-white rounded-3xl shadow-xl p-10">
        <h1 className="text-3xl font-display text-forest-700 mb-2">Admin Login</h1>
        <p className="text-charcoal-400 mb-8 text-sm">Sign in to manage your tour guide dashboard</p>
        <form onSubmit={onSubmit} className="space-y-5">
          <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
          <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          {error && <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">{error}</div>}
          <Button type="submit" loading={submitting} className="w-full">
            Sign in
          </Button>
        </form>
        <div className="mt-6 text-center text-sm">
          <Link to="/" className="text-forest-600 hover:underline">← Back to site</Link>
        </div>
      </div>
    </div>
  );
}
