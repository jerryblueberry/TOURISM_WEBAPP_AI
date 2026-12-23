const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.yatrahimalaya.com';
const NOINDEX =
  process.env.NEXT_PUBLIC_NOINDEX === 'true' || process.env.VERCEL_ENV === 'preview';

export default function robots() {
  if (NOINDEX) {
    return {
      rules: [{ userAgent: '*', disallow: '/' }],
      sitemap: `${SITE_URL}/sitemap.xml`,
    };
  }

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin/', '/api/', '/_next/', '/test/', '/preview/'],
      },
      {
        // AI crawlers — allow marketing content; block admin
        userAgent: ['GPTBot', 'CCBot', 'anthropic-ai', 'Google-Extended'],
        allow: '/',
        disallow: ['/admin/', '/api/'],
      },
      {
        userAgent: 'Googlebot',
        allow: '/',
        disallow: ['/admin/', '/api/'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}

