// Output windows: the avatar alone on green, or on nothing (clear), for OBS or a second screen. Each is a virtual
// display with a fixed id, so it is listed, switched and opened at startup like any other.
import { load, popOut, save, type VirtualDisplay } from './virtualDisplays.ts';

export type OutputBg = 'green' | 'clear';
const WINDOWS: Record<OutputBg, VirtualDisplay> = {
  green: { id: 'outgreen', name: 'Output, green', size: 512 },
  clear: { id: 'outclear', name: 'Output, transparent', size: 512 },
};

/** Which output a display's id is, if it is one. */
export const outputOf = (id: string | null): OutputBg | null => (Object.keys(WINDOWS) as OutputBg[]).find(bg => WINDOWS[bg].id === id) ?? null;

/** Which output a display window's address asks for: ?bg=green or ?bg=clear (the address pasted into OBS), or the
 *  id the desktop app opens its own window with (it passes nothing else). */
export function outputBg(search: string): OutputBg | null {
  const query = new URLSearchParams(search), bg = query.get('bg');
  return bg === 'green' || bg === 'clear' ? bg : outputOf(query.get('id'));
}

/** The address for an OBS browser source, or any browser on this machine. */
export const outputUrl = (bg: OutputBg, origin = location.origin) => `${origin}/?surface=display&bg=${bg}`;

export async function popOutOutput(bg: OutputBg): Promise<void> {
  const rows = load(), mine = rows.find(r => r.id === WINDOWS[bg].id) ?? WINDOWS[bg];
  if (!rows.includes(mine)) save([...rows, mine]);
  await popOut(mine);
}
