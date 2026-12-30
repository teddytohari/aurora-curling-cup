// The Amber skip: reads the house, then picks a draw, a guard, a
// freeze or a take-out, with human-sized error on weight and line.
import { HOUSE, SHEET, PHYS, STONE_R, clamp, dist } from './config.js';

function speedToReach(distance, extra = 0) {
  return Math.sqrt(2 * PHYS.friction * Math.max(distance, 1)) + extra;
}

// Plan one delivery. Returns {angle, speed, spin, call} where call is
// the skip's shouted shot name, shown on screen.
export function planShot(stones, team, stonesLeft, rng) {
  const live = stones.filter(s => s.live);
  const mine = live.filter(s => s.team === team);
  const theirs = live.filter(s => s.team !== team);
  const inHouse = s => dist(s.x, s.y, HOUSE.x, HOUSE.y) <= HOUSE.r12 + STONE_R;
  const bestTheirs = theirs.filter(inHouse)
    .sort((a, b) => dist(a.x, a.y, HOUSE.x, HOUSE.y) - dist(b.x, b.y, HOUSE.x, HOUSE.y))[0];
  const bestMine = mine.filter(inHouse)
    .sort((a, b) => dist(a.x, a.y, HOUSE.x, HOUSE.y) - dist(b.x, b.y, HOUSE.x, HOUSE.y))[0];
  const err = (scale) => (rng() + rng() - 1) * scale;
  const from = { x: SHEET.hackX, y: SHEET.cy };

  let target, speed, call;
  const losing = bestTheirs && (!bestMine ||
    dist(bestTheirs.x, bestTheirs.y, HOUSE.x, HOUSE.y) < dist(bestMine.x, bestMine.y, HOUSE.x, HOUSE.y));
  if (losing && stonesLeft <= 3 && rng() < 0.8) {
    // Take-out: hit the shot stone with peel weight.
    target = { x: bestTheirs.x, y: bestTheirs.y };
    speed = speedToReach(dist(from.x, from.y, target.x, target.y), 190);
    call = 'TAKE-OUT!';
  } else if (bestMine && !losing && stonesLeft > 2 && rng() < 0.55) {
    // Guard the shot stone.
    target = { x: HOUSE.x - HOUSE.r12 - 70, y: bestMine.y + err(30) };
    speed = speedToReach(dist(from.x, from.y, target.x, target.y), -8);
    call = 'GUARD!';
  } else if (bestTheirs && rng() < 0.4) {
    // Freeze onto their stone.
    target = { x: bestTheirs.x - STONE_R * 2 - 4, y: bestTheirs.y };
    speed = speedToReach(dist(from.x, from.y, target.x, target.y), 6);
    call = 'FREEZE!';
  } else {
    // Draw to the button, shaded to the open side.
    const shade = bestMine ? -Math.sign(bestMine.y - HOUSE.y || 1) * 34 : err(40);
    target = { x: HOUSE.x + err(26), y: HOUSE.y + shade + err(22) };
    speed = speedToReach(dist(from.x, from.y, target.x, target.y), 4);
    call = 'DRAW TO THE BUTTON!';
  }
  const spin = rng() < 0.5 ? -0.8 : 0.8;
  // Aim off for the curl the stone will take on the way.
  const aimY = target.y - spin * 46;
  const angle = Math.atan2(aimY - from.y, target.x - from.x) + err(0.0035);
  return {
    angle,
    speed: clamp(speed + err(13), PHYS.minThrow, PHYS.maxThrow),
    spin,
    call,
  };
}

// Score an end: the team with the closest stone scores one for each of
// its stones closer than the opponent's best. Returns [team, points]
// or [-1, 0] for a blank end.
export function scoreEnd(stones) {
  const inHouse = stones.filter(s => s.live && dist(s.x, s.y, HOUSE.x, HOUSE.y) <= HOUSE.r12 + STONE_R)
    .sort((a, b) => dist(a.x, a.y, HOUSE.x, HOUSE.y) - dist(b.x, b.y, HOUSE.x, HOUSE.y));
  if (!inHouse.length) return [-1, 0];
  const winner = inHouse[0].team;
  let points = 0;
  for (const s of inHouse) {
    if (s.team !== winner) break;
    points++;
  }
  return [winner, points];
}
