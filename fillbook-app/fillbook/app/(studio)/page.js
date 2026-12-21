import Link from 'next/link';
import Act from '@/components/Act';
import ApptRow from '@/components/ApptRow';
import { emailNow, setFollowUp } from '@/lib/actions';
import { studio } from '@/lib/auth';
import { addDays, ago, longDay, shortDay, todayIn } from '@/lib/dates';
import { mailReady } from '@/lib/mail';
import { byWhen, dueBack } from '@/lib/model';

export default async function Today() {
  const data = await studio();
  const today = todayIn(data.settings.timezone);
  const list = data.appts.filter((a) => a.date === today && a.status !== 'cancelled').sort(byWhen);
  const late = data.appts.filter((a) => a.date < today && a.date >= addDays(today, -7) && a.status === 'booked' && a.clientId).sort(byWhen);
  const due = dueBack(data);
  const next = data.appts.filter((a) => a.date > today && a.status === 'booked' && a.clientId).sort(byWhen)[0];
  return (
    <>
      <header className="head">
        <h1>{longDay(today)}</h1>
        <Link className="btn" href="/calendar/new">Add appointment</Link>
      </header>
      {!mailReady() && (
        <p className="notice">Reminder emails are off until you connect Gmail. <Link href="/settings#email">Set up email</Link></p>
      )}
      <div className="today">
        <section aria-label="Today's appointments">
          {list.length ? <ul className="appts">{list.map((a) => <ApptRow key={a.id} data={data} appt={a} today={today} />)}</ul> : (
            <div className="empty">
              <p>No appointments today.{next && ` Your next one is ${shortDay(next.date)}.`}</p>
              {!data.clients.length && <Link className="btn quiet" href="/clients/new">Add your first client</Link>}
            </div>
          )}
          {late.length > 0 && (
            <>
              <h2>Still needs notes</h2>
              <ul className="plain">{late.map((a) => {
                const c = data.clients.find((x) => x.id === a.clientId);
                return c && <li key={a.id}><Link href={`/clients/${c.id}/visit?appt=${a.id}`}>{c.name}</Link><span className="soft">{a.service}, {shortDay(a.date)}</span></li>;
              })}</ul>
            </>
          )}
        </section>
        <section className="due">
          <h2>Due back, not booked</h2>
          {due.length ? <ul>{due.map((c) => {
            const f = c.followUp;
            const status = c.noEmail ? 'Asked not to get emails' : !c.email ? 'No email saved'
              : f.status === 'sent' ? `Emailed ${ago(f.sentOn, today)}`
              : f.status === 'failed' ? "Email didn't send. Trying again tomorrow."
              : mailReady() ? 'Email goes out today' : 'Email is off';
            return (
              <li key={c.id}>
                <Link className="name" href={`/clients/${c.id}`}>{c.name}</Link>
                <span className="soft">Due {shortDay(f.date)}. {status}</span>
                <div className="row-actions">
                  <Link className="textbtn" href={`/calendar/new?client=${c.id}`}>Book</Link>
                  {c.phone && <a className="textbtn" href={`sms:${c.phone.replace(/[^\d+]/g, '')}`}>Text</a>}
                  {c.email && !c.noEmail && mailReady() && <Act run={emailNow.bind(null, c.id)}>{f.status === 'sent' ? 'Email again' : 'Email now'}</Act>}
                  <Act run={setFollowUp.bind(null, c.id, null)}>Dismiss</Act>
                </div>
              </li>
            );
          })}</ul> : <p className="soft">Everyone who&apos;s due has a booking. Clients show up here on the day you set after their visit.</p>}
        </section>
      </div>
    </>
  );
}
