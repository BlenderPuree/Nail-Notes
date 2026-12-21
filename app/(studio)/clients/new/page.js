import ClientForm from '@/components/ClientForm';
import { studio } from '@/lib/auth';

export default async function NewClient() {
  await studio();
  return <div className="narrow-page"><h1>Add client</h1><ClientForm /></div>;
}
