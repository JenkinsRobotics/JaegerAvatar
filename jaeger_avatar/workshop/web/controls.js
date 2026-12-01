// The controls for one body: a button for everything it offers, where it looks, and how far its mouth is open.
// Every one is an avatar-control/v1 command sent to the animation module; nothing is animated here.
import { el } from './api.js';

const chip = (label, onclick) => el('button', { onclick }, label);
const slider = (label, min, max, step, value, oninput) => el('label', {}, label, el('input', { type: 'range', min, max, step, value, oninput }));

/** send(op, value) delivers a command. offers: {emotions, reactions, actions}, or null for the common few. */
export function controls(send, offers) {
  const group = (title, names, op) => names.length ? el('div', {}, el('h3', {}, title), el('div', { className: 'chips' }, ...names.map(n => chip(n, () => send(op, n))))) : null;
  let gaze = [0, 0];
  const o = offers ?? { emotions: ['neutral', 'joy', 'sad', 'angry', 'surprised', 'thinking'], reactions: [], actions: [] };
  return el('div', { className: 'controls' },
    group('Feelings', o.emotions, 'emotion'), group('Reactions', o.reactions, 'reaction'), group('Actions', o.actions, 'act'),
    el('div', {}, el('h3', {}, 'Eyes and mouth'),
      slider('Look left and right', -1, 1, 0.05, 0, e => { gaze = [+e.target.value, gaze[1]]; send('gaze', gaze); }),
      slider('Look up and down', -1, 1, 0.05, 0, e => { gaze = [gaze[0], +e.target.value]; send('gaze', gaze); }),
      slider('Mouth open', 0, 1, 0.02, 0, async e => { const v = +e.target.value; await send('speaking', v > 0); if (v > 0) send('jaw', v); })),
    el('div', { className: 'row' }, chip('Stop', () => send('stop'))));
}
