// OOM — Dag Twee: Diepe Waters!  An auto-scrolling swim: tap to frog-kick up, let go to sink.
import { input, btn } from './input.js';
import { drawText, drawTextCentered, textWidth, wrap } from './font.js';
import { sfx } from './audio.js';
import { KHC, INK } from './art.js';

const W = 240, H = 160, SURF = 30, BED = 150;
const SPEED = 36, SINK = 150, MAXSINK = 72, STROKE = -70, POWER_TIME = 8; // each kick lifts Oom about 16 px
const SECTIONS = [{ x: 0, name: 'THE SHALLOWS' }, { x: 1000, name: 'THE SHARK NETS' }, { x: 2050, name: 'THE WRECK' }, { x: 3150, name: 'THE LOAN SHARK', boss: true }];
const ARENA = 3150;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sign = v => v < 0 ? -1 : v > 0 ? 1 : 0;
const pick = a => a[Math.floor(Math.random() * a.length)];
const TOUCH = () => document.body.classList.contains('touch');
const KEY = { stroke: () => btn('a'), power: () => btn('d') };
function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

// ------------------------------------------------------------------ the level
function buildLevel() {
  const r = rng(11), L = [];
  const coinArc = (x, y, n = 5) => { for (let i = 0; i < n; i++) L.push({ t: 'coin', x: x + i * 14, y: y - Math.sin(i / (n - 1) * Math.PI) * 14 }); };
  const gate = (x, gy, gap) => L.push({ t: 'gate', x, gy, gap });
  // 1. THE SHALLOWS: learn the stroke
  [200, 330, 470, 610, 760, 900].forEach((x, i) => coinArc(x, [100, 80, 110, 70, 95, 85][i]));
  [[280, 142], [520, 142], [840, 142]].forEach(([x, y]) => L.push({ t: 'shell', x, y }));
  [[300, 70, 14], [450, 112, 12], [600, 60, 16], [720, 104, 14], [880, 80, 18]].forEach(([x, y, a]) => L.push({ t: 'blue', x, y0: y, amp: a, ph: r() * 6 }));
  [380, 650, 960].forEach(x => L.push({ t: 'trolley', x, y: BED }));
  gate(540, 90, 66); gate(800, 72, 62);
  // 2. THE SHARK NETS: toll buoys, tighter and tighter
  for (let i = 0; i < 8; i++) {
    const x = 1100 + i * 120, gy = 60 + Math.round(r() * 60), gap = 58 - i * 1.6;
    gate(x, gy, gap); L.push({ t: 'coin', x, y: gy });
    if (i % 2) L.push({ t: 'blue', x: x + 60, y0: 50 + r() * 70, amp: 14, ph: r() * 6 });
  }
  [[1160, 95], [1520, 110], [1820, 80]].forEach(([x, end]) => L.push({ t: 'line', x: x + 55, end }));
  L.push({ t: 'shell', x: 1300, y: 142 }, { t: 'shell', x: 1660, y: 142 });
  [1250, 1700].forEach(x => L.push({ t: 'trig', x, kind: 'jetski' }));
  [1400, 1880].forEach(x => L.push({ t: 'trig', x, kind: 'gull' }));
  // 3. THE WRECK: a sunken DECEMBER+ cargo ship, swim through the hull
  let gy = 90;
  for (let i = 0; i < 10; i++) {
    const x = 2120 + i * 92; gy = clamp(gy + (r() - 0.5) * 32, 64, 116);
    const half = 30 - Math.min(i, 8) * 0.6; // gaps from 60 down to about 50 px
    L.push({ t: 'hull', x, y: SURF, w: 44, h: gy - half - SURF }, { t: 'hull', x, y: gy + half, w: 44, h: BED - (gy + half) });
    L.push({ t: 'coin', x: x + 22, y: gy });
    // price tags drift in the open water beside the route, not in it
    if (i % 2 === 1) L.push({ t: 'tag', x: x + 68, y0: gy + (gy > 90 ? -36 : 36), amp: 8, ph: r() * 6 });
  }
  L.push({ t: 'shell', x: 2600, y: 142 }, { t: 'shell', x: 3000, y: 142 });
  // the arena: one toll gate to lure the shark into
  gate(ARENA + 70, 92, 52);
  return L;
}

export class Swim {
  constructor(game) { this.g = game; this.art = game.art.sea; this.towerArt = game.art.tower; this.tmp = document.createElement('canvas'); this.tmp.width = 64; this.tmp.height = 40; this.bg = this.makeBg(); }

  start() {
    this.L = buildLevel(); this.cam = 0; this.time = 0; this.score = 0; this.deaths = 0; this.coins = 0;
    this.lekker = 0; this.power = null; this.banner = 0; this.flash = 0; this.shake = 0;
    this.parts = []; this.floats = []; this.dyn = []; this.bombs = [];
    this.cp = 0; this.sectionShown = -1; this.shark = null; this.outroT = 0;
    this.p = { sx: 50, y: 80, vy: 0, hp: 3, inv: 2, snag: 0, kickT: 0, state: 'swim', st: 0 };
    this.hint = { text: `TAP ${KEY.stroke()} (OR THE SCREEN) TO FROG-KICK UP. LET GO TO SINK. ${btn('b')} DIVES. LEFT/RIGHT TO DODGE`, t: 7 };
  }
  continueGame() { this.g.scene = 'play'; } // no game over in the sea: wipeouts restart at the checkpoint

