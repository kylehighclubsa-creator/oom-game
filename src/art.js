// Placeholder pixel art, drawn in code at startup. GBA-style: chunky shapes + auto dark outline.
import { drawText, drawTextCentered, textWidth } from './font.js';

export const INK = '#1a1420';
export const KHC = { magenta: '#f01a80', magentaDark: '#ad0b58', navy: '#303642', cream: '#f8fbf4', sage: '#8cbda4', slate: '#5f7680', mustard: '#fef37c' };

function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d', { willReadFrequently: true }); return c; }

function outline(c, col = INK) {
  const ctx = c.getContext('2d'), { width: w, height: h } = c;
  ctx.setTransform(1, 0, 0, 1, 0, 0); // outline in real pixels, whatever offset the sprite was drawn with
  const img = ctx.getImageData(0, 0, w, h), d = img.data;
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
  const mark = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
    if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) mark.push(x, y);
  ctx.fillStyle = col;
  for (let i = 0; i < mark.length; i += 2) ctx.fillRect(mark[i], mark[i + 1], 1, 1);
  return c;
}

function flip(c) {
  const f = cv(c.width, c.height), x = f.getContext('2d');
  x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); return f;
}

function trim(c) {
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++)
    if (d[(y * c.width + x) * 4 + 3]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const t = cv(x1 - x0 + 1, y1 - y0 + 1);
  t.getContext('2d').drawImage(c, -x0, -y0); return t;
}

// Frame = canvas + anchor (feet) + flipped copy.
function frame(c, ax, ay, extra = {}) { return { c, f: flip(c), ax, ay, w: c.width, h: c.height, ...extra }; }

// Lying-down frame: rotate the hurt frame so the head points backwards.
function lying(c) {
  const r = cv(c.height, c.width), x = r.getContext('2d');
  x.translate(0, c.width); x.rotate(-Math.PI / 2); x.drawImage(c, 0, 0);
  const t = trim(r);
  return frame(t, Math.floor(t.width / 2), t.height - 1);
}

function painter(ctx) {
  return {
    r(x, y, w, h, col) { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); },
    oval(cx, cy, rx, ry, col) {
      ctx.fillStyle = col;
      for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++)
        if ((x * x) / (rx * rx + 0.5) + (y * y) / (ry * ry + 0.5) <= 1) ctx.fillRect(cx + x, cy + y, 1, 1);
    },
  };
}

// ---------------------------------------------------------------- OOM
const O = {
  sk: '#ecb48a', skd: '#c4875e', shirt: '#d9c27a', shirtd: '#a98f4e', shorts: '#7c6642', shortsd: '#5a4830',
  sock: '#f4f4ec', stripe: '#2a6ad0', shoe: '#4a2e1a', mou: '#5a3418', hair: '#a2a2a2', eye: INK,
};

function drawOom(ctx, o) {
  const p = painter(ctx), cx = 20, ux = o.lean || 0, uy = o.bob || 0;
  const leg = (lx, lift = 0) => {
    p.r(lx, 33 - lift, 2, 6, O.sk);
    p.r(lx, 39 - lift, 2, 5, O.sock); p.r(lx, 40 - lift, 2, 1, O.stripe);
    p.r(lx - 1, 44 - lift, 5, 2, O.shoe);
  };
  // back arm
  if (o.arm === 'up' || o.arm2 === 'up') { p.r(cx - 7 + ux, 4 + uy, 3, 10, O.skd); p.r(cx - 8 + ux, 1 + uy, 4, 4, O.skd); }
  else { p.r(cx - 7 + ux, 13 + uy, 4, 3, O.shirtd); p.r(cx - 7 + ux, 15 + uy, 3, 8, O.skd); }
  // legs
  const L = o.legs || 'stand';
  if (L === 'kick') {
    leg(cx - 3);
    p.r(cx + 2, 31, 7, 2, O.sk); p.r(cx + 9, 31, 5, 2, O.sock); p.r(cx + 10, 31, 1, 2, O.stripe); p.r(cx + 14, 29, 3, 5, O.shoe);
  } else if (L === 'jkick') { // the Padda Sprong: frog legs splayed, one shooting forward
    leg(cx - 5, 6);
    p.r(cx + 2, 33, 6, 2, O.sk); p.r(cx + 8, 35, 5, 2, O.sock); p.r(cx + 9, 35, 1, 2, O.stripe); p.r(cx + 13, 34, 4, 4, O.shoe);
  } else if (L === 'jump') { leg(cx - 5, 4); leg(cx + 3, 6); }
  else if (L.startsWith('walk')) {
    const k = +L.slice(4), sway = [-2, 0, 2, 0][k];
    leg(cx - 3 + sway, k === 3 ? 2 : 0); leg(cx + 1 - sway, k === 1 ? 2 : 0);
  } else leg(cx - 4), leg(cx + 2);
  // shorts
  p.r(cx - 8, 28, 16, 6, O.shorts); p.r(cx - 8, 33, 16, 1, O.shortsd); p.r(cx - 1, 31, 1, 3, O.shortsd);
  // belly (big khaki shirt)
  p.oval(cx + 1 + ux, 20 + uy, 9, 9, O.shirt);
  p.oval(cx - 2 + ux, 23 + uy, 5, 5, O.shirtd); p.oval(cx + 2 + ux, 19 + uy, 7, 7, O.shirt);
  p.r(cx + 7 + ux, 15 + uy, 1, 1, O.shirtd); p.r(cx + 8 + ux, 19 + uy, 1, 1, O.shirtd); p.r(cx + 8 + ux, 23 + uy, 1, 1, O.shirtd);
  p.r(cx - 1 + ux, 27 + uy, 10, 2, O.shoe); // belt
  // head
  const hx = cx - 3 + ux, hy = 3 + uy;
  p.r(hx + 1, hy, 8, 1, O.sk); p.r(hx, hy + 1, 10, 9, O.sk); p.r(hx + 1, hy + 10, 8, 1, O.sk);
  if (o.k) { // powered up: the grey sides catch fire
    p.r(hx, hy + 2, 3, 6, KHC.mustard); p.r(hx - 1, hy - 3, 2, 7, KHC.magenta); p.r(hx + 1, hy - 5, 2, 7, KHC.mustard);
    p.r(hx + 3, hy - 3, 2, 4, KHC.magenta); p.r(hx + 5, hy - 2, 2, 3, KHC.mustard); p.r(hx - 2, hy, 1, 4, KHC.mustard);
  } else p.r(hx, hy + 2, 3, 6, O.hair);
  p.r(hx + 3, hy + 1, 1, 1, '#fff6e8'); // bald shine
  p.r(hx + 3, hy + 5, 1, 2, O.skd); // ear
  if (o.eye === 'x') { p.r(hx + 6, hy + 3, 1, 1, O.eye); p.r(hx + 8, hy + 3, 1, 1, O.eye); p.r(hx + 7, hy + 4, 1, 1, O.eye); p.r(hx + 6, hy + 5, 1, 1, O.eye); p.r(hx + 8, hy + 5, 1, 1, O.eye); }
  else if (o.eye === 'shut') p.r(hx + 6, hy + 4, 3, 1, O.eye);
  else { p.r(hx + 6, hy + 2, 3, 1, o.k ? INK : O.hair); p.r(hx + 7, hy + 4, 1, 2, o.k ? '#ffffff' : O.eye); }
  p.r(hx + 9, hy + 5, 2, 2, O.sk); p.r(hx + 9, hy + 6, 1, 1, O.skd); // nose
  p.r(hx + 4, hy + 7, 7, 2, O.mou); // the moustache
  if (o.k) { p.r(hx + 3, hy + 5, 1, 3, O.mou); p.r(hx + 11, hy + 5, 1, 3, O.mou); } // standing to attention
  else { p.r(hx + 4, hy + 9, 1, 1, O.mou); p.r(hx + 10, hy + 9, 1, 1, O.mou); }
  // front arm
  let hand = { x: cx + 8 + ux, y: 24 + uy };
  switch (o.arm) {
    case 'punch': p.r(cx + 6 + ux, 13 + uy, 4, 3, O.shirt); p.r(cx + 9 + ux, 14 + uy, 8, 3, O.sk); p.r(cx + 17 + ux, 13 + uy, 4, 5, O.sk); p.r(cx + 17 + ux, 17 + uy, 4, 1, O.skd); hand = { x: cx + 19 + ux, y: 15 + uy }; break;
    case 'windup': p.r(cx + 3 + ux, 13 + uy, 4, 3, O.shirt); p.r(cx + 2 + ux, 10 + uy, 3, 5, O.sk); p.r(cx + 1 + ux, 7 + uy, 4, 4, O.sk); hand = { x: cx + 3 + ux, y: 8 + uy }; break;
    case 'up': p.r(cx + 6 + ux, 13 + uy, 4, 3, O.shirt); p.r(cx + 8 + ux, 4 + uy, 3, 10, O.sk); p.r(cx + 7 + ux, 1 + uy, 4, 4, O.sk); hand = { x: cx + 9 + ux, y: 2 + uy }; break;
    case 'reach': p.r(cx + 6 + ux, 13 + uy, 4, 3, O.shirt); p.r(cx + 9 + ux, 16 + uy, 3, 9, O.sk); p.r(cx + 10 + ux, 25 + uy, 4, 3, O.sk); hand = { x: cx + 12 + ux, y: 26 + uy }; break;
    default: p.r(cx + 5 + ux, 13 + uy, 4, 3, O.shirt); p.r(cx + 7 + ux, 15 + uy, 3, 8, O.sk); p.r(cx + 7 + ux, 23 + uy, 3, 2, O.skd);
  }
  return hand;
}

