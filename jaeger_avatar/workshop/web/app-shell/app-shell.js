// NexusUI app shell without React: the same container, navigation bar and status bar as AppShell.tsx (same classes,
// same app-shell.css), for apps written in plain JS. Copy this folder into the app; the app owns its copy.
//
//   import { mountAppShell } from './app-shell/app-shell.js';
//   const shell = mountAppShell(document.getElementById('app'), { id: 'jaeger-avatar',
//     brand: { name: 'Jaeger', suffix: 'Avatar', mark: 'mark.svg' },
//     sections: [{ id: 'pages', title: 'Pages', items: [{ id: 'home', label: 'Studio', icon: 'home' }] }],
//     current: 'home', onSelect: id => show(id), settings: { id: 'settings', label: 'Settings', icon: 'settings' },
//     profile: { name: 'Nori', detail: 'Ready', connection: 'connected' }, status: { name: 'Jaeger Avatar', connection: 'local' } });
//   The model (as AppShell.tsx): a full-height rail of section buttons; a section's pages are its panel, which floats
//   beside the rail on hover or press, or sits docked in its own column. The header's left button docks or floats it.
//   header: { title?, onNew?, newLabel?, right?: { open, onToggle, label? } } is the strip across the top: the dock
//   button, a + and a toggle for the app's right-hand panel (shell.setRight(open) keeps it in step).
//   A section: { id, title, icon, items, bottom?, panel? }. `bottom: true` keeps it at the foot of the rail (settings);
//   an item with `hidden: true` is a page the panel does not list; items sharing a `group` sit under a caption that folds; `panel(close, floating)` returns a Node shown under
//   the rows; `divider: true` draws a line above its button. cfg.menus: [{ id, label, icon, dot?, content(close) -> Node }]
//   are buttons at the foot of the rail, each opening a small menu beside it (connection, the robot's avatar).
//   cfg.defaultDocked (true) and cfg.categoryClick ('navigate' | 'panel') are as in AppShell.tsx.
//   shell.main          // the app's existing content was moved in here, unchanged
//   shell.tools         // an element in the footer for the app's own controls (moved there, ids kept)
//   shell.setCurrent(id); shell.setProfile({...}); shell.setStatus({...}); shell.setBadge(id, value)
import { ICONS } from './icons.js';

const h = (tag, cls, attrs = {}) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v === true ? '' : v); return e; };
const icon = name => { const s = h('span', 'nx-icon', { 'aria-hidden': 'true' }); if (typeof name === 'string') s.innerHTML = ICONS[name] ?? ''; else if (name) s.append(name); return s; };   // repository-owned SVG, never user data
const remembered = (key, fallback) => { try { const v = localStorage.getItem(key); return v ? v === '1' : fallback; } catch { return fallback; } };
const remember = (key, on) => { try { localStorage.setItem(key, on ? '1' : '0'); } catch { /* a device preference only */ } };

