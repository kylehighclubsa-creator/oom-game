// SHELVED (2026-11-28): Kyle replaced the tower climber with Dag Twee: Diepe Waters (swim.js).
// Kept here in case it comes back as a later chapter. Not loaded by the game.
// OOM — Dag 2: Aftree?  A single-screen tower climber up the DECEMBER+ tower.
import { input } from './input.js';
import { drawText, drawTextCentered, textWidth, wrap } from './font.js';
import { sfx } from './audio.js';
import { KHC, INK } from './art.js';

const W = 240, H = 160, G = 520, JUMP = 150, WALK = 48, CLIMB = 30, CLIMB2 = 64, HANG = 34;
const POWER_TIME = 8;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sign = v => v < 0 ? -1 : v > 0 ? 1 : 0;
const pick = a => a[Math.floor(Math.random() * a.length)];
const TOUCH = () => document.body.classList.contains('touch');
const KEY = { act: () => TOUCH() ? 'HIT' : 'J', jump: () => TOUCH() ? 'JUMP' : 'L' };

// ------------------------------------------------------------------ the three screens
// Platforms: feet stand at y. Pipes connect a floor (top) to the floor below (bottom).
const SCREENS = [
  { // 1. THE STAIRWELL
    name: 'THE STAIRWELL', theme: 'stairs', ticket: [400, 270],
    start: { x: 220, y: 152 }, goal: { x1: 214, y: 40, label: 'LIFT >' },
    plats: [
      { x1: 0, x2: 240, y: 152 }, { x1: 0, x2: 196, y: 124 },
      { x1: 44, x2: 120, y: 96 }, { x1: 150, x2: 240, y: 96 },
      { x1: 0, x2: 196, y: 68 }, { x1: 44, x2: 240, y: 40 },
    ],
    pipes: [
      { x: 170, top: 124, bottom: 152 }, { x: 22, top: 124, bottom: 152 },
      { x: 60, top: 96, bottom: 124, double: true }, { x: 182, top: 96, bottom: 124 },
      { x: 70, top: 68, bottom: 96, double: true }, { x: 176, top: 68, bottom: 96 },
      { x: 120, top: 40, bottom: 68 },
    ],
    ropes: [{ y: 76, x1: 114, x2: 156 }],
    lifts: [],
    foes: [{ k: 'tag', x: 40, y: 124, x1: 30, x2: 150 }, { k: 'tag', x: 100, y: 68, x1: 20, x2: 150 }],
    trolleys: { x: 60, y: 40, vx: -42, every: 3.4 },
    phones: [], clips: [],
    coins: [[200, 140], [120, 112], [60, 84], [200, 84], [135, 66], [30, 56], [160, 56], [90, 28]],
    items: [{ k: 'pot', x: 150, y: 68 }, { k: 'cooler', x: 230, y: 96 }],
    hint: () => `UP/DOWN TO CLIMB. TWO PIPES SIDE BY SIDE = FASTER! ${KEY.jump()} TO JUMP`,
  },
  { // 2. THE LIFT SHAFT
    name: 'THE LIFT SHAFT', theme: 'shaft', ticket: [270, 140],
    start: { x: 16, y: 152 }, goal: { x1: 222, y: 36, label: 'ROOF >' },
    plats: [
      { x1: 0, x2: 240, y: 152 }, { x1: 0, x2: 70, y: 112 }, { x1: 172, x2: 240, y: 112 },
      { x1: 0, x2: 58, y: 72 }, { x1: 184, x2: 240, y: 72 }, { x1: 164, x2: 240, y: 36 },
    ],
    pipes: [{ x: 30, top: 112, bottom: 152, kind: 'cable' }, { x: 212, top: 72, bottom: 112, kind: 'cable' }, { x: 40, top: 72, bottom: 112, kind: 'cable' }],
    ropes: [],
    lifts: [{ x1: 76, x2: 112, y: 152, min: 64, max: 152, v: -22 }, { x1: 124, x2: 158, y: 40, min: 36, max: 118, v: 20 }], // opposite directions: they cross every few seconds
    foes: [{ k: 'tag', x: 120, y: 152, x1: 70, x2: 220 }, { k: 'tag', x: 200, y: 112, x1: 176, x2: 236 }],
    trolleys: null,
    phones: [{ x: 230, y: 72, dir: -1, every: 2.8 }, { x: 10, y: 72, dir: 1, every: 3.6, offset: 1.4 }],
    clips: [{ y: 94, vx: 28 }, { y: 50, vx: -34 }],
    coins: [[50, 140], [20, 100], [93, 120], [93, 90], [147, 90], [147, 60], [205, 100], [30, 60], [210, 24]],
    items: [{ k: 'cooler', x: 12, y: 112 }, { k: 'fax', x: 230, y: 112 }],
    hint: () => 'RIDE THE LIFTS. R20 PER FLOOR... ON THE HOUSE TODAY. MIND THE HOLD MUSIC!',
  },
  { // 3. THE ROOF — THE Q
    name: 'THE ROOF', theme: 'roof', ticket: [140, 1],
    start: { x: 40, y: 108 }, goal: null, boss: true,
    plats: [{ x1: 0, x2: 240, y: 152 }, { x1: 16, x2: 96, y: 108 }, { x1: 144, x2: 224, y: 108 }, { x1: 84, x2: 156, y: 68 }],
    pipes: [{ x: 24, top: 108, bottom: 152, kind: 'ladder' }, { x: 216, top: 108, bottom: 152, kind: 'ladder' }, { x: 92, top: 68, bottom: 108, kind: 'ladder' }, { x: 148, top: 68, bottom: 108, kind: 'ladder' }],
    ropes: [], lifts: [], foes: [], trolleys: null, phones: [], clips: [],
    coins: [[56, 96], [184, 96], [120, 56]],
    items: [{ k: 'fax', x: 104, y: 68, respawn: true }, { k: 'fax', x: 136, y: 68, respawn: true }],
    hint: () => `DROP THE FAX MACHINES ON THE Q'S HEAD (${KEY.act()}), OR STOMP IT!`,
  },
];

