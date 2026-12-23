import { describe, expect, it } from 'vitest';
import { contactMessageCreateSchema } from '@tourism/shared';
import { assessSpam, appendNote, hashIp, bulkPlan, LIMITS } from './contact.service.js';
import { createRateLimiter } from '../../middleware/rateLimit.js';
import { escapeHtml, contactAlertEmail } from '../email/mailer.js';

describe('contact schema', () => {
  const ok = { name: ' Asha ', email: 'ASHA@Example.com ', subject: 'Trek', message: 'Hello, I want to book.' };

  it('trims and lowercases', () => {
    const r = contactMessageCreateSchema.parse(ok);
    expect(r.name).toBe('Asha');
    expect(r.email).toBe('asha@example.com');
  });

  it('rejects short messages and bad email', () => {
    expect(contactMessageCreateSchema.safeParse({ ...ok, message: 'short' }).success).toBe(false);
    expect(contactMessageCreateSchema.safeParse({ ...ok, email: 'nope' }).success).toBe(false);
  });
});

describe('spam heuristics', () => {
  it('passes a normal message', () => {
    expect(assessSpam({ subject: 'Hi', message: 'Planning EBC in April', startedAt: 0, now: 60_000 })).toEqual({
      signals: [],
      isSpam: false,
    });
  });

  it('flags many links as spam', () => {
    const r = assessSpam({ subject: 'x', message: 'http://a.com http://b.com http://c.com http://d.com' });
    expect(r.isSpam).toBe(true);
  });

  it('flags instant submits but does not mark them spam alone', () => {
    const r = assessSpam({ subject: 'x', message: 'hello there friend', startedAt: 1000, now: 1000 + LIMITS.minFillMs - 1 });
    expect(r.signals).toContain('fast-submit');
    expect(r.isSpam).toBe(false);
  });
});

describe('helpers', () => {
  it('hashes IPs deterministically without exposing them', () => {
    const h = hashIp('203.0.113.9');
    expect(h).toBe(hashIp('203.0.113.9'));
    expect(h).not.toContain('203');
    expect(hashIp(undefined)).toBeNull();
  });

  it('appends notes immutably', () => {
    const a = [{ text: 'a' }];
    const b = appendNote(a, 'b', 'me');
    expect(a).toHaveLength(1);
    expect(b[1]).toMatchObject({ text: 'b', by: 'me' });
  });

  it('escapes html in alert emails', () => {
    expect(escapeHtml('<script>"x"</script>')).not.toContain('<script>');
    const mail = contactAlertEmail({
      companyName: 'Co',
      message: { name: '<b>x</b>', email: 'a@b.co', subject: 's', message: '<img src=x onerror=1>' },
    });
    expect(mail.html).not.toContain('<img');
    expect(mail.replyTo).toBe('a@b.co');
  });
});

describe('rate limiter', () => {
  it('blocks after max and sets Retry-After', () => {
    const limit = createRateLimiter({ windowMs: 60_000, max: 2 });
    const req = { ip: '1.1.1.1' };
    const headers = {};
    const res = { set: (k, v) => (headers[k] = v) };
    const results = [];
    for (let i = 0; i < 3; i++) limit(req, res, (err) => results.push(err));
    expect(results[0]).toBeUndefined();
    expect(results[1]).toBeUndefined();
    expect(results[2].status).toBe(429);
    expect(Number(headers['Retry-After'])).toBeGreaterThan(0);
  });

  it('tracks keys independently', () => {
    const limit = createRateLimiter({ windowMs: 60_000, max: 1 });
    const out = [];
    const res = { set() {} };
    limit({ ip: 'a' }, res, (e) => out.push(e));
    limit({ ip: 'b' }, res, (e) => out.push(e));
    expect(out.every((e) => e === undefined)).toBe(true);
  });
});

import { defaultFrom, normalizeSmtpPass, resolveProvider, sendEmail, inquiryAlertEmail } from '../email/mailer.js';

describe('mailer config', () => {
  it('defaults to console and normalizes provider', () => {
    expect(resolveProvider({})).toBe('console');
    expect(resolveProvider({ EMAIL_PROVIDER: ' SMTP ' })).toBe('smtp');
  });

  it('strips spaces from Gmail app passwords', () => {
    expect(normalizeSmtpPass('abcd efgh ijkl mnop')).toBe('abcdefghijklmnop');
  });

  it('falls back From -> EMAIL_FROM -> EMAIL_USER -> noreply', () => {
    expect(defaultFrom({ EMAIL_FROM: 'a@b.co' })).toBe('a@b.co');
    expect(defaultFrom({ EMAIL_USER: 'me@gmail.com' })).toContain('<me@gmail.com>');
    expect(defaultFrom({})).toBe('noreply@yatrahimalaya.com');
  });

  it('rejects unknown providers and incomplete SMTP config', async () => {
    const prev = { ...process.env };
    process.env.EMAIL_PROVIDER = 'carrier-pigeon';
    await expect(sendEmail({ to: 'a@b.co', subject: 's' })).rejects.toThrow(/Unknown EMAIL_PROVIDER/);
    process.env.EMAIL_PROVIDER = 'smtp';
    delete process.env.EMAIL_HOST;
    await expect(sendEmail({ to: 'a@b.co', subject: 's' })).rejects.toThrow(/EMAIL_HOST/);
    process.env = prev;
  });

  it('escapes legacy inquiry alert html', () => {
    const mail = inquiryAlertEmail({
      companyName: 'Co',
      inquiry: { name: '<b>x</b>', email: 'a@b.co', message: '<script>1</script>' },
    });
    expect(mail.html).not.toContain('<script>');
  });
});

describe('bulk actions', () => {
  it('maps each action to a status change or a delete', () => {
    expect(bulkPlan('read')).toEqual({ status: 'READ' });
    expect(bulkPlan('readAll')).toEqual({ status: 'READ' });
    expect(bulkPlan('notSpam')).toEqual({ status: 'READ' });
    expect(bulkPlan('unread')).toEqual({ status: 'NEW' });
    expect(bulkPlan('archive')).toEqual({ status: 'ARCHIVED' });
    expect(bulkPlan('spam')).toEqual({ status: 'SPAM' });
    expect(bulkPlan('delete')).toEqual({ remove: true });
  });
  it('rejects unknown actions', () => {
    expect(() => bulkPlan('explode')).toThrow();
  });
});
