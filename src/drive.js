// OOM — Dag Drie: Die N2!  A top-down holiday-traffic drive. The road scrolls up; keep left (it's South Africa).
import { input, btn } from './input.js';
import { drawText, drawTextCentered, textWidth, wrap } from './font.js';
import { sfx } from './audio.js';
import { KHC, INK } from './art.js';

const W = 240, H = 160, PY0 = 118, CRUISE = 100, FAST = 150, SLOW = 0, TURBO = 210, STEER = 88, POWER_TIME = 8;
const SECTIONS = [{ d: 0, name: 'THE HIGHWAY' }, { d: 3000, name: 'THE ROADWORKS' }, { d: 6000, name: 'THE PASS' }, { d: 9000, name: 'THE ROBOT', boss: true }];
const STOP_D = 9120;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sign = v => v < 0 ? -1 : v > 0 ? 1 : 0;
const pick = a => a[Math.floor(Math.random() * a.length)];
const TOUCH = () => document.body.classList.contains('touch');
const KEY = { power: () => btn('d') };
function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

// road shape at world distance d
function road(d) {
  if (d >= 6000 && d < 8900) { const k = clamp((d - 6000) / 300, 0, 1) * clamp((8900 - d) / 300, 0, 1); return { cx: 120 + Math.sin((d - 6000) / 240) * 34 * k, half: 64 - 30 * k, lanes: k > 0.5 ? 2 : 4 }; }
  return { cx: 120, half: 64, lanes: 4 };
}
function laneX(d, i) { const r = road(d); return r.lanes === 2 ? r.cx + (i ? 17 : -17) : r.cx - 48 + i * 32; }

// ------------------------------------------------------------------ the route
function buildRoute() {
  const r = rng(23), L = [];
  // 1. THE HIGHWAY: coins, potholes, a speed camera, petrol
  for (let d = 300; d < 2900; d += 170) { const ln = Math.floor(r() * 4); for (let i = 0; i < 4; i++) L.push({ t: 'coin', d: d + i * 16, lane: ln }); }
  for (let d = 500; d < 2900; d += 330) L.push({ t: 'hole', d: d + r() * 60, lane: Math.floor(r() * 4) });
  L.push({ t: 'cam', d: 1500, side: 1 }, { t: 'cam', d: 2600, side: -1 });
  [900, 2200].forEach(d => L.push({ t: 'can', d, lane: Math.floor(r() * 4) }));
  // 2. THE ROADWORKS: cones close lanes, Stop/Go booms at the squeezes
  const closures = [[3200, [0, 1, 2]], [3700, [1, 2, 3]], [4200, [0, 1]], [4700, [0, 2, 3]], [5200, [1, 2, 3]], [5600, [0, 1, 2]]];
  for (const [d0, shut] of closures) {
    for (let d = d0; d < d0 + 260; d += 20) for (const ln of shut) L.push({ t: 'cone', d, lane: ln });
    const open = [0, 1, 2, 3].filter(l => !shut.includes(l));
    if (open.length === 1) L.push({ t: 'boom', d: d0 + 130, lane: open[0], ph: r() * 4 });
    for (let i = 0; i < 4; i++) L.push({ t: 'coin', d: d0 + 40 + i * 30, lane: open[0] });
  }
  [3450, 4950, 5800].forEach(d => L.push({ t: 'can', d, lane: 1 + Math.floor(r() * 2) }));
  L.push({ t: 'cam', d: 4450, side: 1 });
  // 3. THE PASS: two lanes, curves, oncoming traffic on the right
  for (let d = 6350; d < 8800; d += 210) { const ln = r() < 0.6 ? 0 : 1; for (let i = 0; i < 3; i++) L.push({ t: 'coin', d: d + i * 18, lane: ln }); }
  for (let d = 6500; d < 8800; d += 380) L.push({ t: 'hole', d, lane: r() < 0.5 ? 0 : 1 });
  [6800, 7400, 8000].forEach(d => L.push({ t: 'can', d, lane: 0 }));
  return L;
}

export class Drive {
  constructor(game) { this.g = game; this.art = game.art.road; this.tmp = document.createElement('canvas'); this.tmp.width = 32; this.tmp.height = 40; }

  start() {
    this.route = buildRoute(); this.dist = 0; this.time = 0; this.score = 0; this.deaths = 0; this.coins = 0;
    this.lekker = 0; this.power = null; this.banner = 0; this.flash = 0; this.shake = 0;
    this.cars = []; this.parts = []; this.floats = []; this.bombs = [];
    this.cp = 0; this.sectionShown = -1; this.robot = null; this.outroT = 0; this.spawnT = 0.5;
    this.p = { x: laneX(0, 1), py: PY0, v: CRUISE, cx: laneX(0, 1), cvx: 0, hp: 3, inv: 2, fuel: 100, state: 'drive', st: 0, amber: 0, bump: 0 };
    this.hint = { text: `STEER LEFT/RIGHT. ${btn('a')} GAS, ${btn('b')} BRAKE, ${btn('c')} HOOTER. EASY ON THE STEERING, THE CARAVAN SWINGS!`, t: 7 };
  }
  continueGame() { this.g.scene = 'play'; }