function oomFrame(o) {
  const c = cv(48, 52), ctx = c.getContext('2d');
  ctx.translate(0, 4); // headroom for the power-up flames
  const hand = drawOom(ctx, o); hand.y += 4;
  outline(c);
  return frame(c, 20, 50, { hand });
}


// ---------------------------------------------------------------- DECEMBER PRICES, ALIVE
// Every enemy is an object. Drawn facing right (their front is +x).
const MET = { lt: '#d8dde4', md: '#a8b0ba', dk: '#6a727e', paper: '#f6f3ea', line: '#b8b2a4', red: '#e03838', glow: '#ff5a5a' };

function angryEyes(p, x, y, white = '#ffffff') {
  p.r(x, y, 3, 3, white); p.r(x + 4, y, 3, 3, white);
  p.r(x + 1, y + 1, 1, 2, INK); p.r(x + 5, y + 1, 1, 2, INK);
  p.r(x - 1, y - 2, 3, 1, INK); p.r(x + 1, y - 1, 1, 1, INK); p.r(x + 5, y - 2, 3, 1, INK); p.r(x + 4, y - 1, 1, 1, INK);
}

function drawTag(p, o) { // a price tag with legs and a bad attitude
  const cx = 13 + (o.lean || 0), by = o.bob || 0;
  const k = o.legs === 'walk0' ? 2 : o.legs === 'walk1' ? -2 : 0;
  for (const lx of [9 + k, 16 - k]) { p.r(lx, 25, 2, 6, '#3a3a46'); p.r(lx - 1, 31, 4, 2, '#3a3a46'); }
  p.r(cx - 10, 17 + by, 2, 7, '#3a3a46'); // back arm
  // tag body with a pointed left end and a string hole
  for (let y = 0; y < 17; y++) { const inset = Math.max(0, 4 - Math.min(y, 16 - y)); p.r(cx - 9 + inset, 8 + y + by, 19 - inset, 1, KHC.mustard); }
  p.r(cx - 6, 15 + by, 2, 2, INK); p.r(cx - 9, 10 + by, 3, 1, MET.red); p.r(cx - 11, 8 + by, 2, 2, MET.red);
  angryEyes(p, cx + 1, 11 + by);
  if (o.arm === 'punch') { p.r(cx + 10, 17 + by, 7, 2, '#3a3a46'); p.r(cx + 17, 16 + by, 3, 4, '#3a3a46'); }
  else if (o.arm === 'windup') { p.r(cx + 8, 10 + by, 2, 7, '#3a3a46'); p.r(cx + 7, 7 + by, 4, 3, '#3a3a46'); }
  else { p.r(cx + 10, 17 + by, 2, 7, '#3a3a46'); }
  return { label: { x: cx + 2, y: 18 + by } };
}

function drawTrolley(p, o) { // the one with the wonky wheel
  const cx = 18 + (o.lean || 0), by = o.bob || 0;
  p.r(cx - 17, 5 + by, 2, 6, KHC.magenta); p.r(cx - 19, 5 + by, 4, 2, KHC.magenta); // handle
  for (let y = 0; y < 15; y++) p.r(cx - 15 + Math.floor(y / 4), 8 + y + by, 28 - Math.floor(y / 4) - Math.floor(y / 5), 1, MET.lt);
  for (let x = cx - 13; x < cx + 11; x += 3) p.r(x, 9 + by, 1, 13, MET.md);
  for (let y = 11; y < 22; y += 3) p.r(cx - 14, y + by, 26, 1, MET.md);
  p.r(cx - 12, 23 + by, 24, 2, MET.dk); p.r(cx - 10, 25, 2, 3, MET.dk); p.r(cx + 8, 25, 2, 3, MET.dk);
  const w = o.legs === 'walk0' ? 1 : o.legs === 'walk1' ? -1 : 0;
  p.r(cx - 12, 28, 5, 4, INK); p.r(cx + 7 + w, 28 + Math.abs(w), 5, 4, INK); // wonky front wheel
  p.r(cx - 11, 29, 2, 1, MET.md); p.r(cx + 8 + w, 29 + Math.abs(w), 2, 1, MET.md);
  angryEyes(p, cx + 3, 12 + by);
  p.r(cx + 3, 18 + by, 7, 1, INK); p.r(cx + 4, 17 + by, 1, 1, INK); p.r(cx + 8, 17 + by, 1, 1, INK);
  return {};
}

function drawSlip(p, o) { // a till slip that never ends
  const cx = 12 + (o.lean || 0), by = o.bob || 0;
  p.oval(12, 37, 6, 4, MET.paper); p.oval(12, 37, 3, 2, MET.line); // the roll
  if (o.arm === 'punch') { // whip: the top lashes forward
    p.r(cx - 5, 18 + by, 10, 18, MET.paper);
    p.r(cx - 5, 8 + by, 10, 10, MET.paper); p.r(cx + 5, 10 + by, 20, 5, MET.paper); p.r(cx + 25, 11 + by, 3, 3, MET.paper);
    for (let x = cx + 7; x < cx + 24; x += 4) p.r(x, 12 + by, 2, 1, MET.line);
  } else {
    p.r(cx - 5, 6 + by, 10, 30, MET.paper);
    for (let x = cx - 5; x < cx + 5; x += 2) p.r(x, 5 + by, 1, 1, MET.paper); // torn top
  }
  for (let y = 20; y < 34; y += 3) { p.r(cx - 3, y + by, 4, 1, MET.line); p.r(cx + 2, y + by, 2, 1, MET.line); }
  p.r(cx - 3, 32 + by, 7, 1, INK);
  angryEyes(p, cx - 3, 10 + by);
  p.r(cx - 2, 15 + by, 5, 1, INK);
  return {};
}

