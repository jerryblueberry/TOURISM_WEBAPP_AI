'use client';

import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { AlertTriangle, CheckCircle2, Loader2, Sparkles, Wand2, XCircle } from 'lucide-react';
import { analyzeSeo, autoSeo, clip, effectiveSeo, SEO_LIMITS } from '@tourism/shared';
import { csrfHeadersAsync } from '@/lib/csrf';
import { describeApiError } from '@/hooks/useEntityGallery';

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.yatrahimalaya.com').replace(/^https?:\/\//, '').replace(/\/$/, '');

const TONE = {
  good: { icon: CheckCircle2, cls: 'text-[color:var(--admin-success)]' },
  warn: { icon: AlertTriangle, cls: 'text-[color:var(--admin-warning)]' },
  bad: { icon: XCircle, cls: 'text-[color:var(--admin-danger)]' },
};

function Score({ value }) {
  const tone = value >= 80 ? 'var(--admin-success)' : value >= 55 ? 'var(--admin-warning)' : 'var(--admin-danger)';
  const label = value >= 80 ? 'Good' : value >= 55 ? 'Needs work' : 'Weak';
  return (
    <div className="flex items-center gap-3">
      <div
        className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full font-bold tabular-nums text-[color:var(--admin-fg)]"
        style={{ background: `conic-gradient(${tone} ${value * 3.6}deg, var(--admin-bg-muted) 0deg)` }}
        role="img"
        aria-label={`SEO score ${value} out of 100, ${label}`}
      >
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[color:var(--admin-surface,#fff)]" style={{ fontSize: 'var(--admin-text-lg, 1.125rem)' }}>
          {value}
        </span>
      </div>
      <div>
        <p className="font-semibold text-[color:var(--admin-fg)]">{label}</p>
        <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
          Live score for the English version
        </p>
      </div>
    </div>
  );
}

/** Same words Google shows: the effective title, address and description. */
function SnippetPreview({ seo, slug }) {
  const title = clip(seo.metaTitle || 'Post title', SEO_LIMITS.title + 10);
  const description = clip(seo.metaDescription || 'The search description appears here.', SEO_LIMITS.description + 20);
  return (
    <div className="rounded-lg border border-[color:var(--admin-border)] bg-white p-4">
      <p className="truncate text-[#4d5156]" style={{ fontSize: '0.75rem' }}>
        {SITE} › blog › {slug || 'your-post'}
      </p>
      <p className="mt-0.5 truncate text-[1.15rem] leading-snug text-[#1a0dab]">{title} | Yatra Himalaya</p>
      <p className="mt-1 line-clamp-2 text-[0.85rem] leading-snug text-[#4d5156]">{description}</p>
    </div>
  );
}

/**
 * Live SEO coaching for the post being edited: score, search-result preview, checklist, one-click automatic
 * values and AI-drafted metadata. It only reads the form and writes through `onChange`, nothing is stored by itself.
 */
export default function SeoAssistant({ data, onChange }) {
  const [busy, setBusy] = useState(false);
  const [ai, setAi] = useState(null);

  const post = useMemo(() => ({ ...data }), [data]);
  const report = useMemo(() => analyzeSeo(post), [post]);
  const seo = useMemo(() => effectiveSeo(post), [post]);
  const empty = (v) => !(Array.isArray(v) ? v.some((x) => String(x).trim()) : String(v ?? '').trim());

  const fillEmpty = () => {
    const auto = autoSeo(post);
    const own = data.seo || {};
    let filled = 0;
    if (empty(own.metaTitle) && auto.metaTitle) (onChange('seo.metaTitle', auto.metaTitle), filled++);
    if (empty(own.metaDescription) && auto.metaDescription) (onChange('seo.metaDescription', auto.metaDescription), filled++);
    if (empty(own.keywords) && auto.keywords.length) (onChange('seo.keywords', auto.keywords), filled++);
    toast[filled ? 'success' : 'error'](filled ? `Filled ${filled} empty SEO field${filled === 1 ? '' : 's'} from the article` : 'Nothing to fill: every SEO field already has a value');
  };

  const suggest = async () => {
    if (!String(data.title || '').trim()) return toast.error('Add the post title first');
    setBusy(true);
    try {
      const res = await fetch('/api/blog/seo-suggest', {
        method: 'POST',
        credentials: 'include',
        headers: await csrfHeadersAsync({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          title: data.title,
          excerpt: data.excerpt || '',
          category: data.category || '',
          language: 'en',
          sections: (data.sections || []).slice(0, 25).map((s) => ({ heading: s.heading, body: clip(s.body, 1200), bullets: (s.bullets || []).slice(0, 8) })),
        }),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok || !result.success) throw new Error(describeApiError(result, 'The AI service is not available right now.'));
      setAi(result);
      if (result.source === 'auto') toast('The AI was unavailable, so these suggestions were built from your text.', { icon: 'ℹ️' });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const apply = (key) => {
    const s = ai.suggestion;
    if (key === 'metaTitle') onChange('seo.metaTitle', s.metaTitle);
    if (key === 'metaDescription') onChange('seo.metaDescription', s.metaDescription);
    if (key === 'keywords') onChange('seo.keywords', s.keywords);
    if (key === 'excerpt') onChange('excerpt', s.excerpt);
    if (key === 'tags') onChange('tags', [...new Set([...(data.tags || []), ...s.tags])]);
  };
  const applyAll = () => {
    ['metaTitle', 'metaDescription', 'keywords'].forEach(apply);
    toast.success('Suggestions applied. Review them, then save.');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <Score value={report.score} />
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={fillEmpty} className="admin-btn admin-btn-secondary admin-btn-sm">
            <Wand2 className="h-4 w-4" aria-hidden /> Fill empty fields
          </button>
          <button type="button" onClick={suggest} disabled={busy} className="admin-btn admin-btn-primary admin-btn-sm">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Sparkles className="h-4 w-4" aria-hidden />}
            {busy ? 'Thinking…' : 'Suggest with AI'}
          </button>
        </div>
      </div>

      <SnippetPreview seo={seo} slug={data.slug} />

      {ai && (
        <div className="rounded-lg border border-[color:var(--admin-accent)] bg-[color:var(--admin-accent-subtle)] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
              {ai.source === 'ai' ? 'AI suggestions' : 'Suggestions built from your text'}
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={applyAll} className="admin-btn admin-btn-primary admin-btn-sm">
                Apply title, description and keywords
              </button>
              <button type="button" onClick={() => setAi(null)} className="admin-btn admin-btn-ghost admin-btn-sm">
                Dismiss
              </button>
            </div>
          </div>
          <dl className="space-y-2.5" style={{ fontSize: 'var(--admin-text-sm)' }}>
            {[
              ['metaTitle', 'SEO title', ai.suggestion.metaTitle],
              ['metaDescription', 'SEO description', ai.suggestion.metaDescription],
              ['keywords', 'Keywords', ai.suggestion.keywords.join(', ')],
              ['excerpt', 'Summary', ai.suggestion.excerpt],
              ['tags', 'Tags', ai.suggestion.tags.join(', ')],
            ]
              .filter(([, , value]) => value)
              .map(([key, label, value]) => (
                <div key={key} className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <dt className="font-semibold text-[color:var(--admin-fg-secondary)]">{label}</dt>
                    <dd className="text-[color:var(--admin-fg)]">{value}</dd>
                  </div>
                  <button type="button" onClick={() => apply(key)} className="admin-btn admin-btn-secondary admin-btn-sm shrink-0">
                    Use
                  </button>
                </div>
              ))}
          </dl>
        </div>
      )}

      <ul className="grid gap-2 md:grid-cols-2" aria-label="SEO checklist">
        {report.checks.map((c) => {
          const { icon: Icon, cls } = TONE[c.status];
          return (
            <li key={c.id} className="flex items-start gap-2.5 rounded-lg bg-[color:var(--admin-bg-muted)] px-3 py-2.5">
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${cls}`} aria-hidden />
              <div className="min-w-0">
                <p className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                  {c.label}
                  <span className="sr-only"> — {c.status === 'good' ? 'passed' : c.status === 'warn' ? 'could be better' : 'needs attention'}</span>
                </p>
                <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                  {c.detail}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
        {report.words} words · about {report.readingMinutes} min read. Fields below left empty use automatic values, shown in the preview above.
      </p>
    </div>
  );
}
