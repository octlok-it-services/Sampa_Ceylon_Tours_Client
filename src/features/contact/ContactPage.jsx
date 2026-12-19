import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { api } from '../../config/api.js';
import { Seo } from '../../components/common/Seo.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Button } from '../../components/ui/Button.jsx';

export default function ContactPage() {
  const settingsQ = useQuery({
    queryKey: ['settings', 'public'],
    queryFn: async () => (await api.get('/public/settings')).data.data,
  });
  const externalQ = useQuery({
    queryKey: ['external-profiles', 'public'],
    queryFn: async () => (await api.get('/public/external-profiles')).data.data,
  });
  const s = settingsQ.data || {};
  const external = externalQ.data || [];

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset } = useForm();
  const [state, setState] = useState({ type: null, message: '' });

  async function onSubmit(data) {
    setState({ type: null, message: '' });
    try {
      await api.post('/public/contact', {
        fullName: data.fullName,
        email: data.email,
        subject: data.subject || null,
        message: data.message,
      });
      setState({ type: 'success', message: 'Message sent! I will be in touch shortly.' });
      reset();
    } catch (err) {
      const msg = (err.response && err.response.data && err.response.data.error && err.response.data.error.message) || 'Failed to send. Please try again.';
      setState({ type: 'error', message: msg });
    }
  }

  return (
    <div>
      <Seo
        title="Contact"
        description="Get in touch with your Sri Lankan tour guide — questions, custom itineraries, and availability."
      />
      <section className="py-16 px-4 bg-cream-50 border-b border-cream-200">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-5xl font-display text-forest-700 mb-3">Get in Touch</h1>
          <p className="text-lg text-charcoal-500 max-w-2xl">
            Questions about a tour, custom itinerary, or availability? Send a message and I'll reply personally.
          </p>
        </div>
      </section>

      <section className="py-16 px-4 max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-5 gap-10">
        <div className="md:col-span-3">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Your name *"
                {...register('fullName', { required: 'Name is required', minLength: { value: 2, message: 'At least 2 characters' } })}
                error={errors.fullName && errors.fullName.message}
              />
              <Input
                label="Email *"
                type="email"
                {...register('email', { required: 'Email is required' })}
                error={errors.email && errors.email.message}
              />
            </div>
            <Input label="Subject (optional)" {...register('subject')} />
            <div>
              <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Message *</label>
              <textarea
                {...register('message', { required: 'Message is required', minLength: { value: 10, message: 'Please write at least 10 characters' } })}
                rows={6}
                className="input-base resize-y"
                placeholder="Tell me about your trip plans, questions, or anything else…"
              />
              {errors.message && <p className="text-xs text-red-500 mt-1">{errors.message.message}</p>}
            </div>
            {state.type === 'success' && (
              <div className="p-4 rounded-lg bg-green-50 border border-green-200 text-green-800 text-sm">{state.message}</div>
            )}
            {state.type === 'error' && (
              <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{state.message}</div>
            )}
            <Button type="submit" loading={isSubmitting} className="!px-8">Send message</Button>
          </form>
        </div>

        <div className="md:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-cream-200 p-6">
            <h3 className="font-display text-forest-700 text-lg mb-4">Direct contact</h3>
            <ul className="space-y-3 text-sm">
              {s.contact_email && (
                <li>
                  <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Email</div>
                  <a href={'mailto:' + s.contact_email} className="text-forest-700 hover:underline break-all">{s.contact_email}</a>
                </li>
              )}
              {s.contact_phone && (
                <li>
                  <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Phone</div>
                  <a href={'tel:' + s.contact_phone} className="text-forest-700 hover:underline">{s.contact_phone}</a>
                </li>
              )}
              {s.contact_whatsapp && (
                <li>
                  <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">WhatsApp</div>
                  <a href={'https://wa.me/' + s.contact_whatsapp.replace(/[^0-9]/g, '')} target="_blank" rel="noopener noreferrer" className="text-forest-700 hover:underline">{s.contact_whatsapp}</a>
                </li>
              )}
              {s.contact_address && (
                <li>
                  <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Address</div>
                  <div className="text-charcoal-600">{s.contact_address}</div>
                </li>
              )}
            </ul>
          </div>

          {external.length > 0 && (
            <div className="bg-cream-50 rounded-2xl border border-cream-200 p-6">
              <h3 className="font-display text-forest-700 text-lg mb-4">Find me on</h3>
              <div className="space-y-2">
                {external.map((e) => (
                  <a key={e.id} href={e.profileUrl} target="_blank" rel="noopener noreferrer"
                    className="block px-4 py-2 rounded-lg bg-white border border-cream-200 hover:border-forest-300 text-sm text-forest-700 capitalize transition">
                    {e.label || e.platform} →
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
