import { input, onFirstInput } from './input.js';
import { initAudio, startMusic } from './audio.js';
import { Game } from './game.js';
import { setupSettings, isOpen, toggleSettings } from './settings.js';
import { setupPayForward, updatePayForward, isThanksOpen } from './payforward.js';

const canvas = document.getElementById('screen');
const ctx = canvas.getContext('2d');
const game = new Game(ctx);
window.__oom = game; // handy for debugging in the console

function fit() {
  const touch = document.body.classList.contains('touch');
  const help = document.getElementById('help'); const availH = window.innerHeight - (touch || getComputedStyle(help).display === 'none' ? 0 : 30);
  let s = Math.min(window.innerWidth / 240, availH / 160);
  s = s >= 2 ? Math.floor(s) : Math.max(1, s);
  canvas.style.width = 240 * s + 'px'; canvas.style.height = 160 * s + 'px';
}
window.addEventListener('resize', fit); fit();

onFirstInput(() => {
  initAudio(); startMusic();
  // phones: go full screen and hold landscape where the browser allows it (mostly Android)
  if (document.body.classList.contains('touch') && document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {});
  }
});
const portrait = () => document.body.classList.contains('touch') && window.matchMedia('(orientation: portrait)').matches;

// what A B C D do right now, shown under the phone buttons for a few seconds
const CAPS = { 1: { a: 'PUNCH', b: 'KICK', c: 'JUMP', d: 'POWER' }, 2: { a: 'SWIM', b: 'DIVE', c: 'SWIM', d: 'POWER' }, 3: { a: 'GAS', b: 'BRAKE', c: 'HOOT', d: 'POWER' }, menu: { a: 'OK', b: 'BACK', c: '', d: '' } };
let capKey = '', capTimer = 0;
function updateCaps() {
  const inPlay = ['play', 'pause'].includes(game.scene), key = inPlay ? String(game.chapter) : 'menu';
  if (key === capKey) return;
  capKey = key; const caps = CAPS[key];
  document.querySelectorAll('#btns .b').forEach(b => { b.querySelector('small').textContent = caps[b.dataset.act] || ''; });
  const t = document.getElementById('touch'); t.classList.remove('quiet');
  clearTimeout(capTimer); if (inPlay) capTimer = setTimeout(() => t.classList.add('quiet'), 4000);
}
setupSettings(() => game.autoPause());
setupPayForward();
// switching tabs or apps pauses the fight
document.addEventListener('visibilitychange', () => { if (document.hidden) game.autoPause(); });
window.addEventListener('blur', () => game.autoPause());

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  input.poll();
  if (input.pressed('select')) toggleSettings(); // the controller's Select button opens Settings
  if (portrait()) game.autoPause();
  if (!isOpen() && !portrait() && !isThanksOpen()) game.update(dt); // the game waits while Settings, the thank-you pop-up or an upright phone is in the way
  updatePayForward(game.scene === 'title' && !isOpen());
  updateCaps();
  game.draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
