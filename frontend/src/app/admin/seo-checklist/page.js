'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  FileSearch,
  ListChecks,
  Loader2,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { PAGE_GROUPS, SEO_MANUAL_TASKS, evaluatePages, seoScore, summariseChecks } from '@tourism/shared';
import { csrfHeadersAsync } from '@/lib/csrf';
import useAdminData from '@/hooks/useAdminData';
import { describeApiError } from '@/hooks/useEntityGallery';
import { PageHeader, Surface, ErrorState, Skeleton, StatusPill, Button, StatCard } from '@/components/admin/ui';
import { loadSiteBasics, scanPages } from './scan';

const GROUP_BY_ID = Object.fromEntries(PAGE_GROUPS.map((g) => [g.id, g]));
const RANK = { fail: 0, warn: 1, pass: 2 };

const LEVEL = {
  pass: { icon: CheckCircle2, color: 'var(--admin-success)', pill: 'success' },
  warn: { icon: AlertTriangle, color: 'var(--admin-warning)', pill: 'warning' },
  fail: { icon: XCircle, color: 'var(--admin-danger)', pill: 'danger' },
};

function LevelIcon({ level, className = 'h-5 w-5' }) {
  const { icon: Icon, color } = LEVEL[level];
  return <Icon className={`${className} shrink-0`} style={{ color }} aria-hidden />;
}

function SectionHeading({ title, description, aside }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-base)' }}>
          {title}
        </h2>
        {description && (
          <p className="text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
            {description}
          </p>
        )}
      </div>
      {aside}
    </div>
  );
}

function ScoreRing({ score, busy }) {
  const r = 40;
  const c = 2 * Math.PI * r;
  const color = score >= 90 ? 'var(--admin-success)' : score >= 70 ? 'var(--admin-warning)' : 'var(--admin-danger)';
  return (
    <div className="relative h-28 w-28 shrink-0" role="img" aria-label={busy ? 'Checking your website' : `SEO score ${score} out of 100`}>
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--admin-bg-muted)" strokeWidth="9" />
        {!busy && (
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - score / 100)}
            style={{ transition: 'stroke-dashoffset .6s ease' }}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {busy ? (
          <Loader2 className="h-6 w-6 animate-spin text-[color:var(--admin-fg-muted)]" aria-hidden />
        ) : (
          <>
            <span className="font-semibold leading-none tabular-nums text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-2xl)' }}>
              {score}
            </span>
            <span className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
              out of 100
            </span>
          </>
        )}
      </div>
    </div>
  );
}

function ProgressBar({ value, max, label }) {
  const pct = max ? Math.round((value / max) * 100) : 0;
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-label={label}
      className="h-2 w-full overflow-hidden rounded-full bg-[color:var(--admin-bg-muted)]"
    >
      <div className="h-full rounded-full bg-[color:var(--admin-accent)] transition-[width] duration-500" style={{ width: `${pct}%` }} />
    </div>
  );
}

function BasicsRow({ level, title, detail }) {
  return (
    <li className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
      <LevelIcon level={level} />
      <div className="min-w-0">
        <p className="font-medium text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
          {title}
        </p>
        <p className="text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
          {detail}
        </p>
      </div>
    </li>
  );
}

function siteBasics(basics) {
  const rows = [];
  if (!basics.robots.found) {
    rows.push({ id: 'robots', level: 'fail', title: 'Search engines can read your robots.txt', detail: 'robots.txt could not be loaded.' });
  } else if (basics.robots.blocksAll) {
    rows.push({
      id: 'robots',
      level: 'fail',
      title: 'Search engines are blocked from your website',
      detail: 'robots.txt tells every search engine to stay away. This is correct for a test site but must be off before launch (check NEXT_PUBLIC_NOINDEX).',
    });
  } else {
    rows.push({ id: 'robots', level: 'pass', title: 'Search engines are allowed in', detail: 'Your robots.txt lets Google in and keeps the admin area private.' });
  }
  if (!basics.sitemap.found || basics.sitemap.count === 0) {
    rows.push({ id: 'sitemap', level: 'fail', title: 'Your sitemap is working', detail: 'sitemap.xml could not be loaded or is empty.' });
  } else {
    rows.push({
      id: 'sitemap',
      level: 'pass',
      title: 'Your sitemap is working',
      detail: `${basics.sitemap.count} pages are listed for Google. Add it in Search Console (see below).`,
    });
  }
  rows.push(
    basics.robots.hasSitemap
      ? { id: 'robots-sitemap', level: 'pass', title: 'robots.txt points to the sitemap', detail: 'Crawlers find your sitemap on their own.' }
      : { id: 'robots-sitemap', level: 'warn', title: 'robots.txt does not mention the sitemap', detail: 'Add a Sitemap line so crawlers find it without being told.' },
  );
  if (basics.https) {
    rows.push({ id: 'https', level: 'pass', title: 'The website uses a secure connection (HTTPS)', detail: 'Visitors and Google see a padlock.' });
  } else if (basics.local) {
    rows.push({ id: 'https', level: 'pass', title: 'Secure connection (HTTPS)', detail: 'Not needed on your own computer. Make sure the live website uses https://.' });
  } else {
    rows.push({ id: 'https', level: 'fail', title: 'The website is not using HTTPS', detail: 'Google ranks secure sites higher and browsers warn visitors about insecure ones.' });
  }
  return rows;
}

