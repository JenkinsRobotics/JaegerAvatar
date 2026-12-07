// The agent's live events for the pages that watch it (Event log, Data flow): every event from now on, both streams.
//   /events                the loop's events: {id, event, text, data, at, request_id, session}, on every Agent
//   /api/realtime/events   the conversation on the audio clock: {type, v, t_ms, ...}; an Agent without it (1.6.2)
//                          answers 404 and that stream simply never speaks
// ponytail: these are two more open connections while such a page is shown, beside the app's own /events reader in
// App.tsx. Share one reader app-wide if a browser's six-connections-per-host limit is ever met.
import type { LoopEvent } from '../../events.ts';

export type Stream = 'loop' | 'realtime';
export type Seen = LoopEvent & { stream: Stream; seen: number };    // seen: when it arrived here, ms on the wall clock

/** One line of a stream as an event, or null for a keep-alive or a line that is not a JSON object. */
export function shaped(line: string, stream: Stream, seen = Date.now()): Seen | null {
  let row: unknown;
  try { row = JSON.parse(line); } catch { return null; }
  if (!row || typeof row !== 'object' || Array.isArray(row)) return null;
  const e = row as LoopEvent;
  const event = typeof e.event === 'string' ? e.event : typeof e.type === 'string' ? e.type : '';
  return event ? { ...e, event, stream, seen } : null;
}

/** Calls `on` with each event; returns a function that stops listening. */
export function listen(on: (e: Seen) => void): () => void {
  const open = (url: string, stream: Stream) => {
    const es = new EventSource(url);
    es.onmessage = m => { const e = shaped(m.data, stream); if (e) on(e); };
    return es;
  };
  const both = [open('/events', 'loop'), open('/api/realtime/events', 'realtime')];
  return () => both.forEach(es => es.close());
}
