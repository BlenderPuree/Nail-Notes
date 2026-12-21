'use server';
import { randomBytes, randomUUID } from 'node:crypto';
import { redirect } from 'next/navigation';
import { endSession, passwordMatches, requireOwner, startSession, tooMany } from './auth';
import { addDays, clock, isDate, isTime, longDay, todayIn, toMin } from './dates';
import { apptFacts, mailReady, rebookEmail, send, senderAddress, siteUrl, trySend } from './mail';
import { FINISHES, firstName, LENGTHS, openSlots, overlaps, SHAPES } from './model';
import { deletePhotos, mutate, Notice, PHOTO_ID, read } from './store';

const str = (v, max = 200) => String(v ?? '').trim().slice(0, max);
const num = (v, lo, hi, or) => {
  const n = Number(v);
  return v === '' || v == null || !Number.isFinite(n) ? or : Math.min(hi, Math.max(lo, n));
};
const pick = (v, list, or = '') => (list.includes(v) ? v : or);
const okEmail = (e) => /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(e);
const email = (v) => {
  const e = str(v, 200).toLowerCase();
  if (e && !okEmail(e)) throw new Notice("That email address doesn't look right.");
  return e;
};
const token = () => randomBytes(18).toString('base64url');
const photos = (l) => (Array.isArray(l) ? l.filter((p) => PHOTO_ID.test(p)).slice(0, 20) : []);

// Turns a Notice into a message for the screen and hides everything else.
async function run(fn) {
  try {
    return (await fn()) ?? { ok: true };
  } catch (e) {
    if (e instanceof Notice) return { error: e.message };
    console.error(e);
    return { error: "That didn't save. Check your connection and try again." };
  }
}
async function owner(fn) {
  await requireOwner();
  return run(fn);
}

/* Signing in */

export async function signIn(pass) {
  if (await tooMany('login', 8, 10))
    return { error: 'Too many tries. Wait ten minutes and try again.' };
  if (!passwordMatches(str(pass, 500))) return { error: "That password isn't right." };
  await startSession();
  return { ok: true };
}
export async function signOut() {
  await endSession();
  redirect('/login');
}

/* Clients */

export async function saveClient(input) {
  return owner(() =>
    mutate((data) => {
      const fields = {
        name: str(input.name, 80),
        email: email(input.email),
        phone: str(input.phone, 40),
        birthday: str(input.birthday, 40),
        alerts: str(input.alerts, 400),
        shape: pick(input.shape, SHAPES),
        length: pick(input.length, LENGTHS),
        notes: str(input.notes, 2000),
        noEmail: Boolean(input.noEmail),
      };
      if (!fields.name) throw new Notice('Add a name first.');
      if (fields.email && data.clients.some((c) => c.email === fields.email && c.id !== input.id))
        throw new Notice('Another client already uses that email.');
      let c = data.clients.find((x) => x.id === input.id);
      if (input.id && !c) throw new Notice('That client was deleted.');
      if (!c) {
        c = { id: randomUUID(), token: token(), createdOn: todayIn(data.settings.timezone), followUp: null };
        data.clients.push(c);
      }
      Object.assign(c, fields);
      return { ok: true, id: c.id };
    })
  );
}

export async function deleteClient(id) {
  return owner(async () => {
    const gone = await mutate((data) => {
      const mine = (x) => x.clientId === id;
      const files = [
        ...data.visits.filter(mine).flatMap((v) => v.photos),
        ...data.refs.filter(mine).map((r) => r.id),
      ];
      data.clients = data.clients.filter((c) => c.id !== id);
      data.visits = data.visits.filter((v) => !mine(v));
      data.appts = data.appts.filter((a) => !mine(a));
      data.refs = data.refs.filter((r) => !mine(r));
      return files;
    });
    await deletePhotos(gone);
  });
}

/* Reference photos */