  // ------------------------------------------------------------------ update
  update(dt) {
    this.time += dt; this.flash = Math.max(0, this.flash - dt); this.shake = Math.max(0, this.shake - dt * 20); this.banner = Math.max(0, this.banner - dt);
    if (this.hint) { this.hint.t -= dt; if (this.hint.t <= 0) this.hint = null; }
    const p = this.p;
    // scroll until the arena
    if (p.state === 'swim') this.cam = Math.min(ARENA, this.cam + SPEED * dt * (p.snag > 0 ? 0.6 : 1));
    // sections, checkpoints, the boss
    const si = SECTIONS.reduce((n, s, i) => this.cam >= s.x - 1 ? i : n, 0);
    if (si > this.sectionShown) {
      this.sectionShown = si; this.cp = si; this.secBanner = { text: SECTIONS[si].name, t: 2.4 };
      if (SECTIONS[si].boss && !this.shark) this.startBoss();
    }
    if (this.secBanner) { this.secBanner.t -= dt; if (this.secBanner.t <= 0) this.secBanner = null; }
    this.updatePlayer(dt);
    this.updateThings(dt);
    this.updatePower(dt);
    if (this.shark) this.updateShark(dt);
    for (const q of this.parts) { q.t += dt; q.x += (q.vx || 0) * dt; q.y += (q.vy || 0) * dt; }
    this.parts = this.parts.filter(q => q.t < q.life);
    for (const f of this.floats) f.t -= dt;
    this.floats = this.floats.filter(f => f.t > 0);
    if (this.outroT > 0) { this.outroT -= dt; if (this.outroT <= 0) this.g.say(OUTRO_2, () => this.g.finishDag2()); }
  }

  updatePlayer(dt) {
    const p = this.p; p.st += dt; p.inv -= dt; p.snag -= dt; p.kickT -= dt;
    if (p.state === 'wipe') {
      p.y -= 40 * dt;
      if (p.st > 1.4) this.respawn();
      return;
    }
    // D: power up, then the depth charge
    if (input.pressed('special')) this.lekkerCombo();
    const mx = (input.down('right') ? 1 : 0) - (input.down('left') ? 1 : 0);
    const pw = this.power && this.power.t > 0;
    if (input.pressed('a') || input.pressed('c') || input.pressed('up') || input.pressed('click')) { // A or C (or up, or a tap) swims
      p.vy = STROKE * (p.snag > 0 ? 0.55 : 1); p.kickT = 0.28; sfx('jump');
      for (let i = 0; i < 3; i++) this.parts.push({ t: 0, life: 0.9, x: this.cam + p.sx - 14, y: p.y + (i - 1) * 3, vx: -10 - Math.random() * 10, vy: -16 - Math.random() * 12, kind: 'bubble' });
    }
    const dive = input.down('down') || input.down('b'); // B (or down) dives
    p.vy = Math.min(MAXSINK * (dive ? 1.6 : 1), p.vy + SINK * (dive ? 1.8 : 1) * dt);
    p.y += p.vy * dt;
    if (p.y < SURF + 6) { p.y = SURF + 6; p.vy = Math.max(p.vy, 0); }
    if (p.y > BED - 6) { p.y = BED - 6; p.vy = 0; }
    p.sx = clamp(p.sx + mx * (pw ? 80 : 52) * dt - (p.snag > 0 ? 18 * dt : 0), 18, this.shark ? 220 : 170);
  }

  ox() { return this.cam + this.p.sx; }
  hitsOom(x, y, hw, hh) { const p = this.p; return Math.abs(x - this.ox()) < hw + 9 && Math.abs(y - p.y) < hh + 4; }

  hurt(why) {
    const p = this.p; if (p.inv > 0 || p.state !== 'swim') return;
    if (this.power && this.power.t > 0) return;
    p.hp--; p.inv = 1.5; p.vy = -50; this.shake = 4; sfx('hurt');
    this.float(why || 'OUCH!', KHC.magenta);
    if (p.hp <= 0) { p.state = 'wipe'; p.st = 0; this.deaths++; this.flash = 0.2; this.float('WIPEOUT!', KHC.mustard, true); }
  }

  respawn() {
    const p = this.p, cpx = SECTIONS[this.cp].x;
    this.cam = cpx; Object.assign(p, { sx: 50, y: 80, vy: 0, hp: 3, inv: 2, snag: 0, state: 'swim', st: 0 });
    this.dyn = []; this.bombs = []; this.power = null; this.lekker = Math.min(this.lekker, 60);
    for (const o of this.L) { if (o.x >= cpx - 20) { if (o.t === 'trig') o.fired = false; if (o.dead && o.t !== 'coin' && o.t !== 'shell') o.dead = false; } }
    if (this.shark) { this.shark.x = ARENA + 290; this.shark.state = 'enter'; this.shark.st = 0; this.dyn = []; }
  }

