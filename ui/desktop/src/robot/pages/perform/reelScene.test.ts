import { expect, test } from 'vitest';
import { reelFor, scene } from './reelScene.ts';
import { FACE_REEL, SHOWTIME } from './reelScript.ts';

const body = { emotions: ['joy', 'sad', 'angry', 'singing'], actions: ['wave', 'dance'], reactions: ['sigh', 'laugh'] };

test('brackets become scene steps and the avatar says her own name', () => {
  expect(scene("[joy] [wave] Hi, I'm Nori! Let me show you.", body, 'Vita')).toBe("emotion joy\naction wave\nsay Hi, I'm Vita! Let me show you.");
});

test('a move the pack does not offer is left out, not sent', () => {
  expect(scene('[surprised] Oh! [gasp] [scared] What was that? [shrug]', body)).toBe('say Oh!\nsay What was that?');
  expect(scene('[spin]', body)).toBe('');
});

test('a reaction is an action to a scene, and a second move of a kind waits for the first', () => {
  expect(scene("[sad] It sinks. [sigh] [angry] Grumpy!", body)).toBe('emotion sad\nsay It sinks.\naction sigh\nemotion angry\nsay Grumpy!');
  expect(scene('[laugh] [singing] [dance] [sing] La la. [/sing]', { ...body, actions: ['wave', 'dance', 'sing'] }))
    .toBe('action laugh\nemotion singing\nwait 0.6\naction dance\nsay La la.');
});

test('every beat of both reels is a scene of known steps', () => {
  const all = { emotions: ['joy', 'excited', 'sad', 'angry', 'love', 'shy'], actions: ['wave', 'spin', 'bow', 'wake'], reactions: ['wink', 'giggle'] };
  for (const [, markup] of [...SHOWTIME.beats, ...FACE_REEL.beats])
    for (const step of scene(markup, all).split('\n')) expect(step).toMatch(/^(say \S.*|wait 0\.6|(emotion|action) [a-z]+)$/);
});

test('the reel is the one the pack can do more of', () => {
  expect(reelFor(body)).toBe(SHOWTIME);
  expect(reelFor({})).toBe(SHOWTIME);
  expect(reelFor({ emotions: ['joy'], actions: ['wake', 'sparkle', 'sideeye', 'roll', 'peek', 'doze', 'groove'] })).toBe(FACE_REEL);
});