export function mountAppShell(root, cfg) {
  const NARROW = typeof matchMedia === 'function' ? matchMedia('(max-width: 760px)') : null;   // too narrow for a docked column
  const sectionOf = id => cfg.sections.find(s => s.items.some(it => it.id === id))?.id ?? cfg.sections[0]?.id;
  const state = { current: cfg.current, wide: remembered(`nx-shell-${cfg.id}-tray`, false), dockWanted: remembered(`nx-shell-${cfg.id}-dock`, cfg.defaultDocked ?? true),
    active: sectionOf(cfg.current), peek: null, badges: new Map() };
  const docked = () => state.dockWanted && !NARROW?.matches;
  const go = it => { if (it.onSelect) it.onSelect(); else cfg.onSelect?.(it.id); };
  let leaving;
  const stay = () => clearTimeout(leaving);
  const close = () => { stay(); state.peek = null; render(); };
  const peekOut = () => { stay(); leaving = setTimeout(close, 220); };   // time to cross from the button to the panel

  const row = (item, floating) => {
    const el = item.href && !item.disabled ? h('a', 'nx-row', { href: item.href, target: '_blank', rel: 'noreferrer' }) : h('button', 'nx-row', { type: 'button', disabled: !!item.disabled });
    el.title = item.label; el.setAttribute('aria-label', item.label); el.dataset.id = item.id;
    if (item.id === state.current) el.setAttribute('aria-current', 'page');
    const label = h('span', 'nx-label'); label.textContent = item.label;
    el.append(icon(item.icon), label);
    const badge = state.badges.has(item.id) ? state.badges.get(item.id) : item.badge;
    if (badge !== undefined && badge !== null && badge !== '') { const b = h('span', 'nx-badge'); b.textContent = badge; el.append(b); }
    if (!item.href) el.addEventListener('click', () => { go(item); if (floating) close(); });
    return el;
  };
  const cat = (label, name, text) => { const b = h('button', 'nx-cat', { type: 'button', title: text, 'aria-label': label }), t = h('span', 'nx-label'); t.textContent = text; b.append(icon(name), t); return b; };

  const app = h('div', 'nx-app'), tray = h('aside', 'nx-sidebar nx-tray', { 'aria-label': `${cfg.brand.name}${cfg.brand.suffix ? ` ${cfg.brand.suffix}` : ''} sections` });
  const brand = h('button', 'nx-brand', { type: 'button' });
  if (cfg.brand.mark) { const m = h('span', 'nx-mark', { 'aria-hidden': 'true' }); if (typeof cfg.brand.mark === 'string') m.append(Object.assign(h('img', '', { alt: '' }), { src: cfg.brand.mark })); else m.append(cfg.brand.mark); brand.append(m); }
  const word = h('span', 'nx-wordmark'), name = h('b'); name.textContent = cfg.brand.name; word.append(name);
  if (cfg.brand.suffix) { const suffix = h('i'); suffix.textContent = cfg.brand.suffix; word.append(suffix); }
  brand.append(word);
  brand.addEventListener('click', () => { state.wide = !state.wide; remember(`nx-shell-${cfg.id}-tray`, state.wide); render(); });

  const upper = h('nav', 'nx-cats', { 'aria-label': 'Sections' }), lower = h('nav', 'nx-cats nx-cats-lower', { 'aria-label': 'More sections' }), tools = h('div', 'nx-tools');
  const cats = new Map(), singles = new Map();
  for (const it of [...(cfg.tools ?? []), cfg.settings, cfg.apps].filter(Boolean)) {   // single buttons at the foot of the rail
    const b = cat(it.label, it.icon, it.label); b.disabled = !!it.disabled; b.addEventListener('click', () => go(it)); singles.set(it.id, b); lower.append(b);
  }
  for (const s of cfg.sections) {
    const b = cat(`${s.title ?? 'Navigation'} section`, s.icon ?? s.items[0]?.icon, s.title ?? '');
    b.addEventListener('mouseenter', () => { stay(); if (!docked() && state.peek !== s.id) { state.peek = s.id; render(); } });
    b.addEventListener('mouseleave', () => { if (!docked()) peekOut(); });
    b.addEventListener('click', () => {
      state.active = s.id; if (!docked()) { stay(); state.peek = s.id; }
      render();
      if ((cfg.categoryClick ?? 'navigate') === 'navigate' && s.items.length && !s.items.some(it => it.id === state.current)) go(s.items[0]);
    });
    if (s.divider) (s.bottom ? lower : upper).append(h('span', 'nx-sep'));
    cats.set(s.id, b); (s.bottom ? lower : upper).append(b);
  }
  const profile = h('div', 'nx-profile');
  // Foot menus: one small panel beside the rail's foot, shown for the menu that is open.
  const foot = h('div', 'nx-menus'), pop = h('div', 'nx-pop', { role: 'dialog' });
  let menu = null;
  const setMenu = m => { menu = m; pop.hidden = !m; pop.replaceChildren(); if (m) { pop.setAttribute('aria-label', m.label); pop.append(m.content(() => setMenu(null))); }
    for (const b of foot.children) b.setAttribute('aria-expanded', String(b.dataset.id === m?.id)); };
  for (const m of cfg.menus ?? []) {
    const b = h('button', 'nx-cat', { type: 'button', title: m.label, 'aria-label': m.label, 'aria-haspopup': 'dialog', 'data-id': m.id }), i = h('span', 'nx-menu-icon'), t = h('span', 'nx-label');
    i.append(icon(m.icon)); if (m.dot) i.append(h('i', 'nx-dot', { 'data-connection': m.dot })); t.textContent = m.label; b.append(i, t);
    b.addEventListener('click', () => { close(); setMenu(menu?.id === m.id ? null : m); }); foot.append(b);
  }
  document.addEventListener('pointerdown', e => { if (menu && !e.target.closest?.('.nx-pop, .nx-menus')) setMenu(null); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu) setMenu(null); });
  tray.append(brand, upper, h('span', 'nx-tray-space'), tools, lower, ...(foot.childElementCount ? [foot] : []), profile);

  let shellTitle = null;
  const head = cfg.header ? h('header', 'nx-header pywebview-drag-region') : null;
  let dockBtn = null, rightBtn = null;
  if (head) {
    const tool = (name, label, onClick) => { const b = h('button', 'nx-head-btn', { type: 'button', title: label, 'aria-label': label }); b.append(icon(name)); b.addEventListener('click', onClick); return b; };
    const title = h('span', 'nx-head-title'); title.textContent = cfg.header.title ?? '';
    dockBtn = tool('sidebar-left', '', () => { state.dockWanted = !state.dockWanted; remember(`nx-shell-${cfg.id}-dock`, state.dockWanted); if (state.dockWanted && state.peek) state.active = state.peek; close(); });
    head.append(dockBtn, title);
    if (cfg.header.onNew) head.append(tool('plus', cfg.header.newLabel ?? 'New', cfg.header.onNew));
    if (cfg.header.right) { rightBtn = tool('sidebar-right', cfg.header.right.label ?? 'Show or hide the side panel', () => cfg.header.right.onToggle()); rightBtn.setAttribute('aria-pressed', String(!!cfg.header.right.open)); head.append(rightBtn); }
    shellTitle = title;
  }

  const panel = h('aside', 'nx-dock');
  panel.addEventListener('mouseenter', stay);
  panel.addEventListener('mouseleave', () => { if (!docked()) peekOut(); });
  document.addEventListener('pointerdown', e => { if (state.peek && !e.target.closest?.('.nx-fly, .nx-tray')) close(); });   // a press anywhere else shuts a floating panel
  NARROW?.addEventListener('change', () => render());
  const main = h('main', 'nx-main');
  while (root.firstChild) main.append(root.firstChild);   // the app's content, unchanged
  const status = h('footer', 'nx-status', { role: 'status' });
  pop.hidden = true;
  app.append(tray, ...(head ? [head] : []), panel, pop, main, status);
  root.append(app);

  let drawn;                                               // the panel is rebuilt only when what it shows changes
  function render(force) {
    const dock = docked(), shown = dock ? state.active : state.peek, home = sectionOf(state.current);
    app.className = `nx-app${state.wide ? ' nx-wide' : ''}${dock ? ' nx-docked' : ''}${head ? ' nx-has-header' : ''}`;
    tray.classList.toggle('nx-collapsed', !state.wide);
    brand.setAttribute('aria-expanded', String(state.wide)); brand.title = state.wide ? 'Show icons only' : 'Show section names';
    for (const [id, b] of cats) { b.setAttribute('aria-expanded', String(shown === id)); b.toggleAttribute('data-current', home === id); }
    for (const [id, b] of singles) id === state.current ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
    if (dockBtn) { const label = state.dockWanted ? 'Let the panel float' : 'Dock the panel'; dockBtn.title = label; dockBtn.setAttribute('aria-label', label); dockBtn.setAttribute('aria-pressed', String(state.dockWanted)); }
    panel.className = dock ? 'nx-dock' : 'nx-fly'; panel.hidden = !shown; panel.setAttribute('aria-label', 'Section pages');
    const key = `${shown}|${dock}|${state.current}`;
    if (!force && key === drawn) return;
    drawn = key;
    const s = cfg.sections.find(x => x.id === shown);
    panel.replaceChildren();
    if (!s) return;
    if (s.title) { const t = h('div', 'nx-panel-title'); t.textContent = s.title; panel.append(t); }
    const listed = s.items.filter(it => !it.hidden);
    let run = null, name;                                 // rows in order; a run sharing a `group` sits under a caption that folds it
    for (const it of listed) {
      if (!run || name !== (it.group ?? '')) {
        name = it.group ?? ''; run = h('div', 'nx-section-items'); panel.append(run);
        if (name) {
          const key = `nx-shell-${cfg.id}-fold-${s.id}-${name}`, shut = remembered(key, false), cap = h('button', 'nx-caption', { type: 'button', 'aria-expanded': String(!shut) }), t = h('span');
          t.textContent = name; cap.append(t, icon(shut ? 'chevron-right' : 'chevron-down'));
          cap.addEventListener('click', () => { remember(key, !shut); render(true); });
          run.append(cap); if (shut) { run = h('div', '', { hidden: true }); }
        }
      }
      run.append(row(it, !dock));
    }
    const more = s.panel?.(close, !dock); if (more) panel.append(more);
  }

  const shell = {
    main, tools, sidebar: tray,
    setCurrent(id) { state.current = id; state.active = sectionOf(id); render(); },
    setTitle(text) { if (shellTitle) shellTitle.textContent = text; },
    setRight(open) { rightBtn?.setAttribute('aria-pressed', String(!!open)); },   // the header's right-panel toggle, as the app's panel now is
    setBadge(id, value) { state.badges.set(id, value); render(true); },
    setProfile(p) {
      if (!p) { profile.replaceChildren(); return; }
      const av = h('span', 'nx-avatar', { 'aria-hidden': 'true' });
      if (typeof p.avatar === 'string') av.append(Object.assign(h('img', '', { alt: '' }), { src: p.avatar })); else if (p.avatar) av.append(p.avatar); else av.textContent = (p.name || '?').slice(0, 1);
      const text = h('span', 'nx-profile-text'), n = h('b'); n.textContent = p.name; text.append(n);
      if (p.detail) { const d = h('span'); if (p.connection) d.append(h('i', 'nx-dot', { 'data-connection': p.connection })); d.append(p.detail); text.append(d); }
      profile.title = p.detail ? `${p.name} · ${p.detail}` : p.name;
      profile.replaceChildren(av, text);
    },
    setStatus(s) {
      const dot = h('i', 'nx-dot', { 'data-connection': s.connection ?? 'local' }), n = h('span', 'nx-status-name'), m = h('span', 'nx-status-message'), c = h('span', 'nx-status-company');
      n.textContent = s.name; m.textContent = s.message ?? ''; c.textContent = s.company ?? '';
      status.replaceChildren(dot, n, m, c);
    },
  };
  render();
  shell.setProfile(cfg.profile);
  shell.setStatus(cfg.status ?? { name: `${cfg.brand.name} ${cfg.brand.suffix ?? ''}`.trim() });
  return shell;
}
