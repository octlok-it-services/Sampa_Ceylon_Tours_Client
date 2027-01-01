import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { api } from '../../../config/api.js';
import { AdminHeader } from '../../../components/admin/AdminHeader.jsx';
import { FormField } from '../../../components/admin/FormField.jsx';
import { FileUploader } from '../../../components/admin/FileUploader.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { Input } from '../../../components/ui/Input.jsx';
import { ItineraryBuilder } from './components/ItineraryBuilder.jsx';
import { DestinationPicker } from './components/DestinationPicker.jsx';
import { ActivityPicker } from './components/ActivityPicker.jsx';
import { FaqBuilder } from './components/FaqBuilder.jsx';
import { ListEditor } from './components/ListEditor.jsx';

const DIFFICULTIES = ['Easy', 'Moderate', 'Challenging'];
const CATEGORIES = ['Cultural', 'Nature', 'Adventure', 'Multi-day', 'Hiking', 'Beach', 'Wildlife', 'Other'];

const EMPTY = {
  title: '', slug: '', shortDescription: '', description: '',
  startingLocation: '', category: '', durationDays: 1, difficulty: '',
  minTravelers: 1, maxTravelers: 8, estimatedPriceLkr: '',
  physicalRequirements: '', importantInfo: '', safetyRequirements: '', transportationInfo: '',
  inclusions: [], exclusions: [], faq: [],
  mainImageUrl: '', bannerImageUrl: '',
  isPublished: true, isFeatured: false, sortOrder: 0,
  destinationIds: [], activityIds: [], itineraries: [],
};

