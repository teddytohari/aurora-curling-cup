// All drawing: the ice sheet from above, the house rings, stones with
// handles, sweepers and their brush trail, and a big readable HUD with
// end, hammer and score — the things a screenshot must show at a glance.
import { VIEW, SHEET, HOUSE, STONE_R, TEAMS, ENDS, STONES_PER_END } from './config.js';

export function drawScene(ctx, g, now) {
  drawArena(ctx, now);
  drawSheet(ctx);
  drawHouse(ctx);
  drawAim(ctx, g);
  drawBrushTrail(ctx, g);
  for (const s of g.stones) if (s.live) drawStone(ctx, s);
  if (g.active && g.active.live && g.phase === 'sliding') drawSweepers(ctx, g, now);
  drawHud(ctx, g);
  if (g.banner) drawBanner(ctx, g.banner);
  if (g.phase === 'title') drawTitle(ctx, g);
  if (g.phase === 'endScore') drawEndCard(ctx, g);
  if (g.phase === 'final') drawFinalCard(ctx, g);
}

function drawArena(ctx, now) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, '#123a63'); grad.addColorStop(1, '#0a2038');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Aurora ribbons over the rink boards.
  ctx.save(); ctx.globalAlpha = 0.16;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    const base = 26 + i * 22, amp = 12 + i * 5;
    for (let x = 0; x <= VIEW.w; x += 16) {
      const y = base + Math.sin(x / 190 + now / 2400 + i * 1.7) * amp;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.strokeStyle = ['#37e0a0', '#3fb7ff', '#b07aff'][i];
    ctx.lineWidth = 9 - i * 2; ctx.stroke();
  }
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSheet(ctx) {
  const { left, right, top, bottom, cy } = SHEET;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
  roundRect(ctx, left - 14, top - 14, right - left + 28, bottom - top + 28, 18);
  ctx.fillStyle = '#7fb2d9'; ctx.fill();
  ctx.restore();
  const ice = ctx.createLinearGradient(left, top, right, bottom);
  ice.addColorStop(0, '#eef7fc'); ice.addColorStop(0.55, '#dceef7'); ice.addColorStop(1, '#cfe6f4');
  roundRect(ctx, left, top, right - left, bottom - top, 10);
  ctx.fillStyle = ice; ctx.fill();
  // Pebble sparkle, fixed pattern so screenshots stay identical.
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  for (let i = 0; i < 260; i++) {
    const x = left + ((i * 173) % (right - left));
    const y = top + ((i * 269) % (bottom - top));
    ctx.fillRect(x, y, 2, 2);
  }
  // Lines: hog, tee, back, centre.
  ctx.strokeStyle = 'rgba(30,90,150,.5)'; ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  line(ctx, left + 6, cy, right - 6, cy);
  ctx.setLineDash([]);
  ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 7;
  line(ctx, SHEET.hogX, top + 4, SHEET.hogX, bottom - 4);
  ctx.fillStyle = '#c0392b';
  ctx.font = 'bold 15px Arial'; ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', SHEET.hogX + 52, top + 24);
  ctx.strokeStyle = 'rgba(30,90,150,.65)'; ctx.lineWidth = 3;
  line(ctx, SHEET.teeX, top + 4, SHEET.teeX, bottom - 4);
  line(ctx, SHEET.backX, top + 4, SHEET.backX, bottom - 4);
  // The hack.
  ctx.fillStyle = '#23405e';
  roundRect(ctx, SHEET.hackX - 26, cy - 30, 16, 60, 5); ctx.fill();
  ctx.fillStyle = '#d7263d';
  roundRect(ctx, SHEET.hackX - 22, cy - 26, 8, 20, 3); ctx.fill();
  roundRect(ctx, SHEET.hackX - 22, cy + 6, 8, 20, 3); ctx.fill();
  ctx.fillStyle = '#23405e'; ctx.font = 'bold 15px Arial';
  ctx.fillText('HACK', SHEET.hackX - 18, top + 24);
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

function drawHouse(ctx) {
  const rings = [
    [HOUSE.r12, '#2b6cb0'], [HOUSE.r8, '#ffffff'],
    [HOUSE.r4, '#d7263d'], [HOUSE.button, '#ffffff'],
  ];
  for (const [r, color] of rings) {
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = 'rgba(20,50,80,.35)'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#23405e'; ctx.fill();
  ctx.fillStyle = '#23405e'; ctx.font = 'bold 16px Arial'; ctx.textAlign = 'center';
  ctx.fillText('THE HOUSE', HOUSE.x, HOUSE.y - HOUSE.r12 - 14);
}

function drawStone(ctx, s) {
  const t = TEAMS[s.team];
  ctx.save();
  ctx.beginPath(); ctx.ellipse(s.x + 3, s.y + 5, STONE_R, STONE_R * 0.92, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(20,50,80,.30)'; ctx.fill();
  const body = ctx.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, STONE_R + 2);
  body.addColorStop(0, '#f4f7fa'); body.addColorStop(0.7, '#b9c6d2'); body.addColorStop(1, '#7e93a6');
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R, 0, Math.PI * 2);
  ctx.fillStyle = body; ctx.fill();
  ctx.strokeStyle = '#5a7186'; ctx.lineWidth = 2; ctx.stroke();
  // Coloured running band and handle, rotated by the stone's spin.
  ctx.translate(s.x, s.y); ctx.rotate(s.angle);
  ctx.beginPath(); ctx.arc(0, 0, STONE_R - 4, 0, Math.PI * 2);
  ctx.strokeStyle = t.color; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = t.dark;
  roundRect(ctx, -11, -4, 22, 8, 4); ctx.fill();
  ctx.fillStyle = t.light;
  roundRect(ctx, -11, -4, 22, 3, 2); ctx.fill();
  ctx.restore();
}

function drawAim(ctx, g) {
  if (g.phase !== 'aim' && g.phase !== 'charge') return;
  const s = g.active;
  if (!s) return;
  const spin = g.spin;
  // Predicted curling path.
  ctx.save();
  ctx.strokeStyle = TEAMS[s.team].color; ctx.lineWidth = 4; ctx.setLineDash([12, 9]);
  ctx.beginPath();
  let x = s.x, y = s.y;
  const speed = 430;
  let vx = Math.cos(g.aimAngle) * speed, vy = Math.sin(g.aimAngle) * speed;
  ctx.moveTo(x, y);
  for (let i = 0; i < 90; i++) {
    const sp = Math.hypot(vx, vy); if (sp < 30) break;
    const ux = vx / sp, uy = vy / sp;
    const curl = 26 * spin * Math.min(1.6, 260 / Math.max(sp, 60));
    vx += (-uy * curl - ux * 62) * 0.09;
    vy += (ux * curl - uy * 62) * 0.09;
    x += vx * 0.09; y += vy * 0.09;
    ctx.lineTo(x, y);
    if (x > SHEET.right) break;
  }
  ctx.stroke(); ctx.setLineDash([]);
  ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2);
  ctx.strokeStyle = TEAMS[s.team].dark; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
}