export async function addRefs(ids, clientId, note) {
  return owner(() =>
    mutate((data) => {
      const today = todayIn(data.settings.timezone);
      photos(ids).forEach((id) =>
        data.refs.unshift({ id, clientId: str(clientId, 60) || null, note: str(note, 200), date: today })
      );
      return { ok: true };
    })
  );
}
export async function removeRef(id) {
  return owner(async () => {
    await mutate((data) => {
      data.refs = data.refs.filter((r) => r.id !== id);
      return true;
    });
    await deletePhotos([id]);
  });
}
// Removes an upload that was never saved to anything.
export async function discardPhoto(id) {
  return owner(async () => {
    const data = await read();
    const used = data.refs.some((r) => r.id === id) || data.visits.some((v) => v.photos.includes(id));
    if (!used) await deletePhotos([id]);
  });
}

/* Visits */

export async function saveVisit(input) {
  return owner(async () => {
    const id = str(input.id, 60) || randomUUID();
    const apptId = randomUUID();
    const apptToken = token();
    const result = await mutate((data) => {
      const c = data.clients.find((x) => x.id === input.clientId);
      if (!c) throw new Notice('That client was deleted.');
      if (!isDate(input.date)) throw new Notice('Pick the date of the visit.');
      const shades = (Array.isArray(input.shades) ? input.shades : []).slice(0, 12).map((s) => ({
        id: str(s.id, 40),
        name: str(s.name, 80),
        hex: /^#[0-9a-f]{6}$/i.test(s.hex) ? s.hex.toLowerCase() : '#b8112e',
        finish: pick(s.finish, FINISHES, 'Glossy'),
      }));
      const visit = {
        clientId: c.id,
        date: input.date,
        service: str(input.service, 80),
        shape: pick(input.shape, SHAPES, 'Almond'),
        length: pick(input.length, LENGTHS, 'Medium'),
        shades,
        nails: Array.from({ length: 10 }, (_, i) =>
          shades.some((s) => s.id === input.nails?.[i]) ? input.nails[i] : null
        ),
        products: str(input.products, 1000),
        notes: str(input.notes, 4000),
        minutes: num(input.minutes, 0, 1440, null),
        price: num(input.price, 0, 100000, null),
        photos: photos(input.photos),
      };
      let dropped = [];
      const old = data.visits.find((v) => v.id === id);
      if (old) {
        dropped = old.photos.filter((p) => !visit.photos.includes(p));
        Object.assign(old, visit);
      } else {
        if (input.id) throw new Notice('That visit was deleted.');
        data.visits.push({ id, createdAt: new Date().toISOString(), ...visit });
      }
      c.shape = visit.shape;
      c.length = visit.length;
      const done = data.appts.find((a) => a.id === input.apptId && a.clientId === c.id);
      if (done) done.status = 'done';
      if (input.email) c.email = email(input.email);

      if (input.next === 'none') c.followUp = null;
      if (input.next === 'remind') {
        if (!isDate(input.nextDate) || input.nextDate <= visit.date)
          throw new Notice('The reminder date has to be after the visit.');
        c.followUp = { date: input.nextDate, status: 'waiting', setOn: visit.date };
      }

      let booked = null;
      if (input.book) booked = addAppt(data, c, { ...input.book, id: apptId, token: apptToken });
      return { c, booked, dropped, settings: data.settings };
    });
    await deletePhotos(result.dropped);
    if (result.booked) await confirmBooking(result.settings, result.c, result.booked);
    return { ok: true };
  });
}

export async function deleteVisit(id) {
  return owner(async () => {
    const files = await mutate((data) => {
      const v = data.visits.find((x) => x.id === id);
      data.visits = data.visits.filter((x) => x.id !== id);
      return v?.photos || [];
    });
    await deletePhotos(files);
  });
}

/* Follow-ups */

export async function setFollowUp(clientId, date) {
  return owner(() =>
    mutate((data) => {
      const c = data.clients.find((x) => x.id === clientId);
      if (!c) throw new Notice('That client was deleted.');
      const today = todayIn(data.settings.timezone);
      if (!date) c.followUp = null;
      else {
        if (!isDate(date) || date <= today) throw new Notice('Pick a day after today.');
        c.followUp = { date, status: 'waiting', setOn: c.followUp?.setOn || today };
      }
      return { ok: true };
    })
  );
}

