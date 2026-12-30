// Aurora Curling Cup — game flow: aim, charge weight, deliver, sweep,
// alternate stones with the Amber AI, score each end, hammer switches.
import { VIEW, SHEET, HOUSE, PHYS, ENDS, STONES_PER_END, TEAMS, mulberry32, clamp } from './config.js';
import { makeStone, launch, stepStones, applyHogRule, speedOf } from './physics.js';
import { planShot, scoreEnd } from './ai.js';
import { drawScene } from './render.js';

const canvas = document.getElementById('ice');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const rng = mulberry32(Number(params.get('seed') || 7));

const g = {
  phase: 'title', // title | aim | charge | sliding | endScore | final
  stones: [], active: null, turn: 0, hammer: 1,
  end: 1, score: [0, 0], thrown: [0, 0],
  aimAngle: 0, spin: 0.8, charge: 0, chargeDir: 1,
  sweeping: false, trail: [], banner: '', bannerUntil: 0,
  call: '', endText: '', aiAt: 0, touched: false,
};
window.__game = g; // handy for automated play-tests

function fitCanvas() {
  const scale = Math.min(innerWidth / VIEW.w, innerHeight / VIEW.h);
  canvas.style.width = `${VIEW.w * scale}px`;
  canvas.style.height = `${VIEW.h * scale}px`;
}
addEventListener('resize', fitCanvas); fitCanvas();

function banner(text, ms = 1800) {
  g.banner = text; g.bannerUntil = performance.now() + ms;
}

function startMatch() {
  g.score = [0, 0]; g.end = 1; g.hammer = 1;
  startEnd();
}

function startEnd() {
  g.stones = []; g.thrown = [0, 0]; g.trail = [];
  g.turn = 1 - g.hammer; // hammer team throws last
  banner(`END ${g.end} — ${TEAMS[g.hammer].name} HAS THE HAMMER 🔨`, 2200);
  nextStone();
}

function nextStone() {
  if (g.thrown[0] >= STONES_PER_END && g.thrown[1] >= STONES_PER_END) return finishEnd();
  const stone = makeStone(g.turn, SHEET.hackX, SHEET.cy);
  g.stones.push(stone);
  g.active = stone;
  g.touched = false;
  g.charge = 0; g.chargeDir = 1;
  g.aimAngle = Math.atan2(HOUSE.y - SHEET.cy, HOUSE.x - SHEET.hackX);
  if (g.turn === 0) {
    g.phase = 'aim';
  } else {
    g.phase = 'sliding';
    g.aiAt = performance.now() + 900;
    const plan = planShot(g.stones.filter(s => s !== stone), 1,
      STONES_PER_END - g.thrown[1], rng);
    g.aiPlan = plan; g.call = plan.call;
  }
}

function deliver(angle, speed, spin) {
  launch(g.active, angle, speed, spin);
  g.thrown[g.turn]++;
  g.phase = 'sliding';
  g.aiAt = 0;
}

function finishEnd() {
  const [winner, points] = scoreEnd(g.stones);
  if (winner === -1) {
    g.endText = 'BLANK END — no score';
  } else {
    g.score[winner] += points;
    g.endText = `${TEAMS[winner].name} SCORES ${points}`;
    g.hammer = 1 - winner;
  }
  g.phase = g.end >= ENDS ? 'final' : 'endScore';
}

function advance() {
  if (g.phase === 'title' || g.phase === 'final') return startMatch();
  if (g.phase === 'endScore') { g.end++; return startEnd(); }
}

// ---- input -------------------------------------------------------------
const mouse = { x: HOUSE.x, y: HOUSE.y, down: false };
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * VIEW.w, y: (e.clientY - r.top) / r.height * VIEW.h };
}
canvas.addEventListener('mousemove', e => { Object.assign(mouse, toGame(e)); });
canvas.addEventListener('mousedown', e => {
  Object.assign(mouse, toGame(e)); mouse.down = true;
  if (g.phase === 'title' || g.phase === 'endScore' || g.phase === 'final') return advance();
  if (g.phase === 'aim') { g.phase = 'charge'; g.charge = 0; g.chargeDir = 1; }
});
addEventListener('mouseup', () => {
  mouse.down = false;
  if (g.phase === 'charge') {
    const speed = PHYS.minThrow + g.charge * (PHYS.maxThrow - PHYS.minThrow);
    deliver(g.aimAngle, speed, g.spin);
  }
});
const keys = {};
addEventListener('keydown', e => {
  keys[e.key.toLowerCase()] = true;
  if (e.key === ' ') {
    e.preventDefault();
    if (g.phase === 'title' || g.phase === 'endScore' || g.phase === 'final') advance();
    else if (g.phase === 'aim') { g.phase = 'charge'; g.charge = 0; g.chargeDir = 1; }
  }
  if (e.key.toLowerCase() === 'a' || e.key === 'ArrowLeft') g.spin = -0.8;
  if (e.key.toLowerCase() === 'd' || e.key === 'ArrowRight') g.spin = 0.8;
});
addEventListener('keyup', e => {
  keys[e.key.toLowerCase()] = false;
  if (e.key === ' ' && g.phase === 'charge') {
    const speed = PHYS.minThrow + g.charge * (PHYS.maxThrow - PHYS.minThrow);
    deliver(g.aimAngle, speed, g.spin);
  }
});

