'use client';

import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { SAMPLE_QUESTIONS, sourceLabel } from '@tourism/shared';
import useAdminData from '@/hooks/useAdminData';
import { Button, Callout, ErrorState, FilterSelect, StatusPill, Surface } from '@/components/admin/ui';
import ChatMarkdown from '@/components/chat/ChatMarkdown';
import { BASE, send } from './api';

const CONFIDENCE = { high: { label: 'Confident', tone: 'success' }, medium: { label: 'Fairly sure', tone: 'info' }, low: { label: 'Not sure', tone: 'warning' } };

/** Kinds of page where a question like "how long is it?" means that page. */
const PAGE_TYPES = ['trek', 'tour', 'region', 'country'];

/** Ask the real assistant a question and see what it answers and why. Nothing is saved to conversations. */
export default function TryPanel({ seed, onWriteAnswer }) {
  const [question, setQuestion] = useState(seed?.question || '');
  const [state, setState] = useState({ busy: false, result: null, error: null, asked: '' });
  const [pagePath, setPagePath] = useState('');
  const { data: known } = useAdminData(`${BASE}/knowledge/pages`);
  const lastSeed = useRef(null);

  async function ask(text = question) {
    const q = text.trim();
    if (q.length < 2 || state.busy) return;
    setQuestion(q);
    setState({ busy: true, result: null, error: null, asked: q });
    try {
      const result = await send('POST', '/test', { question: q, ...(pagePath ? { pagePath } : {}) }, 'The assistant could not answer');
      setState({ busy: false, result, error: null, asked: q });
    } catch (e) {
      setState({ busy: false, result: null, error: e.message, asked: q });
    }
  }

  // "Save and try it" opens this tab with the question already asked.
  useEffect(() => {
    if (seed?.nonce && seed.nonce !== lastSeed.current) {
      lastSeed.current = seed.nonce;
      ask(seed.question);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed]);

  const r = state.result;
  const weak = r && !r.bookingFlow && (r.foundNothing || r.confidence === 'low');

  return (
    <div className="space-y-5">
      <Surface>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask();
          }}
          className="space-y-3"
        >
          <label htmlFor="try-question" className="block font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-base)' }}>
            Ask it like a traveller would
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="try-question"
              className="admin-input"
              value={question}
              maxLength={500}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. Do you arrange airport pickup?"
            />
            <Button type="submit" loading={state.busy} disabled={question.trim().length < 2}>
              {!state.busy && <Send className="h-4 w-4" aria-hidden />}
              Ask
            </Button>
          </div>
          <div className="flex flex-wrap gap-2" aria-label="Example questions">
            {SAMPLE_QUESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => ask(s)}
                className="rounded-full border border-[color:var(--admin-border-strong)] bg-[color:var(--admin-bg-elevated)] px-3 py-1 text-[color:var(--admin-fg-secondary)] transition-colors hover:border-[color:var(--admin-accent)] hover:text-[color:var(--admin-accent)]"
                style={{ fontSize: 'var(--admin-text-xs)' }}
              >
                {s}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
            <span className="shrink-0 text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
              Asked from
            </span>
            <FilterSelect value={pagePath} onChange={setPagePath} label="The page the traveller is on" className="sm:w-80">
              <option value="">The home page</option>
              {PAGE_TYPES.map((type) => (
                <optgroup key={type} label={sourceLabel(type)}>
                  {(known?.pages || [])
                    .filter((p) => p.entityType === type && p.href)
                    .map((p) => (
                      <option key={p.entityId} value={p.href}>
                        {p.title}
                      </option>
                    ))}
                </optgroup>
              ))}
            </FilterSelect>
          </div>
          <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
            This is the real assistant. Tests are not saved as conversations.
          </p>
        </form>
      </Surface>

      {state.error && <ErrorState message={state.error} onRetry={() => ask(state.asked)} />}

      {state.busy && (
        <Surface>
          <p className="animate-pulse text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-sm)' }} role="status">
            Thinking…
          </p>
        </Surface>
      )}

      {r && (
        <>
          {weak && (
            <Callout tone="warning" title={r.foundNothing ? 'It did not find this in what it knows' : 'It was not sure about this answer'}>
              <div className="flex flex-wrap items-center gap-3">
                <span>Write the right answer and it will be used straight away.</span>
                <Button size="sm" variant="secondary" onClick={() => onWriteAnswer(state.asked)}>
                  Write an answer for this
                </Button>
              </div>
            </Callout>
          )}
          <Surface>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <h2 className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-base)' }}>
                What it would say
              </h2>
              {r.confidence && CONFIDENCE[r.confidence] && <StatusPill tone={CONFIDENCE[r.confidence].tone}>{CONFIDENCE[r.confidence].label}</StatusPill>}
              {r.bookingFlow && <StatusPill tone="accent">Booking assistant</StatusPill>}
            </div>
            <div className="text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)', lineHeight: 1.6 }}>
              <ChatMarkdown text={r.answer} />
            </div>
            {r.choices?.length > 0 && (
              <p className="mt-3 text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                Travellers can tap one of these: {r.choices.join(' · ')}
              </p>
            )}
            {r.pages?.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                  Pages it suggests:
                </span>
                {r.pages.map((s) => (
                  <StatusPill key={s.href} tone="neutral">
                    {s.title}
                  </StatusPill>
                ))}
              </div>
            )}
            {r.suggestedFollowUps?.length > 0 && (
              <p className="mt-2 text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                Suggested follow-ups: {r.suggestedFollowUps.join(' · ')}
              </p>
            )}
          </Surface>

          <Surface>
            <h2 className="mb-1 font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-base)' }}>
              What it found
            </h2>
            <p className="mb-3 text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
              The pieces of knowledge it used to answer. Only you see these. If the right one is missing, add it or update the source.
            </p>
            {r.matches?.length ? (
              <ol className="space-y-2">
                {r.matches.map((m, i) => (
                  <li key={m.id} className="rounded-lg border border-[color:var(--admin-border)] p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium tabular-nums text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                        {i + 1}
                      </span>
                      <span className="font-medium text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                        {m.title}
                      </span>
                      <StatusPill tone={m.entityType === 'custom' ? 'accent' : 'neutral'}>{sourceLabel(m.entityType)}</StatusPill>
                      {m.section && m.entityType !== 'custom' && (
                        <span className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                          {m.section}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 line-clamp-2 text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                      {m.excerpt}
                    </p>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                Nothing relevant was found.
              </p>
            )}
          </Surface>
        </>
      )}
    </div>
  );
}