export class Tower {
  constructor(game) {
    this.g = game; this.art = game.art.tower;
    this.bgs = SCREENS.map((s, i) => this.makeBg(s, i));
    this.tmp = document.createElement('canvas'); this.tmp.width = 40; this.tmp.height = 40;
  }

  // ------------------------------------------------------------------ setup
  start() {
    this.lives = 3; this.score = 0; this.deaths = 0; this.continues = 0; this.time = 0;
    this.lekker = 0; this.power = null; this.banner = 0; this.coins = null; this.pendAct = 0;
    this.loadScreen(0);
  }

  loadScreen(i) {
    const S = SCREENS[i];
    this.screen = i; this.S = S;
    this.plats = S.plats.map(p => ({ ...p }));
    this.lifts = S.lifts.map(l => ({ ...l, lift: true }));
    this.foes = S.foes.map(f => ({ ...f, vx: 22 * (Math.random() < 0.5 ? -1 : 1), t: 0 }));
    for (const c of S.clips) this.foes.push({ k: 'clip', x: c.vx > 0 ? 0 : W, y: c.y, by: c.y, vx: c.vx, t: Math.random() * 6 });
    this.coins = this.coins && this.coins.screen === i ? this.coins : Object.assign(S.coins.map(([x, y]) => ({ x, y })), { screen: i });
    this.items = S.items.map(it => ({ ...it, home: { x: it.x, y: it.y }, state: 'rest', vx: 0, vy: 0 }));
    this.notes = []; this.parts = []; this.floats = []; this.bombs = [];
    this.trolleyT = 1.2; this.phoneT = S.phones.map(ph => ph.offset || 0.5);
    this.p = { x: S.start.x, y: S.start.y, vx: 0, vy: 0, dir: i === 0 ? -1 : 1, state: 'ground', st: 0, plat: null, pipe: null, rope: null, carry: null, slow: 0, inv: 1.5 };
    this.p.plat = this.platAt(this.p.x, this.p.y);
    this.bestY = this.p.y; this.shake = 0; this.flash = 0;
    this.q = S.boss ? this.makeQ() : null; this.outroT = 0;
    this.hint = { text: S.hint(), t: 6 };
    this.seenItem = this.seenItem || false;
  }

  makeQ() { return { hx: 200, hy: 140, vx: -50, mode: 'slither', mt: 2.5, hp: 6, maxhp: 6, inv: 0, trail: [], dead: false, bark: 'PLEASE WAIT!', barkT: 2 }; }

  continueGame() { this.lives = 3; this.continues++; this.power = null; this.lekker = 0; this.loadScreen(this.screen); this.g.scene = 'play'; }

  allPlats() { return this.plats.concat(this.lifts); }
  platAt(x, y) { return this.allPlats().find(p => x >= p.x1 - 3 && x <= p.x2 + 3 && Math.abs(p.y - y) < 1.5); }
  onPlat(p, x) { return p && x >= p.x1 - 3 && x <= p.x2 + 3; }

  // ------------------------------------------------------------------ update
  update(dt) {
    this.time += dt;
    this.flash = Math.max(0, this.flash - dt); this.shake = Math.max(0, this.shake - dt * 20);
    this.banner = Math.max(0, this.banner - dt);
    if (this.hint) { this.hint.t -= dt; if (this.hint.t <= 0) this.hint = null; }
    for (const l of this.lifts) { // lifts stop at each end for a moment, like a real lift
      if (l.wait > 0) { l.wait -= dt; continue; }
      l.y += l.v * dt;
      if (l.y < l.min) { l.y = l.min; l.v = Math.abs(l.v); l.wait = 1.5; }
      if (l.y > l.max) { l.y = l.max; l.v = -Math.abs(l.v); l.wait = 1.5; }
    }
    this.updatePlayer(dt);
    if (this.p.state !== 'power') {
      this.updateFoes(dt); this.updateItems(dt); this.updateQ(dt);
    }
    this.updatePower(dt);
    if (this.outroT > 0) { this.outroT -= dt; if (this.outroT <= 0) this.g.say(OUTRO_2, () => this.g.finishDag2()); }
    for (const p of this.parts) { p.t += dt; p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; if (p.g) p.vy += p.g * dt; }
    this.parts = this.parts.filter(p => p.t < p.life);
    for (const f of this.floats) f.t -= dt;
    this.floats = this.floats.filter(f => f.t > 0);
    // progress ticket: how high you've climbed
    if (this.p.state !== 'dead') this.bestY = Math.min(this.bestY, this.p.y);
  }

  ticket() {
    const [a, b] = this.S.ticket;
    if (this.q) return this.q.dead ? 1 : Math.round(a - (a - b) * (1 - this.q.hp / this.q.maxhp) * 0.95);
    const f = clamp((this.S.start.y - this.bestY) / (this.S.start.y - this.S.goal.y), 0, 1);
    return Math.round(a - (a - b) * f);
  }

