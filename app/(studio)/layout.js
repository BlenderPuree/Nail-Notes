import Nav from '@/components/Nav';
import { requireOwner } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function StudioLayout({ children }) {
  await requireOwner();
  return <div className="shell"><Nav /><main className="main">{children}</main></div>;
}
