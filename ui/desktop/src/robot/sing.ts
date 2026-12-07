// The backend's singing (backend/voice/sing_routes.py): a lyric sung in a voice, and any clip performed as the avatar.
import { call } from './api.ts';

export type Style = 'tune' | 'beat' | 'sung';
export const STYLES: { id: Style; name: string; about: string; kokoroOnly: boolean }[] = [
  { id: 'tune', name: 'On a tune', about: 'The line spoken in any voice, each syllable moved onto a note.', kokoroOnly: false },
  { id: 'beat', name: 'On the beat', about: 'A Kokoro voice of this backend speaking in rhythm over a music box.', kokoroOnly: true },
  { id: 'sung', name: 'Half-sung', about: 'The same, with the pitch following the tune.', kokoroOnly: true },
];
export type Sung = { wav: string; seconds: number; made_ms: number; style: Style; performed: boolean };
export type Singer = { available: boolean; why: string; melodies: Record<string, string>; voices: string[] };
export type SingerStatus = { status: 'queued' | 'singing' | 'ready' | 'error' | 'stopped'; phase?: string; notice?: string };

export const sing = (voice: string, text: string, style: Style, perform: boolean) => call<Sung>('/api/voice/sing', { voice, text, style, perform });
export const stopPerforming = () => call('/api/voice/perform/stop', {});
export const singer = () => call<Singer>('/api/voice/singer');
export const singerStart = (lyrics: string, voice: string, melody: string, tempo: number) => call<{ id: string; status: string }>('/api/voice/singer/start', { lyrics, voice, melody, tempo });
export const singerStatus = (id: string) => call<SingerStatus>('/api/voice/singer/status', { id });
export const singerAudio = (id: string, perform: boolean) => call<Sung>('/api/voice/singer/audio', { id, perform });
export const singerStop = (id: string) => call('/api/voice/singer/stop', { id });
