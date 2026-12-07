// The avatar's command log as the backend keeps it (backend/avatar_commands.py), and each command as one line of words.
export type Mark = [start_s: number, end_s: number, kind: string];
export type Command = { id: number; at_s: number; kind: string; value: unknown; source: string; ttl_ms?: number; ok?: boolean; error?: string;
  duration_s?: number; sample_rate?: number; marks?: Mark[]; marks_total?: number; cues?: number };
export type Commands = { commands: Command[]; total: number };

const KINDS: Record<string, string> = { emotion: 'feel', act: 'act', reaction: 'react', gaze: 'look', speech: 'speech audio', cue: 'cue', stop: 'stop' };
export const kindName = (c: Command) => KINDS[c.kind] ?? c.kind;

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

export function describe(c: Command): string {
  if (c.kind === 'speech') {
    const marks = c.marks ?? [], closures = marks.filter(m => m[2] === 'p').length, tucks = marks.filter(m => m[2] === 'f').length;
    return [`${(c.duration_s ?? 0).toFixed(2)} s`,
      marks.length ? `${count(closures, 'lip closure')} (m/b/p), ${count(tucks, 'lip tuck')} (f/v)` : 'mouth from the sound alone',
      c.cues ? count(c.cues, 'cue') : ''].filter(Boolean).join(' · ');
  }
  const value = c.kind === 'gaze' && Array.isArray(c.value) ? c.value.map(n => Number(n).toFixed(2)).join(', ')
    : c.kind === 'cue' && c.value && typeof c.value === 'object' ? Object.entries(c.value).map(([k, v]) => `${k} ${v}`).join(', ')
    : c.value == null ? '' : typeof c.value === 'string' ? c.value : JSON.stringify(c.value);
  return [value, c.ok === false ? `refused: ${c.error || 'no reason given'}` : ''].filter(Boolean).join(' · ');
}

/** A line's lip timing, one mark a phrase: "0.10–0.20 s p". */
export const lipTiming = (c: Command) => (c.marks ?? []).map(([a, b, k]) => `${a.toFixed(2)}–${b.toFixed(2)} s ${k}`).join('   ')
  + ((c.marks_total ?? 0) > (c.marks?.length ?? 0) ? `   … ${c.marks_total} in all` : '');
