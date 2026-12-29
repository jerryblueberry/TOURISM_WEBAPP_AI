import { describe, expect, it } from 'vitest';
import { cleanReplyText, keepKnownLinks, pagesFor, parseReply, replyFormat } from './reply.js';

// The reply a visitor saw on the live site.
const LEAKED = `Our team will send a personalized quote.

**Contact us**
- **Address**: Kathmandu, Nepal
- **Phone**: (not provided)
- **Email**: (not provided)
- **Contact page**: /contact

---

**usedSources**: ["ck_8f340669cb5b3e181ff43d1a", "ck_3"]
**confidence**: high
**suggestedFollowUps**:
- "What is the best time of year to trek Langtang Valley?"
- "How long does the trek to Kyanjin Gompa take?"`;

describe('parseReply', () => {
  it('uses plain spaces and hyphens', () => {
    expect(parseReply('Day\u00a04 of a 10\u2011day trek').answer).toBe('Day 4 of a 10-day trek');
  });
  it('never shows internal fields when the model replies in plain text', () => {
    const { answer, usedSources } = parseReply(LEAKED);
    expect(answer).not.toMatch(/usedSources|confidence|suggestedFollowUps|ck_|not provided|---/i);
    expect(answer).toContain('**Address**: Kathmandu, Nepal');
    expect(answer.endsWith('/contact')).toBe(true);
    expect(usedSources).toBeNull();
  });
  it('reads a JSON reply, and cleans the answer inside it too', () => {
    const r = parseReply(JSON.stringify({ answer: `Go in October [1].\n\nconfidence: high`, usedSources: [2, '1'], confidence: 'high', suggestedFollowUps: ['How long?'] }));
    expect(r).toEqual({ answer: 'Go in October.', usedSources: [2, 1], status: 'answered', confidence: 'high', suggestedFollowUps: ['How long?'] });
  });
  it('keeps a good answer when another field is wrong', () => {
    expect(parseReply('{"answer":"Yes.","usedSources":"none","confidence":"very"}')).toEqual({ answer: 'Yes.', usedSources: [], status: 'answered', confidence: 'medium', suggestedFollowUps: [] });
  });
  it('saves the answer from JSON that was cut off, and shows nothing when there is none', () => {
    expect(parseReply('{"answer":"Ten days.\\nVia Kyanjin","usedSou').answer).toBe('Ten days.\nVia Kyanjin');
    expect(parseReply('{"usedSources":[1').answer).toBe('');
  });
});

describe('cleanReplyText', () => {
  it('leaves normal sentences and lists alone', () => {
    const text = 'Trek with confidence: our guides are licensed.\n\n- **Day 3**: Namche (3,440 m)\n- **Permits**: TIMS and park entry\n- Single rooms are not available';
    expect(cleanReplyText(text)).toBe(text);
  });
  it('removes citation marks', () => {
    expect(cleanReplyText('Best in spring【1†source】 and autumn [1][2] (ck_8f340669cb).')).toBe('Best in spring and autumn.');
  });
});

describe('pages and links', () => {
  const chunk = (entityType, title, href) => ({ entityType, title, metadata: { href } });
  it('suggests up to two pages, without the one being read', () => {
    const chunks = [chunk('trek', 'Langtang', '/nepal/l/langtang'), chunk('company', 'x', '/'), chunk('company', 'x', '/'), chunk('blog', 'Tips', '/blog/tips')];
    expect(pagesFor(chunks, { path: '/nepal/l/langtang' })).toEqual([{ title: 'Contact page', href: '/contact' }, { title: 'Tips', href: '/blog/tips' }]);
    expect(pagesFor([chunk('custom', 'Q?', null), chunk('custom', 'Q?', 'javascript:alert(1)'), chunk('custom', 'Q?', '//evil.com')])).toEqual([]);
  });
  it('keeps real links, names bare paths and drops invented links', () => {
    const pages = [{ title: 'Langtang', href: '/nepal/l/langtang' }];
    expect(keepKnownLinks('See [this trek](/nepal/l/langtang), **/contact** or [that](/nepal/fake).', pages)).toBe('See [this trek](/nepal/l/langtang), [contact page](/contact) or that.');
    expect(keepKnownLinks('5-7 hours/day and/or (/unknown)', pages)).toBe('5-7 hours/day and/or (/unknown)');
  });
});

describe('replyFormat', () => {
  it('is strict for gpt-oss and plain JSON for other models', () => {
    expect(replyFormat('openai/gpt-oss-20b').json_schema.strict).toBe(true);
    expect(replyFormat('llama-3.3-70b-versatile')).toEqual({ type: 'json_object' });
  });
});