  updatePlayer(dt) {
    const p = this.p; p.st += dt; p.inv -= dt; p.slow -= dt;
    const mx = (input.down('right') ? 1 : 0) - (input.down('left') ? 1 : 0);
    const my = (input.down('down') ? 1 : 0) - (input.down('up') ? 1 : 0);
    const pw = this.power && this.power.t > 0, mul = pw ? 1.6 : p.slow > 0 ? 0.5 : 1;
    // J or K picks up / drops. J+K together powers up, then again for the Bonus Bomb.
    // A lone J or K waits 0.12 s in case it's half of a J+K.
    const pj = input.pressed('punch'), pk = input.pressed('kick'); let act = false;
    if (pj || pk) {
      const both = (pj && pk) || (pj && input.down('kick')) || (pk && input.down('punch')) || this.pendAct > 0;
      if (both) { this.pendAct = 0; if (p.state !== 'dead' && p.state !== 'power') return this.lekkerCombo(); }
      else this.pendAct = 0.12;
    }
    if (this.pendAct > 0) { this.pendAct -= dt; if (this.pendAct <= 0) act = true; }
    if (input.pressed('special') && this.time - (this.noVetT ?? -9) > 1) { this.noVetT = this.time; this.floats.push({ text: 'NO VETKOEK UP HERE', x: p.x, y: p.y - 32, t: 1, col: KHC.cream }); }
    switch (p.state) {
      case 'ground': {
        if (p.plat && !p.plat.lift) { const l = this.lifts.find(l => this.onPlat(l, p.x) && Math.abs(l.y - p.y) < 1.5); if (l) p.plat = l; } // a lift arriving under your feet carries you
        if (p.plat && p.plat.lift) p.y = p.plat.y;
        p.vx = mx * WALK * mul; if (mx) p.dir = mx;
        p.x = clamp(p.x + p.vx * dt, 4, W - 4);
        if (!this.onPlat(p.plat, p.x)) { p.state = 'air'; p.vy = 0; break; }
        if (my) { const pp = this.pipeAt(p.x, p.y, my); if (pp && !p.carry) { p.state = 'climb'; p.pipe = pp; p.x = pp.x; break; } if (pp && p.carry && this.time - (this.fullT ?? -9) > 1.2) { this.fullT = this.time; this.floats.push({ text: 'HANDS FULL! DROP IT FIRST', x: p.x, y: p.y - 32, t: 1.1, col: KHC.cream }); } }
        if (input.pressed('jump')) { p.state = 'air'; p.vy = -JUMP; sfx('jump'); break; }
        if (act) this.useItem();
        if (this.S.goal && p.plat && Math.abs(p.y - this.S.goal.y) < 1 && p.x >= this.S.goal.x1) this.screenClear();
        break;
      }
      case 'air': {
        p.vx = mx * WALK * mul * 0.95; if (mx) p.dir = mx;
        const py = p.y; p.vy += G * dt; p.y += p.vy * dt; p.x = clamp(p.x + p.vx * dt, 4, W - 4);
        if (act && p.carry) this.useItem();
        p.ropeCd = (p.ropeCd || 0) - dt;
        if (!p.carry && p.vy > -60 && p.ropeCd <= 0) for (const r of this.S.ropes) if (p.x >= r.x1 && p.x <= r.x2 && Math.abs(p.y - 20 - r.y) < 5) { p.state = 'hang'; p.rope = r; p.y = r.y + 20; p.vy = 0; sfx('land'); break; }
        if (p.state !== 'air') break;
        if (p.vy > 0) for (const pl of this.allPlats()) {
          if (p.x >= pl.x1 - 3 && p.x <= pl.x2 + 3 && py <= pl.y + 1 && p.y >= pl.y) { p.y = pl.y; p.state = 'ground'; p.plat = pl; p.vy = 0; sfx('land'); break; }
        }
        if (p.y > H + 20) this.die();
        break;
      }
      case 'climb': {
        const pipe = p.pipe, sp = (pipe.double ? CLIMB2 : CLIMB) * mul;
        p.y += my * sp * dt;
        if (p.y <= pipe.top) { p.y = pipe.top; const pl = this.platAt(p.x, p.y); if (pl && my < 0) { p.state = 'ground'; p.plat = pl; } }
        if (p.y >= pipe.bottom) { p.y = pipe.bottom; const pl = this.platAt(p.x, p.y); if (pl && my > 0) { p.state = 'ground'; p.plat = pl; } }
        if (input.pressed('jump')) { p.state = 'air'; p.vy = -JUMP * 0.6; if (mx) p.dir = mx; sfx('jump'); }
        break;
      }
      case 'hang': {
        const r = p.rope;
        p.x += mx * HANG * mul * dt; if (mx) p.dir = mx;
        if (p.x < r.x1 - 2 || p.x > r.x2 + 2 || my > 0 || input.pressed('jump')) { p.state = 'air'; p.vy = 0; p.ropeCd = 0.4; } // let go: no instant re-grab
        break;
      }
      case 'power': if (p.st > 0.8) { p.state = p.prev || 'ground'; } break;
      case 'dead':
        p.vy += G * dt; p.y += p.vy * dt;
        if (p.st > 1.5) {
          if (this.lives > 0) { this.power = null; this.loadScreen(this.screen); }
          else { this.g.scene = 'gameover'; this.g.goT = 0; }
        }
        break;
    }
  }

  pipeAt(x, y, my) {
    return this.S.pipes.find(pp => Math.abs(x - pp.x) < 7 && (my < 0 ? (y <= pp.bottom + 1 && y > pp.top + 1) : (y >= pp.top - 1 && y < pp.bottom - 1)));
  }

  useItem() {
    const p = this.p;
    if (p.carry) { // drop it on whatever is below
      const it = p.carry; p.carry = null;
      it.state = 'fall'; it.x = p.x + p.dir * 7; it.y = p.y - 6; it.vx = p.dir * 26; it.vy = -20; sfx('swing');
      return;
    }
    const it = this.items.find(i => i.state === 'rest' && Math.abs(i.x - p.x) < 12 && Math.abs(i.y - p.y) < 4);
    if (it) {
      it.state = 'carried'; p.carry = it; sfx('pickup');
      if (!this.seenItem) { this.seenItem = true; this.hint = { text: `GOT IT! STAND ON A LEDGE AND PRESS ${KEY.act()} TO DROP IT ON SOMETHING BELOW`, t: 5 }; }
    }
  }

  die() {
    const p = this.p; if (p.state === 'dead') return;
    if (p.carry) { p.carry.state = 'rest'; p.carry.x = p.carry.home.x; p.carry.y = p.carry.home.y; p.carry = null; }
    p.state = 'dead'; p.st = 0; p.vy = -170; this.lives--; this.deaths++; this.shake = 5; sfx('hurt');
  }

  kill(f, how) {
    f.dead = true; this.score += how === 'item' ? 200 : 100; this.addLekker(how === 'item' ? 20 : 15); sfx('bighit');
    this.burst(f.x, f.y - 6, [KHC.mustard, '#ffffff', KHC.magenta]);
    this.floats.push({ text: how === 'item' ? 'BONK!' : how === 'stomp' ? 'PADDA STOMP!' : 'LEKKER!', x: f.x, y: f.y - 18, t: 0.9, col: KHC.mustard });
    if (Math.random() < 0.4) this.coins.push({ x: f.x, y: Math.min(f.y, 150) - 8, drop: true });
  }