function drawMeter(p, o) { // parking meter: PAY TO STAND HERE
  const cx = 12 + (o.lean || 0), by = o.bob || 0;
  const k = o.legs === 'walk0' ? 2 : o.legs === 'walk1' ? -2 : 0;
  p.r(7 + k, 40, 3, 4, MET.dk); p.r(14 - k, 40, 3, 4, MET.dk); p.r(6, 38, 13, 3, MET.dk);
  p.r(11, 22 + by, 3, 17 - by, MET.md);
  p.r(cx - 7, 6 + by, 15, 17, MET.md); p.r(cx - 6, 4 + by, 13, 2, MET.md); p.r(cx - 4, 3 + by, 9, 1, MET.md);
  p.r(cx - 7, 6 + by, 2, 17, MET.dk);
  p.r(cx - 4, 8 + by, 10, 8, '#e8f0d8'); p.r(cx + 1, 10 + by, 1, 5, INK); p.r(cx - 3, 13 + by, 4, 2, MET.red); // dial + EXPIRED flag
  angryEyes(p, cx - 2, 9 + by, '#e8f0d8');
  p.r(cx - 1, 18 + by, 4, 1, INK); // coin slot
  return {};
}

function drawTill(p, o) { // THE TILL: self-checkout boss
  const cx = 26 + (o.lean || 0), by = o.bob || 0, laser = o.arm === 'laser' || o.arm === 'laserup';
  p.r(cx - 18, 50, 6, 4, INK); p.r(cx + 12, 50, 6, 4, INK); // stubby feet
  p.r(cx - 20, 26 + by, 38, 25 - by, '#3e4656'); p.r(cx - 20, 26 + by, 4, 25 - by, '#2c3240');
  p.r(cx - 16, 31 + by, 30, 1, '#5a6272'); p.r(cx - 16, 46, 30, 1, '#5a6272');
  // the cash drawer
  if (o.arm === 'punch') { p.r(cx - 6, 37 + by, 34, 7, '#6a7282'); p.r(cx + 6, 38 + by, 20, 3, KHC.mustard); p.r(cx + 26, 36 + by, 3, 9, '#8a92a2'); }
  else if (o.arm === 'windup') { p.r(cx - 16, 37 + by, 26, 7, '#6a7282'); p.r(cx - 18, 36 + by, 3, 9, '#8a92a2'); }
  else { p.r(cx - 14, 37 + by, 30, 7, '#6a7282'); p.r(cx + 0, 40 + by, 6, 1, '#8a92a2'); }
  // scanner bed
  p.r(cx - 18, 22 + by, 34, 4, '#20242c'); p.r(cx - 8, 23 + by, 16, 2, laser ? MET.glow : '#7a2a2a');
  // screen on its stand
  p.r(cx - 2, 12 + by, 4, 10, MET.dk);
  p.r(cx - 14, 0 + by, 28, 14, MET.md); p.r(cx - 12, 2 + by, 24, 10, '#122018');
  p.r(cx - 10, 3 + by, 4, 2, laser ? MET.glow : MET.red); p.r(cx + 6, 3 + by, 4, 2, laser ? MET.glow : MET.red); // angry screen eyes
  p.r(cx - 11, 2 + by, 3, 1, MET.red); p.r(cx + 8, 2 + by, 3, 1, MET.red);
  // little arm with a barcode gun
  p.r(cx + 16, 28 + by, 6, 3, MET.md); p.r(cx + 21, 26 + by, 5, 4, INK); p.r(cx + 25, 27 + by, 2, 2, laser ? MET.glow : MET.red);
  return { label: { x: cx, y: 8 + by } };
}

const FOE_ART = {
  tag: { draw: drawTag, size: [34, 36], ax: 13, ay: 33 },
  trolley: { draw: drawTrolley, size: [42, 34], ax: 18, ay: 32 },
  slip: { draw: drawSlip, size: [44, 44], ax: 12, ay: 41 },
  meter: { draw: drawMeter, size: [28, 46], ax: 12, ay: 44 },
  till: { draw: drawTill, size: [62, 56], ax: 26, ay: 54 },
};

function foeFrames(kind) {
  const A = FOE_ART[kind];
  const make = o => {
    const c = cv(A.size[0] + 2, A.size[1] + 2), ctx = c.getContext('2d');
    ctx.translate(1, 1);
    const meta = A.draw(painter(ctx), o) || {};
    if (meta.label) { meta.label.x += 1; meta.label.y += 1; }
    outline(c);
    return frame(c, A.ax + 1, A.ay + 1, meta);
  };
  const out = {
    idle: make({}), walk0: make({ legs: 'walk0', bob: -1 }), walk1: make({ legs: 'walk1' }),
    windup: make({ arm: 'windup', lean: -2 }), attack: make({ arm: 'punch', lean: 2, legs: 'walk0' }),
    hurt: make({ lean: -3, bob: 1 }),
  };
  if (kind === 'till') { out.laserup = make({ arm: 'laserup', lean: -1 }); out.laser = make({ arm: 'laser' }); }
  out.down = lying(out.hurt.c);
  return out;
}

// ---------------------------------------------------------------- PORTRAITS (32x32)
function portrait(kind) {
  const c = cv(32, 32), ctx = c.getContext('2d'), p = painter(ctx);
  const bg = { oom: KHC.mustard, oomK: KHC.magenta, max: '#ffffff', till: KHC.navy }[kind];
  p.r(0, 0, 32, 32, bg);
  for (let y = 0; y < 32; y += 4) p.r(0, y, 32, 1, 'rgba(0,0,0,0.08)');
  if (kind === 'oom' || kind === 'oomK') {
    const k = kind === 'oomK';
    p.r(5, 26, 22, 6, O.shirt); p.r(13, 26, 6, 3, O.sk);
    p.r(8, 5, 17, 21, O.sk); p.r(9, 4, 15, 1, O.sk);
    if (k) { p.r(5, 0, 6, 18, KHC.mustard); p.r(22, 1, 5, 16, KHC.mustard); p.r(7, 0, 2, 4, '#ffffff'); p.r(12, 0, 4, 4, KHC.mustard); }
    else { p.r(7, 9, 4, 10, O.hair); p.r(22, 9, 3, 8, O.hair); }
    p.r(12, 5, 3, 1, '#fff6e8');
    p.r(12, 12, 3, 1, k ? INK : O.hair); p.r(18, 12, 3, 1, k ? INK : O.hair);
    p.r(13, 14, 2, 2, k ? '#ffffff' : INK); p.r(19, 14, 2, 2, k ? '#ffffff' : INK);
    p.r(15, 15, 3, 4, O.skd); p.r(10, 19, 13, 3, O.mou);
    if (k) { p.r(8, 16, 2, 4, O.mou); p.r(23, 16, 2, 4, O.mou); } else { p.r(9, 21, 2, 2, O.mou); p.r(22, 21, 2, 2, O.mou); }
    p.r(14, 23, 5, 1, O.skd);
  } else if (kind === 'max') { // MAX PRYS: the grinning DECEMBER+ app icon
    p.r(3, 3, 26, 26, KHC.magenta); p.r(3, 3, 26, 2, '#ff70b8'); p.r(1, 5, 2, 22, KHC.magenta); p.r(29, 5, 2, 22, KHC.magenta); p.r(5, 1, 22, 2, KHC.magenta); p.r(5, 29, 22, 2, KHC.magentaDark);
    p.r(9, 9, 4, 5, '#ffffff'); p.r(19, 9, 4, 5, '#ffffff'); p.r(11, 11, 2, 3, INK); p.r(21, 11, 2, 3, INK);
    p.r(7, 18, 18, 5, '#ffffff'); for (let x = 9; x < 25; x += 3) p.r(x, 18, 1, 5, '#e8d8e0'); p.r(6, 17, 2, 2, '#ffffff'); p.r(24, 17, 2, 2, '#ffffff');
    p.r(24, 4, 4, 1, KHC.mustard); p.r(25.5 | 0, 3, 1, 3, KHC.mustard);
  } else if (kind === 'till') {
    p.r(3, 4, 26, 20, MET.md); p.r(5, 6, 22, 16, '#122018');
    p.r(8, 9, 5, 3, MET.red); p.r(19, 9, 5, 3, MET.red); p.r(7, 8, 4, 1, MET.red); p.r(20, 8, 4, 1, MET.red);
    p.r(10, 16, 12, 2, MET.red); p.r(14, 24, 4, 8, MET.dk);
  }
  outline(c);
  return c;
}

