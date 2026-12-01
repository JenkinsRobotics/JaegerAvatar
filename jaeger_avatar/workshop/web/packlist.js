// The list of packs on the left. Choosing one opens it.
import { call, el, say } from './api.js';

const list = document.querySelector('#packs'), find = document.querySelector('#find'), count = document.querySelector('#count');

export async function packList(open) {
  let packs = [], current = '';
  const draw = () => {
    const shown = packs.filter(p => (p.id + ' ' + p.name).toLowerCase().includes(find.value.trim().toLowerCase())), wrong = packs.filter(p => p.problem).length;
    count.textContent = `${shown.length} of ${packs.length} packs · ${packs.reduce((n, p) => n + p.looks.length, 0)} looks${wrong ? ` · ${wrong} with a problem` : ''}`;
    list.replaceChildren(...shown.map(p => el('li', {}, el('button', { ariaCurrent: String(p.id === current), onclick: () => { current = p.id; draw(); open(p.id); } },
      el('span', { className: p.problem ? 'bad' : '' }, p.name), el('small', {}, p.problem ? 'problem' : String(p.looks.length))))));
  };
  find.oninput = draw;
  try { packs = await call('packs'); } catch (e) { say(e.message, true); }
  draw();
  return packs;
}
