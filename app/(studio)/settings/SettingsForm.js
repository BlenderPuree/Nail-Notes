'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { saveSettings } from '@/lib/actions';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function SettingsForm({ settings, zones }) {
  const router = useRouter();
  const [s, setS] = useState(settings);
  const [msg, setMsg] = useState({});
  const set = (k) => (e) => { setMsg({}); setS((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })); };
  const row = (k, i, v) => { setMsg({}); setS((x) => ({ ...x, [k]: x[k].map((r, j) => (j === i ? { ...r, ...v } : r)) })); };
  const drop = (k, i) => setS((x) => ({ ...x, [k]: x[k].filter((_, j) => j !== i) }));
  return (
    <form className="form" onSubmit={async (e) => {
      e.preventDefault();
      setMsg({ busy: true });
      const r = await saveSettings(s).catch(() => ({ error: 'No connection. Try again.' }));
      setMsg(r.error ? { error: r.error } : { ok: true });
      if (!r.error) router.refresh();
    }}>
      <section className="panel">
        <h2>Studio</h2>
        <div className="cols">
          <label className="field">Studio name<input value={s.studio} onChange={set('studio')} maxLength={80} required /></label>
          <label className="field">Phone<input type="tel" value={s.phone} onChange={set('phone')} /></label>
          <label className="field">Your email<input type="email" value={s.ownerEmail} onChange={set('ownerEmail')} placeholder="For new booking alerts" /></label>
        </div>
        <label className="field">Address<input value={s.address} onChange={set('address')} /></label>
        <label className="field">Time zone<select value={s.timezone} onChange={set('timezone')}>{zones.map((z) => <option key={z} value={z}>{z.replaceAll('_', ' ')}</option>)}</select></label>
      </section>

      <section className="panel">
        <h2>Services</h2>
        <ul className="rows">{s.services.map((v, i) => (
          <li key={v.id}>
            <label className="field grow">Name<input value={v.name} onChange={(e) => row('services', i, { name: e.target.value })} /></label>
            <label className="field tiny">Minutes<input type="number" min="5" max="720" step="5" value={v.minutes} onChange={(e) => row('services', i, { minutes: e.target.value })} /></label>
            <label className="field tiny">Price<input type="number" min="0" step="0.01" value={v.price ?? ''} onChange={(e) => row('services', i, { price: e.target.value })} /></label>
            <button type="button" className="textbtn" onClick={() => drop('services', i)} aria-label={`Remove ${v.name}`}>Remove</button>
          </li>
        ))}</ul>
        <button type="button" className="btn quiet" onClick={() => setS((x) => ({ ...x, services: [...x.services, { id: 'n' + Date.now(), name: '', minutes: 60, price: '' }] }))}>Add service</button>
      </section>

      <section className="panel">
        <h2>Hours</h2>
        <ul className="rows hours">{s.hours.map((h, i) => (
          <li key={i}>
            <label className="check"><input type="checkbox" checked={h.on} onChange={(e) => row('hours', i, { on: e.target.checked })} /> {DAYS[i]}</label>
            {h.on ? <span className="span"><input type="time" aria-label={`${DAYS[i]} opens`} value={h.open} onChange={(e) => row('hours', i, { open: e.target.value })} /> to <input type="time" aria-label={`${DAYS[i]} closes`} value={h.close} onChange={(e) => row('hours', i, { close: e.target.value })} /></span> : <span className="soft">Closed</span>}
          </li>
        ))}</ul>
        <h3>Time off</h3>
        <ul className="rows">{s.daysOff.map((d, i) => (
          <li key={i}>
            <label className="field">First day<input type="date" value={d.from} onChange={(e) => row('daysOff', i, { from: e.target.value, to: d.to < e.target.value ? e.target.value : d.to })} /></label>
            <label className="field">Last day<input type="date" value={d.to} min={d.from} onChange={(e) => row('daysOff', i, { to: e.target.value })} /></label>
            <button type="button" className="textbtn" onClick={() => drop('daysOff', i)}>Remove</button>
          </li>
        ))}</ul>
        <button type="button" className="btn quiet" onClick={() => setS((x) => ({ ...x, daysOff: [...x.daysOff, { from: '', to: '' }] }))}>Add time off</button>
      </section>

      <section className="panel">
        <h2>Online booking</h2>
        <label className="check"><input type="checkbox" checked={s.onlineBooking} onChange={set('onlineBooking')} /> Let clients book online</label>
        <div className="cols">
          <label className="field">Least notice, in hours<input type="number" min="0" max="336" value={s.noticeHours} onChange={set('noticeHours')} /></label>
          <label className="field">How many days ahead<input type="number" min="7" max="180" value={s.horizonDays} onChange={set('horizonDays')} /></label>
        </div>
      </section>

      <section className="panel">
        <h2>Reminder to rebook</h2>
        <p className="soft">Sent on the day you choose after a visit, only if nothing is booked. Use {'{first}'}, {'{weeks}'} and {'{studio}'} to fill in details.</p>
        <label className="field">Subject<input value={s.rebookSubject} onChange={set('rebookSubject')} maxLength={150} /></label>
        <label className="field">Message<textarea rows="4" value={s.rebookMessage} onChange={set('rebookMessage')} maxLength={1500} /></label>
        <label className="check"><input type="checkbox" checked={s.dayBefore} onChange={set('dayBefore')} /> Also remind clients the day before an appointment</label>
      </section>
      <div className="savebar">
        <button className="btn" disabled={msg.busy}>{msg.busy ? 'Saving…' : 'Save settings'}</button>
        {msg.ok && <span role="status">Settings saved.</span>}
        {msg.error && <span className="error" role="alert">{msg.error}</span>}
      </div>
    </form>
  );
}
