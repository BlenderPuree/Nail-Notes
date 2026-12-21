'use client';
import { useState } from 'react';
import { signIn } from '@/lib/actions';

export default function LoginForm({ hint }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <form onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true);
      const r = await signIn(new FormData(e.target).get('password')).catch(() => ({ error: 'No connection. Try again.' }));
      if (r.error) { setError(r.error); setBusy(false); } else window.location.href = '/';
    }}>
      <label className="field">Studio password
        <input name="password" type="password" autoComplete="current-password" required autoFocus />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Opening…' : 'Open my studio'}</button>
      {hint && <p className="soft">Running on your computer, the password is <strong>polish</strong>.</p>}
    </form>
  );
}
