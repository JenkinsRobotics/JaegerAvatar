// The Show mockup's three visual responses: drag the playhead, click a clip to read its cue,
// change the delivery aspect. No show is loaded, played or exported.

const lanes = document.getElementById('lanes');
const playhead = document.getElementById('playhead');
const clock = document.getElementById('clock');
const inspector = document.getElementById('inspector');
const duration = Number(document.getElementById('timeline').dataset.duration);

// Same format as the Qt tool's clock: m:ss.mmm
const stamp = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`;

function seek(event) {
  const box = lanes.getBoundingClientRect();
  const part = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
  playhead.style.left = `${part * 100}%`;
  clock.textContent = `${stamp(Math.round(part * duration))} / ${stamp(duration)}   idle`;
}

lanes.addEventListener('pointerdown', (event) => {
  if (event.target.closest('.clip')) return;   // a click on a clip selects it instead
  lanes.setPointerCapture(event.pointerId);
  seek(event);
});
lanes.addEventListener('pointermove', (event) => {
  if (lanes.hasPointerCapture(event.pointerId)) seek(event);
});

// The cue inspector, laid out as the Qt tool wrote it.
lanes.querySelectorAll('.clip').forEach((clip) => clip.addEventListener('click', () => {
  lanes.querySelectorAll('.clip').forEach((other) => other.setAttribute('aria-pressed', String(other === clip)));
  const cue = clip.dataset;
  inspector.textContent = [
    `track   ${cue.track}   (${cue.kind})`,
    `target  ${cue.target}`,
    `at      ${cue.at} ms`,
    `for     ${cue.for} ms`,
    '',
    cue.payload,
  ].join('\n');
}));

document.getElementById('aspect').addEventListener('change', (event) => {
  const frame = document.getElementById('frame');
  const [wide, tall] = event.target.value.split('/').map(Number);
  frame.style.aspectRatio = event.target.value;
  frame.style.setProperty('--r', wide / tall);   // keeps the frame 360px tall, or as wide as the panel
});
