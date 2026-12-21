import Link from 'next/link';
export default function NotFound() {
  return (
    <main className="narrow">
      <h1>Nothing here</h1>
      <p>This page was moved or deleted.</p>
      <Link className="btn" href="/">Go to Today</Link>
    </main>
  );
}