  // ------------------------------------------------------------------ enemies
  updateFoes(dt) {
    const S = this.S, p = this.p;
    // trolleys roll down the stairwell, floor by floor
    if (S.trolleys) {
      this.trolleyT -= dt;
      if (this.trolleyT <= 0) { this.trolleyT = S.trolleys.every * (0.8 + Math.random() * 0.4); this.foes.push({ k: 'trolley', x: S.trolleys.x, y: S.trolleys.y, vx: S.trolleys.vx, vy: 0, air: false, t: 0 }); }
    }
    S.phones.forEach((ph, i) => {
      this.phoneT[i] -= dt;
      if (this.phoneT[i] <= 0) { this.phoneT[i] = ph.every; this.notes.push({ x: ph.x + ph.dir * 6, y: ph.y - 8, vx: ph.dir * 42, t: 0 }); }
    });
    for (const f of this.foes) {
      f.t += dt;
      if (f.k === 'trolley') {
        if (!f.air) {
          f.x += f.vx * dt;
          if (!this.plats.some(pl => f.x >= pl.x1 && f.x <= pl.x2 && Math.abs(pl.y - f.y) < 1)) { f.air = true; f.vy = 0; }
        } else {
          const py = f.y; f.vy += G * dt; f.y += f.vy * dt; f.x += f.vx * 0.3 * dt;
          for (const pl of this.plats) if (f.x >= pl.x1 && f.x <= pl.x2 && py <= pl.y && f.y >= pl.y) { f.y = pl.y; f.air = false; f.vx = -f.vx; this.burst(f.x, f.y, ['#c4bcaa']); break; }
        }
        if (f.y > H + 20 || f.x < -16 || f.x > W + 16) f.dead = true;
      } else if (f.k === 'tag') {
        f.x += f.vx * dt; if (f.x < f.x1) { f.x = f.x1; f.vx = Math.abs(f.vx); } if (f.x > f.x2) { f.x = f.x2; f.vx = -Math.abs(f.vx); }
      } else if (f.k === 'clip') {
        f.x += f.vx * dt; f.y = f.by + Math.sin(f.t * 3) * 9;
        if (f.x < -14) f.x = W + 14; if (f.x > W + 14) f.x = -14;
      }
    }
    for (const n of this.notes) { n.t += dt; n.x += n.vx * dt; n.y += Math.sin(n.t * 8) * 0.4; }
    this.notes = this.notes.filter(n => n.x > -10 && n.x < W + 10 && !n.dead);
    // collisions with Oom
    if (p.state === 'dead' || p.state === 'power') { this.foes = this.foes.filter(f => !f.dead); return; }
    const pw = this.power && this.power.t > 0;
    for (const f of this.foes) {
      if (f.dead) continue;
      const fw = f.k === 'trolley' ? 7 : 6, fh = f.k === 'trolley' ? 12 : 12;
      const fy = f.k === 'clip' ? f.y + 6 : f.y;
      if (Math.abs(f.x - p.x) > fw + 4 || p.y < fy - fh - 1 || p.y - 22 > fy) continue;
      if (pw) { this.kill(f, 'power'); continue; }
      if (p.state === 'air' && p.vy > 40 && p.y < fy - fh + 7) { this.kill(f, 'stomp'); p.vy = -140; continue; }
      if (p.inv <= 0) { this.die(); return; }
    }
    for (const n of this.notes) {
      if (Math.abs(n.x - p.x) < 7 && n.y > p.y - 24 && n.y < p.y + 2) {
        n.dead = true;
        if (!pw) { p.slow = 2; this.floats.push({ text: 'ON HOLD...', x: p.x, y: p.y - 30, t: 1, col: KHC.magenta }); sfx('hurt'); }
      }
    }
    this.foes = this.foes.filter(f => !f.dead);
    // coins
    for (const c of this.coins) {
      if (!c.got && Math.abs(c.x - p.x) < 8 && c.y > p.y - 26 && c.y < p.y + 4) { c.got = true; this.score += 50; this.addLekker(10); sfx('eat'); }
    }
  }

  updateItems(dt) {
    for (const it of this.items) {
      if (it.state === 'carried') { it.x = this.p.x; it.y = this.p.y - 30; continue; }
      if (it.state !== 'fall') continue;
      it.vy += G * dt; it.y += it.vy * dt; it.x += it.vx * dt;
      for (const f of this.foes) if (!f.dead && Math.abs(f.x - it.x) < 10 && it.y > f.y - 14 && it.y < f.y + 2) this.kill(f, 'item');
      if (this.q && !this.q.dead && Math.abs(this.q.hx - it.x) < 13 && Math.abs(this.q.hy - 6 - it.y) < 12) { this.hitQ(1); it.y = H + 40; }
      if (it.y > H + 30) {
        if (it.respawn) { it.state = 'rest'; it.x = it.home.x; it.y = it.home.y; it.vx = 0; it.vy = 0; this.burst(it.x, it.y - 4, ['#ffffff']); }
        else it.state = 'gone';
      }
    }
  }

