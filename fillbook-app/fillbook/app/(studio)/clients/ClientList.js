'use client';
import Link from 'next/link';
import { useState } from 'react';
import Nails from '@/components/Nails';
import { ago, shortDay } from '@/lib/dates';

const sorts = {
  name: ['Name', (a, b) => a.name.localeCompare(b.name)],
  recent: ['Last visit', (a, b) => (b.last?.date || '').localeCompare(a.last?.date || '')],
  next: ['Next visit', (a, b) => (a.next || '9').localeCompare(b.next || '9')],
};

export default function ClientList({ rows, today }) {
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('name');
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const list = rows.filter((r) => words.every((w) => r.find.includes(w))).sort(sorts[sort][1]);
  return (
    <>
      <div className="filters">
        <label className="field grow">Find a client<input type="search" placeholder="Name, phone, or a shade they wore" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <label className="field">Sort by
          <select value={sort} onChange={(e) => setSort(e.target.value)}>{Object.entries(sorts).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select>
        </label>
      </div>
      {list.length ? (
        <ul className="clients">
          {list.map((c) => (
            <li key={c.id}>
              <Link href={`/clients/${c.id}`}>
                <span className="client-look">{c.last && <Nails look={c.last} hand size={24} />}</span>
                <span className="client-main">
                  <span className="name">{c.name}</span>
                  {c.alerts && <span className="alert">{c.alerts}</span>}
                </span>
                <span className="client-when">
                  <span>{c.last ? `${c.last.service}, ${ago(c.last.date, today)}` : 'No visits yet'}</span>
                  <span className="soft">{c.next ? `Next ${shortDay(c.next)}` : 'Nothing booked'}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className="empty">No clients match “{q}”.</p>}
    </>
  );
}
