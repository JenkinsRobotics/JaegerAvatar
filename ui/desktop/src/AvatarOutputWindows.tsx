/** On the avatar view: open her alone in a window, on green or on nothing, for OBS or a second screen. The window is
 *  then listed on the Outputs page, which gives its address for an OBS browser source. */
import { FloatGroup } from "./FloatGroup";
import { popOutOutput, type OutputBg } from "./robot/pages/outputs/outputWindow";

const WINDOWS: [OutputBg, string, string][] = [
  ["green", "Green", "Her alone on a green background, in a window"],
  ["clear", "Clear", "Her alone on a transparent background, in a window (transparent in OBS)"],
];

export function AvatarOutputWindows({ onError }: { onError: (message: string) => void }) {
  return <FloatGroup id="avatar-outputs" icon="display" label="Output window, for OBS or a second screen">
    {WINDOWS.map(([bg, name, what]) => <button key={bg} type="button" title={what} aria-label={`Output window: ${name.toLowerCase()}`}
      onClick={() => void popOutOutput(bg).catch(e => onError((e as Error).message))}>{name}</button>)}
  </FloatGroup>;
}
