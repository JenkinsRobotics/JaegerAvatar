// A .vrm or .glb file into the avatar library as a pack of its own (backend/pack_import.py), and out again.
// The file goes up in pieces, because one request to the backend is at most 4 MB.
import { call } from '../../api.ts';

export type Imported = { packs: string[]; largest_bytes: number; chunk_bytes: number };
export type Loaded = { pack: string; look: string };
export const imported = () => call<Imported>('api/packs/imported');
export const removeModel = (pack: string) => call<object>('api/packs/import/remove', { pack });

const base64 = (piece: Blob) => new Promise<string>((done, fail) => {
  const reader = new FileReader();
  reader.onload = () => done(String(reader.result).split(',')[1] ?? '');
  reader.onerror = () => fail(reader.error ?? new Error('The file could not be read.'));
  reader.readAsDataURL(piece);
});

/** Refuse a file the backend would refuse, before any of it is sent. '' when it may go. */
export const refusal = (file: { name: string; size: number }, limits: Imported) =>
  !/\.(vrm|glb)$/i.test(file.name) ? 'Choose a .vrm or .glb file.'
    : file.size > limits.largest_bytes ? `A model is at most ${Math.floor(limits.largest_bytes / 1e6)} MB; this one is ${Math.ceil(file.size / 1e6)} MB.`
      : file.size < 20 ? 'That file is empty.' : '';

export async function importModel(file: File, limits: Imported, progress: (part: number) => void): Promise<Loaded> {
  const why = refusal(file, limits);
  if (why) throw new Error(why);
  const { upload } = await call<{ upload: string }>('api/packs/import', { file: file.name, size: file.size });
  for (let at = 0; at < file.size; at += limits.chunk_bytes) {
    const reply = await call<{ received: number } & Partial<Loaded>>('api/packs/import', { upload, data: await base64(file.slice(at, at + limits.chunk_bytes)) });
    progress(reply.received / file.size);
    if (reply.pack && reply.look) return { pack: reply.pack, look: reply.look };
  }
  throw new Error('The model did not finish arriving.');
}
