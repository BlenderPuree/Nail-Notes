// Dates are kept as "2026-01-31" and times as "14:30", always in the studio's
// own time zone, so nothing shifts when the server runs somewhere else.

export function todayIn(tz) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());
}

export function minutesNow(tz) {
  const t = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(new Date());
  return toMin(t);
}

const noon = (d) => new Date(d + 'T12:00:00Z');

export function addDays(d, n) {
  const x = noon(d);
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
}

export const weekday = (d) => noon(d).getUTCDay();
export const daysBetween = (a, b) => Math.round((noon(b) - noon(a)) / 86400000);
export const isDate = (d) =>
  /^\d{4}-\d{2}-\d{2}$/.test(d || '') && !isNaN(noon(d)) && noon(d).toISOString().slice(0, 10) === d;
export const isTime = (t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t || '');

export const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
export const toTime = (m) =>
  String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');

const fmt = (d, o) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...o }).format(noon(d));
export const shortDay = (d) => fmt(d, { weekday: 'short', month: 'short', day: 'numeric' });
export const longDay = (d) => fmt(d, { weekday: 'long', month: 'long', day: 'numeric' });
export const plainDate = (d) => fmt(d, { month: 'short', day: 'numeric', year: 'numeric' });
export const dayName = (d) => fmt(d, { weekday: 'long' });
export const monthDay = (d) => fmt(d, { month: 'short', day: 'numeric' });

export function clock(t) {
  const m = toMin(t);
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${h % 12 || 12}${mm ? ':' + String(mm).padStart(2, '0') : ''} ${h < 12 ? 'am' : 'pm'}`;
}

export function duration(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return [h && `${h} hr`, m && `${m} min`].filter(Boolean).join(' ') || '0 min';
}

export function ago(from, to) {
  const n = daysBetween(from, to);
  if (n === 0) return 'today';
  if (n === 1) return 'yesterday';
  if (n < 0) return shortDay(from);
  if (n < 14) return `${n} days ago`;
  if (n < 70) return `${Math.round(n / 7)} weeks ago`;
  return `${Math.round(n / 30)} months ago`;
}
