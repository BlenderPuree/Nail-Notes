import PublicShell from '@/components/PublicShell';
import { read } from '@/lib/store';
import LaterForm from './LaterForm';

export const dynamic = 'force-dynamic';
export const metadata = { title: { absolute: 'Not right now' } };

export default async function Later({ searchParams }) {
  const { c, stop } = await searchParams;
  const { settings } = await read();
  return (
    <PublicShell settings={settings}>
      <LaterForm token={typeof c === 'string' ? c : ''} stop={stop === '1'} />
    </PublicShell>
  );
}
