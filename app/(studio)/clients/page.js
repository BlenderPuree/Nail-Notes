import Link from 'next/link';
import { studio } from '@/lib/auth';
import { todayIn } from '@/lib/dates';
import { nextAppt, visitsOf } from '@/lib/model';
import ClientList from './ClientList';

export const metadata = { title: 'Clients' };

export default async function Clients() {
  const data = await studio();
  const rows = data.clients.map((c) => {
    const v = visitsOf(data, c.id);
    const n = nextAppt(data, c.id);
    return {
      id: c.id, name: c.name, email: c.email, phone: c.phone, alerts: c.alerts, visits: v.length,
      last: v[0] ? { date: v[0].date, service: v[0].service, shape: v[0].shape, length: v[0].length, shades: v[0].shades, nails: v[0].nails } : null,
      next: n ? n.date : null,
      find: [c.name, c.email, c.phone, c.alerts, ...v.slice(0, 3).flatMap((x) => x.shades.map((s) => s.name))].join(' ').toLowerCase(),
    };
  });
  return (
    <>
      <header className="head">
        <h1>Clients</h1>
        <Link className="btn" href="/clients/new">Add client</Link>
      </header>
      {rows.length ? <ClientList rows={rows} today={todayIn(data.settings.timezone)} /> : (
        <div className="empty"><p>No clients yet. Add one, then write notes after each visit.</p></div>
      )}
    </>
  );
}