  sy(d) { return this.p.py - (d - this.dist); } // world distance -> screen y

  // ------------------------------------------------------------------ update
  update(dt) {
    this.time += dt; this.flash = Math.max(0, this.flash - dt); this.shake = Math.max(0, this.shake - dt * 20); this.banner = Math.max(0, this.banner - dt);
    if (this.hint) { this.hint.t -= dt; if (this.hint.t <= 0) this.hint = null; }
    if (this.secBanner) { this.secBanner.t -= dt; if (this.secBanner.t <= 0) this.secBanner = null; }
    const si = SECTIONS.reduce((n, s, i) => this.dist >= s.d - 1 ? i : n, 0);
    if (si > this.sectionShown) {
      this.sectionShown = si; this.cp = si; this.secBanner = { text: SECTIONS[si].name, t: 2.4 };
      if (si === 1) this.hint = { text: 'ROADWORKS! STOP/GO BOOMS: WAIT FOR GO, OR SQUEEZE THROUGH IN TIME', t: 5 };
      if (si === 2) this.hint = { text: 'THE PASS: KEEP LEFT. ONCOMING TRAFFIC IN THE RIGHT LANE!', t: 5 };
    }
    if (si === 3 && !this.robot && this.dist >= STOP_D - 1) this.startBoss();
    this.updatePlayer(dt);
    this.updateTraffic(dt);
    this.updateRoute(dt);
    this.updatePower(dt);
    if (this.robot) this.updateRobot(dt);
    for (const q of this.parts) { q.t += dt; q.x += (q.vx || 0) * dt; q.y += (q.vy || 0) * dt; }
    this.parts = this.parts.filter(q => q.t < q.life);
    for (const f of this.floats) f.t -= dt;
    this.floats = this.floats.filter(f => f.t > 0);
    if (this.outroT > 0) { this.outroT -= dt; if (this.outroT <= 0) this.g.say(OUTRO_3, () => this.g.finishDag3()); }
  }

  updatePlayer(dt) {
    const p = this.p; p.st += dt; p.inv -= dt; p.amber -= dt; p.bump -= dt;
    if (p.state === 'wipe') { if (p.st > 1.3) this.respawn(); return; }
    if (input.pressed('special')) this.lekkerCombo();   // D: power up, then clear the road
    if (input.pressed('c')) this.hoot();                // C: the hooter
    const mx = (input.down('right') ? 1 : 0) - (input.down('left') ? 1 : 0);
    const up = input.down('up') || input.down('a'), down = input.down('down') || input.down('b'); // A / up = gas, B / down = brake
    const pw = this.power && this.power.t > 0, boss = !!this.robot;
    // speed
    let target = up ? FAST : down ? SLOW : CRUISE;
    if (pw) target = TURBO;
    if (p.fuel <= 0) target = Math.min(target, 55);
    const r = road(this.dist), off = Math.abs(p.x - r.cx) > r.half - 6;
    if (off) target = Math.min(target, 60);
    if (p.bump > 0) target = Math.min(target, 50);
    if (boss) target = 0;
    p.v += clamp(target - p.v, -160 * dt, 90 * dt);
    if (!boss) this.dist = Math.min(STOP_D, this.dist + p.v * dt);
    p.fuel = Math.max(0, p.fuel - (boss ? 0 : (0.55 + p.v / 160) * dt));
    if (p.fuel <= 0 && !this.dryShown) { this.dryShown = true; this.float('OUT OF PETROL! FIND A CAN', KHC.magenta); }
    // steering (slower when amber-dazed); the caravan follows on a spring
    const steer = STEER * (p.amber > 0 ? 0.5 : 1) * (pw ? 1.25 : 1);
    p.x = clamp(p.x + mx * steer * dt, r.cx - r.half - 12, r.cx + r.half + 12);
    if (off && Math.random() < dt * 30) this.parts.push({ t: 0, life: 0.4, x: p.x + (Math.random() - 0.5) * 10, y: p.py + 12, vx: 0, vy: 40, kind: 'dust' });
    if (boss) p.py = clamp(p.py + ((down ? 1 : 0) - (up ? 1 : 0)) * 70 * dt, 64, 134);
    p.cvx += ((p.x - p.cx) * 40 - p.cvx * 7) * dt; p.cx += p.cvx * dt; // a normal lane change swings it about 15 px
    if (Math.abs(p.x - p.cx) > 26 && !pw) { this.hurt('JACKKNIFE!'); // only wild zig-zagging jackknifes
      p.cx = p.x - sign(p.x - p.cx) * 6; p.cvx = 0; }
  }

  hurt(why) {
    const p = this.p; if (p.inv > 0 || p.state !== 'drive' || (this.power && this.power.t > 0)) return;
    p.hp--; p.inv = 1.6; p.v *= 0.4; this.shake = 6; sfx('hurt'); this.float(why, KHC.magenta);
    if (p.hp <= 0) { p.state = 'wipe'; p.st = 0; this.deaths++; this.flash = 0.2; this.float('WIPEOUT!', KHC.mustard, true); }
  }

