'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Nails, { Nail } from '@/components/Nails';
import { PhotoField } from '@/components/Photos';
import SlotPicker from '@/components/SlotPicker';
import { saveVisit } from '@/lib/actions';
import { addDays, longDay, shortDay } from '@/lib/dates';
import { FINISHES, firstName, LENGTHS, SHAPES } from '@/lib/model';

const bare = Array(10).fill(null);
let n = 0;
const newId = () => `s${Date.now().toString(36)}${n++}`;

export default function VisitForm({ client, services, recent, today, edit, copy, appt }) {
  const router = useRouter();
  const from = edit || copy;
  const svc = services.find((s) => s.name === (appt?.service || from?.service)) || services[0];
  const [f, setF] = useState({
    date: edit?.date || appt?.date || today,
    service: edit?.service || appt?.service || from?.service || svc.name,
    shape: from?.shape || client.shape || 'Almond',
    length: from?.length || client.length || 'Medium',
    shades: from?.shades || [],
    nails: from?.nails || bare,
    products: from?.products || '',
    notes: edit?.notes || '',
    minutes: edit ? edit.minutes ?? '' : appt?.minutes || svc.minutes,
    price: edit ? edit.price ?? '' : svc.price ?? '',
  });
  const [photos, setPhotos] = useState(edit?.photos || []);
  const [brush, setBrush] = useState(from?.shades?.[0]?.id || null);
  const [draft, setDraft] = useState({ name: '', hex: '#b8112e', finish: 'Glossy' });
  const [weeks, setWeeks] = useState(edit ? 'keep' : null);
  const [other, setOther] = useState(addDays(today, 35));
  const [booking, setBooking] = useState(false);
  const [time, setTime] = useState('');
  const [bookDay, setBookDay] = useState('');
  const [mail, setMail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const due = typeof weeks === 'number' ? addDays(f.date, weeks * 7) : weeks === 'other' ? other : null;
  const first = firstName(client.name);

  function addShade(s) {
    const same = f.shades.find((x) => x.name === s.name && x.hex === s.hex && x.finish === s.finish);
    if (same) return setBrush(same.id);
    const shade = { ...s, id: newId() };
    setBrush(shade.id);
    // The first shade goes on every nail, since that is the usual set.
    setF((x) => ({ ...x, shades: [...x.shades, shade], nails: x.shades.length ? x.nails : Array(10).fill(shade.id) }));
  }
  const dropShade = (id) => {
    setF((x) => ({ ...x, shades: x.shades.filter((s) => s.id !== id), nails: x.nails.map((v) => (v === id ? null : v)) }));
    if (brush === id) setBrush(null);
  };
  const paint = (i) => setF((x) => ({ ...x, nails: x.nails.map((v, j) => (j === i ? (v === brush ? null : brush) : v)) }));

  async function save(e) {
    e.preventDefault();
    if (weeks === null) return setError(`Choose when ${first} should come back, or no reminder.`);
    if (booking && !time) return setError('Pick a time for the next appointment, or close that section.');
    setBusy(true); setError('');
    const r = await saveVisit({
      ...f, photos, id: edit?.id, clientId: client.id, apptId: appt?.id, email: mail || undefined,
      next: weeks === 'keep' ? 'keep' : due ? 'remind' : 'none', nextDate: due,
      book: booking && due ? { date: bookDay || due, time, service: f.service, minutes: f.minutes || svc.minutes } : null,
    }).catch(() => ({ error: 'No connection. Your notes are still here, so try again.' }));
    if (r.error) { setError(r.error); setBusy(false); return; }
    router.push(`/clients/${client.id}`); router.refresh();
  }

  return (
    <form className="form visit-form" onSubmit={save}>
      <div className="cols">
        <label className="field">Service
          <select value={f.service} onChange={(e) => {
            const s = services.find((x) => x.name === e.target.value);
            setF((x) => ({ ...x, service: e.target.value, ...(s ? { minutes: s.minutes, price: s.price ?? '' } : {}) }));
          }}>
            {!services.some((s) => s.name === f.service) && <option>{f.service}</option>}
            {services.map((s) => <option key={s.id}>{s.name}</option>)}
          </select>
        </label>
        <label className="field">Date<input type="date" value={f.date} max={today} onChange={(e) => e.target.value && setF((x) => ({ ...x, date: e.target.value }))} required /></label>
      </div>

      <fieldset><legend>Shape</legend>
        <div className="shapes">{SHAPES.map((s) => (
          <button key={s} type="button" aria-pressed={f.shape === s} onClick={() => setF((x) => ({ ...x, shape: s }))}>
            <Nail shape={s} length={f.length} /><span>{s}</span>
          </button>
        ))}</div>
      </fieldset>
      <fieldset><legend>Length</legend>
        <div className="choices">{LENGTHS.map((l) => (
          <button key={l} type="button" aria-pressed={f.length === l} onClick={() => setF((x) => ({ ...x, length: l }))}>{l}</button>
        ))}</div>
      </fieldset>

      <fieldset className="polish"><legend>Shades</legend>
        <Nails look={f} onPaint={paint} size={46} />
        {f.shades.length > 0 ? (
          <>
            <p className="soft">Pick a shade below, then tap nails to paint or clear them.</p>
            <ul className="palette">{f.shades.map((s) => (
              <li key={s.id}>
                <button type="button" className="shade" aria-pressed={brush === s.id} onClick={() => setBrush(s.id)}>
                  <span className="dot" style={{ background: s.hex }} />{s.name || 'Unnamed shade'} <span className="soft">{s.finish}</span>
                </button>
                <button type="button" className="textbtn" onClick={() => setF((x) => ({ ...x, nails: Array(10).fill(s.id) }))}>Paint all</button>
                <button type="button" className="textbtn" onClick={() => dropShade(s.id)}>Remove</button>
              </li>
            ))}</ul>
          </>
        ) : <p className="soft">Add the first shade to paint the set.</p>}
        <div className="mixer">
          <label className="field swatch">Color<input type="color" value={draft.hex} onChange={(e) => setDraft((d) => ({ ...d, hex: e.target.value }))} /></label>
          <label className="field grow">Brand, number or name
            <input value={draft.name} placeholder="DND 754 Winter Berry" maxLength={80} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addShade(draft); setDraft((d) => ({ ...d, name: '' })); } }} />
          </label>
          <label className="field">Finish<select value={draft.finish} onChange={(e) => setDraft((d) => ({ ...d, finish: e.target.value }))}>{FINISHES.map((x) => <option key={x}>{x}</option>)}</select></label>
          <button type="button" className="btn quiet" onClick={() => { addShade(draft); setDraft((d) => ({ ...d, name: '' })); }}>Add shade</button>
        </div>
        {recent.length > 0 && (
          <details><summary>Shades you&apos;ve used lately</summary>
            <div className="recents">{recent.map((s, i) => (
              <button key={i} type="button" className="shade" onClick={() => addShade(s)}><span className="dot" style={{ background: s.hex }} />{s.name || 'Unnamed shade'} <span className="soft">{s.finish}</span></button>
            ))}</div>
          </details>
        )}
      </fieldset>

      <fieldset><legend>Photos</legend>
        <PhotoField value={photos} onChange={setPhotos} onBusy={setUploading} saved={edit?.photos} />
      </fieldset>

      <label className="field">Products<input value={f.products} onChange={set('products')} placeholder="Builder gel, medium tips, chrome powder" /></label>
      <label className="field">Notes<textarea rows="5" value={f.notes} onChange={set('notes')} placeholder="Lifting on the left index. Went one bit finer at the cuticle. Wants to try cat eye next time." /></label>
      <div className="cols">
        <label className="field">Minutes it took<input type="number" inputMode="numeric" min="0" max="1440" value={f.minutes} onChange={set('minutes')} /></label>
        <label className="field">Price<input type="number" inputMode="decimal" min="0" step="0.01" value={f.price} onChange={set('price')} /></label>
      </div>

      <fieldset className="comeback"><legend>When should {first} come back?</legend>
        <div className="weeks">
          {[2, 3, 4].map((w) => (
            <button key={w} type="button" aria-pressed={weeks === w} onClick={() => { setError(''); setWeeks(w); setTime(''); setBookDay(''); }}>
              <strong>{w} weeks</strong><span>{shortDay(addDays(f.date, w * 7))}</span>
            </button>
          ))}
        </div>
        <div className="choices">
          <button type="button" aria-pressed={weeks === 'other'} onClick={() => { setError(''); setWeeks('other'); setTime(''); setBookDay(''); }}>Another day</button>
          <button type="button" aria-pressed={weeks === 'none'} onClick={() => { setError(''); setWeeks('none'); setBooking(false); }}>No reminder</button>
          {edit && <button type="button" aria-pressed={weeks === 'keep'} onClick={() => { setWeeks('keep'); setBooking(false); }}>Leave as it is</button>}
        </div>
        {weeks === 'other' && <label className="field short">Day<input type="date" min={addDays(f.date, 1)} value={other} onChange={(e) => { setOther(e.target.value); setTime(''); setBookDay(''); }} /></label>}
        {due && (
          <div className="plan">
            {client.noEmail ? <p>{first} asked not to get reminder emails. You&apos;ll see them on your Today page on {longDay(due)}.</p>
              : client.email ? <p>If nothing is booked by {longDay(due)}, {first} gets an email that day asking if they want to make an appointment.</p> : (
                <label className="field">{first} has no email yet. Add one to send the reminder.
                  <input type="email" value={mail} onChange={(e) => setMail(e.target.value)} placeholder="name@example.com" />
                </label>
              )}
            <button type="button" className="btn quiet" aria-expanded={booking} onClick={() => setBooking((b) => !b)}>{booking ? 'Skip booking for now' : 'Book it now instead'}</button>
            {booking && (
              <div>
                <label className="field short">Day<input type="date" min={today} value={bookDay || due} onChange={(e) => { setBookDay(e.target.value); setTime(''); }} /></label>
                <SlotPicker date={bookDay || due} minutes={Number(f.minutes) || svc.minutes} value={time} onChange={setTime} />
              </div>
            )}
          </div>
        )}
      </fieldset>

      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn big" disabled={busy || uploading}>{busy ? 'Saving…' : uploading ? 'Waiting for photos…' : booking ? 'Save notes and book' : 'Save notes'}</button>
    </form>
  );
}
