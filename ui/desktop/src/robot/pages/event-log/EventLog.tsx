// Event log: everything the agent does as it happens, raw: each event's own JSON, unfiltered. The Activity view
// shows the same work grouped into turns and tool calls; this is the stream itself, to filter by type, copy or clear.
import { useEffect, useRef, useState } from 'react';
import { listen, type Seen } from '../agentEvents.ts';
import '../pages.css';
import '../log.css';

const KEPT = 500;
const clock = (ms: number) => new Date(ms).toLocaleTimeString([], { hour12: false });
const raw = ({ stream: _s, seen: _t, n: _n, ...event }: Seen & { n?: number }) => JSON.stringify(event);

export function EventLog() {
  const [events, setEvents] = useState<(Seen & { n: number })[]>([]), [type, setType] = useState(''), [paused, setPaused] = useState(false), [note, setNote] = useState('');
  const hold = useRef(false), count = useRef(0);
  hold.current = paused;
  useEffect(() => listen(e => { if (!hold.current) setEvents(all => [...all.slice(1 - KEPT), { ...e, n: ++count.current }]); }), []);
  const types = [...new Set(events.map(e => e.event as string))].sort();
  const shown = events.filter(e => !type || e.event === type).reverse();
  const copy = () => navigator.clipboard.writeText(shown.map(raw).reverse().join('\n')).then(() => setNote(`Copied ${shown.length} events.`), () => setNote('The clipboard is not available here.'));
  return (
    <div className="tool-page">
      <header><p>Everything the agent does, as it happens: each event as the agent sent it. Events from before this page was opened are not shown; the last {KEPT} are kept.</p></header>
      <div className="panel">
        <div className="row" style={{ marginBottom: 8 }}>
          <select aria-label="Event type" value={type} onChange={e => setType(e.target.value)}>
            <option value="">All types</option>{types.map(t => <option key={t}>{t}</option>)}</select>
          <label><input type="checkbox" checked={paused} onChange={e => setPaused(e.target.checked)}/> Pause</label>
          <span style={{ flex: 1 }}/>
          <small>{note || `${shown.length} of ${events.length}`}</small>
          <button disabled={!shown.length} onClick={copy}>Copy</button>
          <button disabled={!events.length} onClick={() => { setEvents([]); setNote(''); }}>Clear</button>
        </div>
        <div className="log" role="log" aria-label="The agent's events, raw">
          {!shown.length ? <p>{events.length ? 'No event of this type.' : 'Events appear when the agent does something: say or type a message.'}</p> : null}
          {shown.map(e => (
            <div className="line" key={e.n}>
              <span>{clock(typeof e.at === 'number' ? e.at * 1000 : e.seen)}</span><span title={e.stream === 'realtime' ? '/api/realtime/events' : '/events'}>{e.event}</span><pre>{raw(e)}</pre>
            </div>))}
        </div>
      </div>
    </div>
  );
}