// ---------------------------------------------------------------- LOOT + PROPS
function sprite(w, h, fn) { const c = cv(w, h); fn(painter(c.getContext('2d'))); return outline(c); }
const LOOT = {
  vetkoek: () => sprite(9, 7, p => { p.oval(4, 3, 3, 2, '#c8862e'); p.r(2, 2, 3, 1, '#e8b058'); p.r(4, 4, 2, 1, '#9a6020'); }),
  icecream: () => sprite(8, 11, p => { p.oval(3, 3, 3, 3, '#f8a8c8'); p.r(1, 1, 2, 1, '#ffffff'); p.r(1, 6, 5, 1, '#d8a050'); p.r(2, 7, 3, 2, '#d8a050'); p.r(3, 9, 1, 1, '#d8a050'); }),
  tongs: () => sprite(11, 5, p => { p.r(1, 1, 9, 1, MET.lt); p.r(1, 3, 9, 1, MET.lt); p.r(0, 1, 2, 3, '#8a5a30'); }),
  ball: () => sprite(9, 9, p => { p.oval(4, 4, 3, 3, '#ffffff'); p.r(1, 3, 7, 2, KHC.magenta); p.r(3, 1, 2, 7, KHC.mustard); p.r(2, 2, 1, 1, '#ffffff'); }),
  coin: () => sprite(7, 7, p => { p.oval(3, 3, 2, 2, KHC.mustard); p.r(3, 2, 1, 3, '#c8a040'); }),
};
function noodle() {
  const c = cv(22, 5), p = painter(c.getContext('2d'));
  p.r(1, 1, 20, 3, KHC.magenta); p.r(1, 1, 20, 1, '#ff70b8'); p.r(1, 1, 1, 3, KHC.magentaDark); p.r(20, 1, 1, 3, KHC.magentaDark);
  return outline(c);
}

// ---------------------------------------------------------------- STREET
function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

export const STAGE_LEN = 1800;

function mountains() {
  const W = 240 + Math.ceil(STAGE_LEN * 0.2) + 20, c = cv(W, 100), p = painter(c.getContext('2d'));
  const rand = rng(7);
  for (let x = 0; x < W; x++) { const h = 30 + Math.sin(x / 37) * 6 + Math.sin(x / 13) * 3; p.r(x, 100 - h, 1, h, '#8ea8c0'); }
  for (let x = 0; x < W; x++) {
    const m = x % 300, top = 34; let h = 0;
    if (m > 40 && m < 90) h = (m - 40) / 50 * (100 - top - 30) + 30;
    else if (m >= 90 && m < 220) h = 100 - top + Math.sin(m) * 0.6;
    else if (m >= 220 && m < 260) h = (260 - m) / 40 * (100 - top - 30) + 30;
    if (h > 0) { p.r(x, 100 - h, 1, h, '#6a86a2'); if (m >= 90 && m < 220 && rand() < 0.5) p.r(x, 100 - h, 1, 2, '#f4f4ff'); }
  }
  p.r(0, 86, W, 14, '#3a78a8');
  for (let i = 0; i < 60; i++) p.r(Math.floor(rand() * W), 87 + Math.floor(rand() * 12), 3, 1, '#a8d8f0');
  return c;
}

const SHOP_NAMES = ['SLAGHUIS', 'HARDEWARE', 'POSKANTOOR', 'HAARKAPPER', 'APTEEK', 'BIOSKOOP', 'BAKKERY', 'VISWINKEL', 'KERK BAZAAR'];
const WALLS = ['#f8fbf4', '#8cbda4', '#fef37c', '#e8c8a0', '#c8d8e8', '#e8a8a0', '#a8c8e0', '#f0d8b0'];
const POSTERS = [['DECEMBER+', 'SUBSCRIBE'], ['BREAD', 'R89'], ['PARKING', 'R60/HR'], ['DECEMBER+', 'NO REFUNDS'], ['SUNSCREEN', 'R450']];

