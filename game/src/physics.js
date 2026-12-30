// Stone physics: sliding friction, curl from rotation, sweeping that
// lengthens the shot and straightens the line, and stone collisions.
import { SHEET, STONE_R, PHYS } from './config.js';

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, angle: 0, moving: false, live: true, thrown: false };
}

export function launch(stone, angle, speed, spin) {
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.spin = spin; // -1 (curls up) .. +1 (curls down)
  stone.moving = true;
  stone.thrown = true;
}

export function speedOf(s) { return Math.hypot(s.vx, s.vy); }

// Advance every live stone by dt seconds. `sweeping` applies to the
// stone currently being delivered. Returns true while anything moves.
export function stepStones(stones, dt, sweeping, active) {
  let anyMoving = false;
  for (const s of stones) {
    if (!s.live || !s.moving) continue;
    anyMoving = true;
    const sp = speedOf(s);
    if (sp > 0) {
      const ux = s.vx / sp, uy = s.vy / sp;
      const fric = (sweeping && s === active) ? PHYS.sweepFriction : PHYS.friction;
      // Curl: lateral acceleration, stronger as the stone slows.
      const curlScale = (sweeping && s === active) ? PHYS.sweepCurlScale : 1;
      const curl = PHYS.curlAccel * s.spin * curlScale * Math.min(1.6, 260 / Math.max(sp, 60));
      s.vx += (-uy * curl - ux * fric) * dt;
      s.vy += (ux * curl - uy * fric) * dt;
      if (speedOf(s) < PHYS.stopSpeed || (s.vx * ux + s.vy * uy) <= 0) {
        s.vx = 0; s.vy = 0; s.moving = false;
      }
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.angle += s.spin * dt * 2.2;
    // Out of play: side boards, or fully past the back line.
    if (s.y < SHEET.top + STONE_R * 0.4 || s.y > SHEET.bottom - STONE_R * 0.4 ||
        s.x > SHEET.right + STONE_R || s.x < SHEET.left - STONE_R) {
      s.live = false; s.moving = false; s.vx = 0; s.vy = 0;
    }
  }
  collide(stones);
  return stones.some(s => s.live && s.moving) || anyMoving && stones.some(s => s.live && s.moving);
}

// Equal-mass elastic collisions with a little energy loss.
function collide(stones) {
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (!a.live) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (!b.live) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = STONE_R * 2;
      if (d === 0 || d >= min) continue;
      const nx = dx / d, ny = dy / d;
      const push = (min - d) / 2;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
      const rvn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rvn < 0) {
        const impulse = -(1 + PHYS.restitution) * rvn / 2;
        a.vx -= impulse * nx; a.vy -= impulse * ny;
        b.vx += impulse * nx; b.vy += impulse * ny;
        a.moving = speedOf(a) >= PHYS.stopSpeed;
        b.moving = speedOf(b) >= PHYS.stopSpeed;
        if (a.moving && a.spin === 0) a.spin = 0.25;
        if (b.moving && b.spin === 0) b.spin = -0.25;
      }
    }
  }
}

// Hog-line rule, simplified: a delivered stone that stops short of the
// hog line without touching another stone is removed.
export function applyHogRule(stone, touchedStone) {
  if (stone.live && stone.thrown && !touchedStone && stone.x + STONE_R < SHEET.hogX) {
    stone.live = false;
    return true;
  }
  return false;
}
