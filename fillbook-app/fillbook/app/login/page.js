import { redirect } from 'next/navigation';
import { Nail } from '@/components/Nails';
import { password, signedIn } from '@/lib/auth';
import { storageReady } from '@/lib/store';
import LoginForm from './LoginForm';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Sign in' };

const rack = [
  ['Almond', '#b8112e', 'Glossy'], ['Coffin', '#1f3a5f', 'Cat eye'], ['Stiletto', '#e9a3b0', 'Chrome'],
  ['Square', '#f2efe9', 'French tip'], ['Oval', '#5b7f4b', 'Matte'], ['Almond', '#d8a441', 'Glitter'],
  ['Coffin', '#7a1f3d', 'Glossy'], ['Squoval', '#8fb7d3', 'Glossy'], ['Stiletto', '#2a0a12', 'Chrome'],
  ['Oval', '#e8613c', 'Glossy'], ['Almond', '#b9a7d6', 'Matte'], ['Square', '#c9184a', 'Glitter'],
];

export default async function Login() {
  if (await signedIn()) redirect('/');
  const missing = [
    !password() && ['STUDIO_PASSWORD', 'Add it under Settings, Environment Variables in your Vercel project.'],
    !storageReady() && ['A private Blob store', 'Create one under Storage in your Vercel project and connect it.'],
  ].filter(Boolean);
  return (
    <main className="login">
      <div className="rack" aria-hidden="true">
        {rack.map(([shape, hex, finish], i) => <Nail key={i} shape={shape} length="Extra long" shade={{ hex, finish }} />)}
      </div>
      <div className="login-body">
        <h1 className="wordmark big">Fillbook</h1>
        {missing.length ? (
          <>
            <p>Almost ready. Your Vercel project still needs:</p>
            <dl className="needs">{missing.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            <p className="soft">Then open Deployments and choose Redeploy.</p>
          </>
        ) : <LoginForm hint={!process.env.STUDIO_PASSWORD} />}
      </div>
    </main>
  );
}
