// Agent controls: what the look the agent wears can be told, by the names the agent is given, and the services
// driving it. Each name is a button that performs it on the avatar now. Nothing here is changed: see Settings.
import { useEffect, useState } from 'react';
import { call, said } from '../../api.ts';
import { useAvatarTools } from '../../../useAvatarTools';
import '../pages.css';

type Settings = { agent: { model: string; provider: string }; avatar: { pack: string; representation: string; profile: string; apply_persona: boolean };
  voice: { enabled: boolean; speak_replies: boolean; microphone_enabled: boolean; voice: string; hearing: string; audio_mode: string; expression_cues: boolean } };
type State = { status: string; model: string; provider: string; voice: boolean; robot_name: string };
// The agent writes a feeling as <emotion:name> and a reaction or an action as <gesture:name> (jaeger_agent core/outputs.py).
const KINDS = [['emotions', 'emotion', 'Feelings it can show', 'emotion'], ['reactions', 'reaction', 'Reactions offered to it', 'gesture'], ['actions', 'action', 'Body actions offered to it', 'gesture']] as const;

export function AgentControls() {
  const [settings, setSettings] = useState<Settings>(), [state, setState] = useState<State>(), [note, setNote] = useState('');
  useEffect(() => {
    call<Settings>('/api/settings').then(setSettings, e => setNote(said(e)));
    call<State>('/api/state').then(setState, e => setNote(said(e)));
  }, []);
  const a = settings?.avatar, v = settings?.voice;
  const tools = useAvatarTools(a ? `${a.pack}/${a.representation}` : '');
  const offered = KINDS.filter(([key]) => tools.offers[key]?.length);
  return (
    <div className="tool-page">
      <header><h2>Agent controls</h2><p>The controls this look declares, by the names the agent is given, and the services driving it. A name is a button: it performs that move on the avatar.</p></header>
      {note || tools.error ? <p className="note" role="alert">{note || tools.error}</p> : null}
      <div className="panel"><h3>Who is driving</h3>
        <dl>
          <dt>Character</dt><dd>{state?.robot_name ?? '…'}{a?.apply_persona ? (a.profile ? ` · profile ${a.profile}` : '') : ' · the pack’s persona is not applied'}</dd>
          <dt>Body</dt><dd>{a ? `${a.pack} / ${a.representation}` : '…'}</dd>
          <dt>Model</dt><dd>{state ? `${state.model} · ${state.provider} · ${state.status}` : '…'}</dd>
          <dt>Voice</dt><dd>{v ? (v.enabled && v.speak_replies ? v.voice : 'Off') + (v.enabled && !state?.voice ? ' · not running' : '') : '…'}</dd>
          <dt>Hearing</dt><dd>{v ? (v.enabled && v.microphone_enabled ? `${v.hearing} · ${v.audio_mode}` : 'Microphone off') : '…'}</dd>
          <dt>Cues</dt><dd>{v ? (v.expression_cues ? 'On: the agent is told the names below and writes them into its replies. They go to the body, unspoken.' : 'Off: the agent is not told these names (Settings, Voice, expression cues).') : '…'}</dd>
        </dl>
      </div>
      {offered.length ? offered.map(([key, op, title, tag]) => (
        <div className="panel" key={key}><h3>{title} <small>{tools.offers[key]!.length} · written &lt;{tag}:name&gt;</small></h3>
          <div className="chips" style={{ marginBottom: 0 }}>{tools.offers[key]!.map(name => <button key={name} title={`<${tag}:${name}>`} onClick={() => void tools.act(op, name)}><code>{name}</code></button>)}</div>
        </div>))
        : <div className="panel"><p>{tools.view === null && !a ? 'Loading…' : 'This look has not said what it offers. Its moves appear here once its page has loaded; a look that plays pictures or clips offers none.'}</p></div>}
    </div>
  );
}
