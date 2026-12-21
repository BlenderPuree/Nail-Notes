'use client';
import { useState } from 'react';
import { longDay } from '@/lib/dates';
import { answerLater } from '@/lib/public-actions';

export default function LaterForm({ token, stop }) {
  const [state, setState] = useState({});
  const pick = (choice) => async () => {
    setState({ busy: true });
    const r = await answerLater(token, choice).catch(() => ({ error: 'No connection. Try again.' }));
    setState(r.error ? { error: r.error } : { done: choice, date: r.date });
  };
  if (state.done) return (
    <div role="status">
      <h1>{state.done === 'stop' ? 'No more reminders' : state.done === 'no' ? 'No problem' : 'We’ll check back'}</h1>
      <p>{state.done === 'stop' ? "You won't get emails asking you to rebook. You'll still get details for appointments you make."
        : state.done === 'no' ? 'Come back whenever you like.' : `Look for an email on ${longDay(state.date)}.`}</p>
      <a className="btn quiet" href={`/book?c=${encodeURIComponent(token)}`}>Book a time</a>
    </div>
  );
  return (
    <>
      <h1>{stop ? 'Stop reminder emails?' : 'Not right now?'}</h1>
      <p>{stop ? "You'll still get details for appointments you make." : 'Tell us when to check in again.'}</p>
      <div className="stack">
        {!stop && <><button className="btn" disabled={state.busy} onClick={pick(7)}>Ask me in a week</button>
          <button className="btn" disabled={state.busy} onClick={pick(14)}>Ask me in two weeks</button>
          <button className="btn quiet" disabled={state.busy} onClick={pick('no')}>Not this time</button></>}
        <button className={stop ? 'btn' : 'textbtn'} disabled={state.busy} onClick={pick('stop')}>Stop reminder emails</button>
      </div>
      {state.error && <p className="error" role="alert">{state.error}</p>}
    </>
  );
}
