import '@fontsource/sansita/latin-700.css';
import '@fontsource-variable/albert-sans';
import './globals.css';

export const metadata = {
  title: { default: 'Fillbook', template: '%s | Fillbook' },
  description: 'Client notes, photos and bookings for nail techs.',
  appleWebApp: { capable: true, title: 'Fillbook' },
  robots: { index: false },
};
export const viewport = { themeColor: '#b8112e', width: 'device-width', initialScale: 1 };

export default function Root({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
