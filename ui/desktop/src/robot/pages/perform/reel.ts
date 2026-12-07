// The demo reel's player: each beat is one scene handed to the Agent's own scene player (POST /perform), so it is
// said in the agent's voice with its moves on the sound. One reel for the whole app, so any button and the keyboard
// see the same chapter.
// ponytail: Pause holds before the next beat; the line being said finishes (the Agent has no pause for sound).
// ponytail: each beat is voiced when its turn comes, so there is a breath between beats; one scene for the whole
// reel if the Agent reports which line it is on.
// ponytail: Stop, Esc or another Play ends the reel; typing to the agent mid-reel does not (its turn queues between beats).
import { useSyncExternalStore } from 'react';
import { call, said } from '../../api.ts';
import { avatar } from '../../avatar.ts';
import { singer, singerAudio, singerStart, singerStatus, singerStop, stopPerforming } from '../../sing.ts';
import { gesture, offers as packOffers } from './gesture.ts';
import { reelFor, scene } from './reelScene.ts';
import { FINALE } from './reelScript.ts';

export type ReelState = { playing: boolean; paused: boolean; label: string; at: number; note: string };
let state: ReelState = { playing: false, paused: false, label: '', at: 0, note: '' };
let run = 0, song = '';
const watchers = new Set<() => void>();
const set = (change: Partial<ReelState>) => { state = { ...state, ...change }; watchers.forEach(tell => tell()); };
const subscribe = (tell: () => void) => { watchers.add(tell); return () => { watchers.delete(tell); }; };
export const useReel = () => useSyncExternalStore(subscribe, () => state);
export const reelPlaying = () => state.playing;

const sleep = (ms: number) => new Promise(done => setTimeout(done, ms));
type Agent = { queued: number; status: string; robot_name?: string };

/** Until the Agent has nothing queued and she has stopped speaking, the reel is paused no longer, or it has ended. */
async function settled(live: () => boolean) {
  for (let quiet = 0; live() && (quiet < 2 || state.paused);) {     // quiet twice running: voiced, and the sound over
    await sleep(350);
    const [agent, her] = await Promise.all([call<Agent>('/api/state'), avatar()]);
    quiet = agent.queued || agent.status === 'working' || her?.state?.speaking ? 0 : quiet + 1;
  }
}

/** The sung finale, asked for as the reel starts so it is ready by the end: its id, or '' with the reason noted. */
async function prepareSong(): Promise<string> {
  try {
    const found = await singer();
    if (!found.available) { set({ note: `Sung finale left out: ${found.why || 'no singer is installed.'}` }); return ''; }
    return (await singerStart(FINALE, '', 'glow', 104)).id;
  } catch (e) { set({ note: `Sung finale left out: ${said(e)}` }); return ''; }
}

async function finale(id: string, live: () => boolean, dance: () => Promise<unknown>) {
  for (;;) {
    const now = await singerStatus(id);
    if (now.status === 'ready') break;
    if (now.status !== 'queued' && now.status !== 'singing') { set({ note: `Sung finale left out: ${now.phase || now.status}.` }); return; }
    set({ label: `Finale: ${now.phase || 'getting the song ready'}` });
    await sleep(1000);
    if (!live()) return;
  }
  set({ label: 'Finale: a song', at: 0.97 });
  void dance();
  const sung = await singerAudio(id, true);
  for (let left = sung.seconds * 1000; left > 0 && live(); left -= 250) await sleep(250);
}

export async function playReel(withSong: boolean) {
  const mine = ++run, live = () => run === mine;
  set({ playing: true, paused: false, label: 'Getting ready', at: 0, note: '' });
  try {
    const [offers, agent] = await Promise.all([packOffers(), call<Agent>('/api/state')]);
    if (withSong) song = await prepareSong();
    const { title, beats } = reelFor(offers);
    for (let i = 0; i < beats.length && live(); i++) {
      const [name, markup] = beats[i], script = scene(markup, offers, agent.robot_name || 'Nori');
      set({ label: `${title} ${i + 1}/${beats.length}: ${name}`, at: i / beats.length });
      if (script) await call('/perform', { script });
      await settled(live);
    }
    if (live() && song) await finale(song, live, async () => await gesture('dance', offers) || gesture('groove', offers));
    if (live()) endReel();
  } catch (e) {
    if (live()) endReel(said(e));
  }
}

export const pauseReel = () => { if (state.playing) set({ paused: !state.paused }); };

/** The reel is over; what is being said is left to finish. `note` stays on show (why it ended, or what was left out). */
export function endReel(note = state.note) {
  run++;
  if (song) void singerStop(song).catch(() => undefined);
  song = '';
  set({ playing: false, paused: false, label: '', at: 0, note });
}

/** Stop everything: the reel, the agent (its own Stop) and a clip being performed. */
export function stopEverything() {
  endReel('');
  void call('/api/stop', {}).catch(() => undefined);
  void stopPerforming().catch(() => undefined);
}