  respawn() {
    const p = this.p, d = SECTIONS[this.cp].d;
    this.dist = this.robot ? STOP_D : d; this.cars = []; this.bombs = []; this.power = null; this.lekker = Math.min(this.lekker, 60);
    Object.assign(p, { x: laneX(this.dist, this.robot ? 1 : 0), cx: laneX(this.dist, this.robot ? 1 : 0), cvx: 0, py: PY0, v: CRUISE, hp: 3, inv: 2, fuel: Math.max(p.fuel, 70), state: 'drive', st: 0 });
    this.dryShown = false;
    for (const o of this.route) if (o.d >= d - 10 && o.dead && o.t !== 'coin' && o.t !== 'can') o.dead = false;
    if (this.robot) Object.assign(this.robot, { state: 'idle', st: 0, y: 36, lanes: null });
  }

  float(text, col, big) { this.floats.push({ text, x: this.p.x, y: this.p.py - 22, t: 1.2, col, big }); }

  // ------------------------------------------------------------------ traffic
  updateTraffic(dt) {
    const p = this.p, boss = !!this.robot;
    this.spawnT -= dt;
    if (!boss && this.spawnT <= 0 && this.dist < 8800) {
      const r = road(this.dist + 230), sec = this.cp;
      this.spawnT = sec === 0 ? 0.75 : sec === 1 ? 1.1 : 1.3;
      const lanes = r.lanes === 2 ? [0, 1] : [0, 1, 2, 3];
      const lane = pick(lanes), oncoming = r.lanes === 2 && lane === 1;
      const d = this.dist + (oncoming ? 240 : 190);
      const clear = !this.cars.some(c => c.lane === lane && Math.abs(c.d - d) < 70) && !this.route.some(o => o.t === 'cone' && o.lane === lane && Math.abs(o.d - d) < 60);
      if (clear) {
        const truck = !oncoming && Math.random() < (sec === 0 ? 0.22 : 0.15);
        this.cars.push({ lane, d, v: oncoming ? -70 - Math.random() * 30 : truck ? 42 : 55 + Math.random() * 30, truck, oncoming, skin: Math.floor(Math.random() * 6), weave: !truck && !oncoming && r.lanes === 4 && Math.random() < 0.18 ? 1.2 + Math.random() : 0, lx: 0 });
      }
    }
    const pw = this.power && this.power.t > 0;
    for (const c of this.cars) {
      c.d += c.v * dt;
      if (c.weave > 0) { c.weave -= dt; if (c.weave <= 0) { const to = clamp(c.lane + (Math.random() < 0.5 ? -1 : 1), 0, 3); if (!this.cars.some(o => o !== c && o.lane === to && Math.abs(o.d - c.d) < 50)) { c.from = c.lane; c.lane = to; c.lx = 1; } } }
      if (c.lx > 0) c.lx = Math.max(0, c.lx - dt * 1.6);
      c.x = laneX(c.d, c.lane) + (c.from !== undefined && c.lx > 0 ? (laneX(c.d, c.from) - laneX(c.d, c.lane)) * c.lx : 0);
      const y = this.sy(c.d), hw = c.truck ? 8 : 6, hh = c.truck ? 20 : 10;
      if (y < -300 || y > H + 60) c.gone = true; // cars spawn above the screen and drift into view
      if (c.gone || c.smashed || p.state !== 'drive') continue;
      const hitB = Math.abs(c.x - p.x) < hw + 6 && Math.abs(y - p.py) < hh + 11;
      const hitC = !hitB && Math.abs(c.x - p.cx) < hw + 6 && Math.abs(y - (p.py + 24)) < hh + 9;
      if (hitB || hitC) {
        if (pw) { this.smash(c, y); continue; }
        this.hurt(c.oncoming ? 'HEAD-ON!' : hitC ? 'CARAVAN CLIPPED!' : c.truck ? 'TRUCK!' : 'BUMPER BASH!');
        c.d += c.oncoming ? 0 : 30;
      }
    }
    this.cars = this.cars.filter(c => !c.gone);
  }

  smash(c, y) {
    c.smashed = true; c.spin = 0; c.vx = (Math.random() < 0.5 ? -1 : 1) * 120; this.score += 100; this.addLekker(10); sfx('bighit'); this.shake = 4;
    for (let i = 0; i < 8; i++) this.parts.push({ t: 0, life: 0.6, x: c.x, y, vx: (Math.random() - 0.5) * 100, vy: (Math.random() - 0.5) * 100, kind: 'bit', col: pick([KHC.mustard, '#ffffff', KHC.magenta]) });
    setTimeout(() => { c.gone = true; }, 500);
  }

