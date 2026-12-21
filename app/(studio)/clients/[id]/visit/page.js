import { notFound } from 'next/navigation';
import { studio } from '@/lib/auth';
import { todayIn } from '@/lib/dates';
import { recentShades } from '@/lib/model';
import VisitForm from './VisitForm';

export default async function Visit({ params, searchParams }) {
  const { id } = await params;
  const q = await searchParams;
  const data = await studio();
  const c = data.clients.find((x) => x.id === id);
  if (!c) notFound();
  const find = (v) => data.visits.find((x) => x.id === v && x.clientId === id);
  const edit = q.edit ? find(q.edit) : null;
  if (q.edit && !edit) notFound();
  const copy = q.copy ? find(q.copy) : null;
  const appt = data.appts.find((a) => a.id === q.appt && a.clientId === id);
  return (
    <div className="narrow-page">
      <h1>{edit ? 'Edit notes' : `Notes for ${c.name}`}</h1>
      {c.alerts && <p className="alert-bar">{c.alerts}</p>}
      <VisitForm key={q.edit || q.copy || q.appt || 'new'} client={{ id, name: c.name, email: c.email, shape: c.shape, length: c.length, noEmail: c.noEmail }}
        services={data.settings.services} recent={recentShades(data)} today={todayIn(data.settings.timezone)}
        edit={edit} copy={copy} appt={appt} />
    </div>
  );
}
