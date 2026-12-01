// Bodies opened by the animation module for this page: the one in the preview window, and the ones being compared.
import { call, say } from './api.js';

let previewId = null;
const compared = new Set();

export const list = () => call('bench');
export const tell = (id, op, value) => call(`bench/${id}/control`, { op, value }).then(r => { if (!r.ok) say(r.error ?? 'She cannot do that.', true); return r; }, e => say(e.message, true));
export const tellAll = (op, value) => Promise.all([...compared].map(id => call(`bench/${id}/control`, { op, value }).catch(() => ({ ok: false }))))
  .then(answers => { const no = answers.filter(a => !a.ok).length; say(no ? `${no} of ${answers.length} could not do that.` : '', no > 0); });
const close = id => call(`bench/${id}/close`, {}).catch(() => undefined);

/** The look for the preview window. The one that was there is closed: there is one preview at a time. */
export async function preview(look, px) {
  if (previewId) { await close(previewId); previewId = null; }
  const row = await call('bench', { look, size: px });
  previewId = row.id;
  return row;
}
export const isPreview = id => id === previewId;
/** The preview goes to Compare and stays open there; the preview window is free for another look. */
export function keepForCompare() { if (previewId) { compared.add(previewId); previewId = null; } }
export async function remove(id) { compared.delete(id); await close(id); }
export const comparing = rows => rows.filter(r => compared.has(r.id));
