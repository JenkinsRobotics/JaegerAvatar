// Voices: every voice the backend can speak in, by voice system. Hear one say a line, choose which one speaks the
// agent's replies, add a voice from a sample and delete an added one.
import { useEffect, useState } from 'react';
import { said } from '../../api.ts';
import { agentVoice, deleteVoice, giveToAgent, play, say, settingFor, type Voice } from '../../voices.ts';
import { ListeningMode } from './ListeningMode.tsx';
import { AddVoice } from './AddVoice.tsx';
import { useVoices } from './useVoices.ts';
import '../pages.css';

const STATE: Record<string, string> = { loading: 'loading…', ready: 'ready', off: 'not available', idle: 'loads on first use' };

export function Voices() {
  const { found, note, setNote, load } = useVoices();
  const [line, setLine] = useState('Hi there, it is so good to see you today.'), [busy, setBusy] = useState(''), [agent, setAgent] = useState('');
  useEffect(() => { agentVoice().then(setAgent, () => {}); }, []);
  const run = (id: string, work: () => Promise<unknown>) => { setBusy(id); setNote(''); work().catch(e => setNote(said(e))).finally(() => setBusy('')); };
  const hear = (v: Voice) => run(v.id, async () => play((await say(v.id, line)).wav));
  const give = (v: Voice) => run(v.id, async () => { await giveToAgent(v.id); setAgent(settingFor(v.id)); });
  const remove = (v: Voice) => { if (confirm(`Delete the voice “${v.name}”? Its sample is removed from this machine.`)) run(v.id, () => deleteVoice(v.id).then(load)); };
  if (!found) return <div className="tool-page"><p>{note || 'Loading…'}</p></div>;
  return (
    <div className="tool-page">
      <header><p>The voices this machine can speak in. Kokoro: {STATE[found.kokoro] ?? found.kokoro}. Chatterbox and added voices: {STATE[found.clone] ?? found.clone}.</p></header>
      {note || found.error ? <p className="note" role="alert">{note || found.error}</p> : null}
      <div className="panel"><h3>Hear a voice</h3>
        <div className="row" style={{ marginBottom: 12 }}><input value={line} onChange={e => setLine(e.target.value)} maxLength={600} aria-label="The line to say" style={{ flex: 1, minWidth: 260 }} /></div>
        {[...new Set(found.voices.map(v => v.system))].map(system => (
          <div key={system} style={{ marginBottom: 14 }}><small>{system}</small>
            <div className="files" style={{ marginTop: 6 }}>{found.voices.filter(v => v.system === system).map(v => (
              <div className="file" key={v.id}>
                <b>{v.name}</b>{settingFor(v.id) === agent ? <small>Speaks the agent’s replies</small> : null}
                <div className="row">
                  <button disabled={!!busy || !line.trim()} onClick={() => hear(v)}>{busy === v.id ? '…' : 'Hear it'}</button>
                  <button disabled={!!busy || !line.trim()} title="From the agent’s speaker, with her mouth moving" onClick={() => run(v.id, async () => { await say(v.id, line, true); })}>As the avatar</button>
                  {settingFor(v.id) !== agent ? <button disabled={!!busy} onClick={() => give(v)}>Give to the agent</button> : null}
                  {v.kind === 'clone' ? <button disabled={!!busy} onClick={() => remove(v)}>Delete</button> : null}
                </div>
              </div>))}</div>
          </div>))}
        <small>Giving a voice to the agent restarts its runtime, which takes as long as loading its model; other changes wait until it is ready. While a voice system is still loading, the Jaeger voice module speaks the line.</small>
      </div>
      <AddVoice added={load} tell={setNote} />
      <ListeningMode tell={setNote} />
    </div>
  );
}