function street() {
  const c = cv(STAGE_LEN, 160), ctx = c.getContext('2d'), p = painter(ctx), rand = rng(42);
  p.r(0, 92, STAGE_LEN, 14, '#c4bcaa');
  for (let x = 0; x < STAGE_LEN; x += 16) p.r(x, 92, 1, 14, '#aea694');
  p.r(0, 99, STAGE_LEN, 1, '#aea694');
  p.r(0, 106, STAGE_LEN, 3, '#8a8478'); p.r(0, 106, STAGE_LEN, 1, '#e8e0d0');
  p.r(0, 109, STAGE_LEN, 51, '#5c5c66');
  for (let i = 0; i < 900; i++) p.r(Math.floor(rand() * STAGE_LEN), 110 + Math.floor(rand() * 50), 1, 1, rand() < 0.5 ? '#66666f' : '#53535c');
  for (let x = 10; x < STAGE_LEN; x += 40) p.r(x, 133, 20, 2, '#f0e0a0');
  p.r(0, 156, STAGE_LEN, 4, '#4c4c55');

  let x = 0, n = 0;
  const cafeX = STAGE_LEN - 220;
  while (x < cafeX - 40) {
    const w = 84 + Math.floor(rand() * 48), top = 18 + Math.floor(rand() * 22), wall = WALLS[n % WALLS.length];
    p.r(x, top, w, 92 - top, wall); p.r(x, top, w, 3, '#00000022');
    p.r(x, top - 3, w, 3, '#9aa4ae'); for (let rx = x; rx < x + w; rx += 3) p.r(rx, top - 3, 1, 3, '#7a848e');
    for (let wx = x + 10; wx < x + w - 14; wx += 22) { p.r(wx, top + 8, 10, 12, '#3a4a5a'); p.r(wx, top + 8, 10, 1, '#ffffff'); p.r(wx + 4, top + 8, 1, 12, '#ffffff55'); }
    p.r(x, 52, w, 5, '#b4bcc4'); for (let rx = x; rx < x + w; rx += 3) p.r(rx, 52, 1, 5, '#8a929a'); p.r(x, 57, w, 1, '#5a626a');
    for (let px = x + 4; px < x + w; px += 40) p.r(px, 57, 2, 41, '#e8e8e8');
    const name = SHOP_NAMES[n % SHOP_NAMES.length];
    const sw = textWidth(name) + 8, sx = x + Math.floor((w - sw) / 2);
    p.r(sx, 40, sw, 10, KHC.navy); p.r(sx + 1, 41, sw - 2, 8, '#3e4656');
    drawText(ctx, name, sx + 4, 42, KHC.cream);
    p.r(x + 6, 62, w - 30, 26, '#2e3e4e'); p.r(x + 6, 62, w - 30, 1, '#8aa8c0');
    for (let gx = x + 10; gx < x + w - 26; gx += 9) p.r(gx, 64, 2, 22, '#ffffff22');
    // price stickers in the shop windows
    p.r(x + 10, 70, 18, 8, KHC.mustard); drawText(ctx, 'R' + (49 + n * 37), x + 11, 72, INK);
    p.r(x + w - 20, 64, 12, 28, '#6a4a30'); p.r(x + w - 11, 77, 2, 2, KHC.mustard);
    if (n % 2 === 1) { // DECEMBER+ posters
      const [a, b] = POSTERS[(n >> 1) % POSTERS.length], pw = Math.max(textWidth(a), textWidth(b)) + 6, px = x + w - pw - 6, py = top > 30 ? 26 : 22;
      p.r(px, py, pw, 14, KHC.magenta); drawText(ctx, a, px + 3, py + 2, KHC.cream); drawText(ctx, b, px + 3, py + 8, KHC.mustard);
    }
    x += w; n++;
  }
  p.r(x, 50, cafeX - x, 42, '#d8d0c0'); for (let bx = x; bx < cafeX; bx += 8) p.r(bx, 50, 1, 42, '#c0b8a8');

  // THE KAFEE (now "KAFEE+", under new management)
  const cw = 220;
  p.r(cafeX, 14, cw, 78, '#f8fbf4'); p.r(cafeX, 11, cw, 3, '#9aa4ae');
  p.r(cafeX + 30, 16, 160, 22, KHC.magenta); p.r(cafeX + 32, 18, 156, 18, KHC.magentaDark);
  drawTextCentered(ctx, 'KAFEE+', cafeX + 110, 20, KHC.mustard, 3, INK);
  for (let ax = cafeX; ax < cafeX + cw; ax += 8) { p.r(ax, 44, 4, 12, '#e03838'); p.r(ax + 4, 44, 4, 12, '#f8fbf4'); }
  for (let ax = cafeX; ax < cafeX + cw; ax += 8) p.r(ax + 1, 56, 6, 2, ax % 16 ? '#f8fbf4' : '#e03838');
  p.r(cafeX + 10, 62, 120, 28, '#2e3e4e');
  drawText(ctx, 'COLD DRINK  R95', cafeX + 16, 66, KHC.mustard); drawText(ctx, 'VETKOEK    R180', cafeX + 16, 74, KHC.cream); drawText(ctx, 'SWEETS      R50', cafeX + 16, 82, KHC.sage);
  p.r(cafeX + 150, 62, 24, 30, '#7a4a2a'); p.r(cafeX + 152, 64, 20, 12, '#2e3e4e');
  p.r(cafeX + 180, 68, 22, 24, '#3a2a1a'); p.r(cafeX + 182, 70, 18, 16, '#2a3a2a');
  drawText(ctx, 'NO', cafeX + 184, 72, KHC.cream); drawText(ctx, 'CASH', cafeX + 183, 78, KHC.cream);

  for (let lx = 140; lx < STAGE_LEN - 200; lx += 260) { p.r(lx, 60, 2, 38, '#4a525a'); p.r(lx, 60, 8, 2, '#4a525a'); p.r(lx + 6, 62, 4, 3, KHC.mustard); }
  for (const bx of [380, 990]) { p.r(bx, 86, 26, 3, '#8a5a30'); p.r(bx, 82, 26, 2, '#8a5a30'); p.r(bx + 2, 89, 2, 6, '#3a3a3a'); p.r(bx + 22, 89, 2, 6, '#3a3a3a'); }
  for (const bx of [620, 1320]) { p.r(bx, 82, 10, 14, '#3a6a4a'); p.r(bx - 1, 80, 12, 3, '#2a5a3a'); }
  const stopX = 860; p.r(stopX + 5, 66, 2, 32, '#9a9a9a'); p.oval(stopX + 6, 64, 6, 6, '#d02828'); drawText(ctx, 'STOP', stopX - 1, 62, '#ffffff');
  return c;
}

// ---------------------------------------------------------------- DAG 2: TOWER-SIZED SPRITES
// Mini Oom (about 26 px tall) so a single screen fits five floors.
function drawMiniOom(p, o) {
  const cx = 11, k = o.k;
  const leg = (lx, lift = 0) => {
    p.r(lx, 19 - lift, 2, 3, O.sk);
    p.r(lx, 22 - lift, 2, 3, O.sock); p.r(lx, 23 - lift, 2, 1, O.stripe);
    p.r(lx, 25 - lift, 3, 2, O.shoe);
  };
  // back arm
  const backUp = o.arms === 'up' || o.arms === 'climb1' || o.arms === 'carry' || o.arms === 'hang';
  if (backUp) p.r(cx - 5, -2, 2, 11, O.skd); else p.r(cx - 6, 9, 2, 5, O.skd);
  // legs
  switch (o.legs) {
    case 'walk0': leg(cx - 4, 0); leg(cx + 2, 1); break;
    case 'walk1': leg(cx - 2, 1); leg(cx, 0); break;
    case 'jump': leg(cx - 5, 3); leg(cx + 3, 2); break;
    case 'climb0': leg(cx - 3, 2); leg(cx + 1, 0); break;
    case 'climb1': leg(cx - 3, 0); leg(cx + 1, 2); break;
    case 'dangle': leg(cx - 2, -1); leg(cx + 1, -1); break;
    default: leg(cx - 3); leg(cx + 1);
  }
  // shorts, belly
  p.r(cx - 5, 15, 10, 4, O.shorts); p.r(cx - 5, 18, 10, 1, O.shortsd);
  p.oval(cx, 11, 5, 5, O.shirt); p.oval(cx - 2, 13, 3, 3, O.shirtd); p.oval(cx + 1, 10, 4, 4, O.shirt);
  p.r(cx - 1, 15, 6, 1, O.shoe);
  // head
  p.r(cx - 3, 1, 8, 7, O.sk); p.r(cx - 2, 0, 6, 1, O.sk); p.r(cx - 2, 8, 6, 1, O.sk);
  if (k) { p.r(cx - 4, -3, 2, 7, KHC.magenta); p.r(cx - 2, -4, 2, 5, KHC.mustard); p.r(cx, -2, 2, 3, KHC.magenta); p.r(cx - 3, 2, 2, 4, KHC.mustard); }
  else p.r(cx - 3, 2, 2, 4, O.hair);
  p.r(cx - 1, 1, 1, 1, '#fff6e8');
  if (o.eye === 'x') { p.r(cx + 2, 3, 1, 1, INK); p.r(cx + 4, 3, 1, 1, INK); p.r(cx + 3, 4, 1, 1, INK); }
  else p.r(cx + 3, 3, 1, 2, k ? '#ffffff' : INK);
  p.r(cx + 5, 4, 1, 2, O.sk);
  p.r(cx + 1, 6, 5, 1, O.mou); p.r(cx + 1, 7, 1, 1, O.mou); p.r(cx + 5, 7, 1, 1, O.mou);
  if (k) { p.r(cx, 4, 1, 3, O.mou); p.r(cx + 6, 4, 1, 3, O.mou); }
  // front arm
  switch (o.arms) {
    case 'up': case 'carry': case 'climb0': case 'hang': p.r(cx + 3, -2, 2, 11, O.sk); break;
    case 'flail': p.r(cx + 4, 0, 2, 8, O.sk); p.r(cx - 6, 0, 2, 8, O.skd); break;
    default: p.r(cx + 4, 9, 2, 5, O.sk);
  }
}

