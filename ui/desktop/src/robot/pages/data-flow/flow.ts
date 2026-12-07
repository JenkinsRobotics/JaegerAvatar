// The pipeline as the agent reports it: microphone → hearing → model → voice → avatar → outputs. `step` folds the
// agent's events into what the turn has done so far; `stages` lays that out as the six stages with each one's state
// and timings. A figure the agent does not report is not shown: nothing here is measured or guessed by the page.
import type { LoopEvent } from '../../../events.ts';

export type Speech = { chunks: number; ms: number; marks: number; cues: number; cut: number | null };
export type Flow = { phase: string; open: boolean; partial: string; heard: string; reply: string; feeling: string; tools: string[];
  timings: Record<string, number>; speech: Speech | null };
export const START: Flow = { phase: '', open: false, partial: '', heard: '', reply: '', feeling: '', tools: [], timings: {}, speech: null };

export type AgentState = { status?: string; ready?: boolean; model?: string; provider?: string; voice?: boolean; phase?: string };
export type AvatarState = { enabled?: boolean; pack?: string; representation?: string; status?: string; error?: string; width?: number; height?: number; stream_url?: string };
export type Stage = { id: string; name: string; on: boolean; state: string; rows: [string, string][]; sends: string };

const fresh = (f: Flow): Flow => ({ ...START, phase: f.phase, feeling: f.feeling });   // a new turn: the feeling stays on her face

/** The flow after one more event (of /events or /api/realtime/events). */
export function step(f: Flow, e: LoopEvent): Flow {
  const text = typeof e.text === 'string' ? e.text : '';
  switch (e.event) {
    case 'state': return { ...f, phase: text };
    case 'live': return { ...f, partial: text.replace('▌', '').trim() };
    case 'latency': {
      const turn = text === 'Speech detected' ? { ...fresh(f), open: true } : f;      // the first thing a spoken turn reports
      return typeof e.data === 'number' ? { ...turn, timings: { ...turn.timings, [text]: Math.round(e.data) } } : turn;
    }
    case 'user': return { ...(f.open ? f : fresh(f)), open: false, heard: text, partial: '', phase: 'thinking' };   // as the service counts it
    case 'delta': return { ...f, reply: f.reply + text };
    case 'assistant': return { ...f, reply: text };
    case 'tool': return text && !f.tools.includes(text) ? { ...f, tools: [...f.tools, text] } : f;
    case 'feeling': return { ...f, feeling: text };
    case 'done': return { ...f, phase: '', open: false };
    case 'agent.speech.start': return { ...f, speech: { chunks: 0, ms: 0, marks: 0, cues: 0, cut: null } };
    case 'agent.speech.chunk': {
      const s = f.speech ?? { chunks: 0, ms: 0, marks: 0, cues: 0, cut: null };
      return { ...f, speech: { ...s, chunks: s.chunks + 1, ms: s.ms + (Number(e.duration_ms) || 0), marks: s.marks + (Array.isArray(e.marks) ? e.marks.length : 0) } };
    }
    case 'agent.cue': return f.speech ? { ...f, speech: { ...f.speech, cues: f.speech.cues + 1 } } : f;
    case 'agent.speech.cut': return f.speech && typeof e.offset_ms === 'number' ? { ...f, speech: { ...f.speech, cut: e.offset_ms } } : f;
    default: return f;
  }
}

const brief = (t: string) => (t.length > 140 ? t.slice(0, 140) + '…' : t);

/** The six stages, in order. `command` is the last command the avatar was given, in words ('' when not known). */
export function stages(f: Flow, agent: AgentState | null, avatar: AvatarState | null, command = ''): Stage[] {
  const phase = f.phase || agent?.phase || '';
  const timed = (...labels: string[]): [string, string][] => labels.filter(l => l in f.timings).map(l => [l, `${f.timings[l]} ms`]);
  const s = f.speech, speaking = phase === 'speaking';
  const all: Stage[] = [
    { id: 'mic', name: 'Microphone', on: phase === 'hearing you', sends: 'sound → Hearing',
      state: agent?.voice === false ? 'voice engine off' : ['hearing you', 'paused', 'listening'].includes(phase) ? phase : '',
      rows: timed('Speech detected') },
    { id: 'hearing', name: 'Hearing', on: phase === 'hearing you' || phase === 'transcribing', sends: 'words → Model',
      state: phase === 'transcribing' ? phase : '',
      rows: [['Heard', brief(f.partial || f.heard)], ...timed('End-of-turn')] },
    { id: 'model', name: 'Model', on: phase === 'thinking', sends: 'reply → Voice · feelings and moves → Avatar',
      state: phase === 'thinking' ? phase : '',
      rows: [['Model', agent?.model ?? ''], ['Provider', agent?.provider ?? ''], ['Tools', f.tools.join(', ')], ['Reply', brief(f.reply)], ...timed('First token', 'First words', 'Reply ready')] },
    { id: 'voice', name: 'Voice', on: speaking, sends: 'sound, lip marks and cues → Avatar, Outputs',
      state: speaking ? phase : '',
      rows: [...timed('First audio'), ...(s ? [['Chunks', String(s.chunks)], ['Sound', `${(s.ms / 1000).toFixed(2)} s`], ['Lip marks', String(s.marks)],
        ['Cues', s.cues ? String(s.cues) : ''], ['Cut at', s.cut == null ? '' : `${Math.round(s.cut)} ms`]] as [string, string][] : [])] },
    { id: 'avatar', name: 'Avatar', on: speaking, sends: 'picture → Outputs',
      state: avatar ? avatar.error || avatar.status || (avatar.enabled === false ? 'off' : '') : '',
      rows: [['Look', [avatar?.pack, avatar?.representation].filter(Boolean).join(' · ')], ['Feeling', f.feeling], ['Last command', command]] },
    { id: 'outputs', name: 'Outputs', on: speaking, sends: 'speaker · screen',
      state: '',
      rows: [...timed('Spoken'), ['Picture', avatar?.width && avatar.height ? `${avatar.width} × ${avatar.height}` : ''], ['Stream', avatar?.stream_url ?? '']] },
  ];
  return all.map(stage => ({ ...stage, rows: stage.rows.filter(([, value]) => value) }));
}