export async function emailNow(clientId) {
  return owner(async () => {
    if (!mailReady()) throw new Notice('Set up email first. The steps are in Settings.');
    const data = await read();
    const c = data.clients.find((x) => x.id === clientId);
    if (!c?.email) throw new Notice('This client has no email saved.');
    if (c.noEmail) throw new Notice('This client asked not to get reminder emails.');
    try {
      await send(...rebookEmail(data.settings, c, await siteUrl()));
    } catch (e) {
      console.error(e);
      throw new Notice("The email didn't send. Check the Gmail details in Vercel.");
    }
    await mutate((d) => {
      const x = d.clients.find((y) => y.id === clientId);
      const today = todayIn(d.settings.timezone);
      if (x) x.followUp = { date: today, setOn: today, ...x.followUp, status: 'sent', sentOn: today };
      return true;
    });
  });
}

/* Appointments */

function addAppt(data, client, a) {
  const minutes = num(a.minutes, 5, 720, 60);
  if (!isDate(a.date) || !isTime(a.time)) throw new Notice('Pick a day and a time.');
  if (toMin(a.time) + minutes > 1440) throw new Notice('That runs past midnight.');
  if (overlaps(data, a.date, a.time, minutes, a.id) && !a.allowOverlap)
    throw new Notice('That overlaps something already on your calendar.');
  const appt = {
    id: a.id, token: a.token, clientId: client?.id || null, date: a.date, time: a.time, minutes,
    service: str(a.service, 80) || 'Appointment', note: str(a.note, 500), status: 'booked',
    from: a.from || 'studio', createdOn: todayIn(data.settings.timezone),
  };
  data.appts.push(appt);
  return appt;
}

async function confirmBooking(settings, client, appt, heading = "You're booked") {
  if (!client?.email) return;
  await trySend(settings, client.email, `${heading}: ${longDay(appt.date)} at ${clock(appt.time)}`, {
    heading,
    body: `See you then, ${firstName(client.name)}.`,
    facts: apptFacts(settings, appt),
    buttons: [{ label: 'Change or cancel', href: `${await siteUrl()}/booking/${appt.token}`, quiet: true }],
  });
}

export async function getSlots(date, minutes, exceptId) {
  await requireOwner();
  if (!isDate(date)) return [];
  return openSlots(await read(), date, num(minutes, 5, 720, 60), { exceptId });
}

export async function saveAppt(input) {
  return owner(async () => {
    const fresh = { id: randomUUID(), token: token() };
    const newClient = { id: randomUUID(), token: token() };
    const r = await mutate((data) => {
      let client = null;
      if (input.kind !== 'block') {
        client = data.clients.find((c) => c.id === input.clientId);
        if (!client && input.newName) {
          const mail = email(input.newEmail);
          if (mail && data.clients.some((c) => c.email === mail))
            throw new Notice('A client already uses that email. Choose them from the list.');
          client = {
            ...newClient, name: str(input.newName, 80), email: mail, phone: str(input.newPhone, 40),
            birthday: '', alerts: '', shape: '', length: '', notes: '', noEmail: false,
            createdOn: todayIn(data.settings.timezone), followUp: null,
          };
          data.clients.push(client);
        }
        if (!client) throw new Notice('Choose a client.');
      }
      const old = data.appts.find((a) => a.id === input.id);
      if (input.id && !old) throw new Notice('That appointment was deleted.');
      const moved = old && (old.date !== input.date || old.time !== input.time);
      if (old) data.appts = data.appts.filter((a) => a !== old);
      const appt = addAppt(data, client, {
        ...input, ...(old ? { id: old.id, token: old.token, from: old.from } : { ...fresh, from: 'studio' }),
      });
      if (old && !moved) appt.remindedOn = old.remindedOn;
      return { client, appt, moved, isNew: !old, settings: data.settings };
    });
    if (input.tell && (r.isNew || r.moved))
      await confirmBooking(r.settings, r.client, r.appt, r.isNew ? "You're booked" : 'Your appointment moved');
    return { ok: true, date: r.appt.date };
  });
}

