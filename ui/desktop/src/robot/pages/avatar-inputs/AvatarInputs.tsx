// Avatar inputs: every command the avatar is given, as it arrives: a feeling, a move, a look, speech with its lip
// timing, a stop. The backend keeps the last of them (backend/avatar_commands.py); this page reads that list each second.
import { useEffect, useState } from 'react';
import { call, said } from '../../api.ts';
import { describe, kindName, lipTiming, type Commands } from './commands.ts';
import '../pages.css';
import '../log.css';

const clock = (at_s: number) => new Date(at_s * 1000).toLocaleTimeString([], { hour12: false });

export function AvatarInputs() {
  const [log, setLog] = useState<Commands | null>(null), [note, setNote] = useState('');
  const read = () => call<Commands>('/api/avatar/commands').then(got => { setLog(got); setNote(''); }, e => setNote(said(e)));
  useEffect(() => { void read(); const t = setInterval(read, 1000); return () => clearInterval(t); }, []);
  const rows = [...(log?.commands ?? [])].reverse();
  return (
    <div className="tool-page">
      <header><p>Every command the avatar is given, as it arrives: who asked, what for, and speech with its lip timing. Newest first.</p></header>
      {note ? <p className="note" role="alert">{note}</p> : null}
      <div className="panel">
        <div className="row"><h3 style={{ margin: 0, flex: 1 }}>Commands</h3>
          <small>{log ? `${rows.length} shown of ${log.total} since the app started` : ''}</small>
          <button disabled={!rows.length} onClick={() => call('/api/avatar/commands/clear', {}).then(read, e => setNote(said(e)))}>Clear</button></div>
        <div className="log" role="log" aria-label="Commands given to the avatar">
          {log && !rows.length ? <p>No command yet. Talk to the agent, or press a feeling or a move on the stage.</p> : null}
          {rows.map(c => (
            <div className={c.ok === false ? 'line bad' : 'line'} key={c.id}>
              <span>{clock(c.at_s)}</span><span title={c.source}>{c.source}</span>
              {c.marks?.length
                ? <details><summary><b>{kindName(c)}</b> {describe(c)}</summary>{lipTiming(c)}</details>
                : <span><b>{kindName(c)}</b> {describe(c)}</span>}
            </div>))}
        </div>
      </div>
    </div>
  );
}
