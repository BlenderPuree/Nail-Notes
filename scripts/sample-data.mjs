// Fills the app on your own computer with made-up clients so you can look around.
// Run it with: npm run sample. It never touches a live site.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { randomUUID, randomBytes } from 'node:crypto';

if (existsSync('.data/data.json') && !process.argv.includes('--replace')) {
  console.log('There is already data in the .data folder. Run "npm run sample -- --replace" to overwrite it.');
  process.exit(1);
}
const day = (n) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Denver', year: 'numeric', month: '2-digit', day: '2-digit' }).format(Date.now() + n * 864e5);
const tok = () => randomBytes(18).toString('base64url');
const clients = [], visits = [], appts = [];

function client(name, extra = {}) {
  const c = { id: randomUUID(), token: tok(), name, email: name.toLowerCase().replace(/\W+/g, '.') + '@example.com', phone: '(555) 010-' + (1100 + clients.length * 7), birthday: '', alerts: '', shape: '', length: '', notes: '', noEmail: false, createdOn: day(-90), followUp: null, ...extra };
  clients.push(c);
  return c;
}
function visit(c, ago, service, shape, length, shades, map, notes, extra = {}) {
  const s = shades.map(([name, hex, finish], i) => ({ id: 's' + i, name, hex, finish }));
  visits.push({ id: randomUUID(), createdAt: new Date(Date.now() - ago * 864e5).toISOString(), clientId: c.id, date: day(-ago), service, shape, length, shades: s, nails: [...map].map((x) => (x === '-' ? null : 's' + x)), products: '', notes, minutes: 75, price: 55, photos: [], ...extra });
  c.shape = shape; c.length = length;
}
const appt = (c, inDays, time, minutes, service, extra = {}) => appts.push({ id: randomUUID(), token: tok(), clientId: c?.id || null, date: day(inDays), time, minutes, service, note: '', status: 'booked', from: 'studio', createdOn: day(-7), ...extra });

const maya = client('Maya Okafor', { alerts: 'HEMA allergy. Use the HEMA-free base.', notes: 'Lifts at the cuticle on both index fingers.\nPrefers a hand file.' });
visit(maya, 21, 'Fill', 'Almond', 'Long', [['DND 754 Winter Berry', '#8c1232', 'Glossy'], ['Gold chrome powder', '#d8a441', 'Chrome']], '0100000010', 'Left index had lifting, so I took it all the way down and rebuilt it. Held up well last time with two thin coats of base.\nWants cat eye next.', { products: 'HEMA-free base, medium builder gel', minutes: 80 });
visit(maya, 42, 'Full set', 'Almond', 'Long', [['OPI Bubble Bath', '#f0cfc9', 'French tip'], ['Soft white', '#f7f4ef', 'French tip']], '1111111111', 'Moved from coffin to almond. Loves it.', { minutes: 130, price: 80 });
const jo = client('Jo Bennett', { notes: 'Works in a kitchen. Keep them short.' });
visit(jo, 14, 'Gel manicure', 'Squoval', 'Short', [['Cloud blue', '#8fb7d3', 'Glossy'], ['Navy', '#1f3a5f', 'Matte']], '0010000100', 'Two coats. No art on the thumbs.', { minutes: 55, price: 45 });
const priya = client('Priya Raman');
visit(priya, 28, 'Full set', 'Coffin', 'Extra long', [['Midnight magnet', '#1d2b53', 'Cat eye'], ['Silver flake', '#aab4c2', 'Glitter']], '0101001010', 'Magnet held diagonal for ten seconds. Flake only on the ring and index.', { minutes: 140, price: 95 });
priya.followUp = { date: day(0), status: 'waiting', setOn: day(-28) };
const tess = client('Tess Lindqvist', { email: '' });
visit(tess, 23, 'Fill', 'Oval', 'Medium', [['Sage', '#7f9a72', 'Matte']], '0000000000', 'Easy fill, no repairs.');
tess.followUp = { date: day(-2), status: 'waiting', setOn: day(-23) };
const cam = client('Camille Durand', { alerts: 'Thin right thumb. No e-file there.' });
visit(cam, 16, 'Fill', 'Stiletto', 'Long', [['Blood orange', '#e8613c', 'Glossy'], ['Hot pink', '#d6246e', 'Glossy']], '0101010101', 'Alternating. Topped with the no-wipe.', { minutes: 90 });

appt(maya, 0, '09:00', 75, 'Fill');
appt(jo, 0, '11:00', 60, 'Gel manicure', { from: 'online', note: 'Running from work, might be five minutes late.' });
appt(null, 0, '12:30', 45, 'Lunch');
appt(cam, 0, '14:00', 90, 'Fill');
appt(jo, 2, '10:30', 60, 'Pedicure');

mkdirSync('.data', { recursive: true });
writeFileSync('.data/data.json', JSON.stringify({ version: 1, settings: { studio: 'Juniper Nails', phone: '(555) 010-0142', address: '18 Mill Street, Suite 2' }, clients, visits, appts, refs: [] }));
console.log('Sample clients added. Run "npm run dev" and sign in with the password: polish');
