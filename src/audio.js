// All sound is synthesised: no audio files yet. Placeholder kwela-flavoured chiptune loop + SFX.
let ac = null, master = null, musicGain = null, sfxGain = null, noiseBuf = null;
let muted = false, musicOn = false, nextNoteTime = 0, step = 0, timer = null;
// player's sound settings (saved on the device)
export const prefs = Object.assign({ music: true, sfx: true, vol: 0.5 }, JSON.parse(localStorage.getItem('oom.sound') || '{}'));

export function initAudio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  ac = new (window.AudioContext || window.webkitAudioContext)();
  master = ac.createGain(); master.connect(ac.destination);
  musicGain = ac.createGain(); musicGain.connect(master);
  sfxGain = ac.createGain(); sfxGain.connect(master);
  applyPrefs();
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

function applyPrefs() {
  if (!master) return;
  master.gain.value = muted ? 0 : prefs.vol;
  musicGain.gain.value = prefs.music ? 0.28 : 0;
  sfxGain.gain.value = prefs.sfx ? 0.7 : 0;
}

export function setPrefs(p) { Object.assign(prefs, p); localStorage.setItem('oom.sound', JSON.stringify(prefs)); applyPrefs(); }

export function toggleMute() {
  muted = !muted; applyPrefs();
  return muted;
}

const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

function tone(type, freq, t, dur, vol, dest, slideTo) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.02);
}

function noise(t, dur, vol, filterFreq = 2000) {
  const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
  s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = filterFreq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f); f.connect(g); g.connect(sfxGain); s.start(t); s.stop(t + dur);
}

export function sfx(name) {
  if (!ac || muted) return;
  const t = ac.currentTime;
  switch (name) {
    case 'swing': noise(t, 0.08, 0.15, 3000); break;
    case 'hit': noise(t, 0.12, 0.5, 1400); tone('square', 180, t, 0.08, 0.2, sfxGain, 60); break;
    case 'bighit': noise(t, 0.25, 0.7, 900); tone('square', 140, t, 0.2, 0.3, sfxGain, 40); break;
    case 'hurt': tone('square', 300, t, 0.15, 0.2, sfxGain, 120); break;
    case 'jump': tone('square', 220, t, 0.15, 0.12, sfxGain, 520); break;
    case 'land': noise(t, 0.06, 0.2, 500); break;
    case 'help': [72, 76, 79, 84].forEach((m, i) => tone('triangle', mtof(m), t + i * 0.07, 0.18, 0.25, sfxGain)); break;
    case 'eat': [79, 84].forEach((m, i) => tone('square', mtof(m), t + i * 0.06, 0.1, 0.15, sfxGain)); break;
    case 'pickup': tone('square', 600, t, 0.1, 0.15, sfxGain, 900); break;
    case 'horn': [0, 0.17].forEach(d => { tone('square', 415, t + d, 0.13, 0.18, sfxGain); tone('square', 523, t + d, 0.13, 0.14, sfxGain); }); break;
    case 'blip': tone('square', 880, t, 0.03, 0.06, sfxGain); break;
    case 'power': [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => tone('square', mtof(m), t + i * 0.05, 0.4, 0.15, sfxGain)); noise(t + 0.3, 0.6, 0.4, 700); break;
    case 'go': tone('square', mtof(84), t, 0.08, 0.15, sfxGain); tone('square', mtof(88), t + 0.1, 0.12, 0.15, sfxGain); break;
    case 'clear': [72, 76, 79, 76, 79, 84].forEach((m, i) => tone('square', mtof(m), t + i * 0.12, 0.2, 0.18, sfxGain)); break;
  }
}

// --- music: 8 bars of eighth notes, I-IV-I-V | I-IV-V-I, pennywhistle-style lead ---
const LEAD = [
  79, 76, 79, 81, 79, 76, 72, 0, 77, 81, 84, 81, 77, 76, 74, 0,
  76, 79, 84, 79, 76, 74, 72, 74, 74, 79, 83, 79, 74, 71, 74, 0,
  79, 76, 79, 81, 79, 76, 72, 0, 77, 81, 84, 86, 84, 81, 77, 0,
  79, 83, 86, 83, 79, 77, 74, 71, 72, 76, 79, 84, 79, 0, 72, 0,
];
const ROOTS = [48, 53, 48, 55, 48, 53, 55, 48];
const BASS_PAT = [0, null, 7, null, 0, 0, 7, null];
const BPM = 138, EIGHTH = 60 / BPM / 2;

function schedule() {
  while (nextNoteTime < ac.currentTime + 0.12) {
    const bar = Math.floor(step / 8) % 8, i = step % 8;
    const lead = LEAD[step % 64];
    if (lead) tone('square', mtof(lead), nextNoteTime, EIGHTH * 0.9, 0.12, musicGain);
    const b = BASS_PAT[i];
    if (b !== null) tone('triangle', mtof(ROOTS[bar] + b - 12 + 12), nextNoteTime, EIGHTH * 0.8, 0.35, musicGain);
    if (i % 2 === 1) { // off-beat "chop" — the kwela skank
      const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
      s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = 6000;
      g.gain.setValueAtTime(0.12, nextNoteTime); g.gain.exponentialRampToValueAtTime(0.001, nextNoteTime + 0.05);
      s.connect(f); f.connect(g); g.connect(musicGain); s.start(nextNoteTime); s.stop(nextNoteTime + 0.06);
    }
    nextNoteTime += EIGHTH; step++;
  }
}

export function startMusic() {
  if (!ac || musicOn) return;
  musicOn = true; step = 0; nextNoteTime = ac.currentTime + 0.05;
  timer = setInterval(schedule, 25);
}
export function stopMusic() { musicOn = false; clearInterval(timer); }
