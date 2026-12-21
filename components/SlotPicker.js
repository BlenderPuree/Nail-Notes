'use client';
import { useEffect, useState } from 'react';
import { getSlots } from '@/lib/actions';
import { clock } from '@/lib/dates';

export default function SlotPicker({ date, minutes, value, onChange, exceptId }) {
  const [slots, setSlots] = useState(null);
  useEffect(() => {
    let live = true;
    setSlots(null);
    if (date) getSlots(date, minutes, exceptId).then((s) => live && setSlots(s), () => live && setSlots([]));
    return () => { live = false; };
  }, [date, minutes, exceptId]);
  return (
    <div className="slots-wrap">
      {slots === null ? <p className="soft">Checking your calendar…</p> : slots.length ? (
        <div className="slots" role="group" aria-label="Open times">
          {slots.map((t) => (
            <button key={t} type="button" className="slot" aria-pressed={value === t} onClick={() => onChange(t)}>{clock(t)}</button>
          ))}
        </div>
      ) : <p className="soft">No open times that day. You can still type one in.</p>}
      <label className="field short">Or type a time
        <input type="time" value={value} onChange={(e) => onChange(e.target.value)} />
      </label>
    </div>
  );
}
