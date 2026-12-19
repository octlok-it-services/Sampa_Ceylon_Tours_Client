import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../../config/api.js';
import { AdminHeader } from '../../../components/admin/AdminHeader.jsx';
import { FormField } from '../../../components/admin/FormField.jsx';
import { FileUploader } from '../../../components/admin/FileUploader.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { Input } from '../../../components/ui/Input.jsx';

const EMPTY = {
  fullName: '', tagline: '', bio: '', philosophy: '',
  profilePhotoUrl: '', heroPhotoUrl: '', languages: [], expertise: [],
  yearsExperience: '', email: '', phone: '', whatsapp: '',
  address: '', city: 'Kandy', country: 'Sri Lanka',
  socialFacebook: '', socialInstagram: '', socialYoutube: '', socialTiktok: '',
  sltdaLicenseNumber: '', sltdaGuideCategory: '', isPublished: true,
};

export default function GuideProfilePage() {
  const [form, setForm] = useState(EMPTY);
  const [languagesText, setLanguagesText] = useState('');
  const [expertiseText, setExpertiseText] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const q = useQuery({
    queryKey: ['admin', 'guide-profile'],
    queryFn: async () => (await api.get('/admin/guide-profile')).data.data,
  });

  useEffect(() => {
    const p = q.data;
    if (!p) return;
    setForm({
      fullName: p.fullName || '',
      tagline: p.tagline || '',
      bio: p.bio || '',
      philosophy: p.philosophy || '',
      profilePhotoUrl: p.profilePhotoUrl || '',
      heroPhotoUrl: p.heroPhotoUrl || '',
      languages: p.languages || [],
      expertise: p.expertise || [],
      yearsExperience: p.yearsExperience ?? '',
      email: p.email || '',
      phone: p.phone || '',
      whatsapp: p.whatsapp || '',
      address: p.address || '',
      city: p.city || '',
      country: p.country || '',
      socialFacebook: p.socialFacebook || '',
      socialInstagram: p.socialInstagram || '',
      socialYoutube: p.socialYoutube || '',
      socialTiktok: p.socialTiktok || '',
      sltdaLicenseNumber: p.sltdaLicenseNumber || '',
      sltdaGuideCategory: p.sltdaGuideCategory || '',
      isPublished: p.isPublished,
    });
    setLanguagesText((p.languages || []).join(', '));
    setExpertiseText((p.expertise || []).join(', '));
  }, [q.data]);

  function splitComma(text) {
    return text.split(',').map((s) => s.trim()).filter(Boolean);
  }

  async function save(e) {
    e.preventDefault();
    setError('');
    setSuccess(false);
    setSaving(true);
    try {
      const payload = {
        fullName: form.fullName,
        tagline: form.tagline || null,
        bio: form.bio || null,
        philosophy: form.philosophy || null,
        profilePhotoUrl: form.profilePhotoUrl || null,
        heroPhotoUrl: form.heroPhotoUrl || null,
        languages: splitComma(languagesText),
        expertise: splitComma(expertiseText),
        yearsExperience: form.yearsExperience === '' ? null : Number(form.yearsExperience),
        email: form.email || null,
        phone: form.phone || null,
        whatsapp: form.whatsapp || null,
        address: form.address || null,
        city: form.city || null,
        country: form.country || null,
        socialFacebook: form.socialFacebook || null,
        socialInstagram: form.socialInstagram || null,
        socialYoutube: form.socialYoutube || null,
        socialTiktok: form.socialTiktok || null,
        sltdaLicenseNumber: form.sltdaLicenseNumber || null,
        sltdaGuideCategory: form.sltdaGuideCategory || null,
        isPublished: form.isPublished,
      };
      await api.put('/admin/guide-profile', payload);
      await q.refetch();
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError((err.response && err.response.data && err.response.data.error && err.response.data.error.message) || 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  if (q.isLoading) return <div className="p-8 text-center text-charcoal-400">Loading…</div>;

  return (
    <div>
      <AdminHeader title="Guide Profile" subtitle="Content shown on your public About page and homepage intro." />

      <form onSubmit={save} className="space-y-6">
        {/* Basic */}
        <div className="bg-white rounded-2xl border border-cream-200 p-6 space-y-4">
          <h3 className="text-lg font-display text-forest-700">Basic Info</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Full name" required>
              <Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
            </FormField>
            <FormField label="Tagline" hint="One short sentence below your name.">
              <Input value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
            </FormField>
          </div>
          <FormField label="Bio">
            <textarea value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} rows={4} className="input-base resize-y" />
          </FormField>
          <FormField label="Philosophy" hint="Your approach to travel and guiding.">
            <textarea value={form.philosophy} onChange={(e) => setForm({ ...form, philosophy: e.target.value })} rows={3} className="input-base resize-y" />
          </FormField>
        </div>

        {/* Media */}
        <div className="bg-white rounded-2xl border border-cream-200 p-6 space-y-4">
          <h3 className="text-lg font-display text-forest-700">Photos</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="Profile photo">
              <FileUploader
                uploadType="guide-photo"
                value={form.profilePhotoUrl}
                onChange={(url) => setForm({ ...form, profilePhotoUrl: url })}
                label="Upload profile photo"
              />
            </FormField>
            <FormField label="Hero banner photo" hint="Shown on the About page header.">
              <FileUploader
                uploadType="guide-photo"
                value={form.heroPhotoUrl}
                onChange={(url) => setForm({ ...form, heroPhotoUrl: url })}
                label="Upload hero image"
              />
            </FormField>
          </div>
        </div>

        {/* Languages & expertise */}
        <div className="bg-white rounded-2xl border border-cream-200 p-6 space-y-4">
          <h3 className="text-lg font-display text-forest-700">Skills & Languages</h3>
          <FormField label="Languages" hint="Comma separated, e.g. English, Sinhala, Tamil.">
            <Input value={languagesText} onChange={(e) => setLanguagesText(e.target.value)} />
          </FormField>
          <FormField label="Areas of expertise" hint="Comma separated, e.g. Cultural Tours, Hiking, Photography.">
            <Input value={expertiseText} onChange={(e) => setExpertiseText(e.target.value)} />
          </FormField>
          <FormField label="Years of experience">
            <Input type="number" min="0" max="70" value={form.yearsExperience} onChange={(e) => setForm({ ...form, yearsExperience: e.target.value })} />
          </FormField>
        </div>

        {/* Contact */}
        <div className="bg-white rounded-2xl border border-cream-200 p-6 space-y-4">
          <h3 className="text-lg font-display text-forest-700">Contact</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Email">
              <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </FormField>
            <FormField label="Phone">
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </FormField>
            <FormField label="WhatsApp">
              <Input value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} />
            </FormField>
            <FormField label="City">
              <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </FormField>
          </div>
          <FormField label="Address">
            <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </FormField>
        </div>

        {/* Social */}
        <div className="bg-white rounded-2xl border border-cream-200 p-6 space-y-4">
          <h3 className="text-lg font-display text-forest-700">Social Links</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Facebook URL">
              <Input type="url" value={form.socialFacebook} onChange={(e) => setForm({ ...form, socialFacebook: e.target.value })} placeholder="https://…" />
            </FormField>
            <FormField label="Instagram URL">
              <Input type="url" value={form.socialInstagram} onChange={(e) => setForm({ ...form, socialInstagram: e.target.value })} placeholder="https://…" />
            </FormField>
            <FormField label="YouTube URL">
              <Input type="url" value={form.socialYoutube} onChange={(e) => setForm({ ...form, socialYoutube: e.target.value })} placeholder="https://…" />
            </FormField>
            <FormField label="TikTok URL">
              <Input type="url" value={form.socialTiktok} onChange={(e) => setForm({ ...form, socialTiktok: e.target.value })} placeholder="https://…" />
            </FormField>
          </div>
        </div>

        {/* SLTDA */}
        <div className="bg-white rounded-2xl border border-cream-200 p-6 space-y-4">
          <h3 className="text-lg font-display text-forest-700">SLTDA Licensing</h3>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="License number">
              <Input value={form.sltdaLicenseNumber} onChange={(e) => setForm({ ...form, sltdaLicenseNumber: e.target.value })} />
            </FormField>
            <FormField label="Guide category">
              <select value={form.sltdaGuideCategory} onChange={(e) => setForm({ ...form, sltdaGuideCategory: e.target.value })} className="input-base">
                <option value="">—</option>
                <option value="National">National</option>
                <option value="Chauffeur">Chauffeur</option>
                <option value="Area">Area</option>
                <option value="Site">Site</option>
              </select>
            </FormField>
          </div>
        </div>

        {/* Visibility */}
        <div className="bg-white rounded-2xl border border-cream-200 p-6">
          <FormField label="Profile visibility">
            <select value={form.isPublished ? 'true' : 'false'} onChange={(e) => setForm({ ...form, isPublished: e.target.value === 'true' })} className="input-base max-w-xs">
              <option value="true">Published (visible on site)</option>
              <option value="false">Hidden</option>
            </select>
          </FormField>
        </div>

        {error && <div className="p-3 rounded-lg bg-red-50 text-sm text-red-700">{error}</div>}
        {success && <div className="p-3 rounded-lg bg-green-50 text-sm text-green-700">✓ Saved successfully</div>}

        <div className="flex justify-end">
          <Button type="submit" loading={saving} className="!px-8">Save profile</Button>
        </div>
      </form>
    </div>
  );
}
