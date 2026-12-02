// The settings gear: sound, controls (remapping) and about. Opening it pauses the game.
import { prefs, setPrefs } from './audio.js';
import { input, bindings, bindKey, bindPad, bindPadDir, resetBindings, setPadDirs, padDirMode, padSrcName, padState, keyName } from './input.js';

const panel = document.getElementById('settings');
const gear = document.getElementById('gear');
let onOpen = () => {};
let waiting = null; // { action, el, kind: 'key' | 'pad' }

export function isOpen() { return !panel.hidden; }
function open() { panel.hidden = false; onOpen(); renderBinds(); document.getElementById('set-close').focus(); }
function close() { cancelWait(); panel.hidden = true; input.clear(); gear.focus(); }
export function toggleSettings() { isOpen() ? close() : open(); }

function showTab(name) {
  panel.querySelectorAll('[role=tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === name)));
  panel.querySelectorAll('section[data-pane]').forEach(s => { s.hidden = s.dataset.pane !== name; });
}

// ---------------------------------------------------------------- remapping
const ROWS = [['up', 'Up'], ['down', 'Down'], ['left', 'Left'], ['right', 'Right'], ['a', 'A'], ['b', 'B'], ['c', 'C'], ['d', 'D'], ['start', 'Start (pause)']];
const DIRS = ['up', 'down', 'left', 'right'];

function renderBinds() {
  const body = document.getElementById('bind-rows'); body.innerHTML = '';
  for (const [act, label] of ROWS) {
    const tr = document.createElement('tr');
    const keys = (bindings.keys[act] || []).map(keyName).join(' / ') || 'NOT SET';
    const pad = DIRS.includes(act) ? (bindings.pad.dir[act] || []).map(padSrcName).join(' / ').replace(/D-PAD (UP|DOWN|LEFT|RIGHT) \/ STICK \1/, 'D-PAD / STICK') || 'NOT SET' : bindings.pad[act] >= 0 ? `BUTTON ${bindings.pad[act]}` : 'NOT SET';
    tr.innerHTML = `<td>${label}</td><td><button class="bind" data-kind="key" data-act="${act}">${keys}</button></td>` +
      `<td><button class="bind" data-kind="pad" data-act="${act}">${pad}</button></td>`;
    body.appendChild(tr);
  }
  document.getElementById('pad-dirs').value = padDirMode();
  body.querySelectorAll('.bind').forEach(b => b.addEventListener('click', () => startWait(b)));
}

function cancelWait() { if (waiting) { waiting = null; renderBinds(); } }

function startWait(el) {
  const act = el.dataset.act, kind = el.dataset.kind;
  cancelWait();
  waiting = { act, kind }; el.classList.add('wait');
  el.textContent = kind === 'key' ? 'PRESS A KEY…' : DIRS.includes(act) ? 'PRESS OR PUSH…' : 'PRESS A BUTTON…';
  if (kind === 'pad') {
    const start = padState(), held = new Set(start.b), t0 = performance.now();
    const poll = () => {
      if (!waiting || waiting.kind !== 'pad') return;
      const now = padState();
      let src = null;
      for (const i of now.b) if (!held.has(i)) { src = { b: i }; break; }
      if (!src && DIRS.includes(act)) now.ax.forEach((v, i) => { if (!src && Math.abs(v) > 0.6 && Math.abs(start.ax[i] || 0) < 0.3) src = { x: i, s: Math.sign(v) }; });
      if (src) {
        if (DIRS.includes(act)) bindPadDir(act, src);
        else if (src.b !== undefined) bindPad(act, src.b);
        waiting = null; renderBinds(); return;
      }
      for (const i of [...held]) if (!now.b.has(i)) held.delete(i);
      if (performance.now() - t0 > 8000) { cancelWait(); return; }
      setTimeout(poll, 16);
    };
    setTimeout(poll, 16);
  }
}

export function setupSettings(pauseGame) {
  onOpen = pauseGame;
  const music = document.getElementById('set-music'), sfx = document.getElementById('set-sfx'), vol = document.getElementById('set-vol');
  music.checked = prefs.music; sfx.checked = prefs.sfx; vol.value = Math.round(prefs.vol * 100);
  music.addEventListener('change', () => setPrefs({ music: music.checked }));
  sfx.addEventListener('change', () => setPrefs({ sfx: sfx.checked }));
  vol.addEventListener('input', () => setPrefs({ vol: vol.value / 100 }));
  document.getElementById('bind-reset').addEventListener('click', () => { resetBindings(); cancelWait(); renderBinds(); });
  document.getElementById('pad-dirs').addEventListener('change', e => { setPadDirs(e.target.value); renderBinds(); });

  gear.addEventListener('click', toggleSettings);
  document.getElementById('set-close').addEventListener('click', close);
  panel.addEventListener('click', e => { if (e.target === panel) close(); });
  panel.querySelectorAll('[role=tab]').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
  // keys belong to the panel while it is open: a waiting rebind takes the key, Esc cancels or closes
  window.addEventListener('keydown', e => {
    if (!isOpen()) return;
    if (waiting && waiting.kind === 'key') {
      e.preventDefault();
      if (e.code === 'Escape') cancelWait(); else { bindKey(waiting.act, e.code); waiting = null; renderBinds(); }
    } else if (e.code === 'Escape') { if (waiting) cancelWait(); else close(); }
    e.stopImmediatePropagation();
  }, true);
  panel.addEventListener('pointerdown', e => e.stopPropagation());
  gear.addEventListener('pointerdown', e => e.stopPropagation());
}
