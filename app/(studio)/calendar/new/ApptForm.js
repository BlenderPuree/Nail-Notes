'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import SlotPicker from '@/components/SlotPicker';
import { saveAppt } from '@/lib/actions';

export default function ApptForm({ clients, services, appt, clientId, date, mail }) {
  const router = useRouter();
  const [f, setF] = useState({
    kind: appt && !appt.clientId ? 'block' : 'client',
    clientId: clientId || (clients.length ? '' : 'new'), newName: '', newEmail: '', newPhone: '',
    service: appt?.service || services[0].name, minutes: appt?.minutes || services[0].minutes,
    date, time: appt?.time || '', note: appt?.note || '', tell: true, allowOverlap: false,
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const block = f.kind === 'block';
  const isNew = f.clientId === 'new';
  const canMail = mail && !block && (isNew ? f.newEmail : clients.find((c) => c.id === f.clientId)?.email);
  return (
    <form className="form" onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true); setError('');
      const r = await saveAppt({ ...f, clientId: isNew ? '' : f.clientId, id: appt?.id, tell: Boolean(f.tell && canMail) })
        .catch(() => ({ error: 'No connection. Try again.' }));
      if (r.error) { setError(r.error); setBusy(false); return; }
      router.push(`/calendar?week=${r.date}`); router.refresh();
    }}>
      {!appt && (
        <div className="choices" role="group" aria-label="What to add">
          <button type="button" aria-pressed={!block} onClick={() => setF((x) => ({ ...x, kind: 'client', service: services[0].name }))}>Client</button>
          <button type="button" aria-pressed={block} onClick={() => setF((x) => ({ ...x, kind: 'block', service: 'Break' }))}>Block off time</button>
        </div>
      )}
      {!block && (
        <>
          <label className="field">Client
            <select value={f.clientId} onChange={set('clientId')} required>
              <option value="" disabled>Choose a client</option>
              <option value="new">New client</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          {isNew && (
            <div className="cols">
              <label className="field">Name<input value={f.newName} onChange={set('newName')} required maxLength={80} /></label>
              <label className="field">Email<input type="email" value={f.newEmail} onChange={set('newEmail')} /></label>
              <label className="field">Phone<input type="tel" value={f.newPhone} onChange={set('newPhone')} /></label>
            </div>
          )}
        </>
      )}
      <div className="cols">
        {block ? <label className="field">Label<input value={f.service} onChange={set('service')} /></label> : (
          <label className="field">Service
            <select value={f.service} onChange={(e) => {
              const s = services.find((x) => x.name === e.target.value);
              setF((x) => ({ ...x, service: e.target.value, minutes: s?.minutes || x.minutes }));
            }}>
              {!services.some((s) => s.name === f.service) && <option>{f.service}</option>}
              {services.map((s) => <option key={s.id}>{s.name}</option>)}
            </select>
          </label>
        )}
        <label className="field">Minutes<input type="number" inputMode="numeric" min="5" max="720" step="5" value={f.minutes} onChange={set('minutes')} required /></label>
        <label className="field">Day<input type="date" value={f.date} onChange={set('date')} required /></label>
      </div>
      <fieldset><legend>Time</legend>
        <SlotPicker date={f.date} minutes={Number(f.minutes) || 60} value={f.time} exceptId={appt?.id} onChange={(time) => setF((x) => ({ ...x, time }))} />
      </fieldset>
      <label className="field">Note<textarea rows="2" value={f.note} onChange={set('note')} /></label>
      {canMail && <label className="check"><input type="checkbox" checked={f.tell} onChange={set('tell')} /> Email them the details</label>}
      {error && <p className="error" role="alert">{error}</p>}
      {/overlaps/.test(error) && <label className="check"><input type="checkbox" checked={f.allowOverlap} onChange={set('allowOverlap')} /> Book it anyway</label>}
      <button className="btn" disabled={busy || !f.time}>{busy ? 'Saving…' : appt ? 'Save changes' : block ? 'Block off time' : 'Add appointment'}</button>
    </form>
  );
}