  // ------------------------------------------------------------------ THE Q
  updateQ(dt) {
    const q = this.q; if (!q || q.dead) return;
    const p = this.p, speed = 50 * (1 + (q.maxhp - q.hp) * 0.13);
    q.inv -= dt; q.barkT -= dt; q.mt -= dt;
    if (q.mode === 'slither') {
      q.vx = sign(q.vx || -1) * speed; q.hx += q.vx * dt; q.hy = 140;
      if (q.hx < 22) { q.hx = 22; q.vx = speed; } if (q.hx > 218) { q.hx = 218; q.vx = -speed; }
      if (q.mt <= 0) { q.mode = 'rear'; q.mt = 0; q.rt = 0; if (Math.random() < 0.5) { q.bark = pick(['PLEASE WAIT!', 'NEXT!', 'TAKE A NUMBER!', 'NOW SERVING 7!']); q.barkT = 1.6; } }
    } else {
      q.rt += dt;
      const r = q.rt;
      q.hy = r < 0.7 ? 140 - 46 * Math.sin(r / 0.7 * Math.PI / 2) : r < 1.3 ? 94 : r < 1.9 ? 94 + 46 * Math.sin((r - 1.3) / 0.6 * Math.PI / 2) : 140;
      q.hx += sign(q.vx) * speed * 0.35 * dt;
      if (r >= 1.9) { q.mode = 'slither'; q.mt = 2.2 + Math.random() * 1.8; }
    }
    q.trail.unshift({ x: q.hx, y: q.hy }); if (q.trail.length > 90) q.trail.pop();
    if (p.state === 'dead' || p.state === 'power') return;
    const pw = this.power && this.power.t > 0;
    // head: stomp it, or it gets you
    if (Math.abs(q.hx - p.x) < 13 && p.y > q.hy - 16 && p.y - 22 < q.hy + 4) {
      if (p.state === 'air' && p.vy > 40 && p.y < q.hy - 6) { this.hitQ(1); p.vy = -170; return; }
      if (pw) { this.hitQ(1); p.vy = -150; p.state = 'air'; return; }
      if (p.inv <= 0 && q.inv <= 0.6) { this.die(); return; }
    }
    for (const s of this.qSegments()) {
      if (Math.abs(s.x - p.x) < 6 && p.y > s.y - 14 && p.y - 22 < s.y) { if (!pw && p.inv <= 0) { this.die(); return; } }
    }
  }

  qSegments() { const q = this.q, out = []; for (let i = 1; i <= 9; i++) { const t = q.trail[i * 8]; if (t) out.push({ x: t.x, y: t.y + 10 }); } return out; }

  hitQ(n) {
    const q = this.q; if (q.inv > 0) return;
    q.hp -= n; q.inv = 1; this.shake = 5; this.flash = 0.1; sfx('bighit'); this.score += 300; this.addLekker(15);
    this.burst(q.hx, q.hy - 6, [KHC.mustard, '#ffffff']);
    q.bark = q.hp > 0 ? pick(['PLEASE HOLD!', 'YOUR WAIT TIME HAS INCREASED!', 'SYSTEM IS OFFLINE!']) : null; q.barkT = 1.4;
    if (q.hp <= 0) {
      q.dead = true; this.flash = 0.4; this.shake = 8; sfx('power');
      for (const s of this.qSegments()) this.burst(s.x, s.y - 6, [MET_LT, KHC.magenta]);
      this.floats.push({ text: 'NOW SERVING: OOM!', x: 120, y: 60, t: 2.2, col: KHC.mustard, big: true });
      this.outroT = 2;
    }
  }

  // ------------------------------------------------------------------ LEKKER power
  addLekker(n) {
    if (this.power) return;
    const before = this.lekker; this.lekker = Math.min(100, this.lekker + n);
    if (before < 100 && this.lekker >= 100) { this.banner = 1.6; sfx('go'); this.hint = { text: `LEKKER METER FULL! PRESS ${TOUCH() ? 'HIT + KICK' : 'J + K'} TOGETHER TO POWER UP`, t: 5 }; }
  }

  lekkerCombo() {
    if (this.power && this.power.t > 0 && this.power.bomb) return this.throwBomb();
    if (!this.power && this.lekker >= 100) return this.powerUp();
    if (!this.power && this.time - (this.notFullT ?? -9) > 1) { this.notFullT = this.time; this.floats.push({ text: 'FILL THE LEKKER METER FIRST', x: this.p.x, y: this.p.y - 32, t: 1, col: KHC.cream }); }
  }

  powerUp() {
    const p = this.p; p.prev = p.state === 'climb' || p.state === 'hang' ? p.state : 'ground'; if (p.state === 'air') p.prev = 'air';
    p.state = 'power'; p.st = 0; p.inv = 1;
    this.power = { t: POWER_TIME, bomb: true }; this.banner = 0; this.flash = 0.35; this.shake = 6; sfx('power');
    this.burst(p.x, p.y - 12, [KHC.mustard, KHC.magenta], 24);
    this.hint = { text: `LEKKER! ${TOUCH() ? 'HIT + KICK' : 'J + K'} AGAIN DROPS THE BONUS BOMB ON EVERYTHING BELOW YOU`, t: 5 };
  }

  updatePower(dt) {
    const pw = this.power; if (!pw) return;
    if (this.p.state !== 'power') pw.t -= dt;
    this.lekker = Math.max(0, 100 * pw.t / POWER_TIME);
    if (Math.random() < dt * 25) this.parts.push({ type: 'ember', x: this.p.x + (Math.random() - 0.5) * 12, y: this.p.y - Math.random() * 26, vy: -30, t: 0, life: 0.4 });
    for (const b of this.bombs) {
      b.t += dt; b.vy += G * 0.6 * dt; b.y += b.vy * dt;
      const landed = this.plats.some(pl => b.x >= pl.x1 && b.x <= pl.x2 && b.y >= pl.y && b.y - b.vy * dt < pl.y && pl.y > b.y0 + 4);
      if (landed || b.t > 1.2 || b.y > H) {
        b.done = true; this.flash = 0.3; this.shake = 7; sfx('bighit');
        this.burst(b.x, b.y, [KHC.mustard, KHC.magenta, '#ffffff'], 30);
        for (const f of this.foes) if (!f.dead && f.y >= b.y0 - 4) this.kill(f, 'power');
        this.notes = this.notes.filter(n => n.y < b.y0 - 4);
        if (this.q && !this.q.dead && this.q.hy >= b.y0 - 10) { this.q.inv = 0; this.hitQ(2); }
      }
    }
    this.bombs = this.bombs.filter(b => !b.done);
    if (pw.t <= 0) { this.power = null; this.lekker = 0; this.floats.push({ text: 'BACK TO NORMAL OOM', x: this.p.x, y: this.p.y - 32, t: 1.2, col: KHC.cream }); }
  }

