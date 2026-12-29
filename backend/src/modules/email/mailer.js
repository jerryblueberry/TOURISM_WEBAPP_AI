/**
 * Transactional email. Pick a transport with EMAIL_PROVIDER:
 *   console (default) — log only, nothing is sent
 *   smtp              — any SMTP server (Gmail App Password, Brevo, Mailgun…) via EMAIL_HOST/PORT/SECURE/USER/PASS
 *   resend            — Resend HTTP API via RESEND_API_KEY
 * An explicit EMAIL_PROVIDER is honoured in every NODE_ENV, so you can test real delivery locally.
 */
import '../../config/env.js'; // loads backend/.env (dotenv) before we read process.env

let smtpTransport;
let warnedFrom = false;

export function resolveProvider(e = process.env) {
  return (e.EMAIL_PROVIDER || 'console').trim().toLowerCase();
}

/** Gmail app passwords are displayed as "abcd efgh ijkl mnop" — spaces are not part of the secret. */
export function normalizeSmtpPass(pass = '') {
  return String(pass).replace(/\s+/g, '');
}

export function defaultFrom(e = process.env) {
  if (e.EMAIL_FROM) return e.EMAIL_FROM;
  if (e.EMAIL_USER) return `Yatra Himalaya <${e.EMAIL_USER}>`;
  return 'noreply@yatrahimalaya.com';
}

async function getSmtpTransport() {
  if (smtpTransport) return smtpTransport;
  const { EMAIL_HOST, EMAIL_PORT, EMAIL_SECURE, EMAIL_USER, EMAIL_PASS } = process.env;
  if (!EMAIL_HOST || !EMAIL_USER || !EMAIL_PASS) {
    throw new Error('SMTP needs EMAIL_HOST, EMAIL_USER and EMAIL_PASS');
  }
  const port = Number(EMAIL_PORT || 587);
  const secure = String(EMAIL_SECURE ?? (port === 465)).toLowerCase() === 'true';
  const nodemailer = (await import('nodemailer')).default;
  smtpTransport = nodemailer.createTransport({
    host: EMAIL_HOST,
    port,
    secure, // true only for 465; 587 upgrades with STARTTLS
    requireTLS: !secure, // never send credentials in clear text
    auth: { user: EMAIL_USER, pass: normalizeSmtpPass(EMAIL_PASS) },
    pool: true,
    maxConnections: 2,
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 30_000,
  });
  return smtpTransport;
}

function warnGmailFrom(from) {
  if (warnedFrom) return;
  const { EMAIL_HOST = '', EMAIL_USER = '' } = process.env;
  if (/gmail\.com$/i.test(EMAIL_HOST) || /smtp\.gmail/i.test(EMAIL_HOST)) {
    const addr = (String(from).match(/<([^>]+)>/)?.[1] || from).toLowerCase();
    if (EMAIL_USER && addr !== EMAIL_USER.toLowerCase()) {
      warnedFrom = true;
      console.warn(
        `[email] Gmail rewrites From "${addr}" to "${EMAIL_USER}" unless it is a verified "Send mail as" alias. Set EMAIL_FROM to ${EMAIL_USER} (or verify the alias).`
      );
    }
  }
}

export async function sendEmail({ to, subject, html, text, from, replyTo }) {
  const provider = resolveProvider();
  const payload = { to, subject, html, text, replyTo, from: from || defaultFrom() };

  if (provider === 'console') {
    console.log('[email:console]', JSON.stringify({ to: payload.to, subject: payload.subject }));
    return { success: true, provider: 'console', id: `stub-${Date.now()}` };
  }

  if (provider === 'smtp') {
    warnGmailFrom(payload.from);
    const transport = await getSmtpTransport();
    const info = await transport.sendMail({
      from: payload.from,
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
      ...(payload.replyTo ? { replyTo: payload.replyTo } : {}),
    });
    return { success: true, provider: 'smtp', id: info.messageId };
  }

  if (provider === 'resend') {
    const key = process.env.RESEND_API_KEY;
    if (!key) throw new Error('RESEND_API_KEY missing');
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: payload.from,
        to: [payload.to],
        subject: payload.subject,
        html: payload.html,
        text: payload.text,
        ...(payload.replyTo ? { reply_to: payload.replyTo } : {}),
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Resend failed');
    return { success: true, provider: 'resend', id: data.id };
  }

  throw new Error(`Unknown EMAIL_PROVIDER: ${provider} (use console | smtp | resend)`);
}

