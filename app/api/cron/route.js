import { timingSafeEqual, createHash } from 'node:crypto';
import { siteUrl } from '@/lib/mail';
import { sendDueEmails } from '@/lib/reminders';
import { backup, storageReady } from '@/lib/store';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const h = (s) => createHash('sha256').update(s).digest();
let last = 0;

// Vercel calls this once a day (see vercel.json). It is safe to call twice:
// every email is marked before it goes out. Set CRON_SECRET to lock it as well.
export async function GET(req) {
  const secret = process.env.CRON_SECRET;
  if (secret && !timingSafeEqual(h(req.headers.get('authorization') || ''), h(`Bearer ${secret}`)))
    return new Response('Not allowed', { status: 401 });
  if (!storageReady()) return Response.json({ ok: false, note: 'No storage connected.' });
  if (!secret && Date.now() - last < 60000) return Response.json({ ok: true, note: 'Just ran.' });
  last = Date.now();

  const result = await sendDueEmails(await siteUrl());
  await backup().catch((e) => console.error('Backup failed', e));
  console.log('Daily emails', result);
  return Response.json({ ok: true });
}
