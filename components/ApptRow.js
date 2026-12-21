import Link from 'next/link';
import { setApptStatus } from '@/lib/actions';
import { clock, duration } from '@/lib/dates';
import { visitsOf } from '@/lib/model';
import Act from './Act';
import Nails from './Nails';

export default function ApptRow({ data, appt, today }) {
  const c = data.clients.find((x) => x.id === appt.clientId);
  const last = c && visitsOf(data, c.id)[0];
  const open = appt.status === 'booked';
  const state = { done: 'Notes saved', noshow: 'No-show' }[appt.status];
  return (
    <li className={'appt' + (c ? '' : ' blocked')}>
      <div className="appt-time"><strong>{clock(appt.time)}</strong><span className="soft">{duration(appt.minutes)}</span></div>
      <div className="appt-who">
        {c ? <Link href={`/clients/${c.id}`} className="name">{c.name}</Link> : <span className="name">{appt.service}</span>}
        {c && <span>{appt.service}{appt.from === 'online' ? ', booked online' : ''}</span>}
        {c?.alerts && <span className="alert">{c.alerts}</span>}
        {appt.note && <span className="soft">{appt.note}</span>}
        <div className="row-actions">
          {state && <span className="soft">{state}</span>}
          {c && open && appt.date <= today && <Link className="btn small" href={`/clients/${c.id}/visit?appt=${appt.id}`}>Write notes</Link>}
          {open && <Link className="textbtn" href={`/calendar/new?id=${appt.id}`}>Edit</Link>}
          {c && open && appt.date <= today && <Act run={setApptStatus.bind(null, appt.id, 'noshow', false)}>No-show</Act>}
          {open && <Act run={setApptStatus.bind(null, appt.id, 'cancelled', true)}
            confirm={c ? `Cancel ${c.name}'s appointment?${c.email ? ' They will get an email.' : ''}` : 'Open this time up again?'}>
            {c ? 'Cancel' : 'Remove'}</Act>}
        </div>
      </div>
      {last && <Link href={`/clients/${c.id}`} className="appt-look" aria-label={`${c.name}'s last set`}><Nails look={last} hand size={26} /></Link>}
    </li>
  );
}
