import { studio } from '@/lib/auth';
import { plainDate } from '@/lib/dates';
import Refs from '@/components/Refs';
import LookWall from './LookWall';

export const metadata = { title: 'Looks' };

export default async function Looks() {
  const data = await studio();
  const names = Object.fromEntries(data.clients.map((c) => [c.id, c.name]));
  const looks = [...data.visits].sort((a, b) => b.date.localeCompare(a.date)).map((v) => ({
    id: v.id, clientId: v.clientId, who: names[v.clientId], when: plainDate(v.date), service: v.service,
    shape: v.shape, length: v.length, shades: v.shades, nails: v.nails, photo: v.photos[0] || null,
    find: [names[v.clientId], v.service, v.notes, v.products, ...v.shades.flatMap((s) => [s.name, s.finish])].join(' ').toLowerCase(),
  }));
  return (
    <>
      <header className="head"><h1>Looks</h1></header>
      <section className="ideas">
        <h2>Ideas</h2>
        <Refs refs={data.refs.filter((r) => !r.clientId)} label="Add idea photos" empty="Keep inspiration here that isn't tied to one client." />
      </section>
      <h2>Sets you&apos;ve done</h2>
      {looks.length ? <LookWall looks={looks} /> : <p className="soft">Every set you write notes for will be searchable here.</p>}
    </>
  );
}
