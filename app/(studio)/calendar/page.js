import Link from 'next/link';
import ApptRow from '@/components/ApptRow';
import { studio } from '@/lib/auth';
import { addDays, clock, dayName, isDate, monthDay, todayIn, weekday } from '@/lib/dates';
import { byWhen, isDayOff, openSlots } from '@/lib/model';

export const metadata = { title: 'Calendar' };

export default async function Calendar({ searchParams }) {
  const q = await searchParams;
  const data = await studio();
  const today = todayIn(data.settings.timezone);
  const at = isDate(q.week) ? q.week : today;
  const start = addDays(at, -weekday(at));
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  return (
    <>
      <header className="head">
        <h1>{monthDay(days[0])} to {monthDay(days[6])}</h1>
        <div className="head-actions">
          <Link className="btn quiet" href={`/calendar?week=${addDays(start, -7)}`}>Previous</Link>
          {!days.includes(today) && <Link className="btn quiet" href="/calendar">This week</Link>}
          <Link className="btn quiet" href={`/calendar?week=${addDays(start, 7)}`}>Next</Link>
          <Link className="btn" href="/calendar/new">Add appointment</Link>
        </div>
      </header>
      <div className="week">
        {days.map((d) => {
          const list = data.appts.filter((a) => a.date === d && a.status !== 'cancelled').sort(byWhen);
          const h = data.settings.hours[weekday(d)];
          const closed = !h.on || isDayOff(data.settings, d);
          const free = openSlots(data, d, 60).length;
          return (
            <section key={d} className={'day' + (d === today ? ' is-today' : '') + (d < today ? ' is-past' : '')}>
              <div className="day-label">
                <h2>{dayName(d)}</h2>
                <span>{d === today ? 'Today' : monthDay(d)}</span>
                <span className="soft">{closed ? 'Closed' : `${clock(h.open)} to ${clock(h.close)}`}</span>
              </div>
              <div className="day-body">
                {list.length > 0 && <ul className="appts">{list.map((a) => <ApptRow key={a.id} data={data} appt={a} today={today} />)}</ul>}
                {d >= today && (closed ? !list.length && <p className="soft">Day off</p> : (
                  <Link className="textbtn" href={`/calendar/new?date=${d}`}>{free ? `Add to ${dayName(d)}` : 'Full. Add anyway'}</Link>
                ))}
                {d < today && !list.length && <p className="soft">Nothing booked</p>}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
