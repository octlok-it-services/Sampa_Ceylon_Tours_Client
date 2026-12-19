import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../../config/api.js';
import { AdminHeader } from '../../../components/admin/AdminHeader.jsx';
import { FormField } from '../../../components/admin/FormField.jsx';
import { FileUploader } from '../../../components/admin/FileUploader.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { Input } from '../../../components/ui/Input.jsx';

const GROUPS = [
  { title: 'Site', prefix: 'site_', fields: ['site_title', 'site_tagline', 'site_logo_url'] },
  { title: 'Contact', prefix: 'contact_', fields: ['contact_email', 'contact_phone', 'contact_whatsapp', 'contact_address'] },
  { title: 'Social', prefix: 'social_', fields: ['social_facebook', 'social_instagram', 'social_youtube', 'social_tiktok'] },
  { title: 'SEO', prefix: 'seo_', fields: ['seo_title', 'seo_description', 'seo_keywords'] },
  { title: 'Intro Video', fields: ['intro_video_enabled', 'intro_video_url', 'intro_video_mobile_url', 'intro_brand_name', 'intro_brand_subtitle', 'intro_video_skip_after', 'intro_video_button'] },
  { title: 'Other', prefix: '', fields: ['about_short', 'currency_default', 'instant_booking_enabled', 'min_advance_booking_days', 'admin_notification_email'] },
];

export default function GeneralSettingsPage() {
  const [values, setValues] = useState({});
  const [saving, setSaving] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);

  const q = useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: async () => (await api.get('/admin/settings')).data.data,
  });

  useEffect(() => {
    if (!q.data) return;
    const v = {};
    q.data.forEach((s) => { v[s.key] = s.value || ''; });
    setValues(v);
  }, [q.data]);

  const byKey = {};
  (q.data || []).forEach((s) => { byKey[s.key] = s; });

  async function saveGroup(groupTitle, keys) {
    setError('');
    setSuccess(null);
    setSaving(groupTitle);
    try {
      const payload = keys
        .filter((k) => byKey[k])
        .map((k) => ({ key: k, value: values[k] || '' }));
      if (payload.length === 0) return;
      await api.put('/admin/settings/bulk', { settings: payload });
      await q.refetch();
      setSuccess(groupTitle);
      setTimeout(() => setSuccess(null), 2500);
    } catch (err) {
      setError((err.response && err.response.data && err.response.data.error && err.response.data.error.message) || 'Save failed');
    } finally {
      setSaving(null);
    }
  }

  function testIntro() {
    try { localStorage.removeItem('sltg.intro_seen_v1'); } catch { /* ignore */ }
    window.open('/', '_blank');
  }

  if (q.isLoading) return <div className="p-8 text-center text-charcoal-400">Loading…</div>;

  return (
    <div>
      <AdminHeader title="Settings" subtitle="Site-wide configuration. Changes take effect immediately on the public site." />

      {error && <div className="mb-4 p-3 rounded-lg bg-red-50 text-sm text-red-700">{error}</div>}

      <div className="space-y-6">
        {GROUPS.map((group) => {
          const keys = group.fields.filter((k) => byKey[k]);
          if (keys.length === 0) return null;
          const isIntro = group.title === 'Intro Video';

          return (
            <div key={group.title} className="bg-white rounded-2xl border border-cream-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-display text-forest-700">{group.title}</h3>
                  {isIntro && (
                    <p className="text-xs text-charcoal-400 mt-1">
                      Plays once per visitor on their first homepage visit. Returning visitors skip it.
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  {isIntro && (
                    <button
                      onClick={testIntro}
                      className="text-xs text-forest-600 hover:underline"
                    >
                      Test on homepage →
                    </button>
                  )}
                  {success === group.title && <span className="text-xs text-green-600">✓ Saved</span>}
                </div>
              </div>

              <div className="space-y-3">
                {keys.map((k) => {
                  const s = byKey[k];

                  if (k === 'intro_video_url' || k === 'intro_video_mobile_url') {
                    const isMobileField = k === 'intro_video_mobile_url';
                    return (
                      <FormField
                        key={k}
                        label={s.label || k}
                        hint={isMobileField
                          ? "Vertical 9:16 video for phones (e.g. 1080x1920). MP4 or WebM, under 10 MB. Leave empty to play the desktop intro on phones too."
                          : "MP4 or WebM. Recommended: 720p or 1080p, 10–30 seconds, under 10 MB. Higher = slower load."}
                      >
                        <FileUploader
                          uploadType="intro-video"
                          value={values[k] || ''}
                          onChange={(url) => setValues({ ...values, [k]: url })}
                          accept="video/mp4,video/webm"
                          label={isMobileField ? "Upload mobile intro video (max 50 MB)" : "Upload intro video (max 50 MB)"}
                        />
                      </FormField>
                    );
                  }

                  if (k === 'intro_video_enabled') {
                    return (
                      <FormField key={k} label={s.label || k}>
                        <select
                          value={values[k] || 'false'}
                          onChange={(e) => setValues({ ...values, [k]: e.target.value })}
                          className="input-base max-w-xs"
                        >
                          <option value="false">Disabled</option>
                          <option value="true">Enabled (show on homepage)</option>
                        </select>
                      </FormField>
                    );
                  }

                  if (k === 'intro_video_skip_after') {
                    return (
                      <FormField key={k} label={s.label || k} hint="Seconds before the skip button appears.">
                        <Input
                          type="number"
                          min="2"
                          max="30"
                          value={values[k] || '4'}
                          onChange={(e) => setValues({ ...values, [k]: e.target.value })}
                          className="max-w-xs"
                        />
                      </FormField>
                    );
                  }

                  const isTextarea = s.type === 'text' || s.type === 'json' || k === 'seo_description' || k === 'about_short';

                  return (
                    <FormField key={k} label={s.label || k} hint={s.description || ('Key: ' + k)}>
                      {isTextarea ? (
                        <textarea
                          value={values[k] || ''}
                          onChange={(e) => setValues({ ...values, [k]: e.target.value })}
                          rows={3}
                          className="input-base resize-y"
                        />
                      ) : (
                        <Input
                          value={values[k] || ''}
                          onChange={(e) => setValues({ ...values, [k]: e.target.value })}
                        />
                      )}
                    </FormField>
                  );
                })}
              </div>

              <div className="mt-4 flex justify-end">
                <Button
                  type="button"
                  onClick={() => saveGroup(group.title, keys)}
                  loading={saving === group.title}
                  className="!py-2"
                >
                  Save {group.title}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
