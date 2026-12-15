function fitLayout() {
  const width = document.documentElement.clientWidth;
  for (const layout of document.querySelectorAll('.layout')) {
    const mobile = layout.classList.contains('mobile');
    layout.style.zoom = Math.min(width / (mobile ? 390 : 1200), mobile ? 1.4 : 1);
    layout.style.setProperty('--mobile-display', layout.style.display || 'block');
  }
}
fitLayout();
window.addEventListener('resize', fitLayout);

function makeButton(element, activate) {
  element.setAttribute('role', 'button');
  element.tabIndex = 0;
  element.style.cursor = 'pointer';
  element.addEventListener('click', activate);
  element.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      activate();
    }
  });
}

for (const demo of document.querySelectorAll('[data-name="Point cloud demonstration"]')) {
  const controls = [...demo.querySelectorAll('[data-name="Retention ratio options"] > div, [data-name="Sampling approaches"] > div')];
  const states = demo.querySelectorAll('[data-name="Downsampled point cloud states"] > div, [data-name="Demo readout"] > div');
  let ratio = '10%';
  let approach = 'Geometry-aware';

  function update() {
    const variant = approach === 'Geometry-aware' ? 'Illustrative geometry-aware' : approach;
    for (const state of states) {
      if (!state.dataset.name.includes(' / ')) continue;
      state.hidden = state.dataset.name !== ratio + ' / ' + variant;
      state.style.top = '0';
    }
    for (const control of controls) {
      const selected = [ratio, approach].includes(control.dataset.name);
      control.setAttribute('aria-pressed', String(selected));
    }
  }
  for (const control of controls) {
    makeButton(control, () => {
      const option = control.dataset.name;
      if (option.endsWith('%')) ratio = option;
      else approach = option;
      update();
    });
  }
  update();
}

// Expand a formula while preserving the spacing of subsequent Figma sections.
for (const toggle of document.querySelectorAll('[data-name^="Toggle "]')) {
  const note = toggle.parentElement.querySelector('[data-name="Equation explanation"]');
  if (!note) continue;
  toggle.setAttribute('aria-expanded', String(!note.hidden));
  makeButton(toggle, () => {
    const expanding = note.hidden;
    note.hidden = !expanding;
    toggle.setAttribute('aria-expanded', String(expanding));
    const delta = (parseFloat(note.style.height) + 7) * (expanding ? 1 : -1);
    let section = toggle.parentElement;
    while (section && !section.classList.contains('layout')) {
      section.style.height = parseFloat(section.style.height) + delta + 'px';
      for (const sibling of section.parentElement.children) {
        if (sibling !== section && parseFloat(sibling.style.top) > parseFloat(section.style.top)) {
          sibling.style.top = parseFloat(sibling.style.top) + delta + 'px';
        }
      }
      section = section.parentElement;
    }
    if (section) section.style.minHeight = parseFloat(section.style.minHeight) + delta + 'px';
  });
}
