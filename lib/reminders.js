import 'server-only';
import { addDays, clock, todayIn } from './dates';
import { firstName, isRebooked } from './model';
import { apptFacts, mailReady, rebookEmail, send } from './mail';
import { mutate, SKIP } from './store';

const GIVE_UP_AFTER = 7; // days
const STALE = 60 * 60 * 1000;
const free = (x) => !x?.claimedAt || Date.now() - x.claimedAt > STALE;

// Runs once a day. Each email is claimed in the saved file before it is sent,
// so running this twice can never email someone twice.
export async function sendDueEmails(base) {
  if (!mailReady()) return { sent: 0, failed: 0, note: 'Email is not set up yet.' };

  const jobs = await mutate((data) => {
    const s = data.settings;
    const today = todayIn(s.timezone);
    const list = [];
    for (const c of data.clients) {
      const f = c.followUp;
      if (
        f && c.email && !c.noEmail && (f.status === 'waiting' || f.status === 'failed') &&
        f.date <= today && f.date >= addDays(today, -GIVE_UP_AFTER) && free(f) && !isRebooked(data, c)
      ) {
        f.claimedAt = Date.now();
        list.push({ kind: 'rebook', id: c.id, mail: rebookEmail(s, c, base) });
      }
    }
    if (s.dayBefore) {
      const tomorrow = addDays(today, 1);
      for (const a of data.appts) {
        const c = data.clients.find((x) => x.id === a.clientId);
        if (a.status !== 'booked' || a.date !== tomorrow || a.remindedOn || !free(a)) continue;
        if (!c?.email || a.createdOn === today) continue;
        a.claimedAt = Date.now();
        list.push({
          kind: 'tomorrow',
          id: a.id,
          mail: [s, c.email, `Your appointment tomorrow at ${clock(a.time)}`, {
            heading: `See you tomorrow, ${firstName(c.name)}`,
            body: 'A quick reminder about your nail appointment.',
            facts: apptFacts(s, a),
            buttons: [{ label: 'Change or cancel', href: `${base}/booking/${a.token}`, quiet: true }],
          }],
        });
      }
    }
    const batch = list.slice(0, 100);
    list.slice(100).forEach((j) => {
      const x = (j.kind === 'rebook' ? data.clients : data.appts).find((y) => y.id === j.id);
      delete (j.kind === 'rebook' ? x.followUp : x).claimedAt;
    });
    return batch.length ? batch : SKIP;
  });
  if (jobs === SKIP) return { sent: 0, failed: 0 };

  const results = new Map();
  for (const j of jobs) {
    try {
      await send(...j.mail);
      results.set(j.id, true);
    } catch (e) {
      console.error('Reminder failed:', e.message);
      results.set(j.id, false);
    }
  }

  await mutate((data) => {
    const today = todayIn(data.settings.timezone);
    for (const j of jobs) {
      const ok = results.get(j.id);
      if (j.kind === 'rebook') {
        const f = data.clients.find((c) => c.id === j.id)?.followUp;
        if (!f?.claimedAt) continue; // changed while we were sending
        delete f.claimedAt;
        f.status = ok ? 'sent' : 'failed';
        if (ok) f.sentOn = today;
      } else {
        const a = data.appts.find((x) => x.id === j.id);
        if (!a) continue;
        delete a.claimedAt;
        if (ok) a.remindedOn = today;
      }
    }
  });
  const sent = [...results.values()].filter(Boolean).length;
  return { sent, failed: results.size - sent };
}
