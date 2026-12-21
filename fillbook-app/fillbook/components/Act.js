'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

// A button that runs an action, shows what happened, and refreshes the page.
export default function Act({ run, confirm: ask, children, className = 'textbtn', done, to }) {
  const router = useRouter();
  const [state, setState] = useState({});
  return (
    <span className="act">
      <button type="button" className={className} disabled={state.busy} onClick={async () => {
        if (ask && !window.confirm(ask)) return;
        setState({ busy: true });
        let r;
        try { r = await run(); } catch { r = { error: 'No connection. Try again.' }; }
        setState(r?.error ? { error: r.error } : { said: done });
        if (!r?.error) { if (to) router.push(to); router.refresh(); }
      }}>{state.busy ? 'Working…' : children}</button>
      {state.said && <span role="status" className="soft"> {state.said}</span>}
      {state.error && <span role="alert" className="error"> {state.error}</span>}
    </span>
  );
}
