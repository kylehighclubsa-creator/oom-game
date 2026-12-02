// One control scheme for everything: a D-pad (or joystick) plus four buttons A B C D, Start and Select.
// Keyboard and controller buttons are remappable in Settings and saved on the device.
// Older code names still work: punch = A, kick = B, jump = C, special = D.
export const BUTTONS = ['up', 'down', 'left', 'right', 'a', 'b', 'c', 'd', 'start'];
const ACTIONS = [...BUTTONS, 'select', 'mute', 'click'];
const ALIAS = { punch: 'a', kick: 'b', jump: 'c', special: 'd' };

export const DEFAULT_KEYS = {
  up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  a: ['KeyJ'], b: ['KeyK'], c: ['KeyU'], d: ['KeyI'], start: ['Enter', 'Escape'],
};
export const DEFAULT_PAD = { a: 0, b: 1, c: 2, d: 3, start: 9 }; // face buttons: bottom, right, left, top
// each direction is a list of sources: { b: button } or { x: axis, s: +1 / -1 }. Default: D-pad and left stick.
const DPAD = { up: { b: 12 }, down: { b: 13 }, left: { b: 14 }, right: { b: 15 } };
const STICK = { up: { x: 1, s: -1 }, down: { x: 1, s: 1 }, left: { x: 0, s: -1 }, right: { x: 0, s: 1 } };
export const DIR_PRESETS = {
  both: Object.fromEntries(Object.keys(DPAD).map(d => [d, [DPAD[d], STICK[d]]])),
  dpad: Object.fromEntries(Object.keys(DPAD).map(d => [d, [DPAD[d]]])),
  stick: Object.fromEntries(Object.keys(DPAD).map(d => [d, [STICK[d]]])),
};
DEFAULT_PAD.dir = structuredClone(DIR_PRESETS.both);
const PAD_SELECT = 8;

function load(key, def) { try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return structuredClone(v ? { ...def, ...v } : def); } catch { return structuredClone(def); } } // copies, so the defaults never change
export const bindings = { keys: load('oom.keys', DEFAULT_KEYS), pad: load('oom.pad', DEFAULT_PAD) };
if (typeof bindings.pad.dirs === 'string') { bindings.pad.dir = structuredClone(DIR_PRESETS[bindings.pad.dirs] || DIR_PRESETS.both); delete bindings.pad.dirs; } // older saves
function save() { localStorage.setItem('oom.keys', JSON.stringify(bindings.keys)); localStorage.setItem('oom.pad', JSON.stringify(bindings.pad)); }

export function bindKey(action, code) {
  for (const a of BUTTONS) bindings.keys[a] = (bindings.keys[a] || []).filter(c => c !== code); // a key does one job
  bindings.keys[action] = [code]; save();
}
export function bindPad(action, index) {
  for (const a of ['a', 'b', 'c', 'd', 'start']) if (bindings.pad[a] === index) bindings.pad[a] = -1;
  bindings.pad[action] = index; save();
}
export function setPadDirs(mode) { bindings.pad.dir = structuredClone(DIR_PRESETS[mode]); save(); }
export function bindPadDir(dir, src) { bindings.pad.dir[dir] = [src]; save(); }
export function padDirMode() { const cur = JSON.stringify(bindings.pad.dir); return Object.keys(DIR_PRESETS).find(k => JSON.stringify(DIR_PRESETS[k]) === cur) || 'custom'; }
// on-screen name of a direction source
export function padSrcName(src) {
  if (src.b !== undefined) return { 12: 'D-PAD UP', 13: 'D-PAD DOWN', 14: 'D-PAD LEFT', 15: 'D-PAD RIGHT' }[src.b] || `BUTTON ${src.b}`;
  const stick = src.x < 2 ? 'STICK' : src.x < 4 ? 'R-STICK' : `AXIS ${src.x}`;
  const dir = src.x % 2 === 0 ? (src.s < 0 ? 'LEFT' : 'RIGHT') : (src.s < 0 ? 'UP' : 'DOWN');
  return src.x < 4 ? `${stick} ${dir}` : `${stick}${src.s < 0 ? '-' : '+'}`;
}
// for Settings: everything a pad is doing right now (buttons held, axes pushed)
export function padState() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [], b = new Set(), ax = [];
  for (const p of pads) if (p) { p.buttons.forEach((x, i) => { if (x.pressed) b.add(i); }); p.axes.forEach((v, i) => { ax[i] = Math.abs(v) > Math.abs(ax[i] || 0) ? v : (ax[i] || 0); }); }
  return { b, ax };
}
export function resetBindings() { bindings.keys = structuredClone(DEFAULT_KEYS); bindings.pad = structuredClone(DEFAULT_PAD); save(); }

// what to call a key on screen: "J", "SPACE", "UP"...
export function keyName(code) {
  if (!code) return '?';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Arrow')) return code.slice(5).toUpperCase();
  return { Space: 'SPACE', Enter: 'ENTER', Escape: 'ESC', ShiftLeft: 'SHIFT', ShiftRight: 'SHIFT', ControlLeft: 'CTRL', Tab: 'TAB', Backspace: 'BKSP' }[code] || code.toUpperCase();
}

const held = new Set();   // keyboard codes held right now
const taps = new Set();   // actions pressed since the last frame, so quick taps are never lost
const touch = new Set();
let now = {}, prev = {}, anyCb = null;
export let lastDevice = 'keys';
let capture = null;       // a Settings rebind waiting for the next key