function miniOomFrame(o) {
  const c = cv(24, 34), ctx = c.getContext('2d');
  ctx.translate(1, 5); // headroom for raised arms and flames
  drawMiniOom(painter(ctx), o);
  outline(c);
  return frame(c, 12, 32);
}

function miniOomSet(k) {
  const f = o => miniOomFrame({ ...o, k });
  return {
    stand: f({}), walk0: f({ legs: 'walk0' }), walk1: f({ legs: 'walk1' }),
    jump: f({ legs: 'jump', arms: 'up' }),
    climb0: f({ legs: 'climb0', arms: 'climb0' }), climb1: f({ legs: 'climb1', arms: 'climb1' }),
    hang0: f({ legs: 'dangle', arms: 'hang' }), hang1: f({ legs: 'walk0', arms: 'hang' }),
    carry: f({ arms: 'carry' }), carry0: f({ legs: 'walk0', arms: 'carry' }), carry1: f({ legs: 'walk1', arms: 'carry' }),
    hurt: f({ legs: 'jump', arms: 'flail', eye: 'x' }), power: f({ arms: 'up', legs: 'jump' }),
  };
}

function small(w, h, fn) { const c = cv(w + 2, h + 2), ctx = c.getContext('2d'); ctx.translate(1, 1); fn(painter(ctx)); outline(c); return frame(c, Math.floor((w + 2) / 2), h + 1); }

function towerFoes() {
  const trolley = (w) => small(16, 12, p => {
    p.r(0, 0, 2, 4, KHC.magenta);
    for (let y = 0; y < 7; y++) p.r(2 + (y >> 2), 1 + y, 13 - (y >> 2), 1, MET.lt);
    for (let x = 3; x < 15; x += 3) p.r(x, 1, 1, 7, MET.md);
    p.r(3, 8, 11, 1, MET.dk);
    p.r(3, 9, 3, 3, INK); p.r(11 + w, 9 + Math.abs(w), 3, 3, INK);
    p.r(10, 3, 2, 2, '#ffffff'); p.r(13, 3, 2, 2, '#ffffff'); p.r(11, 4, 1, 1, INK); p.r(14, 4, 1, 1, INK);
  });
  const tag = (s) => small(11, 13, p => {
    p.r(2 + s, 9, 1, 3, '#3a3a46'); p.r(7 - s, 9, 1, 3, '#3a3a46'); p.r(1 + s, 12, 2, 1, '#3a3a46'); p.r(7 - s, 12, 2, 1, '#3a3a46');
    for (let y = 0; y < 9; y++) { const i = Math.max(0, 2 - Math.min(y, 8 - y)); p.r(i, y, 11 - i, 1, KHC.mustard); }
    p.r(2, 4, 1, 1, INK); p.r(6, 2, 2, 2, '#ffffff'); p.r(9, 2, 1, 2, '#ffffff'); p.r(7, 3, 1, 1, INK); p.r(9, 3, 1, 1, INK);
    p.r(6, 6, 4, 1, INK);
  });
  const clip = (f) => small(14, 12, p => {
    if (f) { p.r(0, 2, 3, 2, MET.paper); p.r(11, 2, 3, 2, MET.paper); } else { p.r(0, 5, 3, 2, MET.paper); p.r(11, 5, 3, 2, MET.paper); }
    p.r(3, 1, 8, 11, '#8a5a30'); p.r(4, 2, 6, 9, MET.paper); p.r(5, 0, 4, 2, MET.lt);
    for (let y = 7; y < 11; y += 2) p.r(5, y, 4, 1, MET.line);
    p.r(5, 3, 1, 2, INK); p.r(8, 3, 1, 2, INK); p.r(4, 2, 2, 1, INK); p.r(8, 2, 2, 1, INK);
  });
  return {
    trolley: [trolley(0), trolley(1)], tag: [tag(0), tag(1)], clip: [clip(0), clip(1)],
    note: small(6, 8, p => { p.r(3, 0, 1, 6, KHC.magenta); p.r(3, 0, 3, 1, KHC.magenta); p.r(5, 1, 1, 2, KHC.magenta); p.r(0, 5, 4, 3, KHC.magenta); }),
    phone: small(12, 8, p => { p.r(0, 3, 12, 5, '#e8d8b8'); p.r(1, 0, 10, 3, '#c83030'); p.r(0, 0, 3, 2, '#c83030'); p.r(9, 0, 3, 2, '#c83030'); p.r(4, 4, 4, 3, '#3a3a46'); }),
    pot: small(9, 11, p => { p.oval(4, 3, 4, 3, '#3a9a4a'); p.r(2, 1, 1, 1, '#7ad06a'); p.r(1, 6, 7, 5, '#c0603a'); p.r(1, 6, 7, 1, '#e08050'); }),
    cooler: small(12, 9, p => { p.r(0, 2, 12, 7, '#2a6ad0'); p.r(0, 0, 12, 3, '#f4f4f4'); p.r(4, 0, 4, 1, '#c0c0c0'); }),
    fax: small(12, 9, p => { p.r(0, 3, 12, 6, '#a8b0ba'); p.r(2, 0, 8, 4, '#f6f3ea'); p.r(7, 5, 4, 2, '#3a3a46'); p.r(1, 5, 4, 1, '#6a727e'); }),
    qseg: small(6, 14, p => { p.r(2, 0, 2, 12, MET.lt); p.r(2, 0, 1, 12, '#ffffff'); p.r(1, 0, 4, 2, MET.md); p.r(0, 12, 6, 2, MET.dk); }),
    qhead: small(22, 20, p => {
      p.r(10, 10, 2, 10, MET.lt); p.r(8, 18, 6, 2, MET.dk);
      p.r(0, 0, 22, 12, KHC.navy); p.r(1, 1, 20, 10, '#1a2230');
      p.r(3, 2, 4, 2, MET.red); p.r(15, 2, 4, 2, MET.red); p.r(2, 1, 3, 1, MET.red); p.r(17, 1, 3, 1, MET.red);
    }),
  };
}

function qPortrait() {
  const c = cv(32, 32), p = painter(c.getContext('2d'));
  p.r(0, 0, 32, 32, KHC.mustard); for (let y = 0; y < 32; y += 4) p.r(0, y, 32, 1, 'rgba(0,0,0,0.08)');
  p.r(3, 5, 26, 16, KHC.navy); p.r(5, 7, 22, 12, '#1a2230');
  p.r(7, 9, 5, 3, MET.red); p.r(20, 9, 5, 3, MET.red); p.r(6, 8, 4, 1, MET.red); p.r(22, 8, 4, 1, MET.red);
  p.r(11, 15, 10, 2, MET.red); p.r(15, 21, 3, 9, MET.lt); p.r(11, 29, 11, 3, MET.dk);
  for (let x = 0; x < 15; x++) p.r(x, 24 + (x % 3 === 0 ? 1 : 0), 1, 2, KHC.magenta);
  outline(c); return c;
}

