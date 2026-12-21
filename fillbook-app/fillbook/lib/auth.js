import 'server-only';
import { createHmac, scryptSync, timingSafeEqual } from 'node:crypto';
import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { read } from './store';

const COOKIE = 'fillbook';
const DAYS = 60;

export const password = () =>
  process.env.STUDIO_PASSWORD || (process.env.VERCEL ? '' : 'polish');

let key;
const secret = () => (key ??= scryptSync(password(), 'fillbook-session', 32));
const sign = (v) => createHmac('sha256', secret()).update(v).digest('hex');

function same(a, b) {
  const x = createHmac('sha256', 'cmp').update(a).digest();
  const y = createHmac('sha256', 'cmp').update(b).digest();
  return timingSafeEqual(x, y);
}

export const passwordMatches = (v) => Boolean(password()) && same(String(v), password());

export async function signedIn() {
  if (!password()) return false;
  const v = (await cookies()).get(COOKIE)?.value || '';
  const [exp, mac] = v.split('.');
  return Boolean(mac) && same(mac, sign(exp)) && Number(exp) > Date.now();
}

export async function startSession() {
  const exp = String(Date.now() + DAYS * 86400000);
  (await cookies()).set(COOKIE, `${exp}.${sign(exp)}`, {
    httpOnly: true, sameSite: 'lax', secure: Boolean(process.env.VERCEL), path: '/', maxAge: DAYS * 86400,
  });
}

export const endSession = async () => (await cookies()).delete(COOKIE);

export async function requireOwner() {
  if (!(await signedIn())) redirect('/login');
}

// Every studio page and action goes through this, so none can forget the check.
export const studio = cache(async () => {
  await requireOwner();
  return read();
});

// A light brake on guessing and spam. It is per server instance, not global.
const hits = new Map();
export async function tooMany(name, max, minutes) {
  const ip = ((await headers()).get('x-forwarded-for') || 'local').split(',')[0].trim();
  const k = name + ip;
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const list = (hits.get(k) || []).filter((t) => now - t < minutes * 60000);
  list.push(now);
  hits.set(k, list);
  return list.length > max;
}
