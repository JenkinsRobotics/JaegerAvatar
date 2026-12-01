// Compare: the looks kept from Preview, side by side, each on its own stream, with one set of controls for all.
import { el, say } from './api.js';
import { controls } from './controls.js';
import { comparing, list, remove, tell, tellAll } from './players.js';

const grid = document.querySelector('#bench'), empty = document.querySelector('#bench-empty'), all = document.querySelector('#all');
const cards = new Map();                       // id -> {node, chips, status}: built once, so a stream is not restarted

all.append(el('b', {}, 'All of them at once'), controls(tellAll, null));

function card(p, changed) {
  const side = el('div', {}), status = el('p', { className: 'bad' });
  const node = el('article', { className: 'player' }, el('iframe', { src: p.viewer, title: `${p.look} stream` }),
    el('header', {}, el('b', {}, p.look), el('small', {}, `${p.size} × ${p.size}`)), status, side,
    el('div', { className: 'row' }, el('button', { onclick: () => remove(p.id).then(() => refresh(changed)) }, 'Remove')));
  cards.set(p.id, { node, side, status, offered: '' });
  grid.append(node);
}

export async function refresh(changed = () => {}) {
  let rows;
  try { rows = comparing(await list()); } catch (e) { return say(e.message, true); }
  for (const [id, c] of cards) if (!rows.some(r => r.id === id)) { c.node.remove(); cards.delete(id); }
  for (const p of rows) {
    if (!cards.has(p.id)) card(p, changed);
    const c = cards.get(p.id), offered = JSON.stringify(p.offers);
    c.status.textContent = p.status;
    if (offered !== c.offered) { c.offered = offered; c.side.replaceChildren(el('div', { className: 'chips' }, ...p.offers.emotions.map(e => el('button', { onclick: () => tell(p.id, 'emotion', e) }, e)))); }
  }
  empty.hidden = rows.length > 0; all.hidden = rows.length === 0;
  changed(rows.length);
}
