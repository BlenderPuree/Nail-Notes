'use client';
import { useRef, useState } from 'react';
import { discardPhoto } from '@/lib/actions';

const src = (id) => `/api/photo/${id}`;

// Phone photos are several megabytes. Shrinking them here keeps uploads quick
// and makes the free storage go much further.
async function shrink(file) {
  let img;
  try {
    img = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error(`${file.name} can't be opened in this browser. Save it as a JPEG and try again.`);
  }
  const k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return new Promise((r) => c.toBlob(r, 'image/jpeg', 0.82));
}

export function PhotoAdder({ onAdd, onBusy, label = 'Add photos' }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState('');
  async function take(files) {
    setError('');
    const list = [...files];
    setBusy(list.length);
    onBusy?.(true);
    const done = [];
    for (const f of list) {
      try {
        const r = await fetch('/api/photo', { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: await shrink(f) });
        const j = await r.json();
        if (!r.ok) throw new Error(j.error);
        done.push(j.id);
      } catch (e) {
        setError(e.message || "The photo didn't upload. Try again.");
      }
      setBusy((n) => n - 1);
    }
    onBusy?.(false);
    if (done.length) await onAdd(done);
    if (input.current) input.current.value = '';
  }
  return (
    <div className="adder">
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => take(e.target.files)} />
      <button type="button" className="btn quiet" disabled={busy > 0} onClick={() => input.current.click()}>
        {busy > 0 ? `Uploading ${busy}…` : label}
      </button>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}

export function PhotoGrid({ photos, onRemove, removeLabel = 'Remove' }) {
  const box = useRef(null);
  const [at, setAt] = useState(0);
  if (!photos.length) return null;
  const p = photos[Math.min(at, photos.length - 1)];
  const go = (n) => setAt((i) => (i + n + photos.length) % photos.length);
  return (
    <>
      <ul className="photos">
        {photos.map((x, i) => (
          <li key={x.id}>
            <button type="button" className="thumb" onClick={() => { setAt(i); box.current.showModal(); }}
              aria-label={`Open photo ${i + 1}${x.note ? ': ' + x.note : ''}`}>
              <img src={src(x.id)} alt="" loading="lazy" />
            </button>
            {onRemove && (
              <button type="button" className="textbtn" onClick={() => onRemove(x.id)}>{removeLabel}</button>
            )}
          </li>
        ))}
      </ul>
      <dialog ref={box} className="viewer" aria-label="Photo"
        onClick={(e) => e.target === box.current && box.current.close()}
        onKeyDown={(e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); }}>
        <img src={src(p.id)} alt={p.note || 'Nail photo'} loading="lazy" />
        <div className="viewer-bar">
          <span>{p.note}</span>
          {photos.length > 1 && <><button type="button" onClick={() => go(-1)}>Previous</button><button type="button" onClick={() => go(1)}>Next</button></>}
          <button type="button" onClick={() => box.current.close()}>Close</button>
        </div>
      </dialog>
    </>
  );
}

export function PhotoField({ value, onChange, onBusy, saved = [] }) {
  return (
    <div>
      <PhotoGrid photos={value.map((id) => ({ id }))} onRemove={(id) => {
        onChange((v) => v.filter((x) => x !== id));
        if (!saved.includes(id)) discardPhoto(id);
      }} />
      <PhotoAdder onBusy={onBusy} onAdd={(ids) => onChange((v) => [...v, ...ids])} />
    </div>
  );
}