  throwBomb() {
    const p = this.p; this.power.bomb = false; this.power.t = Math.min(this.power.t, 2.5);
    this.bombs.push({ x: p.x, y: p.y - 10, y0: p.y, vy: 30, t: 0 }); sfx('power'); this.flash = 0.15;
    this.floats.push({ text: 'BONUS BOMB!', x: 120, y: 50, t: 1.4, col: KHC.mustard, big: true });
  }

  burst(x, y, cols, n = 10) { for (let i = 0; i < n; i++) this.parts.push({ type: 'bit', x, y, vx: (Math.random() - 0.5) * 120, vy: -40 - Math.random() * 90, g: 380, t: 0, life: 0.7, col: pick(cols) }); }

  screenClear() {
    const i = this.screen, g = this.g; sfx('clear'); this.p.state = 'ground'; this.p.vx = 0;
    this.score += 500 + this.lives * 100;
    const lines = i === 0 ? BETWEEN_1 : BETWEEN_2;
    g.say(lines, () => { g.scene = 'play'; this.loadScreen(i + 1); });
  }

  // ------------------------------------------------------------------ drawing
  makeBg(S, idx) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'), r = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
    if (S.theme === 'roof') {
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f08a5a'); g.addColorStop(0.55, '#f8c878'); g.addColorStop(1, '#fbe0a8');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.fillStyle = '#fff0c0'; x.beginPath(); x.arc(196, 40, 14, 0, 7); x.fill();
      for (let i = 0; i < W; i++) { const h = 26 + Math.sin(i / 23) * 8 + Math.sin(i / 7) * 3; r(i, 118 - h, 1, h + 34, '#8a6a7a'); }
      for (let i = 0; i < 9; i++) { const bx = i * 28 + 4, bh = 20 + ((i * 37) % 30); r(bx, 140 - bh, 20, bh, '#6a5a6a'); for (let wy = 140 - bh + 4; wy < 136; wy += 6) r(bx + 4, wy, 3, 2, '#fbe0a8'); }
      r(158, 8, 60, 22, KHC.magenta); drawText(x, 'DECEMBER+', 170, 12, KHC.cream); drawText(x, 'ROOF OFFICE', 166, 20, KHC.mustard);
      r(186, 30, 2, 20, '#4a4a58');
    } else if (S.theme === 'shaft') {
      r(0, 0, W, H, '#3e4656');
      for (let y = 0; y < H; y += 8) for (let i = (y / 8) % 2 * 8; i < W; i += 16) r(i, y, 15, 7, '#465060');
      r(72, 0, 96, H, '#20242c'); for (let i = 76; i < 168; i += 12) r(i, 0, 1, H, '#2c323c');
      r(116, 0, 1, H, '#4a5262'); r(120, 0, 1, H, '#4a5262');
      r(176, 124, 52, 16, KHC.mustard); drawText(x, 'R20 PER', 180, 126, INK); drawText(x, 'FLOOR', 184, 132, INK);
      r(8, 124, 44, 10, KHC.magenta); drawText(x, 'PLEASE', 12, 126, KHC.cream);
    } else {
      r(0, 0, W, H, '#d8d0c0');
      for (let y = 0; y < H; y += 7) for (let i = (y / 7) % 2 * 10; i < W; i += 20) r(i, y, 19, 6, '#d0c8b6');
      r(90, 106, 44, 30, '#5ab4e8'); r(90, 106, 44, 2, '#ffffff'); r(111, 106, 2, 30, '#8a8478');
      r(10, 80, 30, 12, KHC.magenta); drawText(x, 'TAKE A', 12, 82, KHC.cream); drawText(x, 'NUMBER', 12, 88 - 1, KHC.mustard);
      r(200, 50, 34, 12, KHC.navy); drawText(x, 'FLOOR', 204, 52, KHC.cream); drawText(x, '1-5', 210, 58 - 1, KHC.mustard);
      r(150, 18, 36, 14, KHC.magenta); drawText(x, 'ACCEPT', 152, 20, KHC.cream); drawText(x, 'THE DEAL', 151, 26, KHC.mustard);
    }
    // floors
    for (const p of S.plats) {
      const top = S.theme === 'roof' ? '#5f7680' : S.theme === 'shaft' ? '#8a929a' : '#8a8478', hi = S.theme === 'roof' ? '#8cbda4' : '#c8c0b0';
      r(p.x1, p.y, p.x2 - p.x1, 4, top); r(p.x1, p.y, p.x2 - p.x1, 1, hi);
      if (S.theme === 'roof' && p.y < 150) for (let i = p.x1 + 4; i < p.x2; i += 10) r(i, p.y + 4, 1, 4, '#5f7680');
    }
    // climbables
    for (const pp of S.pipes) {
      const xs = pp.double ? [pp.x - 3, pp.x + 3] : [pp.x];
      for (const px of xs) {
        if (pp.kind === 'ladder') { r(px - 4, pp.top, 1, pp.bottom - pp.top, '#c0c8d0'); r(px + 3, pp.top, 1, pp.bottom - pp.top, '#c0c8d0'); for (let y = pp.top + 3; y < pp.bottom; y += 5) r(px - 4, y, 8, 1, '#c0c8d0'); }
        else if (pp.kind === 'cable') { r(px, pp.top, 1, pp.bottom - pp.top, '#c0c8d0'); r(px + 1, pp.top, 1, pp.bottom - pp.top, '#6a727e'); }
        else { r(px - 1, pp.top - 2, 3, pp.bottom - pp.top + 2, '#7a848e'); r(px - 1, pp.top - 2, 1, pp.bottom - pp.top + 2, '#a8b0ba'); for (let y = pp.top + 6; y < pp.bottom; y += 10) r(px - 2, y, 5, 2, '#5a626a'); }
      }
    }
    // washing lines with laundry
    for (const rp of S.ropes) {
      r(rp.x1 - 2, rp.y - 2, 2, 22, '#7a5a3a'); r(rp.x2, rp.y - 2, 2, 22, '#7a5a3a'); r(rp.x1, rp.y, rp.x2 - rp.x1, 1, '#f4f4f4');
      r(rp.x1 + 2, rp.y + 1, 5, 7, KHC.magenta); r(rp.x2 - 8, rp.y + 1, 6, 5, KHC.sage);
    }
    // goal door
    if (S.goal) { r(S.goal.x1 + 2, S.goal.y - 22, 20, 22, '#6a4a30'); r(S.goal.x1 + 4, S.goal.y - 20, 16, 8, '#fef37c'); drawText(x, S.goal.label.split(' ')[0], S.goal.x1 + 4, S.goal.y - 19, INK); }
    return c;
  }

  drawWorld() {
    const ctx = this.g.ctx, a = this.art, p = this.p;
    const sx = this.shake ? Math.round((Math.random() - 0.5) * this.shake) : 0, sy = this.shake ? Math.round((Math.random() - 0.5) * this.shake) : 0;
    ctx.save(); ctx.translate(sx, sy);
    ctx.drawImage(this.bgs[this.screen], 0, 0);
    for (const l of this.lifts) { ctx.fillStyle = '#a8b0ba'; ctx.fillRect(l.x1, l.y, l.x2 - l.x1, 4); ctx.fillStyle = '#ffffff'; ctx.fillRect(l.x1, l.y, l.x2 - l.x1, 1); ctx.fillStyle = '#6a727e'; ctx.fillRect(Math.round((l.x1 + l.x2) / 2), 0, 1, l.y); }
    for (const ph of this.S.phones) this.blit(a.phone, ph.x, ph.y, ph.dir);
    for (const c of this.coins) if (!c.got) ctx.drawImage(this.g.art.loot.coin, Math.round(c.x - 3), Math.round(c.y - 3 + Math.sin(this.time * 4 + c.x) * 1));
    for (const it of this.items) if (it.state === 'rest' || it.state === 'fall' || it.state === 'carried') this.blit(a[it.k], it.x, it.y, 1);
    for (const n of this.notes) this.blit(a.note, n.x, n.y + 4, 1);
    for (const f of this.foes) {
      const fr = a[f.k][Math.floor(this.time * 6 + f.x) % 2];
      this.blit(fr, f.x, f.k === 'clip' ? f.y + 6 : f.y, f.k === 'clip' ? 1 : sign(f.vx) || 1);
      if (f.k === 'tag') drawTextCentered(ctx, 'R' + (50 + Math.floor(f.x) % 49), Math.round(f.x) + 1, Math.round(f.y) - 9, INK);
    }
    if (this.q && !this.q.dead) this.drawQ();
    for (const b of this.bombs) { ctx.fillStyle = KHC.magenta; ctx.beginPath(); ctx.arc(b.x, b.y, 6, 0, 7); ctx.fill(); ctx.fillStyle = KHC.mustard; ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, 7); ctx.fill(); drawTextCentered(ctx, '13', b.x + 1, b.y - 2, KHC.magentaDark); }
    // Oom
    if (!(p.inv > 0 && p.state !== 'dead' && !this.power && Math.floor(this.time * 16) % 2)) {
      const fr = this.oomFrame();
      if (this.power || p.state === 'power') { const s = this.silhouette(fr, Math.floor(this.time * 12) % 2 ? KHC.mustard : KHC.magenta, p.dir); for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.drawImage(s, 0, 0, fr.w, fr.h, Math.round(p.x - (p.dir < 0 ? fr.w - fr.ax : fr.ax)) + ox, Math.round(p.y - fr.ay) + oy, fr.w, fr.h); }
      this.blit(fr, p.x, p.y, p.dir);
    }
    for (const pt of this.parts) {
      const k = pt.t / pt.life;
      ctx.fillStyle = pt.type === 'ember' ? (k < 0.5 ? KHC.mustard : KHC.magenta) : pt.col;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), 2, 2);
    }
    for (const f of this.floats) drawTextCentered(ctx, f.text, f.x, f.y - (1.2 - f.t) * 12, f.col, f.big ? 2 : 1, INK);
    if (this.q && !this.q.dead && this.q.bark && this.q.barkT > 0) this.g.bubble(this.q.bark, this.q.hx, this.q.hy - 34);
    ctx.restore();
    if (this.banner > 0) {
      const s = Math.min(1, (1.6 - this.banner) * 5);
      drawTextCentered(ctx, 'K@K LEKKER!', 120, 50, Math.floor(this.time * 10) % 2 ? KHC.mustard : KHC.magenta, Math.max(1, Math.round(3 * s)), INK);
    }
    if (p.state === 'power') drawTextCentered(ctx, 'LEKKER!', 120, 54, Math.floor(this.time * 10) % 2 ? KHC.mustard : KHC.magenta, Math.max(1, Math.round(5 * Math.min(1, p.st * 3))), INK);
    if (this.flash > 0) { ctx.fillStyle = `rgba(255,248,208,${Math.min(0.8, this.flash * 2.5)})`; ctx.fillRect(0, 0, W, H); }
  }

  drawQ() {
    const ctx = this.g.ctx, q = this.q, a = this.art, segs = this.qSegments();
    // the rope between the posts
    let prev = { x: q.hx, y: q.hy + 2 };
    for (const s of segs) {
      const n = Math.max(1, Math.round(Math.hypot(s.x - prev.x, s.y - 12 - prev.y) / 2));
      for (let i = 0; i <= n; i++) { const t = i / n, sag = Math.sin(t * Math.PI) * 3; ctx.fillStyle = KHC.magenta; ctx.fillRect(Math.round(prev.x + (s.x - prev.x) * t), Math.round(prev.y + (s.y - 12 - prev.y) * t + sag), 2, 2); }
      prev = { x: s.x, y: s.y - 12 };
    }
    for (let i = segs.length - 1; i >= 0; i--) this.blit(a.qseg, segs[i].x, segs[i].y, 1);
    if (q.inv > 0 && Math.floor(this.time * 16) % 2) return;
    this.blit(a.qhead, q.hx, q.hy + 10, sign(q.vx) || 1);
    drawTextCentered(ctx, 'NO.7', Math.round(q.hx) + 1, Math.round(q.hy) - 11 + 6, '#ff5a5a');
  }

  oomFrame() {
    const p = this.p, s = (this.power || p.state === 'power') ? this.art.oomK : this.art.oom, step = Math.floor(this.time * 8) % 2;
    switch (p.state) {
      case 'dead': return s.hurt;
      case 'power': return s.power;
      case 'climb': return (Math.floor(p.y / 4) % 2) ? s.climb0 : s.climb1;
      case 'hang': return Math.abs(p.vx) > 0 || Math.floor(p.x / 4) % 2 ? (Math.floor(p.x / 5) % 2 ? s.hang0 : s.hang1) : s.hang0;
      case 'air': return p.carry ? s.carry : s.jump;
      default:
        if (p.carry) return p.vx ? (step ? s.carry0 : s.carry1) : s.carry;
        return p.vx ? (step ? s.walk0 : s.walk1) : s.stand;
    }
  }

  blit(fr, x, y, dir) {
    const img = dir < 0 ? fr.f : fr.c, ax = dir < 0 ? fr.w - fr.ax : fr.ax;
    this.g.ctx.drawImage(img, Math.round(x - ax), Math.round(y - fr.ay));
  }

  silhouette(fr, col, dir) {
    const t = this.tmp, tc = t.getContext('2d');
    tc.clearRect(0, 0, 40, 40); tc.globalCompositeOperation = 'source-over'; tc.drawImage(dir < 0 ? fr.f : fr.c, 0, 0);
    tc.globalCompositeOperation = 'source-in'; tc.fillStyle = col; tc.fillRect(0, 0, 40, 40); tc.globalCompositeOperation = 'source-over';
    return t;
  }

  drawHUD() {
    const ctx = this.g.ctx, blink = Math.floor(this.time * 8) % 2, full = this.lekker >= 100 && !this.power;
    ctx.fillStyle = 'rgba(26,20,32,0.82)'; ctx.fillRect(0, 0, W, 13);
    drawText(ctx, 'OOM', 4, 4, KHC.mustard);
    for (let i = 0; i < 3; i++) { ctx.fillStyle = i < this.lives ? KHC.sage : KHC.navy; ctx.fillRect(18 + i * 7, 4, 5, 5); }
    drawText(ctx, 'LEKKER', 44, 4, (full || this.power) && blink ? KHC.mustard : KHC.magenta);
    this.g.bar(70, 4, 70, this.lekker / 100, full || this.power ? (blink ? KHC.mustard : KHC.magenta) : KHC.magenta);
    if (this.power && this.power.bomb) drawText(ctx, '13', 145, 4, KHC.mustard);
    const tk = 'NO. ' + this.ticket(); drawText(ctx, tk, W - 4 - textWidth(tk), 4, KHC.cream);
    if (this.q && !this.q.dead) {
      ctx.fillStyle = 'rgba(26,20,32,0.82)'; ctx.fillRect(0, H - 9, W, 9);
      drawText(ctx, 'THE Q', 4, H - 7, KHC.mustard);
      this.g.bar(28, H - 7, 206, this.q.hp / this.q.maxhp, '#e04040');
    }
    if (this.hint && this.g.scene === 'play' && this.p.state !== 'power') {
      const lines = wrap(this.hint.text, 54);
      ctx.fillStyle = 'rgba(48,54,66,0.92)'; ctx.fillRect(4, 15, W - 8, lines.length * 7 + 5);
      ctx.fillStyle = KHC.magenta; ctx.fillRect(4, 15, 2, lines.length * 7 + 5);
      lines.forEach((l, i) => drawText(ctx, l, 10, 18 + i * 7, KHC.cream));
    }
  }
}

