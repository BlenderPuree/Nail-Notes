'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { saveClient } from '@/lib/actions';
import { LENGTHS, SHAPES } from '@/lib/model';

export default function ClientForm({ client = {} }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const d = (k) => ({ name: k, defaultValue: client[k] || '' });
  return (
    <form className="form" onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true); setError('');
      const f = Object.fromEntries(new FormData(e.target));
      const r = await saveClient({ ...f, noEmail: f.noEmail === 'on', id: client.id }).catch(() => ({ error: 'No connection. Try again.' }));
      if (r.error) { setError(r.error); setBusy(false); return; }
      router.push(`/clients/${r.id}`); router.refresh();
    }}>
      <label className="field">Name<input {...d('name')} required maxLength={80} autoComplete="off" /></label>
      <div className="cols">
        <label className="field">Email<input type="email" {...d('email')} autoComplete="off" /></label>
        <label className="field">Phone<input type="tel" {...d('phone')} autoComplete="off" /></label>
        <label className="field">Birthday<input {...d('birthday')} placeholder="March 4" autoComplete="off" /></label>
      </div>
      <label className="field">Allergies and warnings<input {...d('alerts')} placeholder="HEMA allergy, thin right thumb, blood thinners" /></label>
      <div className="cols">
        <label className="field">Usual shape<select {...d('shape')}><option value="">Not sure yet</option>{SHAPES.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label className="field">Usual length<select {...d('length')}><option value="">Not sure yet</option>{LENGTHS.map((s) => <option key={s}>{s}</option>)}</select></label>
      </div>
      <label className="field">Good to know<textarea rows="4" {...d('notes')} placeholder="Lifts at the cuticle on index fingers. Prefers hand file. Likes to chat about her dogs." /></label>
      <label className="check"><input type="checkbox" name="noEmail" defaultChecked={client.noEmail} /> Don&apos;t send reminders to rebook</label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Saving…' : client.id ? 'Save changes' : 'Add client'}</button>
    </form>
  );
}
