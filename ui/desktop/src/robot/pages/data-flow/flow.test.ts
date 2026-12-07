import { expect, test } from 'vitest';
import { START, stages, step, type Flow } from './flow.ts';
import type { LoopEvent } from '../../../events.ts';

const run = (events: LoopEvent[], from: Flow = START) => events.reduce(step, from);
const stage = (f: Flow, id: string, ...more: Parameters<typeof stages> extends [Flow, ...infer R] ? R : never) => stages(f, ...more).find(s => s.id === id)!;

const SPOKEN: LoopEvent[] = [
  { event: 'state', text: 'hearing you' }, { event: 'live', text: 'hello th ▌' },
  { event: 'latency', text: 'Speech detected', data: 812.4 }, { event: 'latency', text: 'End-of-turn', data: 500 },
  { event: 'state', text: 'transcribing' }, { event: 'user', text: 'hello there' }, { event: 'state', text: 'thinking' },
  { event: 'tool', text: 'avatar', data: { phase: 'start' } }, { event: 'tool', text: 'avatar', data: { phase: 'result' } },
  { event: 'latency', text: 'First token', data: 240.6 }, { event: 'delta', text: 'Hi' }, { event: 'delta', text: ' you.' },
  { event: 'feeling', text: 'joy' }, { event: 'state', text: 'speaking' }, { event: 'latency', text: 'First audio', data: 610 },
  { event: 'agent.speech.start', utterance: 1 }, { event: 'agent.speech.chunk', duration_ms: 900, marks: [[0, 10, 'p']] },
  { event: 'agent.speech.chunk', duration_ms: 600, marks: [] }, { event: 'agent.cue', kind: 'emotion' },
  { event: 'latency', text: 'Spoken', data: null },
];

test('a spoken turn fills each stage with what the agent reported, and only that', () => {
  const f = run(SPOKEN);
  expect(stage(f, 'mic', null, null).rows).toEqual([['Speech detected', '812 ms']]);
  expect(stage(f, 'hearing', null, null).rows).toEqual([['Heard', 'hello there'], ['End-of-turn', '500 ms']]);
  expect(stage(f, 'model', { model: 'gemma', provider: 'mlx' }, null).rows).toEqual([['Model', 'gemma'], ['Provider', 'mlx'], ['Tools', 'avatar'], ['Reply', 'Hi you.'], ['First token', '241 ms']]);
  expect(stage(f, 'voice', null, null)).toMatchObject({ on: true, state: 'speaking', rows: [['First audio', '610 ms'], ['Chunks', '2'], ['Sound', '1.50 s'], ['Lip marks', '1'], ['Cues', '1']] });
  expect(stage(f, 'avatar', null, { pack: 'vita', representation: 'vrm', width: 720, height: 1280 }, 'feel joy').rows).toEqual([['Look', 'vita · vrm'], ['Feeling', 'joy'], ['Last command', 'feel joy']]);
  expect(stage(f, 'outputs', null, { width: 720, height: 1280 }).rows).toEqual([['Picture', '720 × 1280']]);      // "Spoken" came without a figure: left out
});

test('the stage at work is the lit one, and a new turn clears the last one', () => {
  const lit = (events: LoopEvent[]) => stages(run(events), null, null).filter(s => s.on).map(s => s.id);
  expect(lit(SPOKEN.slice(0, 1))).toEqual(['mic', 'hearing']);
  expect(lit(SPOKEN.slice(0, 7))).toEqual(['model']);
  expect(lit(SPOKEN)).toEqual(['voice', 'avatar', 'outputs']);
  expect(lit([...SPOKEN, { event: 'done' }])).toEqual([]);
  const typed = run([{ event: 'done' }, { event: 'user', text: 'typed words' }], run(SPOKEN));
  expect(typed).toMatchObject({ heard: 'typed words', reply: '', tools: [], timings: {}, speech: null, feeling: 'joy' });
  expect(stage(START, 'mic', { voice: false, phase: 'thinking' }, null).state).toBe('voice engine off');
  expect(stages(START, { phase: 'thinking' }, null).find(s => s.on)?.id).toBe('model');      // before any event: the phase /api/state gives
});