const MET_LT = '#d8dde4';
const S = (who, text) => ({ who, text });
export const INTRO_2 = [
  S(null, 'DAG 2. THE NEXT MORNING.'),
  S('max', 'MORNING, OOM! NO HARD FEELINGS ABOUT THE TILL. WE HAVE AN OFFER FOR YOU.'),
  S('max', 'AN EARLY RETIREMENT PACKAGE: A STOEP, A CHAIR, AND LIFETIME VETKOEK AT R180.'),
  S('max', 'JUST SIGN AT THE DECEMBER+ OFFICE. TOP FLOOR. PLEASE TAKE A NUMBER.'),
  S(null, 'OOM TAKES A NUMBER. IT SAYS 400.'),
  S('oom', 'AFTREE? EK?'),
  S('oom', '...LET ME FIRST GO SEE WHAT THEY ARE SELLING.'),
];
const BETWEEN_1 = [
  S('max', 'STILL CLIMBING, OOM? THE PACKAGE NOW INCLUDES FREE PARKING!'),
  S('max', '...AT R60 AN HOUR.'),
  S('oom', 'THE LIFT, THEN. HOW BAD CAN A LIFT BE?'),
];
const BETWEEN_2 = [
  S('oom', 'THE ROOF? THE OFFICE IS ON THE ROOF?'),
  S('max', 'OPEN-PLAN, OOM. VERY MODERN. PLEASE ENJOY YOUR WAIT.'),
  S(null, 'THE QUEUE BEHIND OOM STARTS TO MOVE. ALL OF IT. AT ONCE.'),
  S('q', 'NOW SERVING: NUMBER 7. PLEASE WAIT. PLEASE WAIT. PLEASE WAIT.'),
];
const OUTRO_2 = [
  S('q', 'NOW... SERVING... NUMBER... OOM.'),
  S(null, 'AT THE COUNTER: ONE PEN, ONE CHAIR, ONE VERY LONG CONTRACT.'),
  S('max', 'SIGN HERE, OOM. AND HERE. AND HERE. AND INITIAL EVERY PAGE.'),
  S('oom', 'AFTREE? EK?'),
  S(null, 'OOM TEARS THE CONTRACT INTO 400 LITTLE TICKETS.'),
  S('oom', 'NIE IN DESEMBER NIE.'),
  S('max', 'FINE. THE PRICES ARE ALREADY ON THE N2, OOM. CATCH THEM IF YOU CAN.'),
];
