// Checks and files: what the reader says of the pack, whether its sources still match their record, and every file.
import { el, size } from '../api.js';

export function checks(ctx) {
  const p = ctx.pack;
  return el('div', {},
    el('h2', {}, 'The reader'), el('p', { className: p.problem ? 'bad' : 'good' }, p.problem ? p.problem : 'It reads and accepts this pack: every look, every file a look names.'),
    el('h2', {}, 'Sources'), el('p', { className: p.sources_problem ? 'bad' : 'good' }, p.sources_problem ? p.sources_problem : 'Every recorded source file matches its hash.'),
    el('h2', {}, `Files (${p.files.length}, ${size(p.bytes)})`), el('div', { className: 'files panel' }, ...p.files.map(f => el('div', {}, `${f.path}  ·  ${f.bytes.toLocaleString()} bytes`))));
}