// ---------------------------------------------------------------- DAG TWEE: DIEPE WATERS
// Swimming Oom: horizontal, vintage striped costume, snorkel + mask, frog-kick legs (and the socks stay on).
function drawSwimOom(p, o) {
  const kick = o.legs === 'kick';
  // legs + socks (frog kick splays them)
  if (kick) {
    p.r(5, 4, 6, 2, O.sk); p.r(1, 2, 4, 2, O.sock); p.r(2, 2, 1, 2, O.stripe); p.r(0, 1, 2, 3, O.shoe);
    p.r(5, 12, 6, 2, O.sk); p.r(1, 14, 4, 2, O.sock); p.r(2, 14, 1, 2, O.stripe); p.r(0, 14, 2, 3, O.shoe);
  } else {
    p.r(4, 7, 7, 2, O.sk); p.r(4, 10, 7, 2, O.sk); p.r(0, 7, 4, 2, O.sock); p.r(0, 10, 4, 2, O.sock); p.r(1, 7, 1, 5, O.stripe);
  }
  // body in a striped one-piece
  p.oval(16, 9, 7, 4, KHC.magenta);
  for (let x = 10; x < 24; x += 3) p.r(x, 5, 1, 9, KHC.cream);
  p.oval(15, 11, 5, 2, KHC.magentaDark);
  // arms: glide (forward) or pull (out to the sides)
  if (o.arms === 'pull') { p.r(19, 2, 2, 4, O.sk); p.r(19, 13, 2, 4, O.sk); }
  else { p.r(23, 8, 8, 2, O.sk); p.r(30, 7, 2, 3, O.skd); }
  // head with mask, snorkel and moustache
  p.r(22, 3, 7, 8, O.sk); p.r(23, 2, 5, 1, O.sk);
  p.r(22, 4, 2, 4, o.k ? KHC.mustard : O.hair);
  p.r(23, 1, 2, 3, KHC.mustard); p.r(23, -3, 2, 4, '#e8e0d0'); p.r(23, -4, 3, 2, KHC.mustard); // snorkel
  p.r(24, 4, 5, 3, '#9ad8f0'); p.r(24, 4, 5, 1, KHC.navy); p.r(27, 5, 1, 1, '#ffffff');
  if (o.eye === 'x') { p.r(25, 5, 1, 1, INK); p.r(27, 5, 1, 1, INK); } else p.r(26, 5, 1, 2, INK);
  p.r(25, 8, 5, 2, O.mou); p.r(29, 9, 1, 2, O.mou);
}

function swimOomFrame(o) {
  const c = cv(36, 26), ctx = c.getContext('2d');
  ctx.translate(2, 6);
  drawSwimOom(painter(ctx), o);
  outline(c);
  return frame(c, 18, 15);
}

function seaArt() {
  const f = (o) => swimOomFrame(o);
  const oom = { glide: f({}), kick: f({ legs: 'kick', arms: 'pull' }), hurt: f({ legs: 'kick', eye: 'x' }) };
  const oomK = { glide: f({ k: 1 }), kick: f({ k: 1, legs: 'kick', arms: 'pull' }), hurt: f({ k: 1, legs: 'kick', eye: 'x' }) };
  const bluebottle = [0, 1].map(s => small(12, 16, p => {
    p.oval(6, 3, 5, 3, '#7ac8f4'); p.r(3, 1, 3, 1, '#d8f4ff'); p.r(9, 0, 2, 2, '#3a7ad0');
    for (const x of [3, 6, 9]) for (let y = 6; y < 16; y += 2) p.r(x + ((y / 2 + s + x) % 2 ? 1 : 0), y, 1, 2, '#2a5ab0');
    p.r(0, 2, 3, 2, KHC.mustard);
  }));
  const buoy = small(9, 9, p => { p.oval(4, 4, 4, 4, KHC.magenta); p.r(0, 3, 9, 2, KHC.cream); p.r(2, 1, 2, 1, '#ff9ccc'); });
  const jetski = [0, 1].map(s => small(28, 11, p => {
    p.r(2, 5, 24, 4, '#f4f4f4'); p.r(0, 6, 4, 2, '#f4f4f4'); p.r(4, 8, 22, 2, KHC.magenta); p.r(24, 3, 4, 3, '#f4f4f4');
    p.r(10, 2, 8, 3, '#3a3a46'); p.r(19, 0, 2, 5, '#3a3a46'); p.r(17, 0, 6, 1, '#3a3a46');
    p.r(13, 6, 7, 2, KHC.mustard); for (let x = 0; x < 6; x += 2) p.r(x + s, 9, 2, 2, '#d8f4ff');
  }));
  const gull = [0, 1].map(s => small(16, 10, p => {
    p.r(3, 4, 9, 4, '#f4f4f4'); p.r(11, 3, 3, 3, '#f4f4f4'); p.r(14, 4, 2, 1, '#f0a030'); p.r(12, 3, 1, 1, INK);
    if (s) { p.r(4, 0, 6, 4, '#d8dde4'); } else { p.r(4, 7, 6, 3, '#d8dde4'); }
    p.r(0, 5, 3, 2, '#d8dde4'); p.r(5, 8, 4, 2, KHC.mustard);
  }));
  const shell = small(8, 7, p => { p.oval(4, 4, 4, 3, '#f8c8c0'); for (const x of [1, 3, 5]) p.r(x + 1, 2, 1, 4, '#e09088'); p.r(3, 6, 3, 1, '#e09088'); });
  const contract = small(9, 11, p => { p.r(0, 0, 9, 11, MET.paper); for (let y = 2; y < 9; y += 2) p.r(1, y, 6, 1, MET.line); p.oval(6, 8, 2, 2, MET.red); });
  const shark = (o) => small(54, 26, p => {
    const lean = o.lean || 0, open = o.mouth;
    // tail
    p.r(0, 3 + (o.flick ? 2 : 0), 6, 8, '#6a7a8a'); p.r(0, 14 - (o.flick ? 2 : 0), 6, 8, '#6a7a8a'); p.r(4, 9, 6, 8, '#7a8a9a');
    // body
    p.oval(28, 13, 20, 9, '#8a9aaa'); p.oval(30, 17, 16, 4, '#e8eef2');
    p.r(22, 0, 8, 6, '#7a8a9a'); p.r(24, -2 + 2, 4, 2, '#7a8a9a'); // dorsal fin
    // the suit: jacket + magenta tie
    p.r(14, 6, 18, 14, KHC.navy); p.r(14, 6, 18, 2, '#4a5468'); p.r(22, 8, 4, 10, '#f8fbf4'); p.r(23, 9, 2, 8, KHC.magenta); p.r(22, 8, 4, 2, KHC.magenta);
    // head
    p.r(44, 9, 2, 2, '#ffffff'); p.r(45, 10, 1, 1, o.angry ? MET.red : INK); p.r(42, 7, 5, 1, INK);
    if (open) { p.r(40, 15, 13, 6, '#5a1a2a'); for (let x = 41; x < 52; x += 2) { p.r(x, 15, 1, 2, '#ffffff'); p.r(x, 19, 1, 2, '#ffffff'); } }
    else { p.r(40, 16, 12, 1, INK); for (let x = 41; x < 51; x += 2) p.r(x, 17, 1, 1, '#ffffff'); }
    p.r(36, 11, 1, 4, '#6a7a8a'); p.r(38, 11, 1, 4, '#6a7a8a');
  });
  return {
    oom, oomK, bluebottle, buoy, jetski, gull, shell, contract,
    shark: { swim0: shark({}), swim1: shark({ flick: 1 }), charge: shark({ mouth: 1, angry: 1 }), angry: shark({ angry: 1 }), hurt: shark({ flick: 1, mouth: 1 }) },
  };
}

function sharkPortrait() {
  const c = cv(32, 32), p = painter(c.getContext('2d'));
  p.r(0, 0, 32, 32, '#3a9ad0'); for (let y = 0; y < 32; y += 4) p.r(0, y, 32, 1, 'rgba(255,255,255,0.08)');
  p.oval(16, 14, 13, 10, '#8a9aaa'); p.oval(17, 19, 10, 4, '#e8eef2');
  p.r(20, 10, 3, 3, '#ffffff'); p.r(21, 11, 1, 1, MET.red); p.r(18, 8, 6, 1, INK);
  p.r(10, 18, 16, 4, '#5a1a2a'); for (let x = 11; x < 26; x += 2) { p.r(x, 18, 1, 2, '#ffffff'); p.r(x, 21, 1, 1, '#ffffff'); }
  p.r(4, 25, 24, 7, KHC.navy); p.r(14, 24, 4, 8, '#f8fbf4'); p.r(15, 25, 2, 7, KHC.magenta);
  outline(c); return c;
}