// ---- main loop -----------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (g.banner && now > g.bannerUntil) g.banner = '';
  g.sweeping = g.phase === 'sliding' && g.turn === 0 && (keys['s'] || mouse.down);

  if (g.phase === 'aim' || g.phase === 'charge') {
    g.aimAngle = clamp(Math.atan2(mouse.y - SHEET.cy, Math.max(mouse.x, SHEET.hackX + 60) - SHEET.hackX), -0.32, 0.32);
  }
  if (g.phase === 'charge') {
    g.charge += g.chargeDir * dt * 0.85;
    if (g.charge >= 1) { g.charge = 1; g.chargeDir = -1; }
    if (g.charge <= 0) { g.charge = 0; g.chargeDir = 1; }
  }
  if (g.phase === 'sliding' && g.aiAt && now >= g.aiAt && g.aiPlan) {
    const p = g.aiPlan; g.aiPlan = null;
    banner(`AMBER: ${p.call}`, 1400);
    deliver(p.angle, p.speed, p.spin);
  }
  if (g.phase === 'sliding') {
    const before = g.stones.map(s => speedOf(s));
    stepStones(g.stones, dt, g.sweeping, g.active);
    g.stones.forEach((s, i) => {
      if (s !== g.active && before[i] === 0 && speedOf(s) > 0) g.touched = true;
    });
    if (g.active && g.active.live && speedOf(g.active) > 60) {
      g.trail.push({ x: g.active.x + 34, y: g.active.y, side: (g.trail.length % 2 ? 14 : -14), life: 1 });
      if (g.trail.length > 90) g.trail.shift();
    }
    const settled = g.active && g.thrown[g.turn] > 0 && !g.aiAt &&
      g.stones.every(s => !s.live || !s.moving);
    if (settled) {
      if (applyHogRule(g.active, g.touched)) banner('HOGGED! Stone removed', 1600);
      g.turn = 1 - g.turn;
      nextStone();
    }
  }
  for (const p of g.trail) p.life -= dt * 0.55;
  g.trail = g.trail.filter(p => p.life > 0);
  drawScene(ctx, g, now);
  requestAnimationFrame(frame);
}

// ---- screenshot states (?shot=play|house|end|title) ----------------------
function place(team, x, y, angle = 0.4) {
  const s = makeStone(team, x, y);
  s.thrown = true; s.angle = angle;
  g.stones.push(s);
  return s;
}
function shotState(name) {
  g.end = 3; g.score = [4, 3]; g.hammer = 0;
  g.thrown = [5, 5];
  place(0, HOUSE.x - 30, HOUSE.y - 44, 0.7);          // crimson shot stone
  place(1, HOUSE.x + 62, HOUSE.y + 38, 2.1);          // amber counting second
  place(0, HOUSE.x - 118, HOUSE.y + 66, 1.2);
  place(1, HOUSE.x - 196, HOUSE.y - 8, 2.8);          // amber guard
  place(0, HOUSE.x - 262, HOUSE.y + 30, 0.2);         // crimson guard
  place(1, HOUSE.x + 96, HOUSE.y - 84, 1.9);
  place(0, HOUSE.x - 70, HOUSE.y + 118, 2.6);
  if (name === 'play') {
    // Crimson stone sliding in, sweepers working, brush trail behind.
    const s = place(0, 580, SHEET.cy + 64, 0.9);
    s.vx = 190; s.vy = -12; s.spin = -0.8; s.moving = true;
    g.active = s; g.turn = 0; g.phase = 'sliding'; g.sweeping = true;
    g.thrown = [6, 5];
    for (let i = 0; i < 26; i++) {
      g.trail.push({ x: 580 - i * 13, y: SHEET.cy + 64 + i * 1.1, side: i % 2 ? 14 : -14, life: 1 - i / 30 });
    }
    banner('END 3 — CRIMSON DRAWING TO THE BUTTON', 99999);
  } else if (name === 'house') {
    const s = place(1, SHEET.hackX, SHEET.cy, 0);
    g.active = s; g.turn = 1; g.phase = 'aim';
    g.aimAngle = Math.atan2(HOUSE.y - 30 - SHEET.cy, HOUSE.x - SHEET.hackX);
    g.spin = 0.8; g.thrown = [5, 5];
    banner('AMBER TO PLAY — HAMMER WITH CRIMSON 🔨', 99999);
  } else if (name === 'end') {
    g.phase = 'endScore';
    g.endText = 'CRIMSON SCORES 2';
    g.score = [6, 3]; g.hammer = 1;
  } else {
    g.phase = 'title';
    g.end = 1; g.score = [0, 0]; g.hammer = 1; g.thrown = [0, 0];
  }
}
const shot = params.get('shot');
if (shot) shotState(shot);
requestAnimationFrame(frame);