export function onFirstInput(cb) { anyCb = cb; }
function fireAny() { if (anyCb) { const c = anyCb; anyCb = null; c(); } }
export function captureNextKey(cb) { capture = cb; }

function actionsForCode(code) { return BUTTONS.filter(a => (bindings.keys[a] || []).includes(code)); }

window.addEventListener('keydown', e => {
  if (capture) { e.preventDefault(); const cb = capture; capture = null; cb(e.code); return; }
  lastDevice = 'keys';
  if (e.code === 'KeyM') { if (!e.repeat) taps.add('mute'); e.preventDefault(); }
  const acts = actionsForCode(e.code);
  if (acts.length) { e.preventDefault(); held.add(e.code); if (!e.repeat) acts.forEach(a => taps.add(a)); }
  fireAny();
});
window.addEventListener('keyup', e => { held.delete(e.code); });
window.addEventListener('blur', () => held.clear());

// clicking / tapping the game screen: starts, skips text, unpauses, picks a Dag card
export const pointer = { x: 0, y: 0 };
window.addEventListener('pointerdown', e => {
  if (e.target && e.target.id === 'screen') {
    const r = e.target.getBoundingClientRect();
    pointer.x = (e.clientX - r.left) / r.width * 240; pointer.y = (e.clientY - r.top) / r.height * 160;
    taps.add('click'); fireAny(); window.focus();
  }
});

// ---- touch: joystick on the left, A B C D diamond on the right ----
function setupTouch() {
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  if (!isTouch) return;
  document.body.classList.add('touch');
  const stick = document.getElementById('stick'), nub = document.getElementById('nub');
  let stickId = null;
  const dirs = ['left', 'right', 'up', 'down'];
  function updateStick(t) {
    const r = stick.getBoundingClientRect();
    let dx = t.clientX - (r.left + r.width / 2), dy = t.clientY - (r.top + r.height / 2);
    const len = Math.hypot(dx, dy), max = r.width / 2;
    if (len > max) { dx = dx / len * max; dy = dy / len * max; }
    nub.style.transform = `translate(${dx}px, ${dy}px)`;
    dirs.forEach(d => touch.delete(d));
    const dead = 14;
    if (dx < -dead) touch.add('left'); if (dx > dead) touch.add('right');
    if (dy < -dead) touch.add('up'); if (dy > dead) touch.add('down');
  }
  stick.addEventListener('touchstart', e => { e.preventDefault(); fireAny(); lastDevice = 'touch'; const t = e.changedTouches[0]; stickId = t.identifier; updateStick(t); }, { passive: false });
  stick.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === stickId) updateStick(t); }, { passive: false });
  const endStick = e => { for (const t of e.changedTouches) if (t.identifier === stickId) { stickId = null; nub.style.transform = ''; dirs.forEach(d => touch.delete(d)); } };
  stick.addEventListener('touchend', endStick); stick.addEventListener('touchcancel', endStick);
  document.querySelectorAll('#btns .b').forEach(b => {
    const act = b.dataset.act;
    b.addEventListener('touchstart', e => { e.preventDefault(); fireAny(); lastDevice = 'touch'; touch.add(act); taps.add(act); b.classList.add('on'); }, { passive: false });
    const up = e => { e.preventDefault(); touch.delete(act); b.classList.remove('on'); };
    b.addEventListener('touchend', up, { passive: false }); b.addEventListener('touchcancel', up, { passive: false });
  });
}
setupTouch();

// ---- controller ----
let padPrev = [];
export function padButtonsDown() { // for Settings: which buttons are held on any pad
  const out = new Set(), pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const p of pads) if (p) p.buttons.forEach((b, i) => { if (b.pressed) out.add(i); });
  return out;
}
function readPad(set) {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const p of pads) {
    if (!p) continue;
    const b = i => i >= 0 && p.buttons[i] && p.buttons[i].pressed;
    for (const d of ['up', 'down', 'left', 'right']) // each direction: any of its bound buttons / stick directions
      if ((bindings.pad.dir[d] || []).some(src => src.b !== undefined ? b(src.b) : (p.axes[src.x] || 0) * src.s > 0.4)) set.add(d);
    for (const a of ['a', 'b', 'c', 'd', 'start']) if (b(bindings.pad[a])) set.add(a);
    if (b(PAD_SELECT)) set.add('select');
  }
  if (set.size) { lastDevice = 'pad'; fireAny(); }
}

export const input = {
  poll() {
    prev = now; now = {};
    const pad = new Set(); readPad(pad);
    this.tapped = new Set(taps); taps.clear();
    for (const a of ACTIONS) now[a] = touch.has(a) || pad.has(a) || this.tapped.has(a) || (BUTTONS.includes(a) && (bindings.keys[a] || []).some(c => held.has(c)));
  },
  tapped: new Set(),
  down(a) { a = ALIAS[a] || a; return !!now[a]; },
  pressed(a) { a = ALIAS[a] || a; return this.tapped.has(a) || (!!now[a] && !prev[a]); },
  anyPressed() { return ['a', 'b', 'c', 'start', 'click'].some(a => this.pressed(a)); },
  clear() { taps.clear(); held.clear(); now = {}; prev = {}; },
};

// How to name a button in hints, for whatever the player is using: "A (J)" on keyboard, "A" on a pad or phone.
export function btn(a) {
  const L = a.toUpperCase();
  if (lastDevice !== 'keys' || document.body.classList.contains('touch')) return L;
  return `${L} (${keyName((bindings.keys[a] || [])[0])})`;
}
