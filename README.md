# Fillbook

Client notes, photos, bookings and rebooking reminders for a nail tech. One copy of the app is one tech's studio.

It runs on Vercel only. Records and photos are kept in Vercel's own storage, and emails go out through your own Gmail. There is no database to set up and no other service to join.

## Put it online

**1. Put the files on GitHub.** Make a new private repository, choose "uploading an existing file", drag in everything inside this folder, and commit.

**2. Bring it into Vercel.** Choose Add New, then Project, and pick the repository. Before you deploy, open Environment Variables and add:

| Name | Value |
| --- | --- |
| `STUDIO_PASSWORD` | A long password you make up. You use it to sign in. |
| `GMAIL_USER` | The Gmail address your emails should come from. |
| `GMAIL_APP_PASSWORD` | The 16 letters from step 3. |

You can leave the two Gmail ones out and add them later. Everything except email works without them.

**3. Get a Gmail app password.** Turn on 2-Step Verification for the Google account, then go to https://myaccount.google.com/apppasswords and create one. This is not your normal Gmail password. Google cancels app passwords when you change your main password, so you would need a new one then.

**4. Add storage.** In your Vercel project, open Storage, create a Blob store, set its access to **Private**, and connect it to the project. It has to be Private or saving will fail.

**5. Redeploy.** Open Deployments and choose Redeploy, so the app picks up the storage and passwords.

Then open your site, sign in, and go to Settings to set your hours, services, prices and time zone. "Send me a test reminder" checks that email works.

On a phone, use "Add to Home Screen" in the browser menu to open it like an app.

## How the reminder works

1. After a visit you write the notes and pick 2, 3 or 4 weeks, another day, or no reminder.
2. If the client has booked by that day, nothing is sent.
3. If not, they get an email that day asking if they want an appointment. "Yes, pick a time" opens your booking page with their details already known. "Not right now" lets them ask to be reminded later, or stop the emails.
4. They stay on your Today page under "Due back, not booked" until they book or you dismiss them.

Emails go out once a day. The time is in `vercel.json`: `0 15 * * *` means 15:00 UTC, which is 8 am in Denver in winter and 9 am in summer. Vercel's free plan may run it any time in that hour. Change the 15 to move it.

## Vercel's free plan

Vercel's free Hobby plan is meant for personal, non-commercial use. Check https://vercel.com/docs/plans/hobby before you run a paying business on it.

The free plan also has monthly storage limits. Photos are shrunk before upload to make them last. Your usage is on the Usage page in Vercel.

## Try it on your computer

You need Node.js 20.9 or newer.

```
npm install
npm run sample
npm run dev
```

Open http://localhost:3000 and sign in with `polish`. `npm run sample` adds made-up clients. Everything stays in a `.data` folder on your computer.

## Good to know

- Seven rolling backups are kept in the Blob store under `fillbook/backups`, one for each day of the week. To restore one, download it and upload it as `fillbook/data.json`.
- Changing `STUDIO_PASSWORD` signs out every device.
- Client photos can only be opened by someone signed in to the studio.
- Optional settings: `SITE_URL` if email links should use a different address, `CRON_SECRET` to lock the daily email job, and `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` to use a mailbox other than Gmail.
