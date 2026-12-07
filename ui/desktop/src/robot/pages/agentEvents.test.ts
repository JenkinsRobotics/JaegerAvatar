import { expect, test } from 'vitest';
import { shaped } from './agentEvents.ts';

test('a line of either stream becomes an event named by its type; anything else is dropped', () => {
  expect(shaped('{"id":3,"event":"state","text":"thinking","at":12.5}', 'loop', 7)).toEqual({ id: 3, event: 'state', text: 'thinking', at: 12.5, stream: 'loop', seen: 7 });
  expect(shaped('{"type":"agent.speech.start","v":"1.0","t_ms":40,"utterance":1}', 'realtime', 7)?.event).toBe('agent.speech.start');
  for (const line of ['', ': keep-alive', '[]', '"words"', 'null', '{"text":"no name"}']) expect(shaped(line, 'loop')).toBeNull();
});
