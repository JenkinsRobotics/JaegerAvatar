// The Packs space in NexusUI's shell: the same container and navigation Jaeger Agent's screen has.
import { mountAppShell } from './app-shell/app-shell.js';
import { onSay } from './api.js';
import { refresh } from './compare.js';
import { openPack } from './pack.js';
import { packList } from './packlist.js';

const PAGES = { packs: document.querySelector('#page-packs'), compare: document.querySelector('#page-compare') };
const TITLES = { packs: 'Packs', compare: 'Compare' };
const list = document.querySelector('#pack-list');       // the packs themselves are the Packs section's panel
let shut = null;                                          // closes the panel while it floats
packList(pack => { show('packs'); openPack(pack); shut?.(); });    // wired while the list is still in the page
list.remove();
const shell = mountAppShell(document.querySelector('#app'), {
  id: 'jaeger-avatar-packs', brand: { name: 'Jaeger', suffix: 'Avatar' },
  sections: [{ id: 'packs', title: 'Packs', icon: 'library', panel: (close, floating) => { shut = floating ? close : null; return list; },
    items: [{ id: 'packs', label: 'Packs', icon: 'library', hidden: true }, { id: 'compare', label: 'Compare', icon: 'layers' }] }],
  current: 'packs', onSelect: id => show(id), header: { title: TITLES.packs },
  profile: { name: 'Pack workshop', detail: 'No agent here: packs only', connection: 'local' },
  status: { name: 'Jaeger Avatar · Packs', connection: 'local', message: 'Every look is drawn by the animation module', company: 'Jenkins Robotics' },
});
function show(id) { for (const [name, page] of Object.entries(PAGES)) page.hidden = name !== id; shell.setCurrent(id); shell.setTitle(TITLES[id]); }
onSay((text, bad) => shell.setStatus({ name: 'Jaeger Avatar · Packs', connection: bad ? 'waiting' : 'local', message: text || 'Every look is drawn by the animation module', company: 'Jenkins Robotics' }));

const counted = n => shell.setBadge('compare', n || undefined);
refresh(counted);
setInterval(() => refresh(counted), 1500);
