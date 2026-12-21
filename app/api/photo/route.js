import { randomUUID } from 'node:crypto';
import { signedIn } from '@/lib/auth';
import { savePhoto } from '@/lib/store';

const MAX = 4 * 1024 * 1024;

function kind(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.subarray(0, 4).toString('latin1') === '\x89PNG') return 'png';
  if (b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp';
}

export async function POST(req) {
  if (!(await signedIn())) return Response.json({ error: 'Sign in again.' }, { status: 401 });
  if (Number(req.headers.get('content-length')) > MAX)
    return Response.json({ error: 'That photo is too large.' }, { status: 413 });
  const bytes = Buffer.from(await req.arrayBuffer());
  const ext = kind(bytes);
  if (!ext) return Response.json({ error: "That file isn't a photo we can use." }, { status: 415 });
  if (bytes.length > MAX) return Response.json({ error: 'That photo is too large.' }, { status: 413 });
  const id = `${randomUUID()}.${ext}`;
  try {
    await savePhoto(id, bytes);
  } catch (e) {
    console.error(e);
    return Response.json({ error: "The photo didn't upload. Check your storage in Vercel." }, { status: 500 });
  }
  return Response.json({ id });
}
