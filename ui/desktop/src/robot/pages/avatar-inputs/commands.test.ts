import { expect, test } from 'vitest';
import { describe, kindName, lipTiming, type Command } from './commands.ts';

const row = (more: Partial<Command>): Command => ({ id: 1, at_s: 0, kind: 'emotion', value: 'joy', source: 'app', ...more });

test('a command reads as one line: what was asked, and a refusal with its reason', () => {
  expect(describe(row({ ok: true }))).toBe('joy');
  expect(kindName(row({}))).toBe('feel');
  expect(describe(row({ kind: 'act', value: 'wave', ok: false, error: 'no such move' }))).toBe('wave · refused: no such move');
  expect(describe(row({ kind: 'gaze', value: [0.5, -1], ok: true }))).toBe('0.50, -1.00');
  expect(describe(row({ kind: 'cue', value: { emotion: 'joy' } }))).toBe('emotion joy');
  expect(describe(row({ kind: 'stop', value: null, ok: true }))).toBe('');
});

test('speech says its length and its lip timing, or that the mouth follows the sound', () => {
  const speech = row({ kind: 'speech', value: null, duration_s: 1.5, marks: [[0.1, 0.2, 'p'], [0.4, 0.5, 'p'], [0.7, 0.8, 'f']], marks_total: 5, cues: 1 });
  expect(describe(speech)).toBe('1.50 s · 2 lip closures (m/b/p), 1 lip tuck (f/v) · 1 cue');
  expect(lipTiming(speech)).toBe('0.10–0.20 s p   0.40–0.50 s p   0.70–0.80 s f   … 5 in all');
  expect(describe(row({ kind: 'speech', value: null, duration_s: 2, marks: [], cues: 0 }))).toBe('2.00 s · mouth from the sound alone');
});
