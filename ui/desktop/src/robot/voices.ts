// The backend's voices (backend/voice/routes.py): the list across voice systems, one line said in one voice, added
// voices, and which voice speaks the agent's replies.
import { call } from './api.ts';

export type Voice = { id: string; name: string; kind: 'built-in' | 'clone'; system: string };
export type Voices = { voices: Voice[]; kokoro: string; clone: string; error: string | null };
export type Said = { wav: string; sample_rate: number; seconds: number; made_ms: number; peak: number; marks: [number, number, string][] };

export const listVoices = () => call<Voices>('/api/voice/voices');
/** `perform`: also played as the avatar, from the agent's speaker with her mouth moving. */
export const say = (voice: string, text: string, perform = false) => call<Said>('/api/voice/say', { voice, text, perform });
export const addVoice = (name: string, wav: string) => call<{ id: string }>('/api/voice/clones', { name, consent: true, wav });
export const deleteVoice = (voice: string) => call('/api/voice/clones/delete', { voice });

let playing: HTMLAudioElement | null = null;
/** Plays one line; a line already playing stops. Resolves when it ends. */
export function play(wav: string) {
  playing?.pause();
  if (!wav) return Promise.resolve();   // nothing to play: only stops the line before
  const audio = playing = new Audio(`data:audio/wav;base64,${wav}`);
  return new Promise<void>((done, failed) => { audio.onended = () => done(); audio.onpause = () => done(); audio.play().catch(failed); });
}

/** The agent's voice setting for a voice: the id, or the bare name for the installed voice module. */
export const settingFor = (id: string) => id.startsWith('module:') ? id.slice(7) : id;
export const giveToAgent = (id: string) => call('/api/settings/patch', { changes: { voice: { voice: settingFor(id) } } });
export const agentVoice = () => call<{ voice: { voice: string } }>('/api/settings').then(s => s.voice.voice);
