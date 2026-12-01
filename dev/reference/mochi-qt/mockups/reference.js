// Visual responses shared by the reference mockups: tabs switch, list rows highlight,
// toggle buttons press. Nothing here loads, saves or talks to the app.

// <div data-tabs><button data-show="panelId">…</button></div> shows one panel and hides its siblings.
document.querySelectorAll('[data-tabs]').forEach((bar) => {
  const buttons = [...bar.querySelectorAll('[data-show]')];
  const show = (chosen) => buttons.forEach((button) => {
    const on = button === chosen;
    button.setAttribute('aria-selected', String(on));
    document.getElementById(button.dataset.show).hidden = !on;
  });
  buttons.forEach((button) => button.addEventListener('click', () => show(button)));
  show(buttons.find((button) => button.getAttribute('aria-selected') === 'true') || buttons[0]);
});

// <select data-stack> shows the panel whose id is the chosen option's value.
document.querySelectorAll('select[data-stack]').forEach((select) => {
  const show = () => [...select.options].forEach((option) => {
    document.getElementById(option.value).hidden = option.value !== select.value;
  });
  select.addEventListener('change', show);
  show();
});

// <ul data-pick> or <tbody data-pick>: clicking a row marks it as the selected one.
document.querySelectorAll('[data-pick]').forEach((list) => {
  list.addEventListener('click', (event) => {
    const row = [...list.children].find((child) => child.contains(event.target));
    if (!row) return;
    [...list.children].forEach((child) => child.setAttribute('aria-selected', String(child === row)));
    list.dispatchEvent(new CustomEvent('picked', { detail: row }));
  });
});

// Checkable buttons (Qt's setCheckable): press and release.
document.querySelectorAll('button[data-toggle]').forEach((button) => {
  button.addEventListener('click', () => {
    button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
  });
});