export async function setApptStatus(id, status, tell) {
  return owner(async () => {
    const r = await mutate((data) => {
      const a = data.appts.find((x) => x.id === id);
      if (!a) throw new Notice('That appointment was deleted.');
      if (!a.clientId && status === 'cancelled') data.appts = data.appts.filter((x) => x !== a);
      a.status = pick(status, ['booked', 'cancelled', 'noshow'], a.status);
      return { a, c: data.clients.find((x) => x.id === a.clientId), settings: data.settings };
    });
    if (tell && status === 'cancelled' && r.c?.email)
      await trySend(r.settings, r.c.email, `Your ${longDay(r.a.date)} appointment is cancelled`, {
        heading: 'Your appointment is cancelled',
        body: `Hi ${firstName(r.c.name)}, we had to cancel this one. You can pick another time whenever you like.`,
        facts: apptFacts(r.settings, r.a),
        buttons: [{ label: 'Pick another time', href: `${await siteUrl()}/book?c=${r.c.token}` }],
      });
  });
}

/* Settings */

export async function saveSettings(s) {
  return owner(() =>
    mutate((data) => {
      try {
        new Intl.DateTimeFormat('en-US', { timeZone: s.timezone });
      } catch {
        throw new Notice('Pick a time zone from the list.');
      }
      const hours = data.settings.hours.map((_, i) => {
        const h = s.hours?.[i] || {};
        if (h.on && (!isTime(h.open) || !isTime(h.close) || h.open >= h.close))
          throw new Notice('Closing time has to be after opening time.');
        return { on: Boolean(h.on), open: isTime(h.open) ? h.open : '09:00', close: isTime(h.close) ? h.close : '18:00' };
      });
      const services = (s.services || []).slice(0, 40).filter((x) => str(x.name)).map((x) => ({
        id: str(x.id, 40) || randomUUID(),
        name: str(x.name, 80),
        minutes: Math.round(num(x.minutes, 5, 720, 60)),
        price: num(x.price, 0, 100000, null),
      }));
      if (!services.length) throw new Notice('Keep at least one service.');
      data.settings = {
        ...data.settings,
        studio: str(s.studio, 80) || 'My Nail Studio',
        phone: str(s.phone, 40),
        address: str(s.address, 200),
        ownerEmail: email(s.ownerEmail),
        timezone: s.timezone,
        hours,
        services,
        daysOff: (s.daysOff || []).filter((d) => isDate(d.from) && isDate(d.to) && d.from <= d.to)
          .slice(0, 100).map(({ from, to }) => ({ from, to })),
        onlineBooking: Boolean(s.onlineBooking),
        noticeHours: num(s.noticeHours, 0, 336, 12),
        horizonDays: Math.round(num(s.horizonDays, 7, 180, 60)),
        dayBefore: Boolean(s.dayBefore),
        rebookSubject: str(s.rebookSubject, 150) || data.settings.rebookSubject,
        rebookMessage: str(s.rebookMessage, 1500) || data.settings.rebookMessage,
      };
      return { ok: true };
    })
  );
}

export async function sendTest() {
  return owner(async () => {
    if (!mailReady()) throw new Notice('Add GMAIL_USER and GMAIL_APP_PASSWORD in Vercel first, then redeploy.');
    const { settings } = await read();
    const to = settings.ownerEmail || senderAddress();
    const pretend = { name: 'Dana Example', email: to, token: 'sample', followUp: { setOn: addDays(todayIn(settings.timezone), -21) } };
    try {
      await send(...rebookEmail(settings, pretend, await siteUrl()));
    } catch (e) {
      console.error(e);
      throw new Notice(
        e.code === 'EAUTH'
          ? 'Gmail refused the sign-in. Make a new app password and check the address.'
          : "The email didn't send. Check the Gmail details in Vercel."
      );
    }
    return { ok: true, to };
  });
}
