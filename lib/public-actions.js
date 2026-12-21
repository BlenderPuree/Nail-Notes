'use server';
// What clients can do without signing in. Nothing here may return another
// client's details or say whether an email is already on file.
import { randomBytes, randomUUID } from 'node:crypto';
import { tooMany } from './auth';
import { addDays, clock, isDate, isTime, longDay, todayIn } from './dates';
import { apptFacts, senderAddress, siteUrl, trySend } from './mail';
import { firstName, openSlots } from './model';
import { mutate, Notice, read } from './store';

const str = (v, max) => String(v ?? '').trim().slice(0, max);
const token = () => randomBytes(18).toString('base64url');
const okToken = (t) => typeof t === 'string' && /^[\w-]{16,40}$/.test(t);
const slowDown = { error: 'Too many requests. Wait a few minutes and try again.' };

async function run(fn) {
  try {
    return (await fn()) ?? { ok: true };
  } catch (e) {
    if (e instanceof Notice) return { error: e.message };
    console.error(e);
    return { error: 'Something went wrong. Try again in a minute.' };
  }
}

export async function openDays(serviceId) {
  if (await tooMany('slots', 60, 5)) return { ...slowDown, days: [] };
  const data = await read();
  const svc = data.settings.services.find((s) => s.id === serviceId);
  if (!data.settings.onlineBooking || !svc) return { days: [] };
  const today = todayIn(data.settings.timezone);
  const days = [];
  for (let i = 0; i <= data.settings.horizonDays; i++) {
    const date = addDays(today, i);
    const times = openSlots(data, date, svc.minutes, { online: true });
    if (times.length) days.push({ date, times });
  }
  return { days };
}

export async function book(input) {
  if (await tooMany('book', 8, 60)) return slowDown;
  if (input.website) return { ok: true }; // hidden field only bots fill in
  return run(async () => {
    const ids = { appt: randomUUID(), apptToken: token(), client: randomUUID(), clientToken: token() };
    const r = await mutate((data) => {
      const s = data.settings;
      if (!s.onlineBooking) throw new Notice('Online booking is closed right now.');
      const svc = s.services.find((x) => x.id === input.serviceId);
      if (!svc) throw new Notice('Choose a service.');
      if (!isDate(input.date) || !isTime(input.time)) throw new Notice('Choose a time.');
      if (!openSlots(data, input.date, svc.minutes, { online: true }).includes(input.time))
        throw new Notice('Someone just took that time. Pick another one.');

      let c = okToken(input.clientToken) ? data.clients.find((x) => x.token === input.clientToken) : null;
      if (!c) {
        const name = str(input.name, 80);
        const mail = str(input.email, 200).toLowerCase();
        if (!name) throw new Notice('Add your name.');
        if (!/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(mail)) throw new Notice('Add an email we can reach you at.');
        c = data.clients.find((x) => x.email === mail);
        if (!c) {
          c = {
            id: ids.client, token: ids.clientToken, name, email: mail, phone: str(input.phone, 40),
            birthday: '', alerts: '', shape: '', length: '', notes: '', noEmail: false,
            createdOn: todayIn(s.timezone), followUp: null,
          };
          data.clients.push(c);
        }
      }
      const today = todayIn(s.timezone);
      if (data.appts.filter((a) => a.clientId === c.id && a.status === 'booked' && a.date >= today).length >= 3)
        throw new Notice('You already have three appointments booked. Contact the studio to add more.');
      const appt = {
        id: ids.appt, token: ids.apptToken, clientId: c.id, date: input.date, time: input.time,
        minutes: svc.minutes, service: svc.name, note: str(input.note, 500), status: 'booked',
        from: 'online', createdOn: today,
      };
      data.appts.push(appt);
      return { s, c, appt };
    });
    const base = await siteUrl();
    if (r.c.email)
      await trySend(r.s, r.c.email, `You're booked: ${longDay(r.appt.date)} at ${clock(r.appt.time)}`, {
        heading: "You're booked",
        body: `See you then, ${firstName(r.c.name)}.`,
        facts: apptFacts(r.s, r.appt),
        buttons: [{ label: 'Change or cancel', href: `${base}/booking/${r.appt.token}`, quiet: true }],
      });
    await tellOwner(r.s, `New booking: ${r.c.name}, ${longDay(r.appt.date)}`, {
      heading: `${r.c.name} booked online`,
      body: r.appt.note && `They wrote: ${r.appt.note}`,
      facts: apptFacts(r.s, r.appt).slice(0, 2),
      buttons: [{ label: 'Open client', href: `${base}/clients/${r.c.id}` }],
    });
    return { ok: true, token: r.appt.token, date: r.appt.date, time: r.appt.time, service: r.appt.service };
  });
}

async function tellOwner(s, subject, content) {
  const to = s.ownerEmail || senderAddress();
  if (to) await trySend(s, to, subject, content);
}

export async function cancelBooking(tok) {
  if (await tooMany('cancel', 20, 60)) return slowDown;
  return run(async () => {
    const r = await mutate((data) => {
      const a = okToken(tok) && data.appts.find((x) => x.token === tok);
      if (!a || a.status !== 'booked' || a.date < todayIn(data.settings.timezone))
        throw new Notice("This appointment can't be cancelled online. Contact the studio.");
      a.status = 'cancelled';
      return { a, s: data.settings, c: data.clients.find((x) => x.id === a.clientId) };
    });
    await tellOwner(r.s, `Cancelled: ${r.c?.name}, ${longDay(r.a.date)}`, {
      heading: `${r.c?.name} cancelled`,
      body: 'That time is open again on your calendar.',
      facts: apptFacts(r.s, r.a).slice(0, 2),
    });
  });
}

export async function answerLater(tok, choice) {
  if (await tooMany('later', 20, 60)) return slowDown;
  return run(() =>
    mutate((data) => {
      const c = okToken(tok) && data.clients.find((x) => x.token === tok);
      if (!c) throw new Notice('This link has expired. Contact the studio.');
      const today = todayIn(data.settings.timezone);
      if (choice === 'stop') {
        c.noEmail = true;
        c.followUp = null;
        return { ok: true };
      }
      if (choice === 'no') {
        c.followUp = null;
        return { ok: true };
      }
      if (![7, 14].includes(choice)) throw new Notice('Choose one of the options.');
      const date = addDays(today, choice);
      c.followUp = { date, status: 'waiting', setOn: c.followUp?.setOn || today };
      return { ok: true, date };
    })
  );
}
