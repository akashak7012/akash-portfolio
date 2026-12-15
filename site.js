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

// Reveal project cards once, as they reach the viewport. All content starts visible.
if ('IntersectionObserver' in window && Element.prototype.animate) {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const reveals = new Set();
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      if (!motion.matches) continue;
      const reveal = entry.target.animate(
        [{ opacity: 0.6, translate: '0 8px' }, { opacity: 1, translate: '0 0' }],
        { duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)' }
      );
      reveals.add(reveal);
      reveal.finished.catch(() => {}).finally(() => reveals.delete(reveal));
    }
  }, { threshold: 0.12 });
  for (const card of document.querySelectorAll('.layout > a[data-name], a[data-name^="Case study:"]')) {
    observer.observe(card);
  }
  motion.addEventListener('change', () => {
    if (!motion.matches) for (const reveal of reveals) reveal.cancel();
  });
}

// Keep the direct email option usable when the form provider is unavailable.
for (const form of document.querySelectorAll('.message-form')) {
  const draft = form.querySelector('.email-draft');
  if (!draft) continue;
  const recipient = draft.getAttribute('href');
  function updateDraft() {
    const { name, email, message } = Object.fromEntries(new FormData(form));
    const subject = name.trim() ? 'Portfolio inquiry from ' + name.trim() : 'Portfolio inquiry';
    const body = [message.trim(), name.trim(), email.trim()].filter(Boolean).join('\n\n');
    draft.href = recipient + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }
  form.addEventListener('input', updateDraft);
  draft.addEventListener('click', updateDraft);
}

for (const form of document.querySelectorAll('.message-form')) {
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    if (button.disabled) return;
    const status = form.querySelector('.send-status');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    const endpoint = new URL(form.action);
    endpoint.pathname = '/ajax' + endpoint.pathname;
    const payload = Object.fromEntries(new FormData(form));
    const confirmation = payload._next;
    delete payload._next;
    button.disabled = true;
    status.hidden = false;
    status.textContent = 'Sending…';
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      if (!response.ok) throw new Error('Provider unavailable');
      const result = await response.json();
      if (String(result.success) !== 'true') throw new Error('Submission unconfirmed');
      location.assign(confirmation);
    } catch {
      status.textContent = 'Delivery couldn’t be confirmed. Your message is still here. Choose “Open in email app” to send it directly.';
    } finally {
      clearTimeout(timeout);
      button.disabled = false;
    }
  });
}
