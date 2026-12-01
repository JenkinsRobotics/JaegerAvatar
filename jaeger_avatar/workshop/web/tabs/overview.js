// How it works: who she is, and for each look what draws it and what it can show. Read from the pack, nothing played.
import { el } from '../api.js';

const DRAWS = {
  'the clip players': 'Drawn by the animation module’s clip players, from the pack’s own files.',
  'the renderer page': 'Drawn live by the animation module’s renderer page, on the GPU, from state it is sent (feeling, gaze, mouth).',
  '': 'Not a body by itself.',
};

function look(l, pack, ctx) {
  const names = l.expressions.length ? `Shows: ${l.expressions.join(', ')}`
    : Object.keys(l.declared).length ? `Declares: ${Object.entries(l.declared).map(([k, v]) => `${k} (${[].concat(v).join(', ')})`).join('; ')}`
    : l.body ? 'What it offers is said by the look itself once it is opened: see Preview.' : '';
  return el('div', { className: 'panel look' },
    el('div', {}, el('b', {}, l.key.replaceAll('_', ' ') + (l.key === pack.default_look ? ' · the default look' : '')),
      el('p', { className: 'dim' }, `${l.format} · ${l.adapter || l.kind}${l.preset ? ' · ' + l.preset : ''}${l.asset ? ' · ' + l.asset : ''}`),
      el('p', {}, l.body ? DRAWS[l.drawn_by] : l.reason)),
    el('button', { disabled: !l.body, onclick: () => ctx.go('preview', { look: l.key }) }, 'Preview'),
    names ? el('p', { className: 'names dim' }, names) : null);
}

export function overview(ctx) {
  const p = ctx.pack, sheet = p.sheet ?? {}, id = sheet.identity ?? {}, prompt = sheet.prompt ?? {};
  const facts = [['Name', sheet.name ?? p.name], ['Role', id.role], ['Voice', id.voice_id], ['Tone', id.voice_tone], ['Author', sheet.author], ['License', sheet.license],
    ['Profiles', p.profiles.join(', ')], ['Default profile', p.default_profile]].filter(([, v]) => v);
  return el('div', {},
    p.problem ? el('p', { className: 'bad' }, p.problem) : null,
    el('h2', {}, 'Who she is'), el('dl', { className: 'facts panel' }, ...facts.flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, String(v))])),
    prompt.custom_instructions ? el('p', { className: 'dim' }, prompt.custom_instructions) : null,
    el('h2', {}, `Looks (${p.looks.length})`),
    el('p', { className: 'dim' }, 'A pack holds every way its character can be shown. Each look below is one of them; an app picks the one that suits its output.'),
    el('div', { className: 'looks' }, ...p.looks.map(l => look(l, p, ctx))));
}
