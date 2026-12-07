// The app's one-key shortcuts, as the Studio had them. Keys typed into a field, held down, or pressed with a
// modifier are left alone. Stream mode, the microphone and recording press the app's own buttons; when that button
// is not on screen the key goes out as a `jaeger-avatar-shortcut` event on window (detail: 'stream' | 'mic' | 'record').
// ponytail: a key pressed while the avatar's own frame has the focus never reaches this page.
import { useEffect } from 'react';
import { gesture } from './gesture.ts';
import { pauseReel, reelPlaying, stopEverything } from './reel.ts';
import { stopPerforming } from '../../sing.ts';

const BUTTONS: Record<string, [name: string, selector: string]> = {
  f: ['stream', '.avatar-stream'], m: ['mic', '.composer-voice'], r: ['record', '.avatar-record'] };
const GESTURES: Record<string, string> = { w: 'wink', s: 'spin', d: 'dance', j: 'hop', c: 'clap', b: 'bow', h: 'heart', e: 'celebrate' };
const title = (word: string) => word[0].toUpperCase() + word.slice(1);

export const SHORTCUTS: [does: string, key: string][] = [['Stop everything', 'Esc'], ['Stream mode', 'F'], ['Voice mode (mic)', 'M'],
  ['Record', 'R'], ['Pause reel', 'Space'], ...Object.entries(GESTURES).map(([key, move]): [string, string] => [title(move), key.toUpperCase()])];

function press(e: KeyboardEvent) {
  const on = e.target as HTMLElement | null;
  if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey || on?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(on?.tagName ?? '')) return;
  const key = e.key.toLowerCase();
  if (key === 'escape') {
    // ponytail: the Agent's Stop also turns automation off and pauses channels, so Esc is the full Stop only during a
    // reel; otherwise it stops a performed clip and leaves the key to whatever menu it was closing.
    if (reelPlaying()) stopEverything(); else { void stopPerforming().catch(() => undefined); return; }
  } else if (BUTTONS[key]) {
    const [name, selector] = BUTTONS[key], button = document.querySelector<HTMLButtonElement>(selector);
    if (button && !button.disabled) button.click(); else window.dispatchEvent(new CustomEvent('jaeger-avatar-shortcut', { detail: name }));
  } else if (e.code === 'Space' && reelPlaying() && on?.tagName !== 'BUTTON') pauseReel();
  else if (GESTURES[key]) void gesture(GESTURES[key]);
  else return;
  e.preventDefault();
}

let mounted = 0;   // the page and the app may both mount it; the keys are listened for once
export function useShortcuts() {
  useEffect(() => {
    if (!mounted++) window.addEventListener('keydown', press);
    return () => { if (!--mounted) window.removeEventListener('keydown', press); };
  }, []);
}
