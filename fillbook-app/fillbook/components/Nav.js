'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const items = [['/', 'Today'], ['/calendar', 'Calendar'], ['/clients', 'Clients'], ['/looks', 'Looks'], ['/settings', 'Settings']];

export default function Nav() {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Main">
      <Link href="/" className="wordmark">Fillbook</Link>
      <ul>
        {items.map(([href, label]) => (
          <li key={href}>
            <Link href={href} aria-current={(href === '/' ? path === '/' : path.startsWith(href)) ? 'page' : undefined}>{label}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
