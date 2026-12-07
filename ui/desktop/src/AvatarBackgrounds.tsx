/** On the avatar view: what is behind her, folded into one icon. Her room, or green for an output window or OBS to key out. */
import { FloatGroup } from "./FloatGroup";
import type { Background } from "./avatarBackground";

const CHOICES: [Background, string, string][] = [
  ["room", "Room", "As her look draws it"],
  ["green", "Green", "Nothing but her. Outputs and recordings get a green background; this view shows it as black."],
];

export function AvatarBackgrounds({ background, onChoose }: { background: Background | null; onChoose: (b: Background) => void }) {
  if (!background) return null;
  return <FloatGroup id="avatar-background" icon="film" label="Background">
    {CHOICES.map(([id, name, what]) => <button key={id} type="button" title={what} aria-pressed={background === id} onClick={() => onChoose(id)}>{name}</button>)}
  </FloatGroup>;
}
