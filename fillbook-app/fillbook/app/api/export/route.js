import { signedIn } from '@/lib/auth';
import { todayIn } from '@/lib/dates';
import { read } from '@/lib/store';

export async function GET() {
  if (!(await signedIn())) return new Response('Sign in first', { status: 401 });
  const data = await read();
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="fillbook-${todayIn(data.settings.timezone)}.json"`,
      'Cache-Control': 'no-store',
    },
  });
}
