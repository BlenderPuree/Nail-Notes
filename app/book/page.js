import PublicShell from '@/components/PublicShell';
import { firstName, visitsOf } from '@/lib/model';
import { read } from '@/lib/store';
import BookForm from './BookForm';

export const dynamic = 'force-dynamic';
export const metadata = { title: { absolute: 'Book an appointment' } };

export default async function Book({ searchParams }) {
  const { c } = await searchParams;
  const data = await read();
  const s = data.settings;
  const client = typeof c === 'string' && c.length > 15 ? data.clients.find((x) => x.token === c) : null;
  const last = client && visitsOf(data, client.id)[0];
  return (
    <PublicShell settings={s}>
      {s.onlineBooking ? (
        <>
          <h1>{client ? `Hi ${firstName(client.name)}, pick a time` : 'Book an appointment'}</h1>
          <BookForm services={s.services} token={client ? c : null} usual={s.services.find((x) => x.name === last?.service)?.id} />
        </>
      ) : (<><h1>Online booking is closed</h1><p>Contact the studio to make an appointment.</p></>)}
    </PublicShell>
  );
}