export default function TourFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = !!id;

  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(!isEdit);

  const tourQ = useQuery({
    queryKey: ['admin', 'tour', id],
    queryFn: async () => (await api.get('/admin/tours/' + id)).data.data,
    enabled: isEdit,
  });

  useEffect(() => {
    const t = tourQ.data;
    if (!t) return;
    setForm({
      title: t.title || '',
      slug: t.slug || '',
      shortDescription: t.shortDescription || '',
      description: t.description || '',
      startingLocation: t.startingLocation || '',
      category: t.category || '',
      durationDays: t.durationDays || 1,
      difficulty: t.difficulty || '',
      minTravelers: t.minTravelers || 1,
      maxTravelers: t.maxTravelers || 8,
      estimatedPriceLkr: t.estimatedPriceLkr ?? '',
      physicalRequirements: t.physicalRequirements || '',
      importantInfo: t.importantInfo || '',
      safetyRequirements: t.safetyRequirements || '',
      transportationInfo: t.transportationInfo || '',
      inclusions: t.inclusions || [],
      exclusions: t.exclusions || [],
      faq: t.faq || [],
      mainImageUrl: t.mainImageUrl || '',
      bannerImageUrl: t.bannerImageUrl || '',
      isPublished: t.isPublished,
      isFeatured: t.isFeatured,
      sortOrder: t.sortOrder || 0,
      destinationIds: (t.destinations || []).map((d) => d.id),
      activityIds: (t.activities || []).map((a) => a.id),
      itineraries: (t.itineraries || []).map((i) => ({
        title: i.title,
        description: i.description || '',
        estimatedMinutes: i.estimatedMinutes ?? '',
      })),
    });
    setLoaded(true);
  }, [tourQ.data]);

  function field(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function save(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        slug: form.slug || null,
        shortDescription: form.shortDescription || null,
        description: form.description || null,
        startingLocation: form.startingLocation || null,
        category: form.category || null,
        durationDays: Number(form.durationDays) || 1,
        difficulty: form.difficulty || null,
        minTravelers: Number(form.minTravelers) || 1,
        maxTravelers: Number(form.maxTravelers) || 8,
        estimatedPriceLkr: form.estimatedPriceLkr === '' ? null : Number(form.estimatedPriceLkr),
        physicalRequirements: form.physicalRequirements || null,
        importantInfo: form.importantInfo || null,
        safetyRequirements: form.safetyRequirements || null,
        transportationInfo: form.transportationInfo || null,
        inclusions: form.inclusions.filter((i) => i && i.trim()),
        exclusions: form.exclusions.filter((i) => i && i.trim()),
        faq: form.faq.filter((f) => f.q && f.q.trim() && f.a && f.a.trim()),
        mainImageUrl: form.mainImageUrl || null,
        bannerImageUrl: form.bannerImageUrl || null,
        isPublished: form.isPublished,
        isFeatured: form.isFeatured,
        sortOrder: Number(form.sortOrder) || 0,
        destinationIds: form.destinationIds,
        activityIds: form.activityIds,
        itineraries: form.itineraries
          .filter((d) => d.title && d.title.trim())
          .map((d, i) => ({
            dayNumber: i + 1,
            title: d.title,
            description: d.description || null,
            estimatedMinutes: d.estimatedMinutes === '' ? null : Number(d.estimatedMinutes),
          })),
      };

      if (isEdit) {
        await api.put('/admin/tours/' + id, payload);
      } else {
        const r = await api.post('/admin/tours', payload);
        const newId = r.data.data.id;
        navigate('/admin/tours/' + newId + '/edit', { replace: true });
        return;
      }
      navigate('/admin/tours');
    } catch (err) {
      setError((err.response && err.response.data && err.response.data.error && err.response.data.error.message) || 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  if (isEdit && !loaded) return <div className="p-8 text-center text-charcoal-400">Loading tour…</div>;

  return (
    <div>
      <AdminHeader
        title={isEdit ? 'Edit tour' : 'New tour'}
        subtitle={isEdit ? form.title : 'Fill in the tour details, itinerary, and settings.'}
        action={<Link to="/admin/tours" className="text-sm text-charcoal-400 hover:text-forest-700">← Back to tours</Link>}
      />

      <form onSubmit={save} className="space-y-6">
        {/* ─── Basics ─── */}
        <div className="bg-white rounded-2xl border border-cream-200 p-6 space-y-4">
          <h3 className="text-lg font-display text-forest-700">Basic info</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Title" required>
              <Input value={form.title} onChange={(e) => field('title', e.target.value)} required />
            </FormField>
            <FormField label="Slug" hint="Leave blank to auto-generate.">
              <Input value={form.slug} onChange={(e) => field('slug', e.target.value)} placeholder="auto" />
            </FormField>
          </div>
          <FormField label="Short description" hint="One-sentence summary shown on cards.">
            <Input value={form.shortDescription} onChange={(e) => field('shortDescription', e.target.value)} />
          </FormField>
          <FormField label="Full description">
            <textarea value={form.description} onChange={(e) => field('description', e.target.value)} rows={5} className="input-base resize-y" />
          </FormField>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <FormField label="Starting location">
              <Input value={form.startingLocation} onChange={(e) => field('startingLocation', e.target.value)} placeholder="Kandy" />
            </FormField>
            <FormField label="Category">
              <select value={form.category} onChange={(e) => field('category', e.target.value)} className="input-base">
                <option value="">—</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </FormField>
            <FormField label="Duration (days)" required>
              <Input type="number" min="1" max="60" value={form.durationDays} onChange={(e) => field('durationDays', e.target.value)} required />
            </FormField>
            <FormField label="Difficulty">
              <select value={form.difficulty} onChange={(e) => field('difficulty', e.target.value)} className="input-base">
                <option value="">—</option>
                {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </FormField>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <FormField label="Min travelers">
              <Input type="number" min="1" value={form.minTravelers} onChange={(e) => field('minTravelers', e.target.value)} />
            </FormField>
            <FormField label="Max travelers">
              <Input type="number" min="1" value={form.maxTravelers} onChange={(e) => field('maxTravelers', e.target.value)} />
            </FormField>
            <FormField label="Price (USD)" hint="Per person, e.g. 6 means $6">
              <Input type="number" min="0" step="0.01" value={form.estimatedPriceLkr} onChange={(e) => field('estimatedPriceLkr', e.target.value)} />
            </FormField>
            <FormField label="Sort order">
              <Input type="number" value={form.sortOrder} onChange={(e) => field('sortOrder', e.target.value)} />
            </FormField>
          </div>
        </div>

        {/* ─── Media ─── */}
        <div className="bg-white rounded-2xl border border-cream-200 p-6 space-y-4">
          <h3 className="text-lg font-display text-forest-700">Images</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="Main card image" hint="Shown on cards and listings.">
              <FileUploader uploadType="tour-image" value={form.mainImageUrl} onChange={(url) => field('mainImageUrl', url)} label="Upload main image" />
            </FormField>
            <FormField label="Banner image" hint="Large hero image on the tour page.">
              <FileUploader uploadType="tour-image" value={form.bannerImageUrl} onChange={(url) => field('bannerImageUrl', url)} label="Upload banner image" />
            </FormField>
          </div>
        </div>

        {/* ─── Destinations & activities ─── */}
        <div className="bg-white rounded-2xl border border-cream-200 p-6 space-y-4">
          <h3 className="text-lg font-display text-forest-700">Destinations & activities</h3>
          <FormField label="Destinations" hint="Places this tour visits.">
            <DestinationPicker value={form.destinationIds} onChange={(v) => field('destinationIds', v)} />
          </FormField>
          <FormField label="Activities" hint="Experiences included in this tour.">
            <ActivityPicker value={form.activityIds} onChange={(v) => field('activityIds', v)} />
          </FormField>
        </div>

        {/* ─── Itinerary ─── */}
        <div className="bg-white rounded-2xl border border-cream-200 p-6 space-y-4">
          <h3 className="text-lg font-display text-forest-700">Itinerary</h3>
          <p className="text-sm text-charcoal-500">Build your day-by-day plan. Each day appears in the tour details timeline.</p>
          <ItineraryBuilder items={form.itineraries} onChange={(v) => field('itineraries', v)} />
        </div>

        {/* ─── Inclusions & exclusions ─── */}
        <div className="bg-white rounded-2xl border border-cream-200 p-6">
          <h3 className="text-lg font-display text-forest-700 mb-4">Inclusions & exclusions</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <div className="text-xs uppercase tracking-wider text-charcoal-400 mb-2">What's included</div>
              <ListEditor items={form.inclusions} onChange={(v) => field('inclusions', v)} placeholder="e.g. Guide, Transport, Bottled water" />
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-charcoal-400 mb-2">Not included</div>
              <ListEditor items={form.exclusions} onChange={(v) => field('exclusions', v)} placeholder="e.g. Entrance fees, Lunch" />
            </div>
          </div>
        </div>

        {/* ─── Travel info ─── */}
        <div className="bg-white rounded-2xl border border-cream-200 p-6 space-y-4">
          <h3 className="text-lg font-display text-forest-700">Travel information</h3>
          <FormField label="Physical requirements">
            <textarea value={form.physicalRequirements} onChange={(e) => field('physicalRequirements', e.target.value)} rows={2} className="input-base resize-y" placeholder="e.g. Moderate walking, some climbing" />
          </FormField>
          <FormField label="Important information">
            <textarea value={form.importantInfo} onChange={(e) => field('importantInfo', e.target.value)} rows={2} className="input-base resize-y" placeholder="e.g. Temple dress code, start early" />
          </FormField>
          <FormField label="Safety requirements">
            <textarea value={form.safetyRequirements} onChange={(e) => field('safetyRequirements', e.target.value)} rows={2} className="input-base resize-y" placeholder="e.g. Not suitable for young children" />
          </FormField>
          <FormField label="Transportation info">
            <textarea value={form.transportationInfo} onChange={(e) => field('transportationInfo', e.target.value)} rows={2} className="input-base resize-y" placeholder="e.g. Private air-conditioned vehicle included" />
          </FormField>
        </div>

        {/* ─── FAQ ─── */}
        <div className="bg-white rounded-2xl border border-cream-200 p-6 space-y-4">
          <h3 className="text-lg font-display text-forest-700">FAQ</h3>
          <p className="text-sm text-charcoal-500">Optional — common questions and answers shown at the bottom of the tour page.</p>
          <FaqBuilder items={form.faq} onChange={(v) => field('faq', v)} />
        </div>

        {/* ─── Visibility ─── */}
        <div className="bg-white rounded-2xl border border-cream-200 p-6">
          <h3 className="text-lg font-display text-forest-700 mb-4">Visibility</h3>
          <div className="grid grid-cols-2 gap-4 max-w-md">
            <FormField label="Status">
              <select value={form.isPublished ? 'true' : 'false'} onChange={(e) => field('isPublished', e.target.value === 'true')} className="input-base">
                <option value="true">Published</option>
                <option value="false">Draft</option>
              </select>
            </FormField>
            <FormField label="Featured" hint="Shown on homepage.">
              <select value={form.isFeatured ? 'true' : 'false'} onChange={(e) => field('isFeatured', e.target.value === 'true')} className="input-base">
                <option value="false">No</option>
                <option value="true">Yes</option>
              </select>
            </FormField>
          </div>
        </div>

        {error && <div className="p-3 rounded-lg bg-red-50 text-sm text-red-700">{error}</div>}

        <div className="flex justify-end gap-2 sticky bottom-4 bg-cream-50 py-4 -mx-2 px-2 rounded-xl">
          <Link to="/admin/tours" className="btn-secondary">Cancel</Link>
          <Button type="submit" loading={saving} className="!px-8">
            {isEdit ? 'Save changes' : 'Create tour'}
          </Button>
        </div>
      </form>
    </div>
  );
}
