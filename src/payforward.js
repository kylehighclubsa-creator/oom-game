// Pay it forward — a standard across Kyle's apps:
// a "Pay it forward" button bottom-right on the start screen, and a thank-you pop-up once per visit.
import { input } from './input.js';

const KEY = 'oom.thanked';          // once per visit (tab session), not every time you return to the title
const box = document.getElementById('thanks');

export function isThanksOpen() { return !box.hidden; }

function close() { box.hidden = true; input.clear(); document.getElementById('screen').focus?.(); }

export function setupPayForward() {
  document.getElementById('thanks-close').addEventListener('click', close);
  box.addEventListener('click', e => { if (e.target === box) close(); });
  box.querySelector('.go').addEventListener('click', () => setTimeout(close, 300));
  // keys belong to the pop-up while it is open; Esc closes it
  window.addEventListener('keydown', e => {
    if (!isThanksOpen()) return;
    if (e.code === 'Escape') close();
    e.stopImmediatePropagation();
  }, true);
  box.addEventListener('pointerdown', e => e.stopPropagation());
  document.getElementById('payfwd').addEventListener('pointerdown', e => e.stopPropagation());
}

// called every frame: show the button on the start screen, and the pop-up the first time it appears this visit
export function updatePayForward(onTitle) {
  document.body.classList.toggle('on-title', onTitle);
  if (onTitle && !sessionStorage.getItem(KEY)) {
    sessionStorage.setItem(KEY, '1');
    setTimeout(() => { if (document.body.classList.contains('on-title')) box.hidden = false; }, 900); // after the title has a moment
  }
}
