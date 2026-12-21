import Act from '@/components/Act';
import PublicShell from '@/components/PublicShell';
import { clock, duration, longDay, todayIn } from '@/lib/dates';
import { cancelBooking } from '@/lib/public-actions';
import { read } from '@/lib/store';

export const dynamic = 'force-dynamic';
export const metadata = { title: { absolute: 'Your appointment' } };

export default async function Booking({ params }) {
  const { token } = await params;
  const data = await read();
  const a = token.length > 15 && data.appts.find((x) => x.token === token && x.clientId);
  const again = a && data.clients.find((c) => c.id === a.clientId)?.token;
  const open = a && a.status === 'booked' && a.date >= todayIn(data.settings.timezone);
  return (
    <PublicShell settings={data.settings}>
      {!a ? <><h1>We can&apos;t find that appointment</h1><p>Contact the studio and they can check for you.</p></> : (
        <>
          <h1>{a.status === 'cancelled' ? 'This appointment is cancelled' : open ? 'Your appointment' : 'This appointment has passed'}</h1>
          <p className="when">{longDay(a.date)} at {clock(a.time)}</p>
          <p>{a.service}, {duration(a.minutes)}</p>
          <div className="row-actions">
            {open ? (
              <>
                <Act className="btn" run={cancelBooking.bind(null, token)} confirm="Cancel this appointment and choose another time?" to={`/book?c=${again}`}>Choose another time</Act>
                <Act className="btn quiet" run={cancelBooking.bind(null, token)} confirm="Cancel this appointment?">Cancel it</Act>
              </>
            ) : <a className="btn" href={`/book?c=${again}`}>Book again</a>}
          </div>
        </>
      )}
    </PublicShell>
  );
}
