// One named move, made only when the pack on stage offers it (the same offers and call the avatar's own buttons use).
import { call } from '../../api.ts';
import type { Offers } from './reelScene.ts';

export const offers = () => call<{ offers: Offers }>('/api/avatar/tools').then(r => r.offers, () => ({}) as Offers);

/** True when she was told to; false when this pack has no such move. */
export async function gesture(name: string, known?: Offers): Promise<boolean> {
  const has = known ?? await offers();
  const op = has.actions?.includes(name) ? 'action' : has.reactions?.includes(name) ? 'reaction' : has.emotions?.includes(name) ? 'emotion' : '';
  if (op) await call('/api/avatar/act', { op, value: name }).catch(() => undefined);
  return !!op;
}