  updateRoute(dt) {
    const p = this.p, pw = this.power && this.power.t > 0, alive = p.state === 'drive';
    for (const o of this.route) {
      if (o.dead) continue;
      const y = this.sy(o.d); if (y < -30 || y > H + 30) continue;
      const x = o.t === 'cam' ? (road(o.d).cx + o.side * (road(o.d).half + 14)) : laneX(o.d, o.lane);
      o.x = x;
      const near = (hw, hh) => alive && Math.abs(x - p.x) < hw + 6 && Math.abs(y - p.py) < hh + 11;
      switch (o.t) {
        case 'coin': if (near(3, 3)) { o.dead = true; this.coins++; this.score += 50; this.addLekker(8); sfx('eat'); } break;
        case 'can': if (near(4, 5)) { o.dead = true; p.fuel = Math.min(100, p.fuel + 40); this.dryShown = false; this.score += 50; sfx('pickup'); this.float('PETROL! R28 A LITRE', KHC.mustard); } break;
        case 'hole': if (near(6, 4) && p.bump <= 0) { p.bump = 0.6; this.shake = 4; sfx('land'); this.score = Math.max(0, this.score - 50); this.float('POTHOLE!', KHC.cream); } break;
        case 'cone': if (near(3, 4)) { o.dead = true; if (!pw) this.hurt('CONE!'); else this.score += 20; this.parts.push({ t: 0, life: 0.5, x, y, vx: (Math.random() - 0.5) * 120, vy: -60, kind: 'bit', col: '#f08030' }); } break;
        case 'boom': {
          o.open = Math.floor((this.time + o.ph) / 2.6) % 2 === 1;
          if (!o.open && near(14, 2)) { if (pw) { o.dead = true; this.score += 100; } else { this.hurt('STOP MEANS STOP!'); p.v = 0; } }
          break;
        }
        case 'cam':
          if (!o.done && y > p.py) { o.done = true; if (p.v > 128) { this.flash = 0.25; this.score = Math.max(0, this.score - 300); this.float('FLASH! FINE R500', KHC.magenta); sfx('hurt'); } else this.float('UNDER THE LIMIT. LEKKER', KHC.sage); }
          break;
      }
    }
  }

  // ------------------------------------------------------------------ the hooter: TOET TOET!
  hoot() {
    if (this.time - (this.hootT ?? -9) < 0.8 || this.p.state !== 'drive') return;
    this.hootT = this.time; sfx('horn'); this.float('TOET TOET!', KHC.mustard);
    const p = this.p, me = this.laneOf(p.x), r = road(this.dist);
    const ahead = this.cars.filter(c => !c.oncoming && !c.smashed && c.lane === me && c.d > this.dist + 10 && c.d < this.dist + 150).sort((a, b) => a.d - b.d)[0];
    if (!ahead) return;
    if (r.lanes === 2) { this.floats.push({ text: 'NOWHERE TO GO!', x: ahead.x, y: this.sy(ahead.d) - 14, t: 1, col: KHC.cream }); return; }
    const options = [me - 1, me + 1].filter(l => l >= 0 && l <= 3 && !this.cars.some(o => o !== ahead && o.lane === l && Math.abs(o.d - ahead.d) < 50) && !this.route.some(o => o.t === 'cone' && !o.dead && o.lane === l && Math.abs(o.d - ahead.d) < 60));
    if (!options.length) { this.floats.push({ text: 'NOWHERE TO GO!', x: ahead.x, y: this.sy(ahead.d) - 14, t: 1, col: KHC.cream }); return; }
    ahead.from = ahead.lane; ahead.lane = options[Math.floor(Math.random() * options.length)]; ahead.lx = 1; ahead.weave = 0;
    this.score += 20; this.floats.push({ text: 'SORRY OOM!', x: ahead.x, y: this.sy(ahead.d) - 14, t: 1, col: KHC.sage });
  }

  // ------------------------------------------------------------------ LEKKER
  addLekker(n) {
    if (this.power) return;
    const b = this.lekker; this.lekker = Math.min(100, this.lekker + n);
    if (b < 100 && this.lekker >= 100) { this.banner = 1.6; sfx('go'); this.hint = { text: `LEKKER METER FULL! PRESS ${KEY.power()} TO POWER UP`, t: 5 }; }
  }
  lekkerCombo() {
    if (this.power && this.power.t > 0 && this.power.bomb) return this.clearRoad();
    if (!this.power && this.lekker >= 100) return this.powerUp();
    if (!this.power && this.time - (this.notFullT ?? -9) > 1) { this.notFullT = this.time; this.float('FILL THE LEKKER METER FIRST', KHC.cream); }
  }
  powerUp() {
    this.power = { t: POWER_TIME, bomb: true }; this.banner = 0; this.flash = 0.35; this.shake = 6; sfx('power');
    this.floats.push({ text: 'TURBO BAKKIE!', x: 120, y: 56, t: 1.4, col: KHC.mustard, big: true, screen: true });
    this.hint = { text: `TURBO BAKKIE! BULLDOZE THROUGH TRAFFIC. ${KEY.power()} AGAIN CLEARS THE ROAD AHEAD`, t: 5 };
  }
  clearRoad() {
    this.power.bomb = false; this.power.t = Math.min(this.power.t, 2.5); sfx('power'); this.flash = 0.4; this.shake = 8;
    this.floats.push({ text: 'BONUS BOMB!', x: 120, y: 50, t: 1.4, col: KHC.mustard, big: true, screen: true });
    for (const c of this.cars) { const y = this.sy(c.d); if (y < this.p.py && y > -20) this.smash(c, y); }
    for (const o of this.route) { const y = this.sy(o.d); if (!o.dead && (o.t === 'cone' || o.t === 'boom' || o.t === 'hole') && y < this.p.py && y > -20) o.dead = true; }
    if (this.robot && !this.robot.dead) { this.robot.inv = 0; this.hitRobot('BOOM!'); }
  }
  updatePower(dt) {
    const pw = this.power; if (!pw) return;
    pw.t -= dt; this.lekker = Math.max(0, 100 * pw.t / POWER_TIME);
    if (Math.random() < dt * 30) this.parts.push({ t: 0, life: 0.4, x: this.p.x + (Math.random() - 0.5) * 8, y: this.p.py + 30, vx: 0, vy: 60, kind: 'ember' });
    if (pw.t <= 0) { this.power = null; this.lekker = 0; this.float('BACK TO NORMAL BAKKIE', KHC.cream); }
  }

  // ------------------------------------------------------------------ THE ROBOT
  startBoss() {
    this.robot = { y: 36, state: 'idle', st: 0, hp: 3, maxhp: 3, inv: 0, volleys: 0, lanes: null, base: 1 };
    this.cars = [];
    this.g.say(BOSS_3, () => { this.g.scene = 'play'; this.hint = { text: `STAY IN THE GREEN LANES. WHEN THE ROBOT OVERHEATS, DRIVE UP (${btn('a')}) AND RAM ITS BASE`, t: 6 }; });
  }

  updateRobot(dt) {
    const R = this.robot, p = this.p; if (R.dead) return;
    R.st += dt; R.inv -= dt;
    const fury = 1 + (R.maxhp - R.hp) * 0.25;
    switch (R.state) {
      case 'idle': if (R.st > 1.2) this.nextVolley(); break;
      case 'warn': if (R.st > 1.25 / fury) { R.state = 'fire'; R.st = 0; sfx('bighit'); this.shake = 3; } break;
      case 'fire': {
        const lane = this.laneOf(p.x);
        if (p.state === 'drive' && lane >= 0) {
          const c = R.lanes[lane];
          if (c === 'red') this.hurt('RED LIGHT!');
          if (c === 'amber' && p.amber <= 0) { p.amber = 1.4; this.float('AMBER! SLOW DOWN...', KHC.mustard); }
        }
        if (R.st > 0.6) { R.volleys++; R.st = 0; if (R.volleys % 3 === 0) { R.state = 'hot'; R.base = Math.floor(Math.random() * 4); sfx('go'); this.float('IT OVERHEATED! RAM THE BASE!', KHC.mustard); } else this.nextVolley(); }
        break;
      }
      case 'hot': {
        R.y += (78 - R.y) * Math.min(1, dt * 4);
        const bx = laneX(this.dist, R.base), by = R.y + 28;
        if (p.state === 'drive' && Math.abs(bx - p.x) < 16 && p.py - 12 < by + 6 && p.py > by - 10) { this.hitRobot('RAMMED!'); p.py = 132; }
        if (R.st > 4.2) { R.state = 'rise'; R.st = 0; }
        break;
      }
      case 'rise': R.y += (36 - R.y) * Math.min(1, dt * 3); if (R.st > 0.8) this.nextVolley(); break;
    }
  }
  laneOf(x) { let best = -1, bd = 99; for (let i = 0; i < 4; i++) { const d = Math.abs(laneX(this.dist, i) - x); if (d < bd) { bd = d; best = i; } } return bd < 20 ? best : -1; }
  nextVolley() {
    const R = this.robot; R.state = 'warn'; R.st = 0;
    const greens = R.hp <= 1 ? 1 : R.hp === 2 ? 1 + (Math.random() < 0.5 ? 1 : 0) : 2;
    const order = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
    R.lanes = [0, 1, 2, 3].map(i => order.indexOf(i) < greens ? 'green' : Math.random() < 0.35 ? 'amber' : 'red');
  }
  hitRobot(label) {
    const R = this.robot; if (R.inv > 0 || R.dead) return;
    R.hp--; R.inv = 1; this.shake = 7; this.flash = 0.15; sfx('bighit'); this.score += 500;
    this.floats.push({ text: label, x: 120, y: R.y + 40, t: 1.1, col: KHC.mustard, screen: true });
    for (let i = 0; i < 12; i++) this.parts.push({ t: 0, life: 0.8, x: 120, y: R.y + 20, vx: (Math.random() - 0.5) * 140, vy: (Math.random() - 0.5) * 100, kind: 'bit', col: pick(['#ff3a3a', '#ffc030', '#3ad070']) });
    if (R.hp <= 0) { R.dead = true; R.state = 'green'; this.flash = 0.4; sfx('power'); this.floats.push({ text: 'GREEN LIGHT!', x: 120, y: 56, t: 2.2, col: '#3ad070', big: true, screen: true }); this.outroT = 2.2; }
    else { R.state = 'rise'; R.st = 0; }
  }

  // ------------------------------------------------------------------ drawing
  drawWorld() {
    const ctx = this.g.ctx, a = this.art, p = this.p;
    const sx = this.shake ? Math.round((Math.random() - 0.5) * this.shake) : 0, sy = this.shake ? Math.round((Math.random() - 0.5) * this.shake) : 0;
    ctx.save(); ctx.translate(sx, sy);
    // road, row by row (so the Pass can curve)
    for (let y = 0; y < H; y += 2) {
      const d = this.dist + p.py - y, r = road(d), sec = d >= 6000 && d < 8900 ? 2 : d >= 3000 && d < 6000 ? 1 : 0;
      ctx.fillStyle = sec === 2 ? '#8a7a6a' : sec === 1 ? '#c8b080' : '#6aa860'; ctx.fillRect(0, y, W, 2);
      if (sec === 2) { ctx.fillStyle = '#3a88c0'; ctx.fillRect(Math.round(r.cx + r.half + 26), y, W, 2); } // the sea, far below the pass
      ctx.fillStyle = '#5c5c66'; ctx.fillRect(Math.round(r.cx - r.half), y, Math.round(r.half * 2), 2);
      ctx.fillStyle = '#f0d040'; ctx.fillRect(Math.round(r.cx - r.half), y, 2, 2); ctx.fillRect(Math.round(r.cx + r.half - 2), y, 2, 2); // yellow edge lines
      const dash = ((Math.floor(d) % 28) + 28) % 28 < 14;
      if (dash) {
        ctx.fillStyle = '#f4f4f4';
        if (r.lanes === 2) ctx.fillRect(Math.round(r.cx), y, 1, 2);
        else for (const k of [-32, 0, 32]) ctx.fillRect(Math.round(r.cx + k), y, 1, 2);
      }
      if (((Math.floor(d) % 90) + 90) % 90 < 2) { ctx.fillStyle = sec === 2 ? '#6a5a4a' : '#3a7a3a'; ctx.fillRect(Math.round(r.cx - r.half - 20), y, 6, 4); if (sec !== 2) ctx.fillRect(Math.round(r.cx + r.half + 14), y, 6, 4); }
    }
    // km signs
    for (let k = 500; k < 9000; k += 1500) { const y = this.sy(k); if (y > -20 && y < H + 20) { const r = road(k), x = Math.round(r.cx + r.half + 6); ctx.fillStyle = '#2a7a3a'; ctx.fillRect(x, Math.round(y) - 6, 30, 10); drawText(ctx, 'COAST', x + 2, Math.round(y) - 5, '#ffffff'); drawText(ctx, String(Math.round(300 - k / 30)), x + 2, Math.round(y) - 0, '#fef37c'); } }
    // route objects
    for (const o of this.route) {
      if (o.dead) continue; const y = this.sy(o.d); if (y < -30 || y > H + 30 || o.x === undefined) continue;
      const X = Math.round(o.x), Y = Math.round(y);
      switch (o.t) {
        case 'coin': ctx.drawImage(this.g.art.loot.coin, X - 3, Y - 3); break;
        case 'can': ctx.drawImage(a.can.c, X - 5, Y - 6); break;
        case 'hole': ctx.fillStyle = '#3a3a42'; ctx.beginPath(); ctx.ellipse(X, Y, 7, 4, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#2a2a30'; ctx.beginPath(); ctx.ellipse(X, Y + 1, 5, 2, 0, 0, 7); ctx.fill(); break;
        case 'cone': ctx.drawImage(a.cone.c, X - 3, Y - 4); break;
        case 'boom': {
          const r = road(o.d), xl = r.cx - r.half;
          ctx.fillStyle = '#3a3a46'; ctx.fillRect(xl - 10, Y - 6, 4, 10);
          ctx.fillStyle = o.open ? '#3ad070' : '#e03838'; ctx.fillRect(xl - 26, Y - 14, 20, 9); drawText(ctx, o.open ? 'GO' : 'STOP', xl - 25 + (o.open ? 5 : 0), Y - 12, '#ffffff');
          if (!o.open) { for (let x = X - 15; x < X + 15; x += 6) { ctx.fillStyle = '#e03838'; ctx.fillRect(x, Y - 1, 3, 3); ctx.fillStyle = '#f4f4f4'; ctx.fillRect(x + 3, Y - 1, 3, 3); } }
          break;
        }
        case 'cam': ctx.fillStyle = '#4a4a58'; ctx.fillRect(X - 1, Y - 2, 3, 12); ctx.fillStyle = '#d8dde4'; ctx.fillRect(X - 4, Y - 8, 9, 7); ctx.fillStyle = INK; ctx.fillRect(X - 2, Y - 6, 3, 3); break;
      }
    }
    // the robot's lane beams + the robot
    if (this.robot) this.drawRobot();
    // traffic
    for (const c of this.cars) {
      const y = this.sy(c.d), fr = c.truck ? a.truck : a.cars[c.skin];
      if (c.smashed) { c.spin = (c.spin || 0) + 0.3; c.x += (c.vx || 0) / 60; }
      ctx.save(); ctx.translate(Math.round(c.x), Math.round(y)); if (c.oncoming) ctx.rotate(Math.PI); if (c.smashed) ctx.rotate(c.spin);
      ctx.drawImage(fr.c, -Math.floor(fr.w / 2), -Math.floor(fr.h / 2)); ctx.restore();
      if (c.weave > 0 && c.weave < 0.8 && Math.floor(this.time * 8) % 2) { ctx.fillStyle = '#ffb020'; ctx.fillRect(Math.round(c.x) - 6, Math.round(y) + 8, 2, 2); ctx.fillRect(Math.round(c.x) + 4, Math.round(y) + 8, 2, 2); }
    }
    // the bakkie and its caravan
    if (!(p.inv > 0 && p.state === 'drive' && !this.power && Math.floor(this.time * 16) % 2)) {
      const ang = Math.atan2(p.x - p.cx, 22);
      ctx.save(); ctx.translate(Math.round(p.cx), Math.round(p.py + 22)); ctx.rotate(ang); ctx.drawImage(a.caravan.c, -8, -2); ctx.restore();
      const fr = this.power ? a.bakkieK : a.bakkie, spin = p.state === 'wipe' ? p.st * 9 : 0;
      ctx.save(); ctx.translate(Math.round(p.x), Math.round(p.py)); ctx.rotate(spin + clamp((p.x - p.cx) / 80, -0.15, 0.15));
      if (this.power) { const s = this.silhouette(fr, Math.floor(this.time * 12) % 2 ? KHC.mustard : KHC.magenta); for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.drawImage(s, 0, 0, fr.w, fr.h, -8 + ox, -13 + oy, fr.w, fr.h); }
      ctx.drawImage(fr.c, -8, -13); ctx.restore();
    }
    for (const q of this.parts) {
      const k = q.t / q.life;
      ctx.fillStyle = q.kind === 'dust' ? `rgba(220,200,160,${1 - k})` : q.kind === 'ember' ? (k < 0.5 ? KHC.mustard : KHC.magenta) : q.col;
      ctx.fillRect(Math.round(q.x), Math.round(q.y), 2, 2);
    }
    for (const f of this.floats) drawTextCentered(ctx, f.text, f.screen ? 120 : f.x, f.y - (1.2 - f.t) * 12, f.col, f.big ? 2 : 1, INK);
    ctx.restore();
    if (this.secBanner) drawTextCentered(ctx, this.secBanner.text, 120, 40, KHC.cream, 2, KHC.navy);
    if (this.banner > 0) drawTextCentered(ctx, 'K@K LEKKER!', 120, 52, Math.floor(this.time * 10) % 2 ? KHC.mustard : KHC.magenta, Math.max(1, Math.round(3 * Math.min(1, (1.6 - this.banner) * 5))), INK);
    if (this.flash > 0) { ctx.fillStyle = `rgba(255,248,208,${Math.min(0.8, this.flash * 2.5)})`; ctx.fillRect(0, 0, W, H); }
  }

  drawRobot() {
    const ctx = this.g.ctx, R = this.robot, COL = { red: '#ff3a3a', amber: '#ffb020', green: '#3ad070' };
    // the DECEMBER+ truck waiting behind it
    const t = this.art.decTruck; ctx.drawImage(t.c, 188, -8);
    // beams
    if (R.lanes && (R.state === 'warn' || R.state === 'fire')) {
      for (let i = 0; i < 4; i++) {
        const x = Math.round(laneX(this.dist, i)), col = COL[R.lanes[i]];
        if (R.state === 'warn') { ctx.fillStyle = col; ctx.fillRect(x - 12, R.y + 30, 24, 5); drawTextCentered(ctx, R.lanes[i] === 'green' ? 'GO' : R.lanes[i] === 'amber' ? 'SLOW' : 'STOP', x + 1, R.y + 38, col, 1, INK); if (Math.floor(this.time * 10) % 2) { ctx.globalAlpha = 0.18; ctx.fillRect(x - 12, R.y + 46, 24, H); ctx.globalAlpha = 1; } }
        else { ctx.globalAlpha = R.lanes[i] === 'green' ? 0.25 : 0.6; ctx.fillStyle = col; ctx.fillRect(x - 14, R.y + 30, 28, H); ctx.globalAlpha = 1; }
      }
    }
    // the robot: a huge traffic light on a gantry
    if (R.inv > 0 && Math.floor(this.time * 16) % 2) return;
    const y = Math.round(R.y), cx = 120;
    ctx.fillStyle = '#3a3e48'; ctx.fillRect(40, y - 30, 160, 4);
    ctx.fillStyle = '#2a2e36'; ctx.fillRect(cx - 14, y - 26, 28, 56); ctx.fillStyle = '#3a3e48'; ctx.fillRect(cx - 14, y - 26, 28, 2);
    const lamps = R.dead ? ['#4a1a1a', '#4a3a10', '#3ad070'] : R.state === 'hot' ? (Math.floor(this.time * 12) % 2 ? ['#ff3a3a', '#ffb020', '#3ad070'] : ['#4a1a1a', '#4a3a10', '#1a3a24']) : ['#ff3a3a', '#4a3a10', '#1a3a24'];
    lamps.forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(cx, y - 16 + i * 17, 6, 0, 7); ctx.fill(); });
    if (!R.dead) { ctx.fillStyle = INK; ctx.fillRect(cx - 4, y - 18, 2, 2); ctx.fillRect(cx + 2, y - 18, 2, 2); ctx.fillRect(cx - 5, y - 21, 3, 1); ctx.fillRect(cx + 2, y - 21, 3, 1); }
    if (R.state === 'hot') { const bx = Math.round(laneX(this.dist, R.base)); ctx.fillStyle = '#5a5e68'; ctx.fillRect(bx - 12, y + 24, 24, 10); ctx.fillStyle = KHC.mustard; ctx.fillRect(bx - 12, y + 24, 24, 2); drawTextCentered(ctx, 'RAM!', bx + 1, y + 27, '#ffffff'); ctx.fillStyle = '#3a3e48'; ctx.fillRect(cx - 2, y + 30, 4, 0); }
    if (R.state === 'hot' && Math.random() < 0.3) this.parts.push({ t: 0, life: 0.6, x: cx + (Math.random() - 0.5) * 20, y: y - 26, vx: 0, vy: -30, kind: 'dust' });
  }

  silhouette(fr, col) {
    const t = this.tmp, tc = t.getContext('2d');
    tc.clearRect(0, 0, 32, 40); tc.globalCompositeOperation = 'source-over'; tc.drawImage(fr.c, 0, 0);
    tc.globalCompositeOperation = 'source-in'; tc.fillStyle = col; tc.fillRect(0, 0, 32, 40); tc.globalCompositeOperation = 'source-over';
    return t;
  }

  drawHUD() {
    const ctx = this.g.ctx, p = this.p, blink = Math.floor(this.time * 8) % 2, full = this.lekker >= 100 && !this.power;
    ctx.fillStyle = 'rgba(26,20,32,0.82)'; ctx.fillRect(0, 0, W, 13);
    drawText(ctx, 'OOM', 4, 4, KHC.mustard);
    for (let i = 0; i < 3; i++) { ctx.fillStyle = i < p.hp ? KHC.sage : KHC.navy; ctx.fillRect(18 + i * 7, 4, 5, 5); }
    drawText(ctx, 'LEKKER', 42, 4, (full || this.power) && blink ? KHC.mustard : KHC.magenta);
    this.g.bar(68, 4, 44, this.lekker / 100, full || this.power ? (blink ? KHC.mustard : KHC.magenta) : KHC.magenta);
    if (this.power && this.power.bomb) drawText(ctx, '13', 114, 4, KHC.mustard);
    drawText(ctx, 'FUEL', 124, 4, p.fuel < 20 && blink ? '#ff5a5a' : KHC.cream);
    this.g.bar(142, 4, 30, p.fuel / 100, p.fuel < 20 ? '#e04040' : '#f0d040');
    const prog = clamp(this.dist / STOP_D, 0, 1);
    ctx.fillStyle = KHC.navy; ctx.fillRect(178, 5, 30, 3); ctx.fillStyle = KHC.sage; ctx.fillRect(178, 5, Math.round(30 * prog), 3);
    const sc = String(this.score).padStart(5, '0'); drawText(ctx, sc, W - 4 - textWidth(sc), 4, KHC.cream);
    if (this.robot && !this.robot.dead) {
      ctx.fillStyle = 'rgba(26,20,32,0.82)'; ctx.fillRect(0, H - 9, W, 9);
      drawText(ctx, 'THE ROBOT', 4, H - 7, KHC.mustard);
      this.g.bar(44, H - 7, 190, this.robot.hp / this.robot.maxhp, '#e04040');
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
export const INTRO_3 = [
  S(null, 'DAG DRIE. THE N2. EVERYBODY IN THE COUNTRY IS DRIVING TO THE COAST. AT THE SAME TIME.'),
  S('max', 'MORNING, OOM! MY TRUCK IS ALREADY ON THE N2 WITH EVERY PRICE IN TOWN.'),
  S('max', 'TWELVE HOURS TO THE COAST. PETROL IS R28 A LITRE. GOOD LUCK.'),
  S(null, 'OOM HITCHES UP THE CARAVAN.'),
  S('oom', 'KOM, OU BAKKIE. ONE LAST TRIP.'),
];
const BOSS_3 = [
  S(null, 'AT THE LAST INTERSECTION BEFORE THE COAST, THE DECEMBER+ TRUCK WAITS BEHIND A TRAFFIC LIGHT.'),
  S('robot', 'RED. RED. RED. RED. RED.'),
  S('oom', 'IN THIS COUNTRY WE CALL THAT A ROBOT.'),
  S('robot', 'AND THIS ROBOT NEVER TURNS GREEN.'),
];
const OUTRO_3 = [
  S('robot', 'GREEN... FINALLY... GREEN...'),
  S(null, 'THE DECEMBER+ TRUCK\'S DOORS FLY OPEN. 400 BOXES OF PRICE TAGS SPILL ONTO THE N2.'),
  S(null, 'VETKOEK: R5. PARKING: FREE. THE SEA: FREE.'),
  S('oom', 'NOW THAT IS DECEMBER.'),
  S('max', 'THIS ISN\'T OVER, OOM. THERE\'S ALWAYS JANUARY...'),
  S('oom', 'JANUARY CAN WAIT. OOM IS GOING TO THE BEACH.'),
];
