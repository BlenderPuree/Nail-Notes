'use client';
import { useRouter } from 'next/navigation';
import { addRefs, removeRef } from '@/lib/actions';
import { PhotoAdder, PhotoGrid } from './Photos';

export default function Refs({ refs, clientId = null, empty, label = 'Add reference photos' }) {
  const router = useRouter();
  return (
    <>
      {!refs.length && empty && <p className="soft">{empty}</p>}
      <PhotoGrid photos={refs} onRemove={async (id) => {
        if (window.confirm('Remove this photo?')) { await removeRef(id); router.refresh(); }
      }} />
      <PhotoAdder label={label} onAdd={async (ids) => { await addRefs(ids, clientId, ''); router.refresh(); }} />
    </>
  );
}
