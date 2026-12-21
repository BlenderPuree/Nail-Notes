import 'server-only';
import nodemailer from 'nodemailer';
import { headers } from 'next/headers';
import { firstName } from './model';
import { clock, daysBetween, longDay, todayIn } from './dates';

const user = () => process.env.GMAIL_USER || process.env.SMTP_USER;
const pass = () => (process.env.GMAIL_APP_PASSWORD || '').replace(/\s/g, '') || process.env.SMTP_PASSWORD;
export const mailReady = () => Boolean(user() && pass());
export const senderAddress = () => user() || '';

let transport;
function mailer() {
  // Gmail by default. SMTP_HOST and SMTP_PORT let any other mailbox work.
  const port = Number(process.env.SMTP_PORT || 465);
  return (transport ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: port === 465,
    requireTLS: port !== 465 && !process.env.SMTP_ALLOW_PLAIN,
    auth: { user: user(), pass: pass() },
    connectionTimeout: 10000,
    socketTimeout: 15000,
  }));
}

export async function siteUrl() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '');
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL)
    return 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return 'http://' + ((await headers()).get('host') || 'localhost:3000');
}

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function page(settings, { heading, body, facts = [], buttons = [], foot }) {
  const p = (t) =>
    `<p style="margin:0 0 16px;font-size:16px;line-height:1.55;color:#2a0a12">${esc(t).replace(/\n/g, '<br>')}</p>`;
  const btn = (b) =>
    `<a href="${esc(b.href)}" style="display:inline-block;margin:0 10px 10px 0;padding:13px 22px;border-radius:8px;font-size:16px;font-weight:bold;text-decoration:none;${
      b.quiet
        ? 'color:#8e0a21;border:1px solid #d9b3ba'
        : 'color:#ffffff;background:#b8112e;border:1px solid #b8112e'
    }">${esc(b.label)}</a>`;
  return `<!doctype html><html><body style="margin:0;background:#e4edf4;padding:24px 12px;font-family:Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff">
<tr><td style="background:#b8112e;color:#ffffff;padding:18px 28px;font-size:18px;font-weight:bold">${esc(settings.studio)}</td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 14px;font-size:24px;line-height:1.25;color:#2a0a12">${esc(heading)}</h1>
${[].concat(body).filter(Boolean).map(p).join('')}
${facts.length ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 20px">${facts.filter((f) => f[1]).map(([k, v]) => `<tr><td style="padding:4px 18px 4px 0;font-size:15px;color:#6e4b54;vertical-align:top">${esc(k)}</td><td style="padding:4px 0;font-size:15px;color:#2a0a12;font-weight:bold">${esc(v)}</td></tr>`).join('')}</table>` : ''}
${buttons.map(btn).join('')}
</td></tr>
<tr><td style="padding:16px 28px 24px;border-top:1px solid #d5dee6;font-size:13px;line-height:1.5;color:#6e4b54">${[settings.address, settings.phone].filter(Boolean).map(esc).join('<br>')}${foot ? `<div style="margin-top:8px"><a href="${esc(foot.href)}" style="color:#6e4b54">${esc(foot.label)}</a></div>` : ''}</td></tr>
</table></td></tr></table></body></html>`;
}

function plain({ heading, body, facts = [], buttons = [], foot }) {
  return [
    heading, '', ...[].concat(body).filter(Boolean), '',
    ...facts.filter((f) => f[1]).map(([k, v]) => `${k}: ${v}`), '',
    ...buttons.map((b) => `${b.label}: ${b.href}`),
    foot ? `\n${foot.label}: ${foot.href}` : '',
  ].join('\n');
}

export async function send(settings, to, subject, content, replyTo) {
  if (!mailReady()) throw new Error('Email is not set up.');
  await mailer().sendMail({
    from: { name: settings.studio, address: user() },
    to: { name: '', address: to },
    replyTo: replyTo || settings.ownerEmail || user(),
    subject: String(subject).replace(/[\r\n]+/g, ' '),
    text: plain(content),
    html: page(settings, content),
  });
}

// For emails that go along with an action: a mail problem must not undo a booking.
export async function trySend(...args) {
  if (!mailReady()) return false;
  try {
    await send(...args);
    return true;
  } catch (e) {
    console.error('Email failed:', e.message);
    return false;
  }
}

export function fillIn(settings, client, text) {
  const days = client.followUp ? daysBetween(client.followUp.setOn, todayIn(settings.timezone)) : 14;
  const n = Math.max(1, Math.round(days / 7));
  return text
    .replaceAll('{first}', firstName(client.name))
    .replaceAll('{studio}', settings.studio)
    .replaceAll('{weeks}', n === 1 ? '1 week' : `${n} weeks`);
}

export function rebookEmail(settings, client, base) {
  const yes = `${base}/book?c=${client.token}`;
  const no = `${base}/later?c=${client.token}`;
  return [
    settings,
    client.email,
    fillIn(settings, client, settings.rebookSubject),
    {
      heading: 'Want to book your next one?',
      body: fillIn(settings, client, settings.rebookMessage),
      buttons: [
        { label: 'Yes, pick a time', href: yes },
        { label: 'Not right now', href: no, quiet: true },
      ],
      foot: { label: 'Stop these reminders', href: `${no}&stop=1` },
    },
  ];
}

export const apptFacts = (settings, a) => [
  ['When', `${longDay(a.date)} at ${clock(a.time)}`],
  ['Service', a.service],
  ['Where', settings.address],
];