function drawBrushTrail(ctx, g) {
  for (const p of g.trail) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life) * 0.5;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x - 16, p.y + p.side); ctx.lineTo(p.x + 16, p.y - p.side);
    ctx.stroke();
    ctx.restore();
  }
}

function drawSweepers(ctx, g, now) {
  const s = g.active;
  const t = TEAMS[s.team];
  for (const side of [-1, 1]) {
    const bx = s.x + 34, by = s.y + side * 34;
    const sway = Math.sin(now / 90 + side) * (g.sweeping ? 9 : 3);
    // Broom head sweeping the ice ahead of the stone.
    ctx.save();
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    line(ctx, bx + 26, by + side * 22, bx + sway, by - side * 6);
    ctx.fillStyle = g.sweeping ? '#ffd76a' : '#e8c766';
    roundRect(ctx, bx + sway - 20, by - side * 6 - 6, 40, 12, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(120,80,20,.7)'; ctx.lineWidth = 2;
    for (let i = -3; i <= 3; i++) line(ctx, bx + sway + i * 6, by - side * 6 - 6, bx + sway + i * 6, by - side * 6 + 6);
    // Sweeper figure.
    ctx.beginPath(); ctx.arc(bx + 34, by + side * 30, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#f2c9a0'; ctx.fill();
    ctx.beginPath(); ctx.arc(bx + 34, by + side * 30, 11, Math.PI, Math.PI * 2);
    ctx.fillStyle = t.color; ctx.fill();
    ctx.fillStyle = t.dark;
    roundRect(ctx, bx + 22, by + side * 30 + 8, 24, 26, 8); ctx.fill();
    ctx.restore();
  }
  if (g.sweeping) {
    ctx.fillStyle = '#0b5fa5'; ctx.font = '900 30px Arial'; ctx.textAlign = 'center';
    ctx.fillText('SWEEP! SWEEP!', s.x + 60, s.y - 64);
  }
}

function drawHud(ctx, g) {
  // Top scoreboard bar.
  ctx.save();
  roundRect(ctx, 40, 18, VIEW.w - 80, 86, 14);
  ctx.fillStyle = 'rgba(8,28,48,.92)'; ctx.fill();
  ctx.strokeStyle = 'rgba(140,200,255,.5)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9fd0ff'; ctx.font = 'bold 17px Arial';
  ctx.fillText('AURORA CURLING CUP', VIEW.w / 2, 44);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 40px Arial';
  ctx.fillText(`END ${g.end} / ${ENDS}`, VIEW.w / 2, 90);
  for (const t of TEAMS) {
    const x = t.id === 0 ? 300 : VIEW.w - 300;
    ctx.fillStyle = t.color;
    roundRect(ctx, x - 150, 30, 300, 62, 10); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = '900 30px Arial';
    ctx.fillText(`${t.name}  ${g.score[t.id]}`, x, 72);
    if (g.hammer === t.id) {
      ctx.font = '26px Arial';
      ctx.fillText('🔨', x + 128, 58);
      ctx.font = '900 15px Arial'; ctx.fillStyle = '#ffe9a8';
      ctx.fillText('HAMMER', x + 196, 72);
    }
    // Stones still to throw this end, as pips.
    const left = STONES_PER_END - g.thrown[t.id];
    for (let i = 0; i < STONES_PER_END; i++) {
      const px = x - 84 + i * 24, py = 122;
      ctx.beginPath(); ctx.arc(px, py, 8, 0, Math.PI * 2);
      ctx.fillStyle = i < left ? t.light : 'rgba(255,255,255,.18)';
      ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1; ctx.stroke();
    }
  }
  ctx.restore();
  drawPrompt(ctx, g);
}

function drawPrompt(ctx, g) {
  ctx.save(); ctx.textAlign = 'center';
  let text = '';
  if (g.phase === 'aim') text = 'Mouse aims · A/D or ←/→ set curl · HOLD mouse or SPACE to charge weight';
  if (g.phase === 'charge') text = 'Release to deliver!  Weight sets how far the stone travels';
  if (g.phase === 'sliding') text = g.turn === 0
    ? 'HOLD S or mouse to SWEEP — longer and straighter!'
    : `Amber skip calls: ${g.call || ''}`;
  if (g.phase === 'aim' || g.phase === 'charge') {
    // Weight meter.
    const w = 420, x = VIEW.w / 2 - w / 2, y = VIEW.h - 62;
    roundRect(ctx, x, y, w, 22, 11); ctx.fillStyle = 'rgba(8,28,48,.92)'; ctx.fill();
    ctx.strokeStyle = 'rgba(140,200,255,.5)'; ctx.lineWidth = 1; ctx.stroke();
    const frac = g.phase === 'charge' ? g.charge : 0;
    if (frac > 0) {
      const grad = ctx.createLinearGradient(x, 0, x + w, 0);
      grad.addColorStop(0, '#37e0a0'); grad.addColorStop(0.6, '#ffd76a'); grad.addColorStop(1, '#d7263d');
      roundRect(ctx, x + 3, y + 3, (w - 6) * frac, 16, 8); ctx.fillStyle = grad; ctx.fill();
    }
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 14px Arial';
    ctx.fillText(frac > 0.82 ? 'PEEL WEIGHT' : frac > 0.45 ? 'DRAW WEIGHT' : 'WEIGHT', VIEW.w / 2, y + 16);
    ctx.font = 'bold 19px Arial';
    ctx.fillText(g.spin < 0 ? 'CURL ↺ in-turn' : 'CURL ↻ out-turn', VIEW.w / 2 + 330, y + 16);
  }
  if (text) {
    ctx.font = 'bold 21px Arial';
    ctx.fillStyle = 'rgba(8,28,48,.85)';
    const tw = ctx.measureText(text).width + 36;
    roundRect(ctx, VIEW.w / 2 - tw / 2, VIEW.h - 34, tw, 30, 15); ctx.fill();
    ctx.fillStyle = '#eaf4ff'; ctx.fillText(text, VIEW.w / 2, VIEW.h - 12);
  }
  ctx.restore();
}

function drawBanner(ctx, text) {
  ctx.save(); ctx.textAlign = 'center';
  ctx.font = '900 36px Arial';
  const tw = ctx.measureText(text).width + 52;
  roundRect(ctx, VIEW.w / 2 - tw / 2, 140, tw, 54, 16);
  ctx.fillStyle = 'rgba(8,28,48,.92)'; ctx.fill();
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.fillText(text, VIEW.w / 2, 178);
  ctx.restore();
}

function card(ctx, w, h) {
  roundRect(ctx, VIEW.w / 2 - w / 2, VIEW.h / 2 - h / 2, w, h, 20);
  ctx.fillStyle = 'rgba(8,28,48,.94)'; ctx.fill();
  ctx.strokeStyle = 'rgba(140,200,255,.6)'; ctx.lineWidth = 3; ctx.stroke();
}

function drawTitle(ctx, g) {
  ctx.save(); ctx.textAlign = 'center';
  card(ctx, 760, 330);
  ctx.fillStyle = '#9fd0ff'; ctx.font = 'bold 24px Arial';
  ctx.fillText('❄  AURORA CURLING CUP  ❄', VIEW.w / 2, VIEW.h / 2 - 108);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 58px Arial';
  ctx.fillText('Curling under the lights', VIEW.w / 2, VIEW.h / 2 - 42);
  ctx.font = '24px Arial'; ctx.fillStyle = '#cfe6f7';
  ctx.fillText(`${ENDS} ends · 8 stones each · closest stone scores`, VIEW.w / 2, VIEW.h / 2 + 6);
  ctx.fillText('You skip CRIMSON against the Amber AI.', VIEW.w / 2, VIEW.h / 2 + 42);
  ctx.fillStyle = '#ffd76a'; ctx.font = '900 30px Arial';
  ctx.fillText('CLICK OR PRESS SPACE TO PLAY', VIEW.w / 2, VIEW.h / 2 + 108);
  ctx.restore();
}

function drawEndCard(ctx, g) {
  ctx.save(); ctx.textAlign = 'center';
  card(ctx, 680, 300);
  ctx.fillStyle = '#9fd0ff'; ctx.font = 'bold 24px Arial';
  ctx.fillText(`END ${g.end} COMPLETE`, VIEW.w / 2, VIEW.h / 2 - 92);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 46px Arial';
  ctx.fillText(g.endText, VIEW.w / 2, VIEW.h / 2 - 30);
  ctx.font = '900 54px Arial';
  ctx.fillStyle = TEAMS[0].light;
  ctx.fillText(`${g.score[0]}`, VIEW.w / 2 - 120, VIEW.h / 2 + 52);
  ctx.fillStyle = '#ffffff'; ctx.fillText('—', VIEW.w / 2, VIEW.h / 2 + 52);
  ctx.fillStyle = TEAMS[1].light;
  ctx.fillText(`${g.score[1]}`, VIEW.w / 2 + 120, VIEW.h / 2 + 52);
  ctx.font = 'bold 20px Arial'; ctx.fillStyle = '#cfe6f7';
  ctx.fillText(`CRIMSON        AMBER · hammer to ${TEAMS[g.hammer].name}`, VIEW.w / 2, VIEW.h / 2 + 92);
  ctx.fillStyle = '#ffd76a'; ctx.font = '900 24px Arial';
  ctx.fillText('CLICK FOR NEXT END', VIEW.w / 2, VIEW.h / 2 + 132);
  ctx.restore();
}

function drawFinalCard(ctx, g) {
  ctx.save(); ctx.textAlign = 'center';
  card(ctx, 760, 340);
  const winner = g.score[0] === g.score[1] ? -1 : (g.score[0] > g.score[1] ? 0 : 1);
  ctx.fillStyle = '#ffd76a'; ctx.font = '900 34px Arial';
  ctx.fillText('🏆 FINAL RESULT 🏆', VIEW.w / 2, VIEW.h / 2 - 104);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 56px Arial';
  ctx.fillText(winner === -1 ? 'A DRAW ON THE ICE' :
    winner === 0 ? 'CRIMSON TAKES THE CUP!' : 'AMBER TAKES THE CUP', VIEW.w / 2, VIEW.h / 2 - 34);
  ctx.font = '900 64px Arial';
  ctx.fillStyle = TEAMS[0].light; ctx.fillText(`${g.score[0]}`, VIEW.w / 2 - 120, VIEW.h / 2 + 56);
  ctx.fillStyle = '#ffffff'; ctx.fillText('—', VIEW.w / 2, VIEW.h / 2 + 56);
  ctx.fillStyle = TEAMS[1].light; ctx.fillText(`${g.score[1]}`, VIEW.w / 2 + 120, VIEW.h / 2 + 56);
  ctx.font = 'bold 21px Arial'; ctx.fillStyle = '#cfe6f7';
  ctx.fillText('CRIMSON              AMBER', VIEW.w / 2, VIEW.h / 2 + 94);
  ctx.fillStyle = '#ffd76a'; ctx.font = '900 26px Arial';
  ctx.fillText('CLICK TO PLAY AGAIN', VIEW.w / 2, VIEW.h / 2 + 140);
  ctx.restore();
}
