import { addDays, minutesNow, toMin, toTime, todayIn, weekday } from './dates';

export const SHAPES = ['Square', 'Squoval', 'Round', 'Oval', 'Almond', 'Coffin', 'Stiletto'];
export const LENGTHS = ['Short', 'Medium', 'Long', 'Extra long'];
export const FINISHES = ['Glossy', 'Matte', 'Chrome', 'Glitter', 'Cat eye', 'French tip'];
export const FINGERS = [
  'Left pinky', 'Left ring', 'Left middle', 'Left index', 'Left thumb',
  'Right thumb', 'Right index', 'Right middle', 'Right ring', 'Right pinky',
];

export function emptyData() {
  return {
    version: 1,
    settings: {
      studio: 'My Nail Studio',
      phone: '',
      address: '',
      ownerEmail: '',
      timezone: 'America/Denver',
      hours: [0, 1, 2, 3, 4, 5, 6].map((d) => ({ on: d > 1, open: '09:00', close: '18:00' })),
      services: [
        { id: 'fill', name: 'Fill', minutes: 75, price: 55 },
        { id: 'full', name: 'Full set', minutes: 120, price: 80 },
        { id: 'gel', name: 'Gel manicure', minutes: 60, price: 45 },
        { id: 'pedi', name: 'Pedicure', minutes: 60, price: 50 },
        { id: 'removal', name: 'Removal', minutes: 30, price: 20 },
      ],
      daysOff: [],
      onlineBooking: true,
      noticeHours: 12,
      horizonDays: 60,
      dayBefore: true,
      rebookSubject: 'Ready for your next nail appointment?',
      rebookMessage:
        "Hi {first}, it's been about {weeks} since your last visit and you don't have anything booked yet. Would you like to make an appointment?",
    },
    clients: [],
    visits: [],
    appts: [],
    refs: [],
  };
}

export const firstName = (n) => (n || '').trim().split(/\s+/)[0] || 'there';

export function busyOn(data, date, exceptId) {
  return data.appts
    .filter((a) => a.date === date && a.status === 'booked' && a.id !== exceptId)
    .map((a) => [toMin(a.time), toMin(a.time) + a.minutes]);
}

export const isDayOff = (settings, date) =>
  settings.daysOff.some((d) => date >= d.from && date <= d.to);

// Open start times on one day. Online clients also get the notice period and
// the booking window applied; the tech does not.
export function openSlots(data, date, minutes, { online = false, exceptId } = {}) {
  const s = data.settings;
  const h = s.hours[weekday(date)];
  if (!h?.on || isDayOff(s, date)) return [];
  const today = todayIn(s.timezone);
  if (date < today) return [];
  if (online && date > addDays(today, s.horizonDays)) return [];

  let earliest = 0;
  const now = minutesNow(s.timezone);
  if (online) {
    const lead = now + s.noticeHours * 60;
    const days = Math.floor(lead / 1440);
    const leadDate = addDays(today, days);
    if (date < leadDate) return [];
    if (date === leadDate) earliest = lead % 1440;
  } else if (date === today) earliest = now;

  const busy = busyOn(data, date, exceptId);
  const out = [];
  for (let t = toMin(h.open); t + minutes <= toMin(h.close); t += 15) {
    if (t < earliest) continue;
    // Offer the half hours, plus any start that sits right after an appointment.
    const flush = busy.some(([, end]) => end === t);
    if ((t - toMin(h.open)) % 30 !== 0 && !flush) continue;
    if (busy.some(([a, b]) => t < b && t + minutes > a)) continue;
    out.push(toTime(t));
  }
  return out;
}

export const overlaps = (data, date, time, minutes, exceptId) =>
  busyOn(data, date, exceptId).some(([a, b]) => toMin(time) < b && toMin(time) + minutes > a);

export function nextAppt(data, clientId) {
  const s = data.settings;
  const today = todayIn(s.timezone);
  return data.appts
    .filter((a) => a.clientId === clientId && a.status === 'booked' && a.date >= today)
    .sort(byWhen)[0];
}

export const byWhen = (a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''));

// True once the client has anything booked after the visit that set the reminder.
export const isRebooked = (data, client) =>
  data.appts.some(
    (a) =>
      a.clientId === client.id &&
      (a.status === 'booked' || a.status === 'done') &&
      a.date > client.followUp.setOn
  );

export function dueBack(data) {
  const today = todayIn(data.settings.timezone);
  return data.clients
    .filter((c) => c.followUp && c.followUp.date <= today && !isRebooked(data, c))
    .sort((a, b) => b.followUp.date.localeCompare(a.followUp.date));
}

export const visitsOf = (data, clientId) =>
  data.visits
    .filter((v) => v.clientId === clientId)
    .sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt));

// Shades used recently, newest first, so the tech never retypes a bottle.
export function recentShades(data, limit = 24) {
  const seen = new Map();
  [...data.visits]
    .sort((a, b) => b.date.localeCompare(a.date))
    .forEach((v) =>
      v.shades.forEach((s) => {
        const k = (s.name + s.hex + s.finish).toLowerCase();
        if (!seen.has(k)) seen.set(k, { name: s.name, hex: s.hex, finish: s.finish });
      })
    );
  return [...seen.values()].slice(0, limit);
}