  // ------------------------------------------------------------------ the sea's contents
  updateThings(dt) {
    const p = this.p, ox = this.ox(), pw = this.power && this.power.t > 0, alive = p.state === 'swim';
    for (const o of this.L) {
      if (o.dead || o.x < this.cam - 80 || o.x > this.cam + W + 80) continue;
      switch (o.t) {
        case 'coin': case 'shell':
          if (alive && this.hitsOom(o.x, o.y, 3, 3)) { o.dead = true; this.coins++; this.score += o.t === 'shell' ? 100 : 50; this.addLekker(o.t === 'shell' ? 12 : 8); sfx('eat'); }
          break;
        case 'blue': case 'tag':
          o.y = o.y0 + Math.sin(this.time * 1.2 + o.ph) * o.amp;
          if (alive && this.hitsOom(o.x, o.y + 4, 5, 8)) { if (pw) this.smash(o); else this.hurt(o.t === 'blue' ? 'STUNG!' : 'PRICE SHOCK!'); }
          break;
        case 'trolley':
          if (alive && this.hitsOom(o.x, o.y - 6, 8, 6)) { if (pw) this.smash(o); else this.hurt('CLANG!'); }
          break;
        case 'gate': {
          const top = o.gy - o.gap / 2, bot = o.gy + o.gap / 2;
          if (alive && !pw && Math.abs(o.x - ox) < 13 && (p.y - 4 < top || p.y + 4 > bot)) this.hurt('R45 TOLL!');
          if (alive && !o.passed && ox > o.x + 12) { o.passed = true; if (o.x < ARENA) { this.score += 20; this.addLekker(4); } }
          break;
        }
        case 'hull':
          if (alive && !pw && ox + 9 > o.x && ox - 9 < o.x + o.w && p.y + 4 > o.y && p.y - 4 < o.y + o.h) this.hurt('BONK!');
          break;
        case 'line':
          if (alive && Math.abs(o.x - ox) < 6 && p.y < o.end + 3 && p.snag <= 0) { p.snag = 1.5; this.float('SNAGGED!', KHC.cream); sfx('hurt'); }
          break;
        case 'trig':
          if (!o.fired && this.cam > o.x) { o.fired = true; this.spawn(o.kind); }
          break;
      }
    }
    for (const d of this.dyn) {
      d.t += dt;
      if (d.kind === 'jetski') { d.x += d.vx * dt; d.y = SURF + 1 + Math.sin(d.t * 8) * 1; if (Math.random() < 0.5) this.parts.push({ t: 0, life: 0.5, x: d.x + 14, y: d.y + 4, vx: 30, vy: -10, kind: 'foam' }); }
      if (d.kind === 'gull') { d.x += d.vx * dt; d.y = d.t < 1.1 ? 10 + (d.t / 1.1) * 70 : d.t < 1.6 ? 80 : 80 - (d.t - 1.6) * 90; if (d.t > 2.8) d.dead = true; if (d.t > 0.9 && d.t < 1.2 && !d.splash) { d.splash = true; for (let i = 0; i < 6; i++) this.parts.push({ t: 0, life: 0.5, x: d.x, y: SURF, vx: (i - 3) * 14, vy: -20, kind: 'foam' }); } }
      if (d.kind === 'contract') { const dx = ox - d.x, dy = p.y - d.y, l = Math.hypot(dx, dy) || 1; d.vx += dx / l * 30 * dt; d.vy += dy / l * 30 * dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.t > 4) d.dead = true; }
      if (d.x < this.cam - 60 || d.x > this.cam + W + 80) d.dead = true;
      const hw = d.kind === 'jetski' ? 13 : 6, hh = d.kind === 'jetski' ? 4 : 4;
      if (!d.dead && alive && this.hitsOom(d.x, d.y + (d.kind === 'jetski' ? 4 : 0), hw, hh)) { if (pw) this.smash(d); else { this.hurt(d.kind === 'contract' ? 'SIGNED UP!' : d.kind === 'gull' ? 'SALE!' : 'VROOM!'); if (d.kind === 'contract') d.dead = true; } }
    }
    this.dyn = this.dyn.filter(d => !d.dead);
  }

  spawn(kind) {
    if (kind === 'jetski') this.dyn.push({ kind, x: this.cam + W + 30, y: SURF, vx: -60, t: 0 });
    if (kind === 'gull') this.dyn.push({ kind, x: this.cam + W - 20, y: 10, vx: -30, t: 0 });
  }

  smash(o) {
    o.dead = true; this.score += 100; this.addLekker(10); sfx('bighit'); this.shake = 3;
    for (let i = 0; i < 8; i++) this.parts.push({ t: 0, life: 0.6, x: o.x, y: o.y || SURF, vx: (Math.random() - 0.5) * 90, vy: (Math.random() - 0.5) * 90, kind: 'bit', col: pick([KHC.mustard, '#ffffff', KHC.magenta]) });
  }

  float(text, col, big) { this.floats.push({ text, x: this.p.sx, y: this.p.y - 16, t: 1.1, col, big }); }

  // ------------------------------------------------------------------ LEKKER
  addLekker(n) {
    if (this.power) return;
    const b = this.lekker; this.lekker = Math.min(100, this.lekker + n);
    if (b < 100 && this.lekker >= 100) { this.banner = 1.6; sfx('go'); this.hint = { text: `LEKKER METER FULL! PRESS ${KEY.power()} TO POWER UP`, t: 5 }; }
  }
  lekkerCombo() {
    if (this.power && this.power.t > 0 && this.power.bomb) return this.dropCharge();
    if (!this.power && this.lekker >= 100) return this.powerUp();
    if (!this.power && this.time - (this.notFullT ?? -9) > 1) { this.notFullT = this.time; this.float('FILL THE LEKKER METER FIRST', KHC.cream); }
  }
  powerUp() {
    this.power = { t: POWER_TIME, bomb: true }; this.banner = 0; this.flash = 0.35; this.shake = 6; sfx('power');
    this.floats.push({ text: 'LEKKER!', x: 120, y: 56, t: 1.3, col: KHC.mustard, big: true, screen: true });
    this.hint = { text: `TORPEDO OOM! SMASH THROUGH ANYTHING. ${KEY.power()} AGAIN FOR THE DEPTH CHARGE`, t: 5 };
  }
  dropCharge() {
    this.power.bomb = false; this.power.t = Math.min(this.power.t, 2.5);
    this.bombs.push({ x: this.ox(), y: this.p.y, t: 0 }); sfx('power');
    this.floats.push({ text: 'DEPTH CHARGE!', x: 120, y: 50, t: 1.3, col: KHC.mustard, big: true, screen: true });
  }
  updatePower(dt) {
    const pw = this.power;
    for (const b of this.bombs) {
      b.t += dt; b.y += 40 * dt;
      if (b.t > 0.8 && !b.done) {
        b.done = true; this.flash = 0.3; this.shake = 8; sfx('bighit');
        for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; this.parts.push({ t: 0, life: 0.6, x: b.x, y: b.y, vx: Math.cos(a) * 110, vy: Math.sin(a) * 110, kind: 'bit', col: pick([KHC.mustard, KHC.magenta, '#ffffff']) }); }
        for (const o of this.L) if (!o.dead && ['blue', 'tag', 'trolley'].includes(o.t) && Math.hypot(o.x - b.x, (o.y || 0) - b.y) < 70) this.smash(o);
        for (const d of this.dyn) if (Math.hypot(d.x - b.x, d.y - b.y) < 70) this.smash(d);
        if (this.shark && !this.shark.dead && Math.hypot(this.shark.x - b.x, this.shark.y - b.y) < 75) { this.shark.inv = 0; this.hitShark(2, 'BOOM!'); }
      }
    }
    this.bombs = this.bombs.filter(b => !b.done);
    if (!pw) return;
    pw.t -= dt; this.lekker = Math.max(0, 100 * pw.t / POWER_TIME);
    if (Math.random() < dt * 30) this.parts.push({ t: 0, life: 0.5, x: this.ox() - 14, y: this.p.y + (Math.random() - 0.5) * 8, vx: -40, vy: 0, kind: 'ember' });
    if (pw.t <= 0) { this.power = null; this.lekker = 0; this.float('BACK TO NORMAL OOM', KHC.cream); }
  }

  // ------------------------------------------------------------------ THE LOAN SHARK
  startBoss() {
    this.shark = { x: ARENA + 290, y: 90, vx: 0, state: 'enter', st: 0, hp: 6, maxhp: 6, inv: 0, fireT: 1.5, cycle: 0, bark: null, barkT: 0 };
    this.g.say(BOSS_2, () => { this.g.scene = 'play'; });
  }

  updateShark(dt) {
    const s = this.shark, p = this.p; if (s.dead) { s.x += 90 * dt; s.y -= 30 * dt; return; }
    s.st += dt; s.inv -= dt; s.barkT -= dt;
    const fury = 1 + (s.maxhp - s.hp) * 0.13, ox = this.ox(), gate = this.L[this.L.length - 1];
    switch (s.state) {
      case 'enter': s.x -= 80 * dt; if (s.x <= ARENA + 190) { s.state = 'patrol'; s.st = 0; this.bark(pick(['R5,000 NOW, OOM!', 'EASY TERMS!', 'SIGN HERE!'])); } break;
      case 'patrol':
        s.y += (90 + Math.sin(this.time * 1.3) * 42 - s.y) * Math.min(1, dt * 3);
        s.x += (ARENA + 190 - s.x) * Math.min(1, dt * 2);
        s.fireT -= dt * fury;
        if (s.fireT <= 0) { s.fireT = 1.7; this.dyn.push({ kind: 'contract', x: s.x - 22, y: s.y + 4, vx: -55, vy: 0, t: 0 }); sfx('swing'); }
        if (s.st > 3.6 / fury) { s.state = 'aim'; s.st = 0; this.bark(pick(['JANUARY IS COMING!', 'INTEREST!', 'PAY UP!'])); }
        break;
      case 'aim': s.y += clamp(p.y - s.y, -70 * dt, 70 * dt); if (s.st > 0.85) { s.state = 'charge'; s.st = 0; } break;
      case 'charge': {
        const before = s.x; s.x -= 215 * fury * dt;
        if (before > gate.x + 20 && s.x <= gate.x + 20) { // into the toll buoys?
          const inGap = s.y > gate.gy - gate.gap / 2 + 8 && s.y < gate.gy + gate.gap / 2 - 8;
          if (!inGap) { s.state = 'stun'; s.st = 0; s.x = gate.x + 24; this.hitShark(1, 'TOLL PAID!'); break; }
        }
        if (s.x < ARENA + 10) { s.state = 'return'; s.st = 0; s.ry = s.y < 90 ? 128 : 52; }
        break;
      }
      case 'return': s.y += clamp(s.ry - s.y, -60 * dt, 60 * dt); s.x += 95 * fury * dt; if (s.x >= ARENA + 190) { s.state = 'patrol'; s.st = 0; } break;
      case 'stun': s.y += 10 * dt; if (s.st > 1.7) { s.state = 'return'; s.st = 0; s.ry = 52; } break;
    }
    if (p.state !== 'swim') return;
    const pw = this.power && this.power.t > 0;
    const dx = Math.abs(s.x - ox), top = s.y - 12;
    if (dx < 22 && p.vy > 10 && p.y + 4 > top - 4 && p.y < top + 3) { this.hitShark(1, 'PADDA STOMP!'); p.vy = -110; return; }
    if (dx < 24 && Math.abs(s.y - p.y) < 12) {
      if (pw) { this.hitShark(1, 'TORPEDO!'); p.inv = 0.6; }
      else if (s.state !== 'stun') this.hurt('CHOMP!');
    }
  }

  bark(t) { this.shark.bark = t; this.shark.barkT = 1.7; }

  hitShark(n, label) {
    const s = this.shark; if (s.inv > 0 || s.dead) return;
    s.hp -= n; s.inv = 0.9; this.shake = 5; this.flash = 0.1; sfx('bighit'); this.score += 300; this.addLekker(12);
    this.floats.push({ text: label, x: s.x - this.cam, y: s.y - 20, t: 1, col: KHC.mustard });
    for (let i = 0; i < 6; i++) this.parts.push({ t: 0, life: 0.8, x: s.x, y: s.y, vx: (Math.random() - 0.5) * 80, vy: -20 - Math.random() * 40, kind: 'paper' });
    if (s.hp <= 0) {
      s.dead = true; this.flash = 0.4; this.shake = 8; sfx('power'); this.dyn = [];
      for (let i = 0; i < 24; i++) this.parts.push({ t: 0, life: 1.4, x: s.x, y: s.y, vx: (Math.random() - 0.5) * 140, vy: (Math.random() - 0.5) * 100, kind: 'paper' });
      this.floats.push({ text: 'LOAN DECLINED!', x: 120, y: 56, t: 2.2, col: KHC.mustard, big: true, screen: true });
      this.outroT = 2;
    } else this.bark(pick(['OUCH! FINE PRINT!', 'MY INTEREST!', 'THAT WILL COST YOU!']));
  }

  // ------------------------------------------------------------------ drawing
  makeBg() {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const sky = x.createLinearGradient(0, 0, 0, SURF); sky.addColorStop(0, '#6ac4f0'); sky.addColorStop(1, '#c8ecf8');
    x.fillStyle = sky; x.fillRect(0, 0, W, SURF);
    x.fillStyle = '#fff8d0'; x.beginPath(); x.arc(200, 18, 8, 0, 7); x.fill();
    const sea = x.createLinearGradient(0, SURF, 0, H); sea.addColorStop(0, '#3aa8d8'); sea.addColorStop(0.6, '#2a78b0'); sea.addColorStop(1, '#1a4a80');
    x.fillStyle = sea; x.fillRect(0, SURF, W, H - SURF);
    return c;
  }

  drawWorld() {
    const ctx = this.g.ctx, a = this.art, cam = this.cam, p = this.p;
    const sx = this.shake ? Math.round((Math.random() - 0.5) * this.shake) : 0, sy = this.shake ? Math.round((Math.random() - 0.5) * this.shake) : 0;
    ctx.save(); ctx.translate(sx, sy);
    ctx.drawImage(this.bg, 0, 0);
    // light rays and distant rocks (parallax)
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let i = 0; i < 5; i++) { const rx = ((i * 70 - cam * 0.2) % 300 + 300) % 300 - 30; ctx.beginPath(); ctx.moveTo(rx, SURF); ctx.lineTo(rx + 16, SURF); ctx.lineTo(rx + 46, BED); ctx.lineTo(rx + 26, BED); ctx.fill(); }
    ctx.fillStyle = '#245a8a';
    for (let x = 0; x < W; x += 2) { const wx = x + cam * 0.35; const h = 18 + Math.sin(wx / 31) * 8 + Math.sin(wx / 9) * 3; ctx.fillRect(x, BED - h, 2, h); }
    // the wreck darkens the water
    const wreck = clamp((cam - 1900) / 200, 0, 1) * (cam < 3050 ? 1 : clamp((3150 - cam) / 100, 0, 1));
    if (wreck > 0) { ctx.fillStyle = `rgba(10,20,40,${0.35 * wreck})`; ctx.fillRect(0, SURF, W, H - SURF); }
    // seabed
    ctx.fillStyle = '#e8d098'; ctx.fillRect(0, BED, W, H - BED); ctx.fillStyle = '#d0b880';
    for (let x = 0; x < W; x += 6) { const wx = Math.floor(x + cam); if (wx % 18 < 6) ctx.fillRect(x, BED + 2 + (wx % 5), 3, 1); }
    // objects
    for (const o of this.L) {
      if (o.dead || o.x < cam - 80 || o.x > cam + W + 80) continue;
      const X = Math.round(o.x - cam);
      switch (o.t) {
        case 'coin': ctx.drawImage(this.g.art.loot.coin, X - 3, Math.round(o.y - 3 + Math.sin(this.time * 3 + o.x) * 1)); break;
        case 'shell': ctx.drawImage(a.shell.c, X - 5, Math.round(o.y) - 4); break;
        case 'blue': this.blit(a.bluebottle[Math.floor(this.time * 3 + o.x) % 2], o.x, o.y + 15, 1); break;
        case 'tag': this.blit(this.towerArt.tag[Math.floor(this.time * 4 + o.x) % 2], o.x, o.y + 6, -1); drawTextCentered(ctx, 'R' + (90 + Math.floor(o.x) % 9 * 11), X + 1, Math.round(o.y) - 3, INK); break;
        case 'trolley': this.blit(this.towerArt.trolley[0], o.x, o.y, -1); break;
        case 'gate': this.drawGate(o, X); break;
        case 'hull': this.drawHull(o, X); break;
        case 'line': ctx.fillStyle = '#e8e8e8'; ctx.fillRect(X, 0, 1, o.end); ctx.fillStyle = '#c0c8d0'; ctx.fillRect(X - 2, o.end - 2, 3, 1); ctx.fillRect(X - 2, o.end - 2, 1, 4); ctx.fillStyle = KHC.magenta; ctx.fillRect(X - 1, o.end - 8, 3, 3); break;
      }
    }
    for (const d of this.dyn) {
      if (d.kind === 'jetski') this.blit(a.jetski[Math.floor(this.time * 10) % 2], d.x, d.y + 10, -1);
      if (d.kind === 'gull') this.blit(a.gull[Math.floor(this.time * 8) % 2], d.x, d.y + 5, -1);
      if (d.kind === 'contract') this.blit(a.contract, d.x, d.y + 6, 1);
    }
    for (const b of this.bombs) { const X = Math.round(b.x - cam), Y = Math.round(b.y); ctx.fillStyle = '#2a2a36'; ctx.beginPath(); ctx.arc(X, Y, 6, 0, 7); ctx.fill(); ctx.fillStyle = Math.floor(this.time * 12) % 2 ? KHC.magenta : KHC.mustard; ctx.fillRect(X - 1, Y - 9, 3, 4); drawTextCentered(ctx, '13', X + 1, Y - 2, KHC.mustard); }
    if (this.shark) this.drawShark();
    // Oom
    if (!(p.inv > 0 && p.state === 'swim' && !this.power && Math.floor(this.time * 16) % 2)) {
      const set = this.power ? a.oomK : a.oom;
      const fr = p.state === 'wipe' ? set.hurt : p.kickT > 0 ? set.kick : set.glide;
      const X = this.cam + p.sx, rot = p.state === 'wipe' ? p.st * 8 : clamp(p.vy / 260, -0.35, 0.35);
      if (this.power) { const s = this.silhouette(fr, Math.floor(this.time * 12) % 2 ? KHC.mustard : KHC.magenta); for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) this.drawRot(s, fr, X + ox, p.y + oy, rot, true); }
      this.drawRot(fr.c, fr, X, p.y, rot);
    }
    for (const q of this.parts) {
      const X = Math.round(q.x - cam), Y = Math.round(q.y), k = q.t / q.life;
      if (q.kind === 'bubble') { ctx.strokeStyle = `rgba(230,250,255,${1 - k})`; ctx.strokeRect(X, Y, 2, 2); }
      else if (q.kind === 'foam') { ctx.fillStyle = `rgba(255,255,255,${1 - k})`; ctx.fillRect(X, Y, 2, 2); }
      else if (q.kind === 'ember') { ctx.fillStyle = k < 0.5 ? KHC.mustard : KHC.magenta; ctx.fillRect(X, Y, 2, 2); }
      else if (q.kind === 'paper') { ctx.fillStyle = '#f6f3ea'; ctx.fillRect(X, Y, 3, 2); }
      else { ctx.fillStyle = q.col; ctx.fillRect(X, Y, 2, 2); }
    }
    // surface line on top
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (let x = 0; x < W; x += 2) ctx.fillRect(x, SURF + Math.round(Math.sin((x + cam) / 9 + this.time * 3)), 2, 1);
    for (const f of this.floats) drawTextCentered(ctx, f.text, f.screen ? 120 : f.x, f.y - (1.2 - f.t) * 12, f.col, f.big ? 2 : 1, INK);
    if (this.shark && !this.shark.dead && this.shark.bark && this.shark.barkT > 0) this.g.bubble(this.shark.bark, this.shark.x - cam, this.shark.y - 30);
    ctx.restore();
    if (this.secBanner) drawTextCentered(ctx, this.secBanner.text, 120, 40, KHC.cream, 2, KHC.navy);
    if (this.banner > 0) drawTextCentered(ctx, 'K@K LEKKER!', 120, 52, Math.floor(this.time * 10) % 2 ? KHC.mustard : KHC.magenta, Math.max(1, Math.round(3 * Math.min(1, (1.6 - this.banner) * 5))), INK);
    if (this.flash > 0) { ctx.fillStyle = `rgba(255,248,208,${Math.min(0.8, this.flash * 2.5)})`; ctx.fillRect(0, 0, W, H); }
  }

  drawGate(o, X) {
    const ctx = this.g.ctx, a = this.art, top = o.gy - o.gap / 2, bot = o.gy + o.gap / 2;
    ctx.fillStyle = '#c8c0a8'; ctx.fillRect(X, SURF, 1, top - SURF); ctx.fillRect(X, bot, 1, BED - bot);
    for (let y = SURF + 4; y < top - 4; y += 11) ctx.drawImage(a.buoy.c, X - 5, y);
    for (let y = bot + 2; y < BED - 4; y += 11) ctx.drawImage(a.buoy.c, X - 5, y);
    ctx.drawImage(a.buoy.c, X - 5, Math.round(top) - 8); ctx.drawImage(a.buoy.c, X - 5, Math.round(bot) - 1);
    ctx.fillStyle = KHC.magenta; ctx.fillRect(X - 9, SURF - 9, 19, 8); drawText(ctx, 'R45', X - 6, SURF - 8, KHC.cream);
  }

  drawHull(o, X) {
    const ctx = this.g.ctx;
    ctx.fillStyle = '#6a4a3a'; ctx.fillRect(X, o.y, o.w, o.h);
    ctx.fillStyle = '#8a5a3a'; ctx.fillRect(X, o.y, 3, o.h); ctx.fillStyle = '#4a3428'; ctx.fillRect(X + o.w - 3, o.y, 3, o.h);
    for (let y = o.y + 6; y < o.y + o.h - 6; y += 16) { ctx.fillStyle = '#2a3a4a'; ctx.fillRect(X + o.w / 2 - 4, y, 8, 8); ctx.fillStyle = '#8a929a'; ctx.strokeStyle = '#8a929a'; ctx.strokeRect(X + o.w / 2 - 4.5, y - 0.5, 9, 9); }
    if (o.y === SURF && o.h > 20) { ctx.fillStyle = KHC.magenta; ctx.fillRect(X + 4, o.y + o.h - 10, o.w - 8, 7); drawText(ctx, 'DEC+', X + o.w / 2 - 7, o.y + o.h - 9, KHC.cream); }
    ctx.fillStyle = 'rgba(60,140,90,0.5)'; for (let x = X + 2; x < X + o.w; x += 7) ctx.fillRect(x, o.y === SURF ? o.y + o.h - 2 : o.y, 2, 3);
  }

  drawShark() {
    const s = this.shark, a = this.art.shark, ctx = this.g.ctx;
    if (s.inv > 0 && !s.dead && Math.floor(this.time * 16) % 2) return;
    const fr = s.dead ? a.hurt : s.state === 'charge' ? a.charge : s.state === 'aim' ? a.angry : s.state === 'stun' ? a.hurt : (Math.floor(this.time * 4) % 2 ? a.swim0 : a.swim1);
    const shakeX = s.state === 'aim' ? Math.round((Math.random() - 0.5) * 2) : 0;
    this.blit(fr, s.x + shakeX, s.y + 13, s.state === 'return' || s.dead ? 1 : -1);
    if (s.state === 'stun') for (let i = 0; i < 3; i++) { const t = this.time * 4 + i * 2; ctx.fillStyle = KHC.mustard; ctx.fillRect(Math.round(s.x - this.cam + Math.cos(t) * 12), Math.round(s.y - 16 + Math.sin(t) * 3), 2, 2); }
    if (s.state === 'aim' && Math.floor(this.time * 20) % 2) { ctx.fillStyle = 'rgba(255,90,90,0.5)'; ctx.fillRect(0, Math.round(s.y), Math.round(s.x - this.cam - 24), 1); }
  }

  blit(fr, x, y, dir) { const img = dir < 0 ? fr.f : fr.c, ax = dir < 0 ? fr.w - fr.ax : fr.ax; this.g.ctx.drawImage(img, Math.round(x - this.cam - ax), Math.round(y - fr.ay)); }

  drawRot(img, fr, x, y, rot, isTmp) {
    const ctx = this.g.ctx; ctx.save(); ctx.translate(Math.round(x - this.cam), Math.round(y)); ctx.rotate(rot);
    if (isTmp) ctx.drawImage(img, 0, 0, fr.w, fr.h, -fr.ax, -fr.ay, fr.w, fr.h); else ctx.drawImage(img, -fr.ax, -fr.ay);
    ctx.restore();
  }

  silhouette(fr, col) {
    const t = this.tmp, tc = t.getContext('2d');
    tc.clearRect(0, 0, 64, 40); tc.globalCompositeOperation = 'source-over'; tc.drawImage(fr.c, 0, 0);
    tc.globalCompositeOperation = 'source-in'; tc.fillStyle = col; tc.fillRect(0, 0, 64, 40); tc.globalCompositeOperation = 'source-over';
    return t;
  }

  drawHUD() {
    const ctx = this.g.ctx, blink = Math.floor(this.time * 8) % 2, full = this.lekker >= 100 && !this.power;
    ctx.fillStyle = 'rgba(26,20,32,0.82)'; ctx.fillRect(0, 0, W, 13);
    drawText(ctx, 'OOM', 4, 4, KHC.mustard);
    for (let i = 0; i < 3; i++) { ctx.fillStyle = i < this.p.hp ? KHC.sage : KHC.navy; ctx.fillRect(18 + i * 7, 4, 5, 5); }
    drawText(ctx, 'LEKKER', 44, 4, (full || this.power) && blink ? KHC.mustard : KHC.magenta);
    this.g.bar(70, 4, 66, this.lekker / 100, full || this.power ? (blink ? KHC.mustard : KHC.magenta) : KHC.magenta);
    if (this.power && this.power.bomb) drawText(ctx, '13', 140, 4, KHC.mustard);
    // progress to the shark
    const prog = clamp(this.cam / ARENA, 0, 1);
    ctx.fillStyle = KHC.navy; ctx.fillRect(152, 5, 50, 3); ctx.fillStyle = KHC.sage; ctx.fillRect(152, 5, Math.round(50 * prog), 3);
    for (const s of SECTIONS.slice(1)) { ctx.fillStyle = KHC.cream; ctx.fillRect(152 + Math.round(50 * s.x / ARENA), 4, 1, 5); }
    const sc = String(this.score).padStart(5, '0'); drawText(ctx, sc, W - 4 - textWidth(sc), 4, KHC.cream);
    if (this.shark && !this.shark.dead) {
      ctx.fillStyle = 'rgba(26,20,32,0.82)'; ctx.fillRect(0, H - 9, W, 9);
      drawText(ctx, 'LOAN SHARK', 4, H - 7, KHC.mustard);
      this.g.bar(48, H - 7, 186, this.shark.hp / this.shark.maxhp, '#e04040');
    }
    if (this.hint && this.g.scene === 'play') {
      const lines = wrap(this.hint.text, 54);
      ctx.fillStyle = 'rgba(48,54,66,0.92)'; ctx.fillRect(4, 15, W - 8, lines.length * 7 + 5);
      ctx.fillStyle = KHC.magenta; ctx.fillRect(4, 15, 2, lines.length * 7 + 5);
      lines.forEach((l, i) => drawText(ctx, l, 10, 18 + i * 7, KHC.cream));
    }
  }
}

