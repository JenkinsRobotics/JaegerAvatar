// A reel beat's markup ("[joy] [wave] Hi, I'm Nori!") as a scene the Agent performs (core/scene.py: emotion, action,
// say, wait), for the pack on stage: a bracket it does not offer is left out, because the Agent refuses a whole scene
// over one move the body cannot make.
// ponytail: a feeling is kept only under the pack's own name for it; the Agent's nearest-feeling table (body/tools.py
// `meant`) is not asked. A backend route around `fitted` if a pack is seen to lose too many feelings.
import { FACE_REEL, SHOWTIME, type Reel } from './reelScript.ts';

export type Offers = Partial<Record<'emotions' | 'reactions' | 'actions', string[]>>;

const kind = (name: string, offers: Offers) =>
  offers.emotions?.includes(name) ? 'emotion' : offers.actions?.includes(name) || offers.reactions?.includes(name) ? 'action' : '';

/** The scene's steps, one per line; '' when the pack can do nothing of the beat. [sing] lines are spoken. */
export function scene(markup: string, offers: Offers, name = 'Nori'): string {
  const steps: string[] = [], riding = new Set<string>();   // a scene carries one emotion and one action on each line
  for (const part of markup.split(/(\[[^\]]*\])/)) {
    if (!part.startsWith('[')) {
      const words = part.replace(/[|\n]/g, ' ').trim();
      if (words) { steps.push('say ' + words.replaceAll('Nori', name)); riding.clear(); }
      continue;
    }
    const tag = part.slice(1, -1).trim().toLowerCase(), slot = tag === 'sing' ? '' : kind(tag, offers);
    if (!slot) continue;
    if (riding.has(slot)) { steps.push('wait 0.6'); riding.clear(); }   // two in a row: the first gets a moment of its own
    steps.push(`${slot} ${tag}`); riding.add(slot);
  }
  return steps.join('\n');
}

const tags = (reel: Reel) => reel.beats.flatMap(([, markup]) => [...markup.matchAll(/\[([a-z]+)\]/g)].map(m => m[1]));

/** The reel this pack can do more of: Showtime for a body, the face reel for a pair of eyes. */
export function reelFor(offers: Offers): Reel {
  const can = (reel: Reel) => tags(reel).filter(tag => kind(tag, offers)).length;
  return can(FACE_REEL) > can(SHOWTIME) ? FACE_REEL : SHOWTIME;
}
