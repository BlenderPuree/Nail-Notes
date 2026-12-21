'use client';
import { useEffect, useState } from 'react';
import { clock, duration, longDay, shortDay } from '@/lib/dates';
import { book, openDays } from '@/lib/public-actions';

export default function BookForm({ services, token, usual }) {
  const [svc, setSvc] = useState(usual || '');
  const [days, setDays] = useState(null);
  const [day, setDay] = useState('');
  const [time, setTime] = useState('');
  const [max, setMax] = useState(8);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  async function load(id) {
    setDays(null); setDay(''); setTime('');
    const r = await openDays(id).catch(() => ({ days: [], error: 'No connection. Try again.' }));
    setDays(r.days);
    if (r.error) setError(r.error);
  }
  useEffect(() => { if (svc) load(svc); }, [svc]);

  if (done) return (
    <div className="booked" role="status">
      <h2>You&apos;re booked</h2>
      <p>{done.service} on {longDay(done.date)} at {clock(done.time)}.</p>
      {done.token && <p><a href={`/booking/${done.token}`}>Change or cancel this appointment</a></p>}
    </div>
  );
  const times = days?.find((d) => d.date === day)?.times || [];
  return (
    <form className="form" onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true); setError('');
      const f = Object.fromEntries(new FormData(e.target));
      const r = await book({ ...f, serviceId: svc, date: day, time, clientToken: token }).catch(() => ({ error: 'No connection. Try again.' }));
      setBusy(false);
      if (r.error) { setError(r.error); if (/took that time/.test(r.error)) load(svc); return; }
      setDone(r); window.scrollTo(0, 0);
    }}>
      <fieldset><legend>What are you having done?</legend>
        <div className="menu">{services.map((s) => (
          <button key={s.id} type="button" aria-pressed={svc === s.id} onClick={() => { setError(''); setSvc(s.id); }}>
            <strong>{s.name}</strong><span>{duration(s.minutes)}</span><span>{s.price != null && s.price !== '' ? `$${s.price}` : ''}</span>
          </button>
        ))}</div>
      </fieldset>
      {svc && (
        <fieldset><legend>Which day?</legend>
          {days === null ? <p className="soft">Finding open days…</p> : days.length ? (
            <>
              <div className="slots">{days.slice(0, max).map((d) => (
                <button key={d.date} type="button" className="slot" aria-pressed={day === d.date} onClick={() => { setDay(d.date); setTime(''); }}>{shortDay(d.date)}</button>
              ))}</div>
              {days.length > max && <button type="button" className="textbtn" onClick={() => setMax((m) => m + 12)}>Show later days</button>}
            </>
          ) : <p>No open times right now. Contact the studio and they can fit you in.</p>}
        </fieldset>
      )}
      {day && (
        <fieldset><legend>What time?</legend>
          <div className="slots">{times.map((t) => <button key={t} type="button" className="slot" aria-pressed={time === t} onClick={() => setTime(t)}>{clock(t)}</button>)}</div>
        </fieldset>
      )}
      {time && (
        <>
          {!token && (
            <div className="cols">
              <label className="field">Your name<input name="name" required maxLength={80} autoComplete="name" /></label>
              <label className="field">Email<input name="email" type="email" required autoComplete="email" /></label>
              <label className="field">Phone<input name="phone" type="tel" autoComplete="tel" /></label>
            </div>
          )}
          <label className="field">Anything to know? You can leave this blank.<textarea name="note" rows="2" maxLength={500} /></label>
          <input name="website" className="trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        </>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      {time && <button className="btn big" disabled={busy}>{busy ? 'Booking…' : `Book ${shortDay(day)} at ${clock(time)}`}</button>}
    </form>
  );
}