function CheckRow({ check, defaultOpen }) {
  const [open, setOpen] = useState(defaultOpen);
  const hasIssues = check.affected.length > 0;
  const summary = !hasIssues
    ? `All ${check.total} pages`
    : check.fail
      ? `${check.fail} to fix${check.warn ? `, ${check.warn} to improve` : ''}`
      : `${check.warn} to improve`;
  const panelId = `seo-check-${check.id}`;
  return (
    <li className="border-b border-[color:var(--admin-border)] last:border-b-0">
      <button
        type="button"
        onClick={() => hasIssues && setOpen((o) => !o)}
        aria-expanded={hasIssues ? open : undefined}
        aria-controls={hasIssues ? panelId : undefined}
        disabled={!hasIssues}
        className={`flex w-full items-center gap-3 px-1 py-3 text-left ${hasIssues ? 'hover:bg-[color:var(--admin-bg-muted)]' : 'cursor-default'} rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--admin-accent)]`}
      >
        <LevelIcon level={check.level} />
        <span className="min-w-0 flex-1 font-medium text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
          {check.label}
        </span>
        <StatusPill tone={LEVEL[check.level].pill}>{summary}</StatusPill>
        {hasIssues && <ChevronDown className={`h-4 w-4 shrink-0 text-[color:var(--admin-fg-muted)] transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />}
      </button>
      {hasIssues && open && (
        <div id={panelId} className="mb-3 ml-8 space-y-3 pr-1">
          <p className="text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
            {check.help}
          </p>
          <ul className="divide-y divide-[color:var(--admin-border)] rounded-lg border border-[color:var(--admin-border)]">
            {check.affected.map((a) => {
              const group = GROUP_BY_ID[a.group];
              return (
                <li key={a.path} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2">
                  <LevelIcon level={a.level} className="h-4 w-4" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }} title={a.path}>
                      {a.path}
                    </p>
                    <p className="text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                      {group?.label}: {a.message}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3" style={{ fontSize: 'var(--admin-text-xs)' }}>
                    {group?.admin && (
                      <Link href={group.admin} className="font-medium text-[color:var(--admin-accent)] hover:underline">
                        Edit {group.label.toLowerCase()}
                      </Link>
                    )}
                    <a href={a.path} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[color:var(--admin-fg-secondary)] hover:text-[color:var(--admin-accent)]">
                      Open page <ExternalLink className="h-3 w-3" aria-hidden />
                    </a>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </li>
  );
}

function TaskRow({ task, doneAt, pending, onToggle }) {
  const done = Boolean(doneAt);
  return (
    <li className="flex items-start gap-3 py-3.5 first:pt-0 last:pb-0">
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={task.label}
        disabled={pending}
        onClick={() => onToggle(task.id, !done)}
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--admin-accent)] focus-visible:ring-offset-1 ${
          done
            ? 'border-[color:var(--admin-accent)] bg-[color:var(--admin-accent)] text-white'
            : 'border-[color:var(--admin-border-strong)] bg-[color:var(--admin-bg-elevated)] hover:border-[color:var(--admin-accent)]'
        } ${pending ? 'opacity-60' : ''}`}
      >
        {pending ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden /> : done && <Check className="h-3.5 w-3.5" aria-hidden />}
      </button>
      <div className="min-w-0 flex-1">
        <p
          className={`font-medium ${done ? 'text-[color:var(--admin-fg-muted)] line-through' : 'text-[color:var(--admin-fg)]'}`}
          style={{ fontSize: 'var(--admin-text-sm)' }}
        >
          {task.label}
        </p>
        <p className="text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
          {task.help}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1" style={{ fontSize: 'var(--admin-text-xs)' }}>
          {task.href && (
            <a href={task.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-[color:var(--admin-accent)] hover:underline">
              {task.linkLabel} <ExternalLink className="h-3 w-3" aria-hidden />
            </a>
          )}
          {done && (
            <span className="text-[color:var(--admin-fg-muted)]">
              Done {new Date(doneAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          )}
        </div>
      </div>
    </li>
  );
}

export default function SeoChecklistPage() {
  const { data: companyData, mutate: mutateCompany } = useAdminData('/api/company', { revalidateOnFocus: true });
  const saved = companyData?.company?.features?.seoChecklist;
  const doneMap = useMemo(() => (saved && typeof saved === 'object' ? saved : {}), [saved]);

  const [scan, setScan] = useState({ state: 'idle', progress: [0, 0], basics: null, results: [], error: null, at: null });
  const [pendingTask, setPendingTask] = useState(null);
  const abortRef = useRef(null);

  const runScan = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setScan((s) => ({ ...s, state: 'running', error: null, progress: [0, 0] }));
    try {
      const basics = await loadSiteBasics(controller.signal);
      if (!basics.paths.length) {
        setScan({ state: 'error', progress: [0, 0], basics, results: [], error: 'The sitemap has no pages to check, so there is nothing to scan yet.', at: null });
        return;
      }
      setScan((s) => ({ ...s, basics, progress: [0, basics.paths.length] }));
      const pages = await scanPages(basics.paths, {
        signal: controller.signal,
        onProgress: (done, total) => setScan((s) => ({ ...s, progress: [done, total] })),
      });
      if (controller.signal.aborted) return;
      setScan({ state: 'done', progress: [pages.length, pages.length], basics, results: evaluatePages(pages), error: null, at: new Date() });
    } catch (e) {
      if (e?.name === 'AbortError') return;
      setScan((s) => ({ ...s, state: 'error', error: e.message || 'The check could not run.' }));
    }
  }, []);

  useEffect(() => {
    runScan();
    return () => abortRef.current?.abort();
  }, [runScan]);

  const running = scan.state === 'running';
  const checks = useMemo(
    () => summariseChecks(scan.results).sort((a, b) => RANK[a.level] - RANK[b.level]),
    [scan.results],
  );
  const score = useMemo(() => seoScore(scan.results), [scan.results]);
  const pagesOk = scan.results.filter((r) => r.level === 'pass').length;
  const needFix = scan.results.filter((r) => r.level === 'fail').length;
  const needImprove = scan.results.filter((r) => r.level === 'warn').length;
  const basicsRows = useMemo(() => (scan.basics ? siteBasics(scan.basics) : []), [scan.basics]);
  const basicsProblems = basicsRows.filter((r) => r.level !== 'pass').length;
  const tasksDone = SEO_MANUAL_TASKS.filter((t) => doneMap[t.id]).length;

  async function toggleTask(id, done) {
    setPendingTask(id);
    try {
      const res = await fetch('/api/company/seo-checklist', {
        method: 'PUT',
        credentials: 'include',
        headers: await csrfHeadersAsync({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ id, done }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(describeApiError(out, 'Could not save your tick'));
      await mutateCompany();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setPendingTask(null);
    }
  }

  const summaryLine = running
    ? scan.progress[1]
      ? `Checking page ${Math.min(scan.progress[0] + 1, scan.progress[1])} of ${scan.progress[1]}…`
      : 'Reading your sitemap…'
    : scan.state === 'done'
      ? needFix + needImprove === 0 && !basicsProblems
        ? 'Everything we can check looks good. Finish the tasks below to be fully launch-ready.'
        : `${needFix ? `${needFix} page${needFix === 1 ? '' : 's'} to fix` : ''}${needFix && needImprove ? ' and ' : ''}${needImprove ? `${needImprove} page${needImprove === 1 ? '' : 's'} to improve` : ''}${needFix + needImprove ? '.' : ''}${basicsProblems ? ` ${basicsProblems} site setting${basicsProblems === 1 ? '' : 's'} need attention.` : ''}`
      : '';

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="SEO checklist"
        description="Helps travellers find you on Google. We check your live website for you, and you tick off the few things only a person can do."
        actions={
          <>
            <Link href="/sitemap.xml" target="_blank" className="admin-btn admin-btn-secondary">
              <ExternalLink className="h-4 w-4" aria-hidden />
              Open sitemap
            </Link>
            <Button variant="primary" onClick={runScan} loading={running}>
              {!running && <RefreshCw className="h-4 w-4" aria-hidden />}
              Check again
            </Button>
          </>
        }
      />

      {scan.state === 'error' && !scan.results.length ? (
        <ErrorState message={scan.error} onRetry={runScan} />
      ) : (
        <div className="space-y-5">
          <Surface>
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <ScoreRing score={score} busy={running || scan.state === 'idle'} />
              <div className="min-w-0 flex-1 space-y-3">
                <div>
                  <h2 className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-lg)' }}>
                    {running ? 'Checking your website…' : 'Website health'}
                  </h2>
                  <p className="text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }} aria-live="polite">
                    {summaryLine}
                  </p>
                </div>
                {running && scan.progress[1] > 0 && <ProgressBar value={scan.progress[0]} max={scan.progress[1]} label="Pages checked" />}
                {scan.state === 'done' && scan.at && (
                  <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                    Checked {scan.results.length} pages from your sitemap at {scan.at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.
                  </p>
                )}
              </div>
            </div>
          </Surface>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard icon={FileSearch} label="Pages checked" value={running && !scan.results.length ? '…' : scan.results.length || scan.progress[0]} />
            <StatCard icon={CheckCircle2} label="Pages with no issues" value={scan.state === 'done' ? pagesOk : '…'} />
            <StatCard icon={AlertTriangle} label="Pages to improve" value={scan.state === 'done' ? needFix + needImprove : '…'} hint={needFix ? `${needFix} need fixing` : undefined} />
            <StatCard icon={ListChecks} label="Your tasks done" value={`${tasksDone}/${SEO_MANUAL_TASKS.length}`} />
          </div>

          <Surface>
            <SectionHeading title="Site basics" description="Settings that apply to the whole website." />
            {scan.basics ? (
              <ul className="divide-y divide-[color:var(--admin-border)]">
                {basicsRows.map((r) => (
                  <BasicsRow key={r.id} {...r} />
                ))}
              </ul>
            ) : (
              <div className="space-y-3" aria-busy="true">
                <Skeleton className="h-10" />
                <Skeleton className="h-10" />
                <Skeleton className="h-10" />
              </div>
            )}
          </Surface>

          <Surface>
            <SectionHeading
              title="Checked on every page"
              description="Open a line to see which pages need work and how to fix them."
              aside={scan.state === 'done' && <StatusPill tone={needFix ? 'danger' : needImprove ? 'warning' : 'success'}>{needFix ? 'Needs fixing' : needImprove ? 'Can be improved' : 'All good'}</StatusPill>}
            />
            {scan.state === 'done' || scan.results.length ? (
              <ul>
                {checks.map((c, i) => (
                  <CheckRow key={c.id} check={c} defaultOpen={c.level === 'fail' && i === 0} />
                ))}
              </ul>
            ) : (
              <div className="space-y-3" aria-busy="true">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-9" />
                ))}
              </div>
            )}
          </Surface>

          <Surface>
            <SectionHeading
              title="Things only you can do"
              description="These need your accounts, so we can't check them for you. Your ticks are saved for everyone on the team."
              aside={<StatusPill tone={tasksDone === SEO_MANUAL_TASKS.length ? 'success' : 'neutral'}>{tasksDone} of {SEO_MANUAL_TASKS.length} done</StatusPill>}
            />
            <div className="mb-4">
              <ProgressBar value={tasksDone} max={SEO_MANUAL_TASKS.length} label="Tasks done" />
            </div>
            <ul className="divide-y divide-[color:var(--admin-border)]">
              {SEO_MANUAL_TASKS.map((t) => (
                <TaskRow key={t.id} task={t} doneAt={doneMap[t.id]} pending={pendingTask === t.id} onToggle={toggleTask} />
              ))}
            </ul>
          </Surface>
        </div>
      )}
    </div>
  );
}
