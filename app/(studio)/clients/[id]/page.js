import Link from 'next/link';
import { notFound } from 'next/navigation';
import Act from '@/components/Act';
import Nails from '@/components/Nails';
import { PhotoGrid } from '@/components/Photos';
import Refs from '@/components/Refs';
import { deleteVisit, setFollowUp } from '@/lib/actions';
import { studio } from '@/lib/auth';
import { ago, clock, duration, longDay, plainDate, todayIn } from '@/lib/dates';
import { isRebooked, nextAppt, visitsOf } from '@/lib/model';

export async function generateMetadata({ params }) {
  const { id } = await params;
  return { title: (await studio()).clients.find((c) => c.id === id)?.name || 'Client' };
}

export default async function Client({ params }) {
  const { id } = await params;
  const data = await studio();
  const c = data.clients.find((x) => x.id === id);
  if (!c) notFound();
  const today = todayIn(data.settings.timezone);
  const visits = visitsOf(data, id);
  const next = nextAppt(data, id);
  const f = c.followUp && !isRebooked(data, c) ? c.followUp : null;
  const facts = [
    ['Email', c.email && <a href={`mailto:${c.email}`}>{c.email}</a>],
    ['Phone', c.phone && <a href={`tel:${c.phone.replace(/[^\d+]/g, '')}`}>{c.phone}</a>],
    ['Birthday', c.birthday],
    ['Usual set', [c.length, c.shape?.toLowerCase()].filter(Boolean).join(' ')],
    ['Good to know', c.notes],
  ].filter((x) => x[1]);
  return (
    <>
      <header className="head">
        <h1>{c.name}</h1>
        <div className="head-actions">
          <Link className="btn quiet" href={`/clients/${id}/edit`}>Edit details</Link>
          <Link className="btn quiet" href={`/calendar/new?client=${id}`}>Book</Link>
          <Link className="btn" href={`/clients/${id}/visit`}>Write notes</Link>
        </div>
      </header>
      {c.alerts && <p className="alert-bar">{c.alerts}</p>}
      <div className="client">
        <aside>
          <div className="next">
            {next ? <><strong>Next visit</strong> <Link href={`/calendar/new?id=${next.id}`}>{longDay(next.date)} at {clock(next.time)}</Link> <span className="soft">{next.service}</span></> : (
              <>
                <strong>Nothing booked</strong>{' '}
                {f && <span className="soft">{f.status === 'sent' ? `Reminder email sent ${ago(f.sentOn, today)}.`
                  : c.noEmail ? 'Asked not to get reminder emails.' : !c.email ? `Due back ${longDay(f.date)}. Add an email to send a reminder.`
                  : `Reminder email goes out ${longDay(f.date)}.`}</span>}
                {f && f.status !== 'sent' && <Act run={setFollowUp.bind(null, id, null)}>Turn off this reminder</Act>}
              </>
            )}
          </div>
          <dl className="facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <section>
            <h2>Reference photos</h2>
            <Refs clientId={id} refs={data.refs.filter((r) => r.clientId === id)} empty="Save the looks they show you so you have them next time." />
          </section>
        </aside>
        <section className="history" aria-label="Visits">
          {visits.length ? visits.map((v) => (
            <article key={v.id} className="visit">
              <div className="visit-top">
                <div>
                  <h2>{v.service || 'Visit'}</h2>
                  <p className="soft">{plainDate(v.date)}, {ago(v.date, today)}</p>
                </div>
                <p className="soft">{[v.minutes && duration(v.minutes), v.price != null && `$${v.price}`].filter(Boolean).join(', ')}</p>
              </div>
              <Nails look={v} size={38} />
              <p className="spec">{v.length} {v.shape.toLowerCase()}</p>
              {v.shades.length > 0 && <ul className="shades">{v.shades.map((s) => (
                <li key={s.id}><span className="dot" style={{ background: s.hex }} /><span>{s.name || 'Unnamed shade'}</span><span className="soft">{s.finish}</span></li>
              ))}</ul>}
              {v.products && <p><strong>Products</strong> {v.products}</p>}
              {v.notes && <p className="notes">{v.notes}</p>}
              <PhotoGrid photos={v.photos.map((p) => ({ id: p, note: `${c.name}, ${plainDate(v.date)}` }))} />
              <div className="row-actions">
                <Link className="textbtn" href={`/clients/${id}/visit?edit=${v.id}`}>Edit</Link>
                <Link className="textbtn" href={`/clients/${id}/visit?copy=${v.id}`}>Do this set again</Link>
                <Act run={deleteVisit.bind(null, v.id)} confirm="Delete this visit and its photos? This can't be undone.">Delete</Act>
              </div>
            </article>
          )) : <div className="empty"><p>No visits yet. After the first one, write down the shape, shades and products here.</p><Link className="btn" href={`/clients/${id}/visit`}>Write notes</Link></div>}
        </section>
      </div>
    </>
  );
}
