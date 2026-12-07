// Commands to the avatar at a rate a face needs and a server can take: the newest value of each kind, one request
// at a time, nothing sent twice running.
import type { Mouth } from './mouth.ts';

export type Tell = (op: string, value?: unknown) => Promise<{ ok: boolean; error?: string }>;
export const EVERY_MS = 70;      // about 14 a second: the engine's rig eases between poses itself

export function sender(tell: Tell, refused: (why: string) => void, everyMs = EVERY_MS) {
  const next = new Map<string, unknown>(), last = new Map<string, string>();
  let busy = false;
  const put = (op: string, value: unknown) => {
    const key = JSON.stringify(value);
    if (last.get(op) === key) return;
    last.set(op, key); next.set(op, value);
  };
  const flush = async () => {
    if (busy || !next.size) return;
    busy = true;
    for (const [op, value] of [...next]) {
      next.delete(op);
      const answer = await tell(op, value);
      if (!answer.ok) refused(answer.error ?? 'The avatar refused that.');
    }
    busy = false;
  };
  const timer = setInterval(() => void flush(), everyMs);
  return {
    put, flush,
    /** A pose while the mouth is open; null once as it shuts, which hands her mouth back to her own voice. */
    mouth(pose: Mouth | null) {
      if (pose) { last.delete('speaking'); put('mouth', pose); }
      else if (last.has('mouth')) { next.delete('mouth'); last.delete('mouth'); put('speaking', false); }
    },
    close() { clearInterval(timer); next.clear(); },
  };
}