// ---------------------------------------------------------------- DAG DRIE: DIE N2 (top-down, driving up the screen)
function roadArt() {
  const bakkie = (k) => small(14, 24, p => {
    p.r(1, 2, 12, 21, '#f4f4f4'); p.r(2, 0, 10, 3, '#f4f4f4');              // body
    p.r(0, 3, 2, 4, INK); p.r(12, 3, 2, 4, INK); p.r(0, 17, 2, 4, INK); p.r(12, 17, 2, 4, INK); // wheels
    p.r(3, 1, 2, 1, '#fff6a0'); p.r(9, 1, 2, 1, '#fff6a0');                 // headlights
    p.r(2, 6, 10, 3, '#2a3a4a'); p.r(3, 6, 3, 1, '#8ab0d0');                // windscreen
    p.r(2, 9, 10, 3, k ? KHC.mustard : '#d8dde4');                          // cab roof
    p.r(2, 12, 10, 1, '#8a929a'); p.r(2, 13, 10, 9, '#c8ccd4');             // load bed
    p.r(3, 14, 5, 4, '#2a6ad0'); p.r(3, 14, 5, 1, '#f4f4f4');               // cooler box
    for (let y = 19; y < 22; y++) p.r(8, y, 3, 1, '#3a3a46');               // braai grid
    p.r(1, 2, 1, 19, KHC.magenta); p.r(12, 2, 1, 19, KHC.magenta);
    p.r(0, 9, 1, 3, O.sk);                                                  // Oom's arm out the window
  });
  const caravan = small(14, 22, p => {
    p.r(6, 0, 2, 4, '#5a626a');                                             // tow bar
    p.r(0, 3, 14, 19, '#f8f0dc'); p.r(0, 3, 14, 2, '#e0d4b4');
    p.r(1, 9, 12, 2, KHC.mustard); p.r(4, 6, 6, 2, '#8ab0d0'); p.r(5, 14, 4, 4, '#c8bca0');
    p.r(0, 18, 1, 3, INK); p.r(13, 18, 1, 3, INK);
  });
  const car = (body, board) => small(12, 20, p => {
    p.r(1, 1, 10, 18, body); p.r(2, 0, 8, 2, body);
    p.r(0, 3, 1, 4, INK); p.r(11, 3, 1, 4, INK); p.r(0, 13, 1, 4, INK); p.r(11, 13, 1, 4, INK);
    p.r(2, 5, 8, 3, '#2a3a4a'); p.r(2, 14, 8, 2, '#2a3a4a');
    p.r(2, 8, 8, 6, body);
    if (board) { p.r(4, -1 + 1, 4, 19, board); p.r(5, 0, 2, 19, '#ffffff55'); } // surfboard on the roof rack
    p.r(2, 19, 2, 1, '#e03838'); p.r(8, 19, 2, 1, '#e03838');
  });
  const truck = (trailer, label) => small(16, 40, p => {
    p.r(1, 0, 14, 9, '#c8ccd4'); p.r(2, 2, 12, 3, '#2a3a4a');
    p.r(0, 10, 16, 30, trailer); p.r(0, 10, 16, 1, '#ffffff44');
    for (const y of [3, 14, 24, 34]) { p.r(-0, y, 1, 4, INK); p.r(15, y, 1, 4, INK); }
    if (label) { p.r(2, 18, 12, 14, KHC.magentaDark); for (let i = 0; i < 4; i++) p.r(4 + i * 2, 20, 1, 10, KHC.cream); p.r(3, 31, 10, 1, KHC.mustard); }
  });
  return {
    bakkie: bakkie(false), bakkieK: bakkie(true), caravan,
    cars: [car('#8cbda4', '#f08a30'), car('#fef37c', null), car('#5f7680', '#30a0d0'), car('#e04848', '#f4f4f4'), car('#f8fbf4', KHC.magenta), car('#303642', '#fef37c')],
    truck: truck('#a8b0ba'), decTruck: truck(KHC.magenta, 'DEC+'),
    cone: small(5, 7, p => { p.r(1, 0, 3, 6, '#f08030'); p.r(1, 2, 3, 1, '#f4f4f4'); p.r(0, 6, 5, 1, '#f08030'); }),
    can: small(8, 10, p => { p.r(0, 2, 8, 8, '#d02828'); p.r(1, 0, 3, 3, '#d02828'); p.r(5, 0, 2, 2, '#3a3a46'); p.r(1, 4, 6, 1, '#f08080'); }),
  };
}

function robotPortrait() {
  const c = cv(32, 32), p = painter(c.getContext('2d'));
  p.r(0, 0, 32, 32, KHC.magenta); for (let y = 0; y < 32; y += 4) p.r(0, y, 32, 1, 'rgba(0,0,0,0.08)');
  p.r(9, 1, 14, 30, '#2a2e36'); p.r(8, 0, 16, 2, '#3a3e48');
  p.oval(16, 6, 4, 4, '#ff3a3a'); p.r(13, 5, 2, 1, INK); p.r(18, 5, 2, 1, INK); p.r(12, 3, 3, 1, INK); p.r(18, 3, 3, 1, INK);
  p.oval(16, 16, 4, 4, '#5a4a1a'); p.oval(16, 26, 4, 4, '#1a3a24');
  outline(c); return c;
}

// ---------------------------------------------------------------- BUILD ALL
function oomSet(k) {
  const f = o => oomFrame({ ...o, k });
  const s = {
    idle: f({}), idle2: f({ bob: 1 }),
    walk: [0, 1, 2, 3].map(i => f({ legs: 'walk' + i, bob: i % 2 })),
    jab: f({ arm: 'punch', lean: 1 }), jab2: f({ arm: 'punch', lean: 2, legs: 'walk0' }),
    windup: f({ arm: 'windup', lean: -1 }), hook: f({ arm: 'up', lean: 2, legs: 'walk2' }),
    kick: f({ legs: 'kick', lean: -2, arm: 'windup' }),
    jump: f({ legs: 'jump', arm: 'up', arm2: 'up' }), jkick: f({ legs: 'jkick', arm: 'windup', arm2: 'up', lean: -1 }),
    hurt: f({ lean: -2, eye: 'x', arm: 'up' }), reach: f({ arm: 'reach', lean: 2, bob: 2 }),
    cheer: f({ arm: 'up', arm2: 'up', eye: 'shut' }), power: f({ arm: 'up', arm2: 'up', bob: -1 }),
  };
  s.down = lying(s.hurt.c);
  return s;
}

export function buildArt() {
  const foes = {};
  for (const k of Object.keys(FOE_ART)) foes[k] = foeFrames(k);
  const loot = {};
  for (const [k, fn] of Object.entries(LOOT)) loot[k] = fn();
  return {
    oom: oomSet(false), oomK: oomSet(true), foes, loot, noodle: noodle(),
    portraits: { oom: portrait('oom'), oomK: portrait('oomK'), max: portrait('max'), till: portrait('till'), q: qPortrait(), shark: sharkPortrait(), robot: robotPortrait() },
    road: roadArt(),
    sea: seaArt(),
    tower: { oom: miniOomSet(false), oomK: miniOomSet(true), ...towerFoes() },
    mountains: mountains(), street: street(),
  };
}
