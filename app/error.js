'use client';
export default function ErrorPage({ reset }) {
  return (
    <main className="narrow">
      <h1>This page didn&apos;t load</h1>
      <p>Your records are still saved. If this keeps happening, check that the Blob store is connected to the project in Vercel.</p>
      <button className="btn" onClick={reset}>Try again</button>
    </main>
  );
}