export function inquiryAlertEmail({ companyName, inquiry, trekTitle }) {
  return {
    subject: `[${companyName}] New inquiry from ${escapeHtml(inquiry.name)}`,
    html: `<p>New inquiry</p>
      <ul>
        <li>Name: ${escapeHtml(inquiry.name)}</li>
        <li>Email: ${escapeHtml(inquiry.email)}</li>
        <li>Phone: ${escapeHtml(inquiry.phone || '-')}</li>
        <li>Trek: ${escapeHtml(trekTitle || '-')}</li>
        <li>Message: ${escapeHtml(inquiry.message || '-')}</li>
        <li>UTM: ${escapeHtml(inquiry.utmSource || '-')} / ${escapeHtml(inquiry.utmMedium || '-')} / ${escapeHtml(inquiry.utmCampaign || '-')}</li>
      </ul>`,
    text: `New inquiry from ${inquiry.name} <${inquiry.email}>`,
  };
}

export function inquiryAutoReply({ name, companyName }) {
  return {
    subject: `We received your inquiry — ${companyName}`,
    html: `<p>Hi ${escapeHtml(name)},</p><p>Thanks for contacting ${escapeHtml(companyName)}. Our team will reply shortly.</p>`,
    text: `Hi ${name}, thanks for contacting ${companyName}. We will reply shortly.`,
  };
}

export function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Alert to the team for a new /contact message. All user text is HTML-escaped. */
export function contactAlertEmail({ companyName, message, adminUrl }) {
  const e = escapeHtml;
  return {
    subject: `[${companyName}] New message: ${message.subject}`.slice(0, 200),
    replyTo: message.email,
    html: `<p><strong>New contact message</strong></p>
      <ul>
        <li>Name: ${e(message.name)}</li>
        <li>Email: ${e(message.email)}</li>
        <li>Subject: ${e(message.subject)}</li>
      </ul>
      <p style="white-space:pre-wrap">${e(message.message)}</p>
      ${adminUrl ? `<p><a href="${e(adminUrl)}">Open in admin</a></p>` : ''}`,
    text: `New message from ${message.name} <${message.email}>\nSubject: ${message.subject}\n\n${message.message}${
      adminUrl ? `\n\nAdmin: ${adminUrl}` : ''
    }`,
  };
}

export function contactAutoReply({ name, companyName, subject }) {
  const e = escapeHtml;
  return {
    subject: `We received your message — ${companyName}`,
    html: `<p>Hi ${e(name)},</p>
      <p>Thanks for contacting ${e(companyName)}. We received your message about “${e(subject)}” and will reply as soon as possible.</p>`,
    text: `Hi ${name}, thanks for contacting ${companyName}. We received your message about "${subject}" and will reply soon.`,
  };
}

/** Alert to the team when a chat visitor asks for a person. */
export function chatRequestEmail({ companyName, name, email, message, adminUrl }) {
  const e = escapeHtml;
  return {
    subject: `[${companyName}] ${name} is waiting in the chat`.slice(0, 200),
    replyTo: email,
    html: `<p><strong>${e(name)}</strong> (${e(email)}) asked to talk to the team in the website chat:</p>
      <p style="white-space:pre-wrap">${e(message)}</p>
      ${adminUrl ? `<p><a href="${e(adminUrl)}">Open the chat and reply</a></p>` : ''}`,
    text: `${name} <${email}> asked to talk to the team in the website chat:\n\n${message}${adminUrl ? `\n\nReply: ${adminUrl}` : ''}`,
  };
}

/** Our chat replies, for a visitor who left before reading them. */
export function chatReplyEmail({ companyName, name, replies, siteUrl }) {
  const e = escapeHtml;
  const how = 'You can answer this email, or continue in the chat on our website in the same browser.';
  return {
    subject: `${companyName} replied to your message`,
    html: `<p>Hi ${e(name || 'there')},</p>
      ${replies.map((r) => `<p style="white-space:pre-wrap">${e(r)}</p>`).join('\n      ')}
      <p>${how}${siteUrl ? ` <a href="${e(siteUrl)}">${e(siteUrl.replace(/^https?:\/\//, ''))}</a>` : ''}</p>
      <p>${e(companyName)}</p>`,
    text: `Hi ${name || 'there'},\n\n${replies.join('\n\n')}\n\n${how}${siteUrl ? ` ${siteUrl}` : ''}\n\n${companyName}`,
  };
}