const S = (who, text) => ({ who, text });
export const INTRO_2 = [
  S(null, 'DAG TWEE. THE BEACH. 32 DEGREES IN THE SHADE.'),
  S('oom', 'NOTHING A SWIM CAN\'T FIX.'),
  S('max', 'WELCOME TO OCEAN+! SWIMMING IS NOW R45 PER WAVE.'),
  S('max', 'CAN\'T AFFORD IT? MY FRIEND OUT PAST THE SHARK NETS DOES LOANS.'),
  S(null, 'SOMETHING WITH A TIE AND A BRIEFCASE CIRCLES IN THE DEEP.'),
  S('oom', 'A LOAN SHARK. IN THE ACTUAL SEA.'),
  S('oom', 'RIGHT. PADDA BEEN, DON\'T FAIL ME NOW.'),
];
const BOSS_2 = [
  S('shark', 'R5,000 NOW, OOM! EASY TERMS! SIGN HERE!'),
  S('oom', 'AND IN JANUARY?'),
  S('shark', 'R50,000. PLUS INTEREST. PLUS INTEREST ON THE INTEREST.'),
  S('oom', 'NEE DANKIE.'),
];
const OUTRO_2 = [
  S('shark', 'FINE! KEEP YOUR MONEY! JANUARY WILL GET YOU ANYWAY!'),
  S(null, 'THE LOAN SHARK SWIMS OFF, TRAILING TORN CONTRACTS.'),
  S('oom', 'LEKKER. NOW WHERE ARE MY SLOPS?'),
  S('max', 'ENJOY THE SWIM, OOM. THE PRICES ARE ALREADY ON THE N2.'),
  S('oom', 'THEN OOM IS GOING FOR A DRIVE.'),
];
