// The engine's mouth command (avatar-control/v1 `mouth`, jaeger_animation/avatar/control.py): every field, each 0..1.
// Without vowel weights the renderer opens the mouth from jaw, wide, round and teeth alone.
export type Mouth = { jaw: number; wide: number; round: number; teeth: number; shut: number; tuck: number; vowels: Record<string, number>; viseme: 'open' };

export const clamp = (x: number, low = 0, high = 1) => Math.max(low, Math.min(high, x));
const step = (x: number) => Math.round(clamp(x) * 20) / 20;      // twentieths: a tremble is not a new pose to send

export const mouthPose = (jaw: number, wide: number, round: number, teeth = 0): Mouth =>
  ({ jaw: step(jaw), wide: step(wide), round: step(round), teeth: step(teeth), shut: 0, tuck: 0, vowels: {}, viseme: 'open' });
