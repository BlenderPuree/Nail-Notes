import { notFound } from 'next/navigation';
import Act from '@/components/Act';
import ClientForm from '@/components/ClientForm';
import { deleteClient } from '@/lib/actions';
import { studio } from '@/lib/auth';

export default async function EditClient({ params }) {
  const { id } = await params;
  const c = (await studio()).clients.find((x) => x.id === id);
  if (!c) notFound();
  return (
    <div className="narrow-page">
      <h1>Edit {c.name}</h1>
      <ClientForm client={c} />
      <div className="danger">
        <Act run={deleteClient.bind(null, id)} to="/clients" className="btn quiet"
          confirm={`Delete ${c.name}, with every visit, photo and appointment? This can't be undone.`}>Delete client</Act>
      </div>
    </div>
  );
}
