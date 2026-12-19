import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';

const SITE_NAME = 'Sri Lanka Tour Guide';
const BASE_URL = (import.meta.env.VITE_APP_URL || 'https://yourdomain.com').replace(/\/$/, '');
const DEFAULT_IMAGE = '/og-image.jpg';

export function Seo({ title, description, image, type = 'website', schema, noIndex = false }) {
  const location = useLocation();
  const fullTitle = title ? title + ' | ' + SITE_NAME : SITE_NAME + ' — Discover Sri Lanka Your Way';
  const url = BASE_URL + location.pathname;
  const img = image
    ? (image.startsWith('http') ? image : BASE_URL + image)
    : BASE_URL + DEFAULT_IMAGE;

  return (
    <Helmet>
      <title>{fullTitle}</title>
      {description && <meta name="description" content={description} />}
      {noIndex && <meta name="robots" content="noindex, nofollow" />}
      <link rel="canonical" href={url} />

      <meta property="og:title" content={fullTitle} />
      {description && <meta property="og:description" content={description} />}
      <meta property="og:url" content={url} />
      <meta property="og:type" content={type} />
      <meta property="og:image" content={img} />
      <meta property="og:site_name" content={SITE_NAME} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      {description && <meta name="twitter:description" content={description} />}
      <meta name="twitter:image" content={img} />

      {schema && (
        <script type="application/ld+json">{JSON.stringify(schema)}</script>
      )}
    </Helmet>
  );
}
