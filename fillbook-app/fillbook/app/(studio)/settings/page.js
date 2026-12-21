import Act from '@/components/Act';
import { sendTest, signOut } from '@/lib/actions';
import { studio } from '@/lib/auth';
import { mailReady, senderAddress, siteUrl } from '@/lib/mail';
import SettingsForm from './SettingsForm';

export const metadata = { title: 'Settings' };

export default async function Settings() {
  const { settings } = await studio();
  const base = await siteUrl();
  const zones = Intl.supportedValuesOf('timeZone');
  if (!zones.includes(settings.timezone)) zones.unshift(settings.timezone);
  return (
    <div className="narrow-page wide">
      <h1>Settings</h1>
      <section className="panel">
        <h2>Your booking page</h2>
        <p>Share this link anywhere, like your Instagram bio. Clients can see your open times and book.</p>
        <p><a href="/book" target="_blank">{base.replace(/^https?:\/\//, '')}/book</a></p>
      </section>
      <section className="panel" id="email">
        <h2>Email</h2>
        {mailReady() ? (
          <>
            <p>Emails are sent from {senderAddress()}. Reminders go out once a day, in the morning.</p>
            <Act run={sendTest} className="btn quiet" done="Sent. Check your inbox.">Send me a test reminder</Act>
          </>
        ) : (
          <ol className="steps">
            <li>Turn on 2-Step Verification for the Gmail account you want to send from.</li>
            <li>Go to <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noreferrer">myaccount.google.com/apppasswords</a> and create an app password. Google shows you 16 letters.</li>
            <li>In Vercel, open your project, then Settings, then Environment Variables. Add <code>GMAIL_USER</code> with your address and <code>GMAIL_APP_PASSWORD</code> with the 16 letters.</li>
            <li>Open Deployments and choose Redeploy.</li>
          </ol>
        )}
      </section>
      <SettingsForm settings={settings} zones={zones} />
      <section className="panel">
        <h2>Your records</h2>
        <p>Download every client, visit and appointment as one file. Photos stay in your Vercel storage.</p>
        <div className="row-actions">
          <a className="btn quiet" href="/api/export" download>Download records</a>
          <form action={signOut}><button className="btn quiet">Sign out</button></form>
        </div>
      </section>
    </div>
  );
}
