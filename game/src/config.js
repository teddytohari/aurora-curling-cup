// Aurora Curling Cup — sheet geometry and tuning constants.
// The sheet runs left (hack) to right (house), seen from above.
export const VIEW = { w: 1280, h: 720 };
export const SHEET = {
  left: 70, right: 1210, top: 150, bottom: 640,
  hackX: 150, hogX: 430, teeX: 1010, backX: 1150,
};
SHEET.cy = (SHEET.top + SHEET.bottom) / 2;
export const HOUSE = { x: SHEET.teeX, y: SHEET.cy, r12: 150, r8: 100, r4: 52, button: 18 };
export const STONE_R = 17;
export const ENDS = 6;
export const STONES_PER_END = 8;
export const TEAMS = [
  { id: 0, name: 'CRIMSON', short: 'CRI', color: '#d7263d', dark: '#8f1224', light: '#ff7a8a' },
  { id: 1, name: 'AMBER', short: 'AMB', color: '#f4b41a', dark: '#9a6d05', light: '#ffd76a' },
];
// Physics in pixels / second. A draw that just reaches the tee needs
// v = sqrt(2 * friction * distance) with the numbers below.
export const PHYS = {
  friction: 62,          // px/s^2, plain ice deceleration
  sweepFriction: 40,     // px/s^2 while sweeping hard
  curlAccel: 26,         // lateral px/s^2 at full spin, scaled by spin
  sweepCurlScale: 0.35,  // sweeping straightens the line
  restitution: 0.92,     // stone-on-stone bounciness
  stopSpeed: 4,          // below this a stone is at rest
  minThrow: 300, maxThrow: 780,
};
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
