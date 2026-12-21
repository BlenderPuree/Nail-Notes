import { signedIn } from '@/lib/auth';
import { loadPhoto, PHOTO_ID } from '@/lib/store';

export async function GET(_req, { params }) {
  const { id } = await params;
  if (!(await signedIn())) return new Response('Sign in first', { status: 401 });
  const photo = PHOTO_ID.test(id) ? await loadPhoto(id) : null;
  if (!photo) return new Response('Not found', { status: 404 });
  return new Response(photo.body, {
    headers: { 'Content-Type': photo.type, 'Cache-Control': 'private, max-age=31536000, immutable' },
  });
}
