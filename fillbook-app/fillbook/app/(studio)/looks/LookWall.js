'use client';
import Link from 'next/link';
import { useState } from 'react';
import Nails from '@/components/Nails';
import { FINISHES, SHAPES } from '@/lib/model';

export default function LookWall({ looks }) {
  const [q, setQ] = useState('');
  const [shape, setShape] = useState('');
  const [finish, setFinish] = useState('');
  const [max, setMax] = useState(40);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const list = looks.filter((l) => (!shape || l.shape === shape) && (!finish || l.shades.some((s) => s.finish === finish)) && words.every((w) => l.find.includes(w)));
  return (
    <>
      <div className="filters">
        <label className="field grow">Search<input type="search" value={q} placeholder="Shade, product or client" onChange={(e) => setQ(e.target.value)} /></label>
        <label className="field">Shape<select value={shape} onChange={(e) => setShape(e.target.value)}><option value="">Any</option>{SHAPES.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label className="field">Finish<select value={finish} onChange={(e) => setFinish(e.target.value)}><option value="">Any</option>{FINISHES.map((s) => <option key={s}>{s}</option>)}</select></label>
      </div>
      {list.length ? <ul className="wall">{list.slice(0, max).map((l) => (
        <li key={l.id}>
          <Link href={`/clients/${l.clientId}`}>
            {l.photo ? <img src={`/api/photo/${l.photo}`} alt="" loading="lazy" /> : <div className="wall-nails"><Nails look={l} hand size={34} /></div>}
            <span className="name">{l.shades.map((s) => s.name).filter(Boolean).join(', ') || l.service}</span>
            <span className="soft">{l.length} {l.shape.toLowerCase()} for {l.who}, {l.when}</span>
          </Link>
        </li>
      ))}</ul> : <p className="empty">No sets match that.</p>}
      {list.length > max && <button className="btn quiet" onClick={() => setMax((m) => m + 40)}>Show more</button>}
    </>
  );
}
