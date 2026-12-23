'use client';

import { useEffect, useState } from 'react';

export default function AdminAnalyticsPage() {
  const [branding, setBranding] = useState({});

  useEffect(() => {
    fetch('/api/company', { credentials: 'include' })
      .then((r) => r.json())
      .then((d) => setBranding(d.company?.branding || d.item?.branding || d.branding || {}))
      .catch(() => {});
  }, []);

  const analyticsId = branding.analyticsId || process.env.NEXT_PUBLIC_ANALYTICS_ID || '';
  const provider = branding.analyticsProvider || 'plausible';

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <h1 className="text-2xl font-serif mb-2">Analytics</h1>
      <p className="text-sm text-slate-600 mb-6">
        Company analytics ID: <code>{analyticsId || 'not configured'}</code> ({provider})
      </p>
      <div className="border rounded-xl bg-white p-6 min-h-[240px] flex items-center justify-center text-slate-500 text-sm">
        {analyticsId ? (
          provider === 'umami' ? (
            <iframe
              title="Umami"
              src={`https://cloud.umami.is/share/${analyticsId}`}
              className="w-full h-64 border-0"
            />
          ) : (
            <iframe
              title="Plausible"
              src={`https://plausible.io/share/${analyticsId}?auth=`}
              className="w-full h-64 border-0"
            />
          )
        ) : (
          <p>Set branding.analyticsId in company settings to embed Plausible or Umami.</p>
        )}
      </div>
    </div>
  );
}