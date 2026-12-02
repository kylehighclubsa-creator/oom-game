// OOM — Dag 1: Padda Been!  Main road to the Kafee. December prices have come alive.
import { input, btn, pointer } from './input.js';
import { drawText, drawTextCentered, textWidth, wrap } from './font.js';
import { sfx, toggleMute } from './audio.js';
import { buildArt, STAGE_LEN, KHC, INK } from './art.js';
import { Swim, INTRO_2 } from './swim.js';
import { Drive, INTRO_3 } from './drive.js'; // Dag 2 is swim.js, Dag 3 drive.js. (The tower climber in tower.js is shelved.)

const W = 240, H = 160, YMIN = 104, YMAX = 152, GRAV = 560;
const TOUCH = () => document.body.classList.contains('touch');
// button names in hints follow the player's own mapping, e.g. "A (J)"
const K = { punch: () => btn('a'), kick: () => btn('b'), jump: () => btn('c'), power: () => btn('d'), start: () => TOUCH() ? 'TAP' : btn('start') };
const KAK_TIME = 10;

const ATK = {
  // Oom
  jab: { dur: 0.2, from: 0.05, to: 0.11, reach: 17, dmg: 6, kb: 30, frame: 'jab', sound: 'hit' },
  jab2: { dur: 0.22, from: 0.05, to: 0.12, reach: 17, dmg: 7, kb: 30, frame: 'jab2', sound: 'hit' },
  hook: { dur: 0.38, from: 0.13, to: 0.22, reach: 18, dmg: 13, kb: 90, knock: true, frame: 'hook', pre: 'windup', sound: 'bighit' },
  kick: { dur: 0.42, from: 0.14, to: 0.26, reach: 24, dmg: 11, kb: 85, knock: true, frame: 'kick', pre: 'windup', sound: 'bighit' },
  swing: { dur: 0.28, from: 0.07, to: 0.16, reach: 30, dmg: 9, kb: 50, frame: 'jab', sound: 'hit', weapon: true },
  swing3: { dur: 0.4, from: 0.14, to: 0.24, reach: 30, dmg: 14, kb: 100, knock: true, frame: 'hook', pre: 'windup', sound: 'bighit', weapon: true },
  jkick: { reach: 21, dmg: 14, kb: 90, knock: true, sound: 'bighit' },
  throw: { dur: 0.5, from: 0.24, to: 0.25, reach: 0, dmg: 0, frame: 'jab2', pre: 'windup' },
  // December prices
  poke: { dur: 0.55, from: 0.3, to: 0.38, reach: 16, dmg: 6, kb: 40 },
  charge: { dur: 1.1, from: 0.4, to: 0.9, reach: 14, dmg: 10, kb: 120, knock: true, dash: 150 },
  whip: { dur: 0.7, from: 0.38, to: 0.48, reach: 30, dmg: 8, kb: 60 },
  bonk: { dur: 0.75, from: 0.42, to: 0.52, reach: 16, dmg: 11, kb: 90, knock: true },
  drawer: { dur: 0.8, from: 0.42, to: 0.56, reach: 34, dmg: 12, kb: 110, knock: true },
  laser: { dur: 1.5, from: 0.9, to: 1.25, reach: 170, dmg: 14, kb: 80, knock: true, lane: 7, beam: true },
};

const FOES = {
  tag: { hp: 20, speed: 40, atk: 'poke', barks: ['R99.99!', 'PRICES ARE UP!', 'NO SPECIALS!', 'PLUS VAT!'] },
  trolley: { hp: 30, speed: 30, atk: 'charge', barks: ['WONKY WHEEL!', 'OUT MY AISLE!', 'CLEAN-UP ON AISLE 3!'] },
  slip: { hp: 24, speed: 34, atk: 'whip', barks: ['YOUR TOTAL IS...', 'SIGN HERE!', 'NO RETURNS!'] },
  meter: { hp: 40, speed: 22, atk: 'bonk', barks: ['PAY TO STAND HERE!', 'EXPIRED!', 'R60 AN HOUR!'] },
  till: { hp: 220, speed: 22, atk: 'drawer', barks: ['UNEXPECTED ITEM!', 'PLEASE WAIT FOR ASSISTANCE!', 'CARD ONLY!'] },
};

const ZONES = [
  { x: 0, waves: [['tag', 'tag']] },
  { x: 520, waves: [['tag', 'trolley'], ['slip', 'tag']], hint: 'padda' },
  { x: 1020, waves: [['meter', 'slip', 'tag'], ['trolley', 'tag', 'tag']] },
  { x: STAGE_LEN - 240, waves: [['till'], ['tag', 'tag'], ['trolley', 'slip']], boss: true },
];

const S = (who, text) => ({ who, text });
const NAMES = { oom: 'OOM', oomK: 'OOM', max: 'MAX PRYS (DECEMBER+)', till: 'THE TILL', q: 'THE Q', shark: 'THE LOAN SHARK', robot: 'THE ROBOT' };
const CARDS = {
  1: { dag: 'DAG 1', title: 'PADDA BEEN!', sub: 'MAIN ROAD, 08:00. VETKOEK: R180.' },
  2: { dag: 'DAG TWEE', title: 'DIEPE WATERS!', sub: 'THE BEACH. OCEAN+: R45 PER WAVE.' },
  3: { dag: 'DAG DRIE', title: 'DIE N2!', sub: '05:00. 300 KM TO THE COAST.' },
};
const INTRO = [
  S(null, 'THE FIRST MORNING OF THE DECEMBER HOLIDAYS.'),
  S('oom', 'AAH. SUN. SEA. A COLD DRINK AND A VETKOEK FROM THE KAFEE. LEKKER.'),
  S('max', 'GOOD MORNING, HOLIDAYMAKERS! THIS IS MAX PRYS FROM DECEMBER+.'),
  S('max', 'DECEMBER IS NOW A PREMIUM EXPERIENCE. PRICES HAVE BEEN... ADJUSTED.'),
  S('max', 'VETKOEK: R180. PARKING: R60 AN HOUR. SHADE: COMING SOON.'),
  S('oom', 'R180?! FOR A VETKOEK?!'),
  S('max', 'THANK YOU FOR CHOOSING DECEMBER+. RESISTANCE IS NON-REFUNDABLE.'),
  S('oom', 'NEE, MAN. NOT IN MY DECEMBER.'),
];
const BOSS_INTRO = [
  S('till', 'WELCOME TO KAFEE+. PLEASE SCAN YOUR FIRST ITEM.'),
  S('oom', 'WHERE IS THE OLD TILL? THE ONE WITH THE LITTLE BELL?'),
  S('till', 'UNEXPECTED OOM IN BAGGING AREA.'),
  S('till', 'PLEASE WAIT FOR ASSISTANCE. ESTIMATED WAIT: FOUR HOURS.'),
];
const OUTRO = [
  S('till', 'PRICES... RESETTING... VETKOEK... R5...'),
  S(null, 'THE TILL SPITS OUT ONE LAST, VERY LONG RECEIPT.'),
  S('oom', '"DELIVERY: 400 BOXES OF DECEMBER+ PRICE TAGS. DESTINATION: THE QUEUE."'),
  S('max', 'CUTE, OOM. YOU WON THE KAFEE. BUT EVERYBODY STILL HAS TO STAND IN LINE.'),
  S('oom', 'THEN OOM IS GOING TO THE FRONT OF IT.'),
];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = a => a[Math.floor(Math.random() * a.length)];
const sign = v => v < 0 ? -1 : v > 0 ? 1 : 0;
const LOOT_KINDS = ['icecream', 'tongs', 'ball', 'coin', 'coin'];

export class Game {
  constructor(ctx) {
    this.ctx = ctx; this.art = buildArt(); this.t = 0;
    this.sky = this.makeSky();
    this.tmp = document.createElement('canvas'); this.tmp.width = 72; this.tmp.height = 72;
    this.best = +(localStorage.getItem('oom.best') || 0);
    this.unlocked = localStorage.getItem('oom.dag2') === '1'; this.unlocked3 = localStorage.getItem('oom.dag3') === '1';
    this.menu = this.unlocked3 ? 2 : this.unlocked ? 1 : 0;
    this.best2 = +(localStorage.getItem('oom.best2') || 0); this.best3 = +(localStorage.getItem('oom.best3') || 0);
    this.tower = new Swim(this); // Dag 2 lives here
    this.drive = new Drive(this); // Dag 3
    this.reset(); this.scene = 'title';
  }

  makeSky() {
    const c = document.createElement('canvas'); c.width = W; c.height = 100;
    const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 100);
    g.addColorStop(0, '#5ab4e8'); g.addColorStop(0.7, '#a8dcf0'); g.addColorStop(1, '#f8e8c0');
    x.fillStyle = g; x.fillRect(0, 0, W, 100);
    x.fillStyle = '#fff8d0'; x.beginPath(); x.arc(190, 22, 9, 0, 7); x.fill();
    return c;
  }

  reset() {
    this.chapter = 1; this.lekkerBanner = 0; this.bag = 0; this.cam = 0; this.ents = []; this.items = []; this.parts = []; this.floats = []; this.shots = [];
    this.shake = 0; this.hitstop = 0; this.flash = 0; this.lekker = 0; this.kak = null; this.score = 0; this.smashed = 0; this.continues = 0;
    this.zones = ZONES.map(z => ({ ...z, waves: z.waves.map(w => [...w]), wave: 0, started: false, done: false }));
    this.lock = null; this.go = 0; this.hint = null; this.seen = {}; this.boss = null; this.outroT = 0; this.mercy = 0;
    this.playTime = 0;
    this.player = this.makeOom(50, 126); this.ents.push(this.player);
    this.items.push({ type: 'noodle', x: 640, y: 118, z: 0, vz: 0, vx: 0 });
  }

  makeOom(x, y) {
    return { kind: 'oom', team: 'oom', x, y, z: 0, vx: 0, vy: 0, vz: 0, dir: 1, hp: 100, maxhp: 100, state: 'idle', st: 0, inv: 0, flash: 0, chain: 0, lastAtk: -9, weapon: null };
  }
  makeFoe(kind, x, y) {
    const f = FOES[kind];
    return { kind: 'foe', foe: kind, team: 'hostile', x, y, z: 0, vx: 0, vy: 0, vz: 0, dir: -1, hp: f.hp, maxhp: f.hp, state: 'idle', st: 0, inv: 0, flash: 0, cd: 0.8 + Math.random(), speed: f.speed, atkName: f.atk, side: 1, bark: null, barkT: 0 };
  }

  // ------------------------------------------------------------ scenes
  say(script, then) { this.script = script; this.line = 0; this.typed = 0; this.after = then; this.scene = 'story'; }
  autoPause() { if (this.scene === 'play') this.scene = 'pause'; }

  // "Kies jou Dag": pick a Dag. Locked ones stay locked until you clear the one before.
  updateSelect(dt) {
    const open = [true, this.unlocked, this.unlocked3];
    this.lockShake = Math.max(0, (this.lockShake || 0) - dt);
    if (input.pressed('left') || input.pressed('up')) { this.menu = (this.menu + 2) % 3; sfx('blip'); return; }
    if (input.pressed('right') || input.pressed('down')) { this.menu = (this.menu + 1) % 3; sfx('blip'); return; }
    if (input.pressed('b')) { this.scene = 'title'; sfx('blip'); return; }
    let pick = -1;
    if (input.pressed('click')) { const i = Math.floor((pointer.x - 6) / 78); if (pointer.y > 30 && pointer.y < 128 && i >= 0 && i < 3) { pick = i; this.menu = i; } }
    if (input.pressed('a') || input.pressed('start')) pick = this.menu;
    if (pick < 0) return;
    if (!open[pick]) { this.lockShake = 0.4; sfx('hurt'); return; }
    if (pick === 0) { this.reset(); this.say(INTRO, () => { this.scene = 'card'; this.cardT = 0; }); }
    else if (pick === 1) this.startDag2(); else this.startDag3();
  }
  setHint(text, time = 4.5) { this.hint = { text, t: time }; }

  update(dt) {
    this.t += dt;
    if (input.pressed('mute')) this.floats.push({ text: toggleMute() ? 'MUTED' : 'SOUND ON', x: 0, y: 60, z: 0, t: 1.2, col: KHC.cream, screen: true });
    switch (this.scene) {
      case 'title':
        if (input.anyPressed()) { this.scene = 'select'; this.menu = this.unlocked3 ? 2 : this.unlocked ? 1 : 0; sfx('blip'); }
        break;
      case 'select': this.updateSelect(dt); break;
      case 'story': this.updateStory(dt); break;
      case 'card':
        this.cardT += dt;
        if (this.cardT > 2.8 || (this.cardT > 0.6 && input.anyPressed())) { if (this.chapter >= 2) this.scene = 'play'; else this.startPlay(); }
        break;
      case 'play':
        if (input.pressed('start')) { this.scene = 'pause'; sfx('blip'); break; }
        if (this.chapter === 3) this.drive.update(dt); else if (this.chapter === 2) this.tower.update(dt); else this.updatePlay(dt);
        break;
      case 'pause': if (input.pressed('start') || input.pressed('click')) { this.scene = 'play'; sfx('blip'); } break;
      case 'gameover':
        this.goT += dt;
        if (this.goT > 1 && input.anyPressed() && this.chapter >= 2) { (this.chapter === 3 ? this.drive : this.tower).continueGame(); break; }
        if (this.goT > 1 && input.anyPressed()) {
          const p = this.player; this.continues++;
          p.hp = p.maxhp; p.state = 'getup'; p.st = 0; p.inv = 2.5; this.scene = 'play';
        }
        break;
      case 'clear':
        this.clearT += dt;
        if (this.clearT > 2 && input.anyPressed()) { if (this.chapter === 1) this.startDag2(); else if (this.chapter === 2) this.startDag3(); else { this.scene = 'select'; this.menu = 2; } }
        break;
    }
  }

  updateStory(dt) {
    const line = this.script[this.line];
    this.typed += dt * 42;
    if (input.anyPressed()) {
      if (this.typed < line.text.length) this.typed = line.text.length;
      else {
        this.line++; this.typed = 0; sfx('blip');
        if (this.line >= this.script.length) { const a = this.after; this.after = null; a && a(); }
      }
    }
  }

  startPlay() {
    this.scene = 'play';
    this.triggerZone(0);
    this.setHint(`${K.punch()} PUNCH   ${K.kick()} KICK   ${K.jump()} JUMP`, 6);
  }

  triggerZone(i) {
    const z = this.zones[i]; if (!z || z.started) return;
    z.started = true; this.lock = z; this.spawnWave(z);
    if (z.hint === 'padda') this.setHint(`JUMP, THEN ${K.kick()} IN THE AIR: THE PADDA SPRONG!`, 5);
  }

  spawnWave(z) {
    const wave = z.waves[z.wave++]; if (!wave) return;
    wave.forEach((kind, n) => {
      const fromLeft = (n % 2 === 1) && z.x > 0;
      const e = this.makeFoe(kind, fromLeft ? z.x - 24 - n * 14 : z.x + W + 20 + n * 16, YMIN + 6 + Math.random() * (YMAX - YMIN - 12));
      if (kind === 'till') { e.x = z.x + W - 50; e.y = 126; this.boss = e; }
      if (Math.random() < 0.55 || kind === 'till') { e.bark = pick(FOES[kind].barks); e.barkT = 2; }
      this.ents.push(e);
    });
  }

  hostiles() { return this.ents.filter(e => e.team === 'hostile' && !e.dead); }

  updatePlay(dt) {
    this.playTime += dt;
    if (this.hint) { this.hint.t -= dt; if (this.hint.t <= 0) this.hint = null; }
    this.flash = Math.max(0, this.flash - dt);
    if (this.hitstop > 0) { this.hitstop -= dt; return; }
    this.shake = Math.max(0, this.shake - dt * 20);
    this.go = Math.max(0, this.go - dt);
    this.mercy = Math.max(0, this.mercy - dt);
    this.lekkerBanner = Math.max(0, (this.lekkerBanner || 0) - dt);

    this.updatePlayer(dt);
    this.updateKak(dt);
    const frozen = this.player.state === 'power';
    const hs = this.hostiles();
    hs.sort((a, b) => Math.abs(a.x - this.player.x) - Math.abs(b.x - this.player.x));
    hs.forEach((e, i) => e.engaged = i < 2 || e.foe === 'till');
    if (hs[1]) hs[1].side = -(sign(hs[0].x - this.player.x) || 1); // surround Oom, don't stack
    this.enemyAttacking = hs.some(e => e.state === 'attack' && e.foe !== 'till');
    if (!frozen) for (const e of this.ents) if (e.kind === 'foe') this.updateFoe(e, dt);
    this.ents = this.ents.filter(e => !e.dead);
    this.updateShots(dt);
    this.updateItems(dt);
    for (const p of this.parts) { p.t += dt; p.x += (p.vx || 0) * dt; p.z += (p.vz || 0) * dt; if (p.g) p.vz -= p.g * dt; }
    this.parts = this.parts.filter(p => p.t < p.life);
    for (const f of this.floats) f.t -= dt;
    this.floats = this.floats.filter(f => f.t > 0);

    if (this.outroT > 0) { this.outroT -= dt; if (this.outroT <= 0) this.say(OUTRO, () => this.finish()); }

    // zones + camera
    const p = this.player;
    if (this.lock) {
      const z = this.lock, alive = this.hostiles().length;
      const bossDead = z.boss && this.boss && this.boss.dead;
      if (z.boss) { // helpers arrive as the Till gets desperate: at 2/3 and 1/3 health
        const hpf = this.boss ? this.boss.hp / this.boss.maxhp : 1, helpers = alive - (bossDead ? 0 : 1);
        if (!bossDead && helpers <= 0 && z.wave < z.waves.length && hpf < 1 - z.wave / z.waves.length) this.spawnWave(z);
      } else if (alive <= 1 && z.wave < z.waves.length) this.spawnWave(z);
      if (alive === 0 && (z.wave >= z.waves.length || bossDead)) {
        z.done = true; this.lock = null;
        if (!z.boss) { this.go = 3; sfx('go'); }
      }
    } else {
      const next = this.zones.find(z => !z.started);
      if (next && p.x > next.x + 140) {
        if (next.boss) this.say(BOSS_INTRO, () => { this.scene = 'play'; this.triggerZone(this.zones.indexOf(next)); });
        else this.triggerZone(this.zones.indexOf(next));
      }
    }
    const target = this.lock ? this.lock.x : clamp(p.x - 100, 0, STAGE_LEN - W);
    this.cam += (target - this.cam) * Math.min(1, dt * 6);
    if (Math.abs(target - this.cam) < 0.5) this.cam = target;
    const lo = this.lock ? this.lock.x + 10 : this.cam + 8, hi = this.lock ? this.lock.x + W - 10 : STAGE_LEN - 14;
    p.x = clamp(p.x, lo, hi);
  }

  // ------------------------------------------------------------ OOM
  updatePlayer(dt) {
    const p = this.player, kak = !!this.kak;
    // a pocketed vetkoek gets eaten as soon as Oom is 30 or more below full
    if (this.bag > 0 && p.hp > 0 && p.hp <= p.maxhp - 30) this.eatSaved();
    p.st += dt; p.inv -= dt; p.flash -= dt;
    const mx = (input.down('right') ? 1 : 0) - (input.down('left') ? 1 : 0);
    const my = (input.down('down') ? 1 : 0) - (input.down('up') ? 1 : 0);
    const spd = kak ? 1.35 : 1;
    const free = p.state === 'idle' || p.state === 'walk';
    if (free) {
      p.vx = 0; p.vy = 0;
      if (input.pressed('jump')) { p.state = 'jump'; p.st = 0; p.vz = 200; p.vx = mx * 74 * spd; p.vy = my * 30; p.airAtk = false; sfx('jump'); }
      else if (input.pressed('special')) this.lekkerCombo(); // D: power up, then the Bonus Bomb
      else if (input.pressed('punch')) this.oomPunch();
      else if (input.pressed('kick')) this.startAtk(p, 'kick');
      else {
        p.vx = mx * 62 * spd; p.vy = my * 42 * spd;
        if (mx) p.dir = mx;
        p.state = (mx || my) ? 'walk' : 'idle';
      }
    } else if (p.state === 'attack') {
      p.vx *= 0.8;
      if (input.pressed('punch') && p.st > p.atk.from) p.queued = true;
      if (p.atkKey === 'throw') { if (p.st >= p.atk.from && !p.thrown) { p.thrown = true; this.throwBomb(); } }
      else this.attackHits(p, p.atk, p.st >= p.atk.from && p.st <= p.atk.to);
      if (p.st >= p.atk.dur) {
        p.lastAtk = this.t; p.state = 'idle';
        if (p.queued) { p.queued = false; this.oomPunch(); }
      }
    } else if (p.state === 'jump') {
      p.z += p.vz * dt; p.vz -= GRAV * dt;
      if (!p.airAtk && (input.pressed('kick') || input.pressed('punch'))) { p.airAtk = true; p.hitSet = new Set(); sfx('swing'); }
      if (p.airAtk) this.attackHits(p, ATK.jkick, true);
      if (p.z <= 0) { p.z = 0; p.state = 'land'; p.st = 0; p.vx = 0; p.vy = 0; sfx('land'); this.dust(p.x, p.y); }
    } else if (p.state === 'land') { if (p.st > 0.08) p.state = 'idle'; }
    else if (p.state === 'power') { p.vx = 0; p.vy = 0; if (p.st > 1.0) p.state = 'idle'; }
    else if (p.state === 'cheer') { p.vx = 0; p.vy = 0; }
    else this.updateHurtStates(p, dt);
    p.x += p.vx * dt; p.y = clamp(p.y + p.vy * dt, YMIN, YMAX);
  }

  lekkerCombo() {
    const p = this.player;
    if (this.kak && this.kak.bomb) { p.state = 'idle'; this.startAtk(p, 'throw'); this.kak.bomb = false; }
    else if (!this.kak && this.lekker >= 100) this.powerUp();
    else if (!this.kak && this.t - (this.notFullT ?? -9) > 1) { this.notFullT = this.t; this.floats.push({ text: 'FILL THE LEKKER METER FIRST', x: p.x, y: p.y, z: 50, t: 1, col: KHC.cream }); }
  }

  eatSaved() {
    const p = this.player;
    if (!this.bag) return;
    this.bag--; p.hp = Math.min(p.maxhp, p.hp + 30); sfx('eat');
    this.floats.push({ text: 'SAVED VETKOEK! +30', x: p.x, y: p.y, z: 50, t: 1.2, col: KHC.mustard });
  }

  oomPunch() {
    const p = this.player;
    const it = this.items.find(i => i.type === 'noodle' && Math.abs(i.x - p.x) < 16 && Math.abs(i.y - p.y) < 10 && i.z <= 0);
    if (it && !p.weapon) {
      this.items.splice(this.items.indexOf(it), 1); p.weapon = { uses: 12 }; sfx('pickup');
      this.floats.push({ text: 'POOL NOODLE!', x: p.x, y: p.y, z: 44, t: 1.2, col: KHC.magenta });
      return;
    }
    p.chain = (this.t - p.lastAtk < 0.35) ? (p.chain + 1) % 3 : 0;
    const name = p.weapon ? (p.chain === 2 ? 'swing3' : 'swing') : ['jab', 'jab2', 'hook'][p.chain];
    this.startAtk(p, name);
  }

  startAtk(e, name) {
    e.state = 'attack'; e.st = 0; e.atk = ATK[name]; e.atkKey = name; e.hitSet = new Set(); e.queued = false; e.thrown = false;
    e.vx = 0; e.vy = 0;
    if (e.kind === 'oom') sfx('swing');
    if (name === 'laser') e.laserY = e.y;
  }

  attackHits(a, atk, active) {
    if (!active) return;
    const targets = a.kind === 'oom' ? this.hostiles() : [this.player];
    for (const t of targets) {
      if (a.hitSet.has(t) || t.inv > 0 || ['fall', 'down', 'getup'].includes(t.state)) continue;
      const dx = (t.x - a.x) * a.dir, lane = atk.lane || 10;
      const ty = atk.beam ? a.laserY : a.y;
      if (dx > -4 && dx < atk.reach + 6 && Math.abs(t.y - ty) < lane && Math.abs(t.z - a.z) < 26) {
        a.hitSet.add(t); this.hit(a, t, atk);
      }
    }
  }

  hit(a, t, atk, dmgOverride) {
    const dir = sign(t.x - a.x) || a.dir, kak = !!this.kak;
    let dmg = dmgOverride || atk.dmg;
    if (a.kind === 'oom' && kak && !dmgOverride) dmg = Math.round(dmg * 1.6);
    if (t.kind === 'oom' && kak) dmg = Math.round(dmg * 0.35);
    t.hp -= dmg; t.flash = 0.08;
    if (t.foe !== 'till') t.dir = -dir;
    this.spark(t.x - dir * 5, t.y, t.z + (t.foe === 'till' ? 30 : 20), atk.knock);
    this.hitstop = atk.knock ? 0.09 : 0.045; this.shake = atk.knock ? 4 : 2;
    sfx(t.kind === 'oom' ? 'hurt' : (atk.sound || 'hit'));
    if (t.kind === 'oom') this.mercy = 0.7;
    if (a.kind === 'oom') {
      this.score += 10;
      this.addLekker(3);
      if (t.foe === 'tag' && t.hp > 0) this.floats.push({ text: this.priceOf(t) + '!', x: t.x, y: t.y, z: 40, t: 0.6, col: KHC.mustard });
      if (atk.weapon && a.weapon && --a.weapon.uses <= 0) { a.weapon = null; this.floats.push({ text: 'NOODLE BROKE!', x: a.x, y: a.y, z: 50, t: 1.2, col: KHC.mustard }); }
    }
    if (t.kind === 'oom' && kak) { if (t.hp <= 0) this.knockdown(t, dir * 80); return; } // powered-up Oom shrugs it off
    const knock = t.foe === 'till' ? t.hp <= 0 : (t.hp <= 0 || atk.knock); // the Till is too heavy to knock over
    if (knock) this.knockdown(t, dir * Math.max(atk.kb, 60));
    else if (t.foe !== 'till') { t.state = 'hurt'; t.st = 0; t.vx = dir * atk.kb * 0.6; t.vy = 0; }
    else t.vx = dir * 20;
  }

  priceOf(e) { return 'R' + Math.max(1, Math.round(e.hp / e.maxhp * 99)); }

  knockdown(t, vx) { t.state = 'fall'; t.st = 0; t.vx = vx; t.vy = 0; t.vz = 120; t.z = Math.max(t.z, 1); }

  updateHurtStates(e, dt) {
    switch (e.state) {
      case 'hurt': e.vx *= 0.85; if (e.st > 0.32) e.state = 'idle'; break;
      case 'fall':
        e.z += e.vz * dt; e.vz -= GRAV * dt;
        if (e.z <= 0) { e.z = 0; e.state = 'down'; e.st = 0; e.vx = 0; this.shake = 3; sfx('land'); this.dust(e.x, e.y); }
        break;
      case 'down':
        if (e.hp <= 0) {
          if (e.kind === 'oom') { if (e.st > 1.2) { this.scene = 'gameover'; this.goT = 0; } }
          else if (e.st > 0.35) this.smash(e);
        } else if (e.st > 0.7) { e.state = 'getup'; e.st = 0; }
        break;
      case 'getup': if (e.st > 0.32) { e.state = 'idle'; e.st = 0; if (e.kind === 'oom') e.inv = 1; } break;
      default: e.state = 'idle';
    }
  }

  // A defeated price coughs up what it confiscated.
  smash(e) {
    e.dead = true; this.smashed++; this.score += 100; sfx('pickup');
    for (let i = 0; i < 10; i++) this.parts.push({ type: 'bit', x: e.x, y: e.y, z: 10, vx: (Math.random() - 0.5) * 120, vz: 60 + Math.random() * 90, g: 400, t: 0, life: 0.7, col: pick([KHC.mustard, '#ffffff', KHC.magenta]) });
    const n = e.foe === 'till' ? 8 : 1 + (Math.random() < 0.5 ? 1 : 0);
    for (let i = 0; i < n; i++) this.items.push({ type: pick(LOOT_KINDS), x: e.x, y: clamp(e.y + (Math.random() - 0.5) * 10, YMIN, YMAX), z: 8, vz: 100 + Math.random() * 60, vx: (Math.random() - 0.5) * 70 });
    if (Math.random() < 0.3 || this.player.hp < 40) this.items.push({ type: 'vetkoek', x: e.x, y: e.y, z: 8, vz: 120, vx: (this.player.x - e.x) * 0.5 });
    if (!this.seen.loot) { this.seen.loot = 1; this.setHint('GRAB THE LOOT! IT FILLS YOUR LEKKER METER', 5); }
    if (e.foe === 'till') {
      this.flash = 0.4; this.shake = 8; sfx('power');
      for (const h of this.hostiles()) { h.hp = 0; this.knockdown(h, sign(h.x - e.x) * 100); }
      this.outroT = 1.8;
      this.floats.push({ text: 'PRICES CRASHED!', x: 0, y: 50, z: 0, t: 2, col: KHC.mustard, screen: true });
    }
  }

  addLekker(n) {
    if (this.kak) return;
    const before = this.lekker; this.lekker = Math.min(100, this.lekker + n);
    if (before < 100 && this.lekker >= 100) { sfx('go'); this.lekkerBanner = 1.6; this.setHint(`LEKKER METER FULL! PRESS ${K.power()} TO POWER UP`, 6); }
  }

  // ------------------------------------------------------------ LEKKER MODE
  powerUp() {
    const p = this.player;
    p.state = 'power'; p.st = 0; p.vx = 0; p.vy = 0; p.inv = 1.2;
    this.kak = { t: 0, bomb: true, end: KAK_TIME }; this.lekkerBanner = 0;
    this.flash = 0.35; this.shake = 6; sfx('power');
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; this.parts.push({ type: 'spark2', x: p.x, y: p.y, z: 24, vx: Math.cos(a) * 110, vz: Math.sin(a) * 90, t: 0, life: 0.6 }); }
    this.setHint(`LEKKER! PRESS ${K.power()} AGAIN TO THROW THE BONUS BOMB (ONLY ONE!)`, 5);
  }

  updateKak(dt) {
    const k = this.kak; if (!k) return;
    if (this.player.state !== 'power') k.t += dt;
    this.lekker = Math.max(0, 100 * (1 - k.t / KAK_TIME));
    if (Math.random() < dt * 30) { const p = this.player; this.parts.push({ type: 'ember', x: p.x + (Math.random() - 0.5) * 18, y: p.y, z: p.z + Math.random() * 40, vx: 0, vz: 30 + Math.random() * 30, t: 0, life: 0.5 }); }
    if (k.t >= k.end) { this.kak = null; this.lekker = 0; this.floats.push({ text: 'BACK TO NORMAL OOM', x: this.player.x, y: this.player.y, z: 54, t: 1.2, col: KHC.cream }); }
  }

  throwBomb() {
    const p = this.player;
    this.shots.push({ x: p.x + p.dir * 16, y: p.y, z: 26, vx: p.dir * 200, t: 0, hit: new Set() });
    this.kak.end = Math.min(this.kak.end, this.kak.t + 2.5); // the mode burns out soon after the bomb
    this.flash = 0.15; sfx('power');
    this.floats.push({ text: 'BONUS BOMB!', x: 0, y: 40, z: 0, t: 1.4, col: KHC.mustard, screen: true, big: true });
  }

  updateShots(dt) {
    for (const s of this.shots) {
      s.t += dt; s.x += s.vx * dt;
      for (const e of this.hostiles()) {
        if (s.hit.has(e) || Math.abs(e.x - s.x) > 16 || Math.abs(e.y - s.y) > 16 || e.state === 'down') continue;
        s.hit.add(e);
        this.hit(this.player, e, { dmg: 45, kb: 140, knock: true, sound: 'bighit' }, e.foe === 'till' ? 60 : 45);
      }
      if (Math.random() < 0.8) this.parts.push({ type: 'ember', x: s.x - sign(s.vx) * 6, y: s.y, z: s.z + (Math.random() - 0.5) * 8, vx: 0, vz: 10, t: 0, life: 0.35 });
      if (s.t > 1.3 || s.x < this.cam - 20 || s.x > this.cam + W + 20) {
        s.gone = true; this.shake = 6; this.flash = 0.2; sfx('bighit');
        for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; this.parts.push({ type: 'spark2', x: s.x, y: s.y, z: s.z, vx: Math.cos(a) * 140, vz: Math.sin(a) * 120, t: 0, life: 0.5 }); }
      }
    }
    this.shots = this.shots.filter(s => !s.gone);
  }

  // ------------------------------------------------------------ December prices
  updateFoe(e, dt) {
    e.st += dt; e.flash -= dt; e.inv -= dt; e.barkT -= dt;
    const p = this.player, boss = e.foe === 'till';
    switch (e.state) {
      case 'idle': case 'walk': {
        e.cd -= dt;
        if (Math.abs(e.x - p.x) > 30) e.side = sign(e.x - p.x) || 1;
        const gap = e.engaged ? ({ trolley: 70, slip: 26, till: 34 }[e.foe] || 18) : 58;
        let rawTx = p.x + e.side * gap;
        if (boss) { // the Till alternates: brawl up close, then back off to the far side and scan
          e.modeT = (e.modeT || 0) - dt;
          if (e.modeT <= 0) { e.far = !e.far; e.modeT = e.far ? 4.5 : 5; }
          if (e.far && this.lock) rawTx = p.x < this.lock.x + W / 2 ? this.lock.x + W - 26 : this.lock.x + 26;
        }
        const tx = this.lock ? clamp(rawTx, this.lock.x + 12, this.lock.x + W - 12) : rawTx;
        const ty = e.engaged ? p.y : clamp(p.y + (e.side > 0 ? -14 : 14), YMIN, YMAX);
        const dx = tx - e.x, dy = ty - e.y;
        e.dir = sign(p.x - e.x) || e.dir;
        const pDown = ['fall', 'down', 'getup'].includes(p.state);
        const canAtk = e.engaged && !pDown && e.cd <= 0 && this.scene === 'play' && this.mercy <= 0 && (!this.enemyAttacking || boss);
        if (canAtk && boss && e.far && Math.abs(e.x - p.x) > 50) {
          this.startAtk(e, 'laser'); e.cd = 1.6 + Math.random();
        } else if (canAtk && Math.abs(dx) < (e.foe === 'trolley' ? 30 : 5) && Math.abs(dy) < 4) {
          this.startAtk(e, e.atkName); if (!boss) this.enemyAttacking = true; e.cd = (boss ? 1.1 : 1.4) + Math.random() * 1.2;
        } else {
          e.vx = Math.abs(dx) > 2 ? sign(dx) * e.speed : 0;
          e.vy = Math.abs(dy) > 2 ? sign(dy) * e.speed * 0.7 : 0;
          e.state = (e.vx || e.vy) ? 'walk' : 'idle';
        }
        break;
      }
      case 'attack': {
        const a = e.atk, live = e.st >= a.from && e.st <= a.to;
        if (a.dash) e.vx = live ? e.dir * a.dash : 0;
        if (a.beam && e.st < a.from) e.laserY += clamp(p.y - e.laserY, -24 * dt, 24 * dt); // the scanner tracks Oom while it charges
        this.attackHits(e, a, live);
        if (e.st >= a.dur) { e.state = 'idle'; e.st = 0; e.vx = 0; }
        break;
      }
      default: this.updateHurtStates(e, dt);
    }
    e.x += e.vx * dt; e.y = clamp(e.y + e.vy * dt, YMIN, YMAX);
    if (this.lock) e.x = clamp(e.x, this.lock.x - 40, this.lock.x + W + 40);
    if (boss && this.lock) e.x = clamp(e.x, this.lock.x + 20, this.lock.x + W - 20);
    if (['fall', 'down', 'getup'].includes(e.state)) e.x = clamp(e.x, this.cam + 12, this.cam + W - 12);
    e.x = clamp(e.x, 12, STAGE_LEN - 12);
  }

  // ------------------------------------------------------------ loot, fx
  updateItems(dt) {
    const p = this.player;
    for (const it of this.items) {
      if (it.z > 0 || it.vz > 0) { it.z += it.vz * dt; it.vz -= GRAV * dt; it.x += it.vx * dt; if (it.z <= 0) { it.z = 0; it.vz = 0; it.vx = 0; } }
      if (it.type !== 'noodle' && it.z > 0) it.x = clamp(it.x, this.cam + 8, this.cam + W - 8); // land on screen, then stay put
      if (it.type === 'vetkoek') {
        it.age = (it.age || 0) + dt;
        if (it.age > 5) { it.gone = true; for (let i = 0; i < 5; i++) this.parts.push({ type: 'dust', x: it.x, y: it.y, z: 3, vx: (i - 2) * 15, vz: 15, t: 0, life: 0.35 }); continue; }
      }
      if (it.type === 'noodle' && !this.seen.noodle && Math.abs(it.x - this.cam - 120) < 100) { this.seen.noodle = 1; this.setHint(`${K.punch()} ON THE POOL NOODLE TO PICK IT UP`, 4); }
      const close = it.z <= 4 && Math.abs(it.x - p.x) < 13 && Math.abs(it.y - p.y) < 9;
      if (!close || it.type === 'noodle') continue;
      if (it.type === 'vetkoek') {
        if (p.hp < p.maxhp) { p.hp = Math.min(p.maxhp, p.hp + 30); this.floats.push({ text: 'VETKOEK! +30', x: p.x, y: p.y, z: 50, t: 1.2, col: KHC.mustard }); }
        else if (this.bag < 3) { this.bag++; this.floats.push({ text: `VETKOEK SAVED ${this.bag}/3`, x: p.x, y: p.y, z: 50, t: 1.2, col: KHC.mustard }); if (!this.seen.bag) { this.seen.bag = 1; this.setHint('SAVED FOR LATER. OOM EATS IT WHEN HE GETS HURT', 5); } }
        else continue; // pockets full: leave it
        sfx('eat');
      } else {
        sfx('eat'); this.score += 50; this.addLekker(it.type === 'coin' ? 8 : 12);
        this.floats.push({ text: { icecream: 'ICE CREAM!', tongs: 'BRAAI TONGS!', ball: 'BEACH BALL!', coin: 'CHANGE!' }[it.type], x: p.x, y: p.y, z: 50, t: 0.9, col: KHC.cream });
      }
      it.gone = true;
    }
    this.items = this.items.filter(i => !i.gone);
  }

  spark(x, y, z, big) { this.parts.push({ type: 'spark', x, y: y + 1, z, t: 0, life: big ? 0.2 : 0.14, big }); }
  dust(x, y) { for (let i = 0; i < 4; i++) this.parts.push({ type: 'dust', x: x + (i - 1.5) * 5, y, z: 1, vx: (i - 1.5) * 20, vz: 10, t: 0, life: 0.35 }); }

  startDag2() {
    this.reset(); this.chapter = 2; this.tower.start();
    this.say(INTRO_2, () => { this.scene = 'card'; this.cardT = 0; });
  }

  startDag3() {
    this.reset(); this.chapter = 3; this.drive.start();
    this.say(INTRO_3, () => { this.scene = 'card'; this.cardT = 0; });
  }

  finishDag3() {
    this.scene = 'clear'; this.clearT = 0; sfx('clear');
    this.best3 = Math.max(this.best3 || 0, this.drive.score); localStorage.setItem('oom.best3', this.best3);
  }

  finishDag2() {
    this.unlocked3 = true; localStorage.setItem('oom.dag3', '1');
    this.scene = 'clear'; this.clearT = 0; sfx('clear');
    this.best2 = Math.max(this.best2 || 0, this.tower.score); localStorage.setItem('oom.best2', this.best2);
  }

  finish() {
    this.unlocked = true; localStorage.setItem('oom.dag2', '1');
    this.scene = 'clear'; this.clearT = 0; sfx('clear'); this.player.state = 'cheer';
    this.best = Math.max(this.best, this.score); localStorage.setItem('oom.best', this.best);
  }

  // ============================================================ DRAW
  draw() {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    if (this.scene === 'title') return this.drawTitle();
    if (this.scene === 'select') return this.drawSelect();
    if (this.scene === 'card') return this.drawCard();
    if (this.chapter === 3) { this.drive.drawWorld(); this.drive.drawHUD(); }
    else if (this.chapter === 2) { this.tower.drawWorld(); this.tower.drawHUD(); }
    else {
      const sx = this.shake ? Math.round((Math.random() - 0.5) * this.shake) : 0, sy = this.shake ? Math.round((Math.random() - 0.5) * this.shake) : 0;
      ctx.save(); ctx.translate(sx, sy);
      this.drawWorld();
      ctx.restore();
      if (this.flash > 0) { ctx.fillStyle = `rgba(255,248,208,${Math.min(0.8, this.flash * 2.5)})`; ctx.fillRect(0, 0, W, H); }
      this.drawHUD();
    }
    if (this.scene === 'story') this.drawStory();
    if (this.scene === 'pause') { this.drawOverlay('PAUSED', TOUCH() ? 'TAP TO CARRY ON' : `${K.start()} OR CLICK TO CARRY ON`); drawTextCentered(this.ctx, TOUCH() ? '' : 'M TO MUTE', 120, 94, '#ffffff88'); }
    if (this.scene === 'gameover') this.drawOverlay('OOM NEEDS A LIE-DOWN...', `${K.punch()} TO GET UP AND CONTINUE`);
    if (this.scene === 'clear') this.drawClear();
  }

  drawWorld() {
    const ctx = this.ctx, a = this.art, cam = Math.round(this.cam);
    ctx.drawImage(this.sky, 0, 0);
    ctx.drawImage(a.mountains, -Math.round(cam * 0.2), 0);
    ctx.drawImage(a.street, -cam, 0);
    for (const it of this.items) this.shadow(it.x, it.y, 8, it.z);
    for (const e of this.ents) this.shadow(e.x, e.y, e.foe === 'till' ? 34 : e.foe === 'trolley' ? 26 : e.kind === 'oom' ? 18 : 13, e.z);
    for (const e of this.ents) if (e.atkKey === 'laser' && e.state === 'attack') this.drawLaser(e);
    const list = [];
    for (const it of this.items) list.push({ y: it.y, d: () => this.drawItem(it) });
    for (const e of this.ents) list.push({ y: e.y + (e.state === 'down' ? -0.5 : 0), d: () => this.drawEnt(e) });
    for (const s of this.shots) list.push({ y: s.y, d: () => this.drawBomb(s) });
    list.sort((p, q) => p.y - q.y);
    for (const l of list) l.d();
    for (const p of this.parts) this.drawPart(p);
    for (const e of this.ents) if (e.bark && e.barkT > 0) this.bubble(e.bark, e.x - cam, e.y - e.z - (e.foe === 'till' ? 64 : e.foe === 'meter' || e.foe === 'slip' ? 52 : 42));
    for (const f of this.floats) {
      const x = f.screen ? 120 : f.x - cam, y = (f.screen ? f.y : f.y - f.z) - (1.2 - f.t) * 14;
      drawTextCentered(ctx, f.text, x, y, f.col, f.big ? 3 : f.screen ? 2 : 1, INK);
    }
    if (this.player.state === 'power') {
      const s = Math.min(1, this.player.st * 3);
      drawTextCentered(ctx, 'LEKKER!', 120, 40, Math.floor(this.t * 10) % 2 ? KHC.mustard : KHC.magenta, Math.max(1, Math.round(5 * s)), INK);
    }
    if (this.lekkerBanner > 0) { // the bar just filled: K@K LEKKER, briefly
      const s = Math.min(1, (1.6 - this.lekkerBanner) * 5);
      drawTextCentered(ctx, 'K@K LEKKER!', 120, 34, Math.floor(this.t * 10) % 2 ? KHC.mustard : KHC.magenta, Math.max(1, Math.round(3 * s)), INK);
    }
    if (this.go > 0 && Math.floor(this.go * 4) % 2 === 0) { drawText(ctx, 'GO', 200, 60, KHC.mustard, 2, INK); drawText(ctx, '>', 220, 60, KHC.magenta, 2, INK); }
  }

  drawLaser(e) {
    const ctx = this.ctx, a = e.atk, x0 = Math.round(e.x - this.cam + e.dir * 26), y = Math.round(e.laserY - 26);
    const len = W + 40, x = e.dir > 0 ? x0 : x0 - len;
    if (e.st < a.from) { if (Math.floor(this.t * 20) % 2) { ctx.fillStyle = 'rgba(255,60,60,0.8)'; ctx.fillRect(x, y, len, 1); } }
    else if (e.st <= a.to) {
      ctx.fillStyle = 'rgba(255,60,60,0.9)'; ctx.fillRect(x, y - 2, len, 5);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, len, 1);
      ctx.fillStyle = '#ffd0d0'; for (let i = 0; i < len; i += 6) ctx.fillRect(x + i, y - 3, 2, 1); // barcode stripes
    }
  }

  shadow(x, y, w, z) {
    const ctx = this.ctx, s = Math.max(0.5, 1 - z / 80), rw = Math.round(w * s / 2), cx = Math.round(x - this.cam);
    ctx.fillStyle = 'rgba(26,20,32,0.35)';
    ctx.fillRect(cx - rw, Math.round(y) - 1, rw * 2, 3);
    ctx.fillRect(cx - rw + 2, Math.round(y) - 2, rw * 2 - 4, 5);
  }

  silhouette(img, col) {
    const t = this.tmp, tc = t.getContext('2d');
    tc.clearRect(0, 0, 72, 72); tc.globalCompositeOperation = 'source-over'; tc.drawImage(img, 0, 0);
    tc.globalCompositeOperation = 'source-in'; tc.fillStyle = col; tc.fillRect(0, 0, 72, 72);
    tc.globalCompositeOperation = 'source-over';
    return t;
  }

  blit(fr, x, y, z, dir, flash, glow) {
    const ctx = this.ctx, img = dir < 0 ? fr.f : fr.c, ax = dir < 0 ? fr.w - fr.ax : fr.ax;
    const dx = Math.round(x - this.cam - ax), dy = Math.round(y - z - fr.ay);
    if (glow) {
      const s = this.silhouette(img, glow);
      for (const [ox, oy] of [[-2, 0], [2, 0], [0, -2], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) ctx.drawImage(s, 0, 0, fr.w, fr.h, dx + ox, dy + oy, fr.w, fr.h);
    }
    if (flash) ctx.drawImage(this.silhouette(img, '#ffffff'), 0, 0, fr.w, fr.h, dx, dy, fr.w, fr.h);
    else ctx.drawImage(img, dx, dy);
    return { dx, dy };
  }

  oomFrame(p) {
    const o = this.kak || p.state === 'power' ? this.art.oomK : this.art.oom;
    switch (p.state) {
      case 'walk': return o.walk[Math.floor(this.t * (this.kak ? 11 : 8)) % 4];
      case 'attack': return (p.atk.pre && p.st < p.atk.from) ? o[p.atk.pre] : o[p.atk.frame];
      case 'jump': return p.airAtk ? o.jkick : o.jump;
      case 'land': return o.idle2;
      case 'hurt': case 'fall': return o.hurt;
      case 'down': return o.down;
      case 'getup': return o.reach;
      case 'power': return p.st < 0.25 ? o.reach : o.power;
      case 'cheer': return Math.floor(this.t * 4) % 2 ? o.cheer : o.idle;
      default: return Math.floor(this.t * 2) % 2 ? o.idle2 : o.idle;
    }
  }

  foeFrame(e) {
    const set = this.art.foes[e.foe];
    switch (e.state) {
      case 'walk': return Math.floor(this.t * 6) % 2 ? set.walk0 : set.walk1;
      case 'attack':
        if (e.atkKey === 'laser') return e.st < e.atk.from ? set.laserup : set.laser;
        return e.st < e.atk.from ? set.windup : set.attack;
      case 'hurt': case 'fall': case 'getup': return set.hurt;
      case 'down': return set.down;
      default: return set.idle;
    }
  }

  drawEnt(e) {
    if (e.inv > 0 && e.kind === 'oom' && !this.kak && e.state !== 'power' && Math.floor(this.t * 16) % 2) return;
    const fr = e.kind === 'oom' ? this.oomFrame(e) : this.foeFrame(e);
    let glow = null;
    if (e.kind === 'oom' && (this.kak || e.state === 'power')) glow = Math.floor(this.t * 12) % 2 ? KHC.mustard : KHC.magenta;
    const { dx, dy } = this.blit(fr, e.x, e.y, e.z, e.dir, e.flash > 0, glow);
    if (fr.label && e.flash <= 0) { // prices drawn live on the tag and on the Till's screen
      const lx = e.dir < 0 ? fr.w - fr.label.x : fr.label.x;
      const txt = e.foe === 'till' ? 'R' + (e.hp > 0 ? String(100 + Math.floor((this.t * 37) % 900)) : '5') : this.priceOf(e);
      drawTextCentered(this.ctx, txt, dx + lx, dy + fr.label.y - 2, e.foe === 'till' ? '#ff5a5a' : INK);
    }
    if (e.kind === 'oom' && e.weapon && fr.hand) this.drawNoodle(e, fr);
  }

  drawNoodle(p, fr) {
    const ctx = this.ctx, n = this.art.noodle, o = this.kak ? this.art.oomK : this.art.oom;
    const hx = p.x - this.cam + p.dir * (fr.hand.x - fr.ax), hy = p.y - p.z - (fr.ay - fr.hand.y);
    let ang = fr === o.jab || fr === o.jab2 ? 0 : fr === o.hook ? -1.3 : fr === o.windup ? -2.4 : 1.1;
    if (p.dir < 0) ang = Math.PI - ang;
    ctx.save(); ctx.translate(Math.round(hx), Math.round(hy)); ctx.rotate(ang); ctx.drawImage(n, -1, -2); ctx.restore();
  }

  drawItem(it) {
    if (it.type === 'vetkoek' && it.age > 3.5 && Math.floor(this.t * 10) % 2) return;
    const img = it.type === 'noodle' ? this.art.noodle : this.art.loot[it.type];
    const bob = it.z <= 0 ? Math.round(Math.sin(this.t * 4 + it.x) * 1) : 0;
    this.ctx.drawImage(img, Math.round(it.x - this.cam - img.width / 2), Math.round(it.y - it.z - img.height - 1 + bob));
  }

  drawBomb(s) { // DIE BONUS BOMB: a glowing 13th cheque
    const ctx = this.ctx, x = Math.round(s.x - this.cam), y = Math.round(s.y - s.z), r = 7 + Math.round(Math.sin(this.t * 30));
    ctx.fillStyle = KHC.magenta; ctx.beginPath(); ctx.arc(x, y, r + 2, 0, 7); ctx.fill();
    ctx.fillStyle = KHC.mustard; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, r - 3, 0, 7); ctx.fill();
    drawTextCentered(ctx, '13', x + 1, y - 2, KHC.magentaDark);
  }

  drawPart(p) {
    const ctx = this.ctx, x = Math.round(p.x - this.cam), y = Math.round(p.y - p.z), k = p.t / p.life;
    if (p.type === 'spark') {
      const r = Math.round((p.big ? 9 : 6) * (1 - k * 0.5));
      ctx.fillStyle = k < 0.5 ? '#ffffff' : KHC.mustard;
      ctx.fillRect(x - r, y, r * 2 + 1, 1); ctx.fillRect(x, y - r, 1, r * 2 + 1);
      const d = Math.round(r * 0.6); for (let i = -d; i <= d; i++) { ctx.fillRect(x + i, y + i, 1, 1); ctx.fillRect(x + i, y - i, 1, 1); }
      ctx.fillRect(x - 1, y - 1, 3, 3);
    } else if (p.type === 'spark2') { ctx.fillStyle = k < 0.5 ? KHC.mustard : KHC.magenta; ctx.fillRect(x - 1, y - 1, 3, 3); }
    else if (p.type === 'ember') { ctx.fillStyle = k < 0.4 ? '#ffffff' : k < 0.7 ? KHC.mustard : KHC.magenta; ctx.fillRect(x, y, 2, 2); }
    else if (p.type === 'bit') { ctx.fillStyle = p.col; ctx.fillRect(x - 1, y - 1, 2, 2); }
    else if (p.type === 'dust') { ctx.fillStyle = `rgba(220,210,190,${1 - k})`; ctx.fillRect(x - 1, y - 1, 3, 3); }
  }

  bubble(text, x, y) {
    const ctx = this.ctx, w = textWidth(text) + 6;
    const bx = Math.round(clamp(x - w / 2, 2, W - w - 2)), by = Math.round(Math.max(16, y));
    ctx.fillStyle = KHC.cream; ctx.fillRect(bx, by, w, 9); ctx.fillStyle = INK;
    ctx.fillRect(bx, by - 1, w, 1); ctx.fillRect(bx, by + 9, w, 1); ctx.fillRect(bx - 1, by, 1, 9); ctx.fillRect(bx + w, by, 1, 9);
    ctx.fillStyle = KHC.cream; ctx.fillRect(Math.round(clamp(x, bx + 2, bx + w - 3)) - 1, by + 9, 3, 2);
    drawText(ctx, text, bx + 3, by + 2, INK);
  }

  drawHUD() {
    const ctx = this.ctx, p = this.player, kak = !!this.kak;
    ctx.fillStyle = 'rgba(26,20,32,0.78)'; ctx.fillRect(0, 0, W, 13);
    drawText(ctx, 'OOM', 4, 4, KHC.mustard);
    this.bar(18, 4, 56, p.hp / p.maxhp, p.hp < 30 ? '#e04040' : KHC.sage);
    const full = this.lekker >= 100 && !kak, blink = Math.floor(this.t * 8) % 2;
    drawText(ctx, 'LEKKER', 80, 4, (full || kak) && blink ? KHC.mustard : KHC.magenta);
    const bx = 106;
    this.bar(bx, 4, 158 - bx, this.lekker / 100, full || kak ? (blink ? KHC.mustard : KHC.magenta) : KHC.magenta);
    if (kak && this.kak.bomb) drawText(ctx, '13', 163, 4, KHC.mustard);
    for (let i = 0; i < this.bag; i++) ctx.drawImage(this.art.loot.vetkoek, 176 + i * 10, 3);
    const sc = String(this.score).padStart(6, '0');
    drawText(ctx, sc, W - 4 - textWidth(sc), 4, KHC.cream);
    if (this.boss && !this.boss.dead && this.lock && this.lock.boss) {
      ctx.fillStyle = 'rgba(26,20,32,0.78)'; ctx.fillRect(0, H - 11, W, 11);
      drawText(ctx, 'THE TILL', 4, H - 8, KHC.mustard);
      this.bar(40, H - 8, 194, Math.max(0, this.boss.hp) / this.boss.maxhp, '#e04040');
    }
    if (this.hint && this.scene === 'play' && p.state !== 'power') {
      const lines = wrap(this.hint.text, 54);
      ctx.fillStyle = 'rgba(48,54,66,0.92)'; ctx.fillRect(4, 16, W - 8, lines.length * 7 + 5);
      ctx.fillStyle = KHC.magenta; ctx.fillRect(4, 16, 2, lines.length * 7 + 5);
      lines.forEach((l, i) => drawText(ctx, l, 10, 19 + i * 7, KHC.cream));
    }
  }

  bar(x, y, w, f, col) {
    const ctx = this.ctx;
    ctx.fillStyle = INK; ctx.fillRect(x - 1, y - 1, w + 2, 7);
    ctx.fillStyle = KHC.navy; ctx.fillRect(x, y, w, 5);
    ctx.fillStyle = col; ctx.fillRect(x, y, Math.round(w * clamp(f, 0, 1)), 5);
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x, y, Math.round(w * clamp(f, 0, 1)), 1);
  }

  drawStory() {
    const ctx = this.ctx, line = this.script[this.line]; if (!line) return;
    const by = H - 46;
    ctx.fillStyle = 'rgba(26,20,32,0.94)'; ctx.fillRect(0, by, W, 46);
    ctx.fillStyle = KHC.magenta; ctx.fillRect(0, by, W, 2);
    let tx = 8;
    if (line.who) {
      ctx.fillStyle = INK; ctx.fillRect(5, by + 7, 34, 34);
      ctx.drawImage(this.art.portraits[line.who], 6, by + 8); tx = 46;
      drawText(ctx, NAMES[line.who], tx, by + 7, KHC.mustard);
    }
    let left = Math.floor(this.typed);
    wrap(line.text, line.who ? 46 : 56).forEach((l, i) => {
      const part = l.slice(0, Math.max(0, left)); left -= l.length + 1;
      drawText(ctx, part, tx, by + (line.who ? 16 : 12) + i * 8, KHC.cream);
    });
    if (this.typed >= line.text.length && Math.floor(this.t * 3) % 2) drawText(ctx, '>', W - 10, H - 9, KHC.magenta);
  }

  drawOverlay(a, b) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(26,20,32,0.72)'; ctx.fillRect(0, 0, W, H);
    drawTextCentered(ctx, a, 120, 66, KHC.mustard, 1, INK);
    if (Math.floor(this.t * 2) % 2) drawTextCentered(ctx, b, 120, 80, KHC.cream);
  }

  drawTitle() {
    const ctx = this.ctx, a = this.art, pan = (this.t * 14) % (STAGE_LEN - W);
    ctx.drawImage(this.sky, 0, 0);
    ctx.drawImage(a.mountains, -Math.round(pan * 0.2), 0);
    ctx.drawImage(a.street, -Math.round(pan), 0);
    ctx.fillStyle = 'rgba(26,20,32,0.55)'; ctx.fillRect(0, 0, W, H);
    const bob = Math.round(Math.sin(this.t * 3) * 2);
    drawTextCentered(ctx, 'OOM', 122, 22 + bob + 3, KHC.magentaDark, 9);
    drawTextCentered(ctx, 'OOM', 120, 22 + bob, KHC.mustard, 9);
    drawTextCentered(ctx, 'DECEMBER HAS GONE MAD.', 120, 74, KHC.cream, 1, INK);
    // Oom, powering up every few seconds, between two December prices
    const kak = Math.floor(this.t / 3) % 2 === 1;
    const o = kak ? a.oomK : a.oom, fr = o[Math.floor(this.t * 2) % 2 ? 'idle' : 'idle2'];
    const ox = 120 - fr.ax, oy = 156 - fr.ay;
    if (kak) { const s = this.silhouette(fr.c, Math.floor(this.t * 12) % 2 ? KHC.mustard : KHC.magenta); for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 1]]) ctx.drawImage(s, 0, 0, fr.w, fr.h, ox + dx, oy + dy, fr.w, fr.h); }
    ctx.drawImage(fr.c, ox, oy);
    const t1 = a.foes.tag.idle, t2 = a.foes.trolley.idle;
    ctx.drawImage(t1.f, 172 - (t1.w - t1.ax), 154 - t1.ay); ctx.drawImage(t2.c, 66 - t2.ax, 154 - t2.ay);
    drawTextCentered(ctx, 'R180', 172 - (t1.w - t1.ax) + (t1.w - t1.label.x), 154 - t1.ay + t1.label.y - 2, INK);
    const prompt = TOUCH() ? 'TAP TO START' : document.hasFocus() ? `PRESS ${btn('start')}` : 'CLICK TO PLAY';
    if (Math.floor(this.t * 2) % 2) drawTextCentered(ctx, prompt, 120, 88, KHC.mustard, 2, INK);
    drawText(ctx, 'A KHC DROP', 4, H - 8, KHC.magenta);
    if (this.best) { const b = 'BEST ' + this.best; drawText(ctx, b, W - 4 - textWidth(b), H - 8, KHC.cream); }
    drawText(ctx, 'V1.3', 4, 4, '#ffffff66');
  }

  drawSelect() {
    const ctx = this.ctx, a = this.art, pan = (this.t * 10) % (STAGE_LEN - W);
    ctx.drawImage(this.sky, 0, 0); ctx.drawImage(a.street, -Math.round(pan), 0);
    ctx.fillStyle = 'rgba(26,20,32,0.78)'; ctx.fillRect(0, 0, W, H);
    drawTextCentered(ctx, 'KIES JOU DAG', 120, 10, KHC.mustard, 2, KHC.magentaDark);
    const cards = [
      { dag: 'DAG 1', title: 'PADDA BEEN!', open: true, best: this.best, icon: a.foes.tag.idle, lock: '' },
      { dag: 'DAG 2', title: 'DIEPE WATERS!', open: this.unlocked, best: this.best2, icon: a.sea.oom.glide, lock: 'CLEAR DAG 1' },
      { dag: 'DAG 3', title: 'DIE N2!', open: this.unlocked3, best: this.best3, icon: a.road.bakkie, lock: 'CLEAR DAG 2' },
    ];
    cards.forEach((c, i) => {
      const on = this.menu === i, shake = on && this.lockShake > 0 ? Math.round(Math.sin(this.t * 60) * 2) : 0;
      const x = 6 + i * 78 + shake, y = 32 - (on ? 2 : 0), w = 72, h = 94;
      ctx.fillStyle = on ? KHC.magenta : '#ffffff33'; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
      ctx.fillStyle = KHC.navy; ctx.fillRect(x, y, w, h);
      drawTextCentered(ctx, c.dag, x + w / 2, y + 5, KHC.mustard, 2);
      drawTextCentered(ctx, c.title, x + w / 2, y + 20, KHC.cream);
      const ic = c.icon; ctx.drawImage(ic.c, Math.round(x + w / 2 - ic.w / 2), Math.round(y + 58 - ic.h / 2));
      if (c.open) drawTextCentered(ctx, c.best ? 'BEST ' + c.best : 'NEW!', x + w / 2, y + h - 10, c.best ? KHC.sage : KHC.mustard);
      else {
        ctx.fillStyle = 'rgba(26,20,32,0.8)'; ctx.fillRect(x, y + 30, w, h - 30);
        const lx = x + w / 2; // a chunky padlock
        ctx.fillStyle = KHC.mustard; ctx.fillRect(lx - 7, y + 44, 3, 8); ctx.fillRect(lx + 4, y + 44, 3, 8); ctx.fillRect(lx - 7, y + 42, 14, 3);
        ctx.fillRect(lx - 10, y + 51, 20, 15); ctx.fillStyle = INK; ctx.fillRect(lx - 1, y + 55, 2, 6);
        drawTextCentered(ctx, c.lock, lx, y + 72, KHC.cream); drawTextCentered(ctx, 'TO UNLOCK', lx, y + 80, KHC.cream);
      }
    });
    const foot = TOUCH() ? 'TAP A DAG TO PLAY' : `${btn('a')} PLAY   ${btn('b')} BACK   ARROWS PICK`;
    drawTextCentered(ctx, foot, 120, 140, KHC.cream, 1, INK);
  }

  drawCard() {
    const ctx = this.ctx;
    ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);
    const k = Math.min(1, this.cardT * 2);
    ctx.fillStyle = KHC.magenta; ctx.fillRect(0, 70, Math.round(W * k), 3);
    const c = CARDS[this.chapter];
    drawTextCentered(ctx, c.dag, 120, 44, KHC.mustard, 3);
    if (this.cardT > 0.4) drawTextCentered(ctx, c.title, 120, 82, KHC.magenta, 4, KHC.magentaDark);
    if (this.cardT > 1) drawTextCentered(ctx, c.sub, 120, 112, KHC.cream);
  }

  drawClear() {
    if (this.chapter === 3) return this.drawClear3();
    if (this.chapter === 2) return this.drawClear2();
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(26,20,32,0.86)'; ctx.fillRect(0, 0, W, H);
    drawTextCentered(ctx, 'DAG 1 CLEAR!', 120, 18, KHC.mustard, 3, KHC.magentaDark);
    const m = Math.floor(this.playTime / 60), s = String(Math.floor(this.playTime % 60)).padStart(2, '0');
    const rows = [['PRICES SMASHED', `${this.smashed}`], ['SCORE', `${this.score}`], ['TIME', `${m}:${s}`], ['CONTINUES', `${this.continues}`], ['BEST', `${this.best}`]];
    rows.forEach(([k, v], i) => { drawText(ctx, k, 56, 50 + i * 10, KHC.cream); drawText(ctx, v, 184 - textWidth(v), 50 + i * 10, KHC.mustard); });
    drawTextCentered(ctx, 'NEXT: DAG TWEE - DIEPE WATERS!', 120, 112, KHC.magenta);
    drawTextCentered(ctx, 'UNLOCKED!', 120, 120, KHC.cream);
    if (this.clearT > 2 && Math.floor(this.t * 2) % 2) drawTextCentered(ctx, TOUCH() ? 'TAP TO PLAY DAG 2' : `${K.start()} OR CLICK TO PLAY DAG 2`, 120, 140, KHC.mustard);
  }

  drawClear2() {
    const ctx = this.ctx, tw = this.tower;
    ctx.fillStyle = 'rgba(26,20,32,0.86)'; ctx.fillRect(0, 0, W, H);
    drawTextCentered(ctx, 'DAG TWEE CLEAR!', 120, 18, KHC.mustard, 3, KHC.magentaDark);
    const m = Math.floor(tw.time / 60), s = String(Math.floor(tw.time % 60)).padStart(2, '0');
    const rows = [['COINS & SHELLS', `${tw.coins}`], ['SCORE', `${tw.score}`], ['TIME', `${m}:${s}`], ['WIPEOUTS', `${tw.deaths}`], ['BEST', `${this.best2 || tw.score}`]];
    rows.forEach(([k, v], i) => { drawText(ctx, k, 56, 50 + i * 10, KHC.cream); drawText(ctx, v, 184 - textWidth(v), 50 + i * 10, KHC.mustard); });
    drawTextCentered(ctx, 'NEXT: DAG DRIE - DIE N2!', 120, 112, KHC.magenta);
    drawTextCentered(ctx, 'UNLOCKED!', 120, 120, KHC.cream);
    if (this.clearT > 2 && Math.floor(this.t * 2) % 2) drawTextCentered(ctx, TOUCH() ? 'TAP TO PLAY DAG 3' : `${K.start()} OR CLICK TO PLAY DAG 3`, 120, 140, KHC.mustard);
  }

  drawClear3() {
    const ctx = this.ctx, d = this.drive;
    ctx.fillStyle = 'rgba(26,20,32,0.86)'; ctx.fillRect(0, 0, W, H);
    drawTextCentered(ctx, 'DAG DRIE CLEAR!', 120, 16, KHC.mustard, 3, KHC.magentaDark);
    const m = Math.floor(d.time / 60), s = String(Math.floor(d.time % 60)).padStart(2, '0');
    const rows = [['COINS', `${d.coins}`], ['SCORE', `${d.score}`], ['TIME', `${m}:${s}`], ['WIPEOUTS', `${d.deaths}`], ['BEST', `${this.best3 || d.score}`]];
    rows.forEach(([k, v], i) => { drawText(ctx, k, 56, 44 + i * 10, KHC.cream); drawText(ctx, v, 184 - textWidth(v), 44 + i * 10, KHC.mustard); });
    drawTextCentered(ctx, 'DECEMBER IS SAVED. FOR NOW.', 120, 102, KHC.sage);
    drawTextCentered(ctx, 'THANK YOU FOR PLAYING OOM!', 120, 114, KHC.magenta);
    drawTextCentered(ctx, 'A KHC DROP', 120, 123, KHC.cream);
    if (this.clearT > 2 && Math.floor(this.t * 2) % 2) drawTextCentered(ctx, TOUCH() ? 'TAP FOR THE TITLE' : `${K.start()} OR CLICK FOR THE TITLE`, 120, 142, KHC.mustard);
  }
}
