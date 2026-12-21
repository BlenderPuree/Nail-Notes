import { notFound } from 'next/navigation';
import { studio } from '@/lib/auth';
import { isDate, todayIn } from '@/lib/dates';
import { mailReady } from '@/lib/mail';
import ApptForm from './ApptForm';

export default async function NewAppt({ searchParams }) {
  const q = await searchParams;
  const data = await studio();
  const appt = q.id ? data.appts.find((a) => a.id === q.id) : null;
  if (q.id && !appt) notFound();
  const clients = data.clients.map(({ id, name, email }) => ({ id, name, email })).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className="narrow-page">
      <h1>{appt ? 'Edit appointment' : 'Add appointment'}</h1>
      <ApptForm clients={clients} services={data.settings.services} appt={appt} mail={mailReady()}
        clientId={q.client || appt?.clientId || ''} date={isDate(q.date) ? q.date : appt?.date || todayIn(data.settings.timezone)} />
    </div>
  );
}
