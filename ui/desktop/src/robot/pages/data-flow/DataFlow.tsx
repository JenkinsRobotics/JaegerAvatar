// Data flow: the live pipeline of the app's own agent, microphone → hearing → model → voice → avatar → outputs,
// each stage with its state and the timings the agent reports, then the turn figures, then the microphone and camera.
import { useEffect, useState } from 'react';
import { call } from '../../api.ts';
import { listen } from '../agentEvents.ts';
import { describe, kindName, type Commands } from '../avatar-inputs/commands.ts';
import { Camera } from './Camera.tsx';
import { MicMeter } from './MicMeter.tsx';
import { START, stages, step, type AgentState, type AvatarState } from './flow.ts';
import '../pages.css';
import './flow.css';

type Turn = Record<string, string | number | boolean | null>;
type Metrics = { turns: Turn[]; dropped: number; cancelled: number; interrupted: number };
type Settings = { voice?: { microphone_enabled?: boolean; input_device?: string | number | null; vision_enabled?: boolean } };
const FIGURES: [string, string][] = [['first_audio_ms', 'First audio'], ['endpoint_delay_ms', 'End-of-turn wait'], ['reaction_ms', 'Stopped after'], ['cut_ms', 'Cut at']];

export function DataFlow() {
  const [flow, setFlow] = useState(START), [agent, setAgent] = useState<AgentState | null>(null), [avatar, setAvatar] = useState<AvatarState | null>(null);
  const [metrics, setMetrics] = useState<Metrics | null>(null), [command, setCommand] = useState(''), [settings, setSettings] = useState<Settings>({});
  useEffect(() => listen(e => setFlow(f => step(f, e))), []);
  useEffect(() => {
    const tick = () => {
      call<AgentState>('/api/state').then(setAgent, () => setAgent(null));
      call<AvatarState>('/api/avatar').then(setAvatar, () => setAvatar(null));
      call<Metrics>('/api/realtime/metrics').then(setMetrics, () => setMetrics(null));      // an Agent without it (1.6.2): no figures
      call<Commands>('/api/avatar/commands').then(({ commands }) => { const c = commands[commands.length - 1]; setCommand(c ? `${kindName(c)} ${describe(c)}`.trim() : ''); }, () => setCommand(''));
    };
    tick();
    call<Settings>('/api/settings').then(setSettings, () => {});
    const t = setInterval(tick, 2500);
    return () => clearInterval(t);
  }, []);
  const phase = flow.phase || agent?.phase || '', last = metrics?.turns[metrics.turns.length - 1], voice = settings.voice;
  return (
    <div className="tool-page">
      <header><p>{agent ? `The agent is ${agent.status ?? (agent.ready ? 'ready' : 'loading')}${phase ? `: ${phase}` : ''}.` : 'The agent is not answering.'} Each stage shows what the agent last reported for this turn.</p></header>
      <div className="flow">
        {stages(flow, agent, avatar, command).map(s => (
          <div className={s.on ? 'panel on' : 'panel'} key={s.id} aria-current={s.on || undefined}>
            <h3>{s.name}{s.state ? <small>{s.state}</small> : null}</h3>
            <dl>{s.rows.flatMap(([k, v]) => [<dt key={k}>{k}</dt>, <dd key={k + ':'}>{v}</dd>])}</dl>
            <p className="sends">{s.sends}</p>
          </div>))}
      </div>
      <div className="panel"><h3>Turns</h3>
        {metrics ? <dl>
          <dt>Turns</dt><dd>{metrics.turns.length} · {metrics.interrupted} interrupted · {metrics.cancelled} cancelled · {metrics.dropped} phrases let go</dd>
          {last ? FIGURES.filter(([k]) => typeof last[k] === 'number').map(([k, name]) => [<dt key={k}>{name}</dt>, <dd key={k + ':'}>{Math.round(last[k] as number)} ms (last turn)</dd>]) : null}
        </dl> : <p>This agent does not report figures for each turn (it has no /api/realtime/metrics).</p>}
      </div>
      <div className="panel"><h3>Microphone and camera</h3>
        <div className="senses">
          <MicMeter agent={voice ? (voice.microphone_enabled ? `on${voice.input_device != null && voice.input_device !== '' ? ` (device ${voice.input_device})` : ''}` : 'off') : ''}/>
          <Camera agent={voice ? (voice.vision_enabled ? 'on' : 'off') : ''}/>
        </div>
      </div>
    </div>
  );
}
