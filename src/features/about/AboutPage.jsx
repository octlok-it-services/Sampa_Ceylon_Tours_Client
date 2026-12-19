import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../../config/api.js';
import { Seo } from '../../components/common/Seo.jsx';
import { Spinner } from '../../components/ui/Spinner.jsx';
import { formatDate } from '../../utils/format.js';

export default function AboutPage() {
  const profileQ = useQuery({
    queryKey: ['guide-profile', 'public'],
    queryFn: async () => (await api.get('/public/guide-profile')).data.data,
  });
  const credentialsQ = useQuery({
    queryKey: ['guide-credentials', 'public'],
    queryFn: async () => (await api.get('/public/guide-credentials')).data.data,
  });
  const externalQ = useQuery({
    queryKey: ['external-profiles', 'public'],
    queryFn: async () => (await api.get('/public/external-profiles')).data.data,
  });

  if (profileQ.isLoading) return <Spinner />;
  if (profileQ.isError || !profileQ.data) {
    return (
      <div className="max-w-3xl mx-auto py-24 px-4 text-center">
        <h1 className="text-3xl font-display text-forest-700 mb-4">About</h1>
        <p className="text-charcoal-500">Profile is being updated.</p>
      </div>
    );
  }

  const p = profileQ.data;
  const credentials = credentialsQ.data || [];
  const external = externalQ.data || [];
  const languages = Array.isArray(p.languages) ? p.languages : [];
  const expertise = Array.isArray(p.expertise) ? p.expertise : [];

  const socialLinks = [
    { url: p.socialFacebook, label: 'Facebook' },
    { url: p.socialInstagram, label: 'Instagram' },
    { url: p.socialYoutube, label: 'YouTube' },
    { url: p.socialTiktok, label: 'TikTok' },
  ].filter((s) => s.url);

  const aboutSchema = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: p.fullName,
    jobTitle: 'Licensed Tour Guide',
    description: p.bio || p.tagline,
    image: p.profilePhotoUrl || undefined,
    address: { '@type': 'PostalAddress', addressLocality: p.city, addressCountry: 'LK' },
    knowsLanguage: languages.length > 0 ? languages : undefined,
  };

  return (
    <div>
      <Seo
        title={'About ' + p.fullName}
        description={p.tagline || (p.bio ? p.bio.slice(0, 160) : 'Meet your licensed Sri Lankan tour guide.')}
        image={p.profilePhotoUrl}
        schema={aboutSchema}
      />
      <section className="relative bg-forest-800 text-cream-100 overflow-hidden">
        {p.heroPhotoUrl && (
          <div className="absolute inset-0 opacity-30">
            <img src={p.heroPhotoUrl} alt="" className="w-full h-full object-cover" />
          </div>
        )}
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
          <div className="md:col-span-2">
            <p className="text-earth-300 uppercase tracking-widest text-sm mb-4">About your guide</p>
            <h1 className="text-5xl md:text-7xl font-display mb-4 text-cream-50 leading-tight">{p.fullName}</h1>
            {p.tagline && <p className="text-xl text-cream-200 max-w-2xl leading-relaxed">{p.tagline}</p>}
            <div className="flex flex-wrap gap-3 mt-8 text-sm">
              {p.yearsExperience && (
                <span className="px-4 py-2 rounded-full bg-forest-900/60 backdrop-blur">
                  {p.yearsExperience}+ years experience
                </span>
              )}
              {p.sltdaGuideCategory && (
                <span className="px-4 py-2 rounded-full bg-earth-500 text-forest-900 font-medium">
                  SLTDA {p.sltdaGuideCategory} Guide
                </span>
              )}
              {p.city && (
                <span className="px-4 py-2 rounded-full bg-forest-900/60 backdrop-blur">
                  Based in {p.city}
                </span>
              )}
            </div>
          </div>
          {p.profilePhotoUrl && (
            <div className="aspect-[4/5] rounded-3xl overflow-hidden shadow-2xl max-w-sm mx-auto w-full">
              <img src={p.profilePhotoUrl} alt={p.fullName} className="w-full h-full object-cover" />
            </div>
          )}
        </div>
      </section>

      <section className="py-20 px-4 max-w-5xl mx-auto">
        {p.bio && (
          <div className="mb-12">
            <h2 className="text-3xl font-display text-forest-700 mb-4">My Story</h2>
            <p className="text-lg text-charcoal-600 leading-relaxed whitespace-pre-line">{p.bio}</p>
          </div>
        )}
        {p.philosophy && (
          <div className="p-8 rounded-2xl bg-forest-50 border border-forest-100">
            <h3 className="text-sm uppercase tracking-wider text-earth-600 mb-3">My Philosophy</h3>
            <p className="text-lg text-forest-700 italic leading-relaxed whitespace-pre-line">{p.philosophy}</p>
          </div>
        )}
      </section>

      {(languages.length > 0 || expertise.length > 0) && (
        <section className="py-16 px-4 bg-cream-50">
          <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">
            {languages.length > 0 && (
              <div>
                <h3 className="text-sm uppercase tracking-wider text-earth-600 mb-3">Languages</h3>
                <div className="flex flex-wrap gap-2">
                  {languages.map((l, i) => (
                    <span key={i} className="px-4 py-2 rounded-full bg-white border border-cream-200 text-forest-700 text-sm font-medium">{l}</span>
                  ))}
                </div>
              </div>
            )}
            {expertise.length > 0 && (
              <div>
                <h3 className="text-sm uppercase tracking-wider text-earth-600 mb-3">Areas of Expertise</h3>
                <div className="flex flex-wrap gap-2">
                  {expertise.map((e, i) => (
                    <span key={i} className="px-4 py-2 rounded-full bg-white border border-cream-200 text-forest-700 text-sm font-medium">{e}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {credentials.length > 0 && (
        <section className="py-20 px-4 max-w-5xl mx-auto">
          <h2 className="text-3xl font-display text-forest-700 mb-8">Qualifications & Credentials</h2>
          <div className="space-y-4">
            {credentials.map((c) => (
              <div key={c.id} className="p-5 rounded-2xl border border-cream-200 bg-white">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <h3 className="font-display text-forest-700 text-lg mb-1">{c.title}</h3>
                    {c.issuer && <div className="text-sm text-charcoal-500 mb-2">Issued by {c.issuer}</div>}
                    <div className="flex flex-wrap gap-4 text-xs text-charcoal-400">
                      {c.credentialNumber && <span>Number: <span className="text-charcoal-600 font-mono">{c.credentialNumber}</span></span>}
                      {c.issuedDate && <span>Issued: {formatDate(c.issuedDate)}</span>}
                      {c.expiryDate && <span>Expires: {formatDate(c.expiryDate)}</span>}
                    </div>
                  </div>
                  {c.documentUrl && (
                    <a href={c.documentUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-forest-600 hover:underline whitespace-nowrap">
                      View document →
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {(external.length > 0 || socialLinks.length > 0) && (
        <section className="py-20 px-4 bg-forest-800 text-cream-100">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-3xl font-display text-cream-50 mb-4">Find Me Online</h2>
            <p className="text-cream-300 mb-8">Reviews, travel stories, and behind-the-scenes from my tours.</p>
            <div className="flex flex-wrap gap-3 justify-center">
              {external.map((e) => (
                <a key={e.id} href={e.profileUrl} target="_blank" rel="noopener noreferrer"
                  className="px-5 py-3 rounded-full bg-forest-700 hover:bg-forest-600 text-cream-50 text-sm font-medium capitalize transition">
                  {e.label || e.platform}
                </a>
              ))}
              {socialLinks.map((s, i) => (
                <a key={'soc' + i} href={s.url} target="_blank" rel="noopener noreferrer"
                  className="px-5 py-3 rounded-full bg-forest-700 hover:bg-forest-600 text-cream-50 text-sm font-medium transition">
                  {s.label}
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="py-20 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl font-display text-forest-700 mb-4">Have questions?</h2>
          <p className="text-charcoal-500 mb-8">Reach out and I'll get back to you personally.</p>
          <Link to="/contact" className="btn-primary">Get in touch →</Link>
        </div>
      </section>
    </div>
  );
}
