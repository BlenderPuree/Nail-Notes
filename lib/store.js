// Everything lives in the project's own Vercel Blob store: one JSON file for
// the records and one file per photo. On your own computer the same files are
// kept in a .data folder instead, so no accounts are needed to try it.
import 'server-only';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { get, put, del, BlobPreconditionFailedError } from '@vercel/blob';
import { emptyData } from './model';

const FILE = 'fillbook/data.json';
const LOCAL = path.join(process.cwd(), '.data');

export const storageReady = () =>
  Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID) || !process.env.VERCEL;
const useBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

const local = (p) => path.join(LOCAL, p.replace(/^fillbook\//, ''));

function hydrate(raw) {
  const base = emptyData();
  return { ...base, ...raw, settings: { ...base.settings, ...raw.settings } };
}

async function load() {
  if (!storageReady()) throw new Error('No Blob store is connected to this project.');
  if (useBlob()) {
    const r = await get(FILE, { access: 'private', useCache: false });
    if (!r || r.statusCode !== 200) return { data: emptyData(), etag: null };
    return { data: hydrate(JSON.parse(await new Response(r.stream).text())), etag: r.blob.etag };
  }
  try {
    return { data: hydrate(JSON.parse(await fs.readFile(local(FILE), 'utf8'))), etag: 'local' };
  } catch (e) {
    if (e.code === 'ENOENT') return { data: emptyData(), etag: null };
    throw e;
  }
}

async function save(data, etag, file = FILE) {
  const body = JSON.stringify(data);
  if (useBlob()) {
    await put(file, body, {
      access: 'private',
      contentType: 'application/json',
      addRandomSuffix: false,
      cacheControlMaxAge: 60,
      // Only write if nobody else saved since we read. This is what stops two
      // people booking the same slot from wiping each other out.
      ...(etag ? { ifMatch: etag } : { allowOverwrite: file !== FILE }),
    });
    return;
  }
  await fs.mkdir(path.dirname(local(file)), { recursive: true });
  const tmp = local(file) + '.' + process.pid + '.tmp';
  await fs.writeFile(tmp, body);
  await fs.rename(tmp, local(file));
}

export async function read() {
  return (await load()).data;
}

export const SKIP = Symbol('nothing to save');

// Carries a message that is safe to show to the person using the app.
export class Notice extends Error {}

let queue = Promise.resolve();

// Read, change, save. `change` may run more than once, so it must only touch
// the data it is given. Return SKIP to leave the file alone.
export function mutate(change) {
  const run = queue.then(async () => {
    for (let attempt = 0; ; attempt++) {
      const { data, etag } = await load();
      const result = change(data);
      if (result === SKIP) return SKIP;
      try {
        await save(data, etag);
        return result;
      } catch (e) {
        const clash =
          e instanceof BlobPreconditionFailedError || (!etag && /already exists/i.test(e.message));
        if (!clash || attempt >= 6) throw e;
        await new Promise((r) => setTimeout(r, 80 * (attempt + 1) + Math.random() * 120));
      }
    }
  });
  queue = run.catch(() => {});
  return run;
}

// Seven rolling copies, one for each day of the week.
export async function backup() {
  const { data, etag } = await load();
  if (!etag) return;
  await save(data, null, `fillbook/backups/${new Date().getUTCDay()}.json`);
}

const TYPES = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
export const PHOTO_ID = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;
const photoPath = (id) => `fillbook/photos/${id}`;

export async function savePhoto(id, bytes) {
  if (!storageReady()) throw new Notice('Connect a Blob store in Vercel before adding photos.');
  if (useBlob()) {
    await put(photoPath(id), bytes, {
      access: 'private', contentType: TYPES[id.split('.')[1]], addRandomSuffix: false,
    });
    return;
  }
  await fs.mkdir(path.dirname(local(photoPath(id))), { recursive: true });
  await fs.writeFile(local(photoPath(id)), bytes);
}

export async function loadPhoto(id) {
  const type = TYPES[id.split('.')[1]];
  if (useBlob()) {
    const r = await get(photoPath(id), { access: 'private' });
    return r?.statusCode === 200 ? { body: r.stream, type } : null;
  }
  try {
    return { body: await fs.readFile(local(photoPath(id))), type };
  } catch {
    return null;
  }
}

export async function deletePhotos(ids) {
  const ok = ids.filter((id) => PHOTO_ID.test(id));
  if (!ok.length) return;
  try {
    if (useBlob()) await del(ok.map(photoPath));
    else await Promise.all(ok.map((id) => fs.rm(local(photoPath(id)), { force: true })));
  } catch (e) {
    console.error('Could not delete photos', e);
  }
}
