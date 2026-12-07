// art.js — every painted pixel of Cape Morrow. All backgrounds, the sea,
// the lighthouse, the two characters and the hotspot rings are drawn here
// in code, so the game ships no image files and plays fully offline.
// Textures use a fixed-seed RNG, so a scene paints identically every frame;
// only waves, the beam and the fire move with time.
'use strict';

// Deterministic pseudo-random: same seed, same speckles, every render.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.closePath(); }

function speckle(ctx, x, y, w, h, n, seed, color, aMax) {
  const rnd = mulberry32(seed);
  ctx.save();
  for (let i = 0; i < n; i++) {
    const px = x + rnd() * w, py = y + rnd() * h, pr = 0.6 + rnd() * 2.2;
    ctx.globalAlpha = 0.08 + rnd() * aMax;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// --- sky, sea, moon -------------------------------------------------------
function paintSky(ctx, t, dawn) {
  const g = ctx.createLinearGradient(0, 0, 0, 420);
  if (dawn) {
    g.addColorStop(0, '#3a2b52'); g.addColorStop(0.55, '#8a5570'); g.addColorStop(1, '#e8a56b');
  } else {
    g.addColorStop(0, '#0a0e22'); g.addColorStop(0.55, '#1b2450'); g.addColorStop(1, '#4a3a63');
  }
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 420);
  if (!dawn) {
    const rnd = mulberry32(77);
    for (let i = 0; i < 90; i++) {
      const sx = rnd() * 1280, sy = rnd() * 300, sr = 0.5 + rnd() * 1.4;
      ctx.globalAlpha = 0.25 + rnd() * 0.65;
      ctx.fillStyle = '#dfe6ff';
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Moon, high left, with a soft halo.
    const mg = ctx.createRadialGradient(190, 110, 8, 190, 110, 70);
    mg.addColorStop(0, 'rgba(240,236,210,0.85)'); mg.addColorStop(1, 'rgba(240,236,210,0)');
    ctx.fillStyle = mg; ctx.fillRect(110, 30, 160, 160);
    ctx.fillStyle = '#efe9c8'; circle(ctx, 190, 110, 26); ctx.fill();
    ctx.fillStyle = '#d8d0a8'; circle(ctx, 182, 104, 5); ctx.fill(); circle(ctx, 198, 118, 4); ctx.fill();
  }
  speckle(ctx, 0, 0, 1280, 420, 260, 11, '#ffffff', 0.10);
}

function paintSea(ctx, t, dawn) {
  const g = ctx.createLinearGradient(0, 330, 0, 440);
  if (dawn) { g.addColorStop(0, '#7a5a72'); g.addColorStop(1, '#2c3a5e'); }
  else { g.addColorStop(0, '#27355e'); g.addColorStop(1, '#101a33'); }
  ctx.fillStyle = g; ctx.fillRect(0, 330, 1280, 130);
  // Three slow wave bands, drawn as overlapping sine ridges.
  for (let band = 0; band < 3; band++) {
    const yb = 348 + band * 30;
    ctx.beginPath();
    ctx.moveTo(0, yb);
    for (let x = 0; x <= 1280; x += 16) {
      ctx.lineTo(x, yb + Math.sin(x * 0.008 + t * (0.5 + band * 0.22) + band * 2.1) * (4 + band * 2));
    }
    ctx.lineTo(1280, yb + 14); ctx.lineTo(0, yb + 14); ctx.closePath();
    ctx.fillStyle = band === 0 ? 'rgba(150,180,230,0.20)' : 'rgba(120,150,210,0.13)';
    ctx.fill();
  }
  // Moon road / dawn road on the water.
  const rg = ctx.createLinearGradient(0, 330, 0, 440);
  if (dawn) { rg.addColorStop(0, 'rgba(232,165,107,0.35)'); rg.addColorStop(1, 'rgba(232,165,107,0)'); }
  else { rg.addColorStop(0, 'rgba(220,225,190,0.22)'); rg.addColorStop(1, 'rgba(220,225,190,0)'); }
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.moveTo(150, 340); ctx.lineTo(230, 340); ctx.lineTo(300, 440); ctx.lineTo(80, 440); ctx.closePath(); ctx.fill();
}

// --- the cliff scene ------------------------------------------------------
function paintLighthouse(ctx, x, baseY, h, lit, t) {
  const topY = baseY - h, wTop = 64, wBot = 92;
  // Tower: warm white with two rust-red bands, slightly tapered.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - wBot / 2, baseY); ctx.lineTo(x - wTop / 2, topY);
  ctx.lineTo(x + wTop / 2, topY); ctx.lineTo(x + wBot / 2, baseY); ctx.closePath();
  const tg = ctx.createLinearGradient(x - wBot / 2, 0, x + wBot / 2, 0);
  tg.addColorStop(0, '#cfc4ae'); tg.addColorStop(0.5, '#f2ead6'); tg.addColorStop(1, '#a89a80');
  ctx.fillStyle = tg; ctx.fill();
  // Red bands.
  ctx.fillStyle = '#a83c2e';
  ctx.fillRect(x - wBot / 2 + 4, topY + h * 0.30, wBot - 8, 26);
  ctx.fillRect(x - wBot / 2 + 2, topY + h * 0.62, wBot - 4, 26);
  // Gallery + lamp room.
  ctx.fillStyle = '#2c2f3a'; ctx.fillRect(x - 52, topY - 14, 104, 16);
  ctx.fillStyle = lit ? '#ffd98a' : '#3a4258';
  rr(ctx, x - 34, topY - 62, 68, 50, 6); ctx.fill();
  ctx.strokeStyle = '#22242e'; ctx.lineWidth = 4; rr(ctx, x - 34, topY - 62, 68, 50, 6); ctx.stroke();
  // Lamp glow + beam: narrow, nearly level, sweeping slowly.
  if (lit) {
    const glow = ctx.createRadialGradient(x, topY - 38, 6, x, topY - 38, 150);
    glow.addColorStop(0, 'rgba(255,214,120,0.85)'); glow.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = glow; ctx.fillRect(x - 160, topY - 190, 320, 320);
    const ang = -0.16 + Math.sin(t * 0.25) * 0.18; // slow sweep
    ctx.save();
    ctx.translate(x, topY - 38); ctx.rotate(ang);
    const bg = ctx.createLinearGradient(0, 0, 900, 0);
    bg.addColorStop(0, 'rgba(255,220,130,0.42)'); bg.addColorStop(1, 'rgba(255,220,130,0)');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(900, -46); ctx.lineTo(900, 46); ctx.lineTo(0, 10); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // Door at the base.
  ctx.fillStyle = '#4a3220'; rr(ctx, x - 22, baseY - 74, 44, 74, 8); ctx.fill();
  ctx.fillStyle = '#c9a24a'; circle(ctx, x + 12, baseY - 38, 4); ctx.fill();
  ctx.restore();
  speckle(ctx, x - wBot / 2, topY, wBot, h, 60, 31, '#5a4a38', 0.12);
}

function paintCottageOutside(ctx, x, baseY, t) {
  // Small stone cottage, warm window, slate roof.
  ctx.save();
  ctx.fillStyle = '#8d8577'; rr(ctx, x, baseY - 120, 210, 120, 6); ctx.fill();
  ctx.fillStyle = '#5d4a63';
  ctx.beginPath(); ctx.moveTo(x - 14, baseY - 118); ctx.lineTo(x + 105, baseY - 178); ctx.lineTo(x + 224, baseY - 118); ctx.closePath(); ctx.fill();
  // Chimney with a wisp of smoke.
  ctx.fillStyle = '#6e6258'; ctx.fillRect(x + 168, baseY - 168, 26, 56);
  ctx.strokeStyle = 'rgba(220,220,230,0.5)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 181, baseY - 170);
  ctx.bezierCurveTo(x + 196, baseY - 200 - Math.sin(t * 0.7) * 6, x + 168, baseY - 225, x + 186, baseY - 250);
  ctx.stroke();
  // Warm window.
  ctx.fillStyle = '#2c2f3a'; rr(ctx, x + 26, baseY - 96, 52, 52, 4); ctx.fill();
  ctx.fillStyle = '#ffcf7a'; rr(ctx, x + 31, baseY - 91, 42, 42, 3); ctx.fill();
  ctx.strokeStyle = '#2c2f3a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x + 52, baseY - 91); ctx.lineTo(x + 52, baseY - 49); ctx.moveTo(x + 31, baseY - 70); ctx.lineTo(x + 73, baseY - 70); ctx.stroke();
  // Door.
  ctx.fillStyle = '#4a3220'; rr(ctx, x + 128, baseY - 92, 52, 92, 6); ctx.fill();
  ctx.fillStyle = '#c9a24a'; circle(ctx, x + 170, baseY - 46, 4); ctx.fill();
  ctx.restore();
  speckle(ctx, x, baseY - 178, 224, 178, 50, 47, '#3a2f26', 0.14);
}

function paintShip(ctx, x, y, scale, t) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = '#141a2c';
  ctx.beginPath(); ctx.moveTo(-70, 0); ctx.lineTo(70, 0); ctx.lineTo(52, 18); ctx.lineTo(-52, 18); ctx.closePath(); ctx.fill();
  ctx.fillRect(-8, -52, 5, 52); ctx.fillRect(14, -40, 4, 40);
  ctx.fillStyle = '#1d2440';
  ctx.beginPath(); ctx.moveTo(-8, -52); ctx.lineTo(28, -34); ctx.lineTo(-8, -34); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(14, -40); ctx.lineTo(44, -26); ctx.lineTo(14, -26); ctx.closePath(); ctx.fill();
  // A faint answering light on the mast.
  ctx.fillStyle = 'rgba(255,220,140,' + (0.5 + 0.5 * Math.sin(t * 1.4)) + ')';
  circle(ctx, -6, -54, 3); ctx.fill();
  ctx.restore();
}

function paintCliffScene(ctx, state, t) {
  const dawn = state.flags.won;
  paintSky(ctx, t, dawn);
  paintSea(ctx, t, dawn);
  paintShip(ctx, 165, 348 + Math.sin(t * 0.5) * 2, 1, t);
  // Headland: dark rock the lighthouse stands on; below the ground line it
  // deepens into a foreground apron the dialogue box sits on.
  ctx.fillStyle = '#232733';
  ctx.beginPath();
  ctx.moveTo(0, 600); ctx.lineTo(0, 420);
  ctx.bezierCurveTo(180, 388, 300, 420, 430, 398);
  ctx.bezierCurveTo(560, 380, 700, 415, 860, 402);
  ctx.bezierCurveTo(1020, 392, 1140, 420, 1280, 405);
  ctx.lineTo(1280, 600); ctx.closePath(); ctx.fill();
  const apron = ctx.createLinearGradient(0, 440, 0, 600);
  apron.addColorStop(0, 'rgba(0,0,0,0)'); apron.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = apron; ctx.fillRect(0, 440, 1280, 160);
  speckle(ctx, 0, 390, 1280, 210, 320, 53, '#0d1020', 0.25);
  // Grass tufts along the cliff edge.
  ctx.strokeStyle = '#3d5240'; ctx.lineWidth = 2;
  const rnd = mulberry32(97);
  for (let i = 0; i < 46; i++) {
    const gx = rnd() * 1280, gy = 402 + rnd() * 18;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 9 - rnd() * 6); ctx.moveTo(gx, gy); ctx.lineTo(gx + 3, gy - 8 - rnd() * 6); ctx.stroke();
  }
  paintLighthouse(ctx, 430, 440, 300, state.flags.oilPoured || state.flags.won, t);
  paintCottageOutside(ctx, 960, 440, t);
  // The logbook's rock, mid-ground left of the cottage path.
  ctx.fillStyle = '#3a3f52';
  ctx.beginPath(); ctx.ellipse(760, 432, 62, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8ddba'; rr(ctx, 738, 408, 46, 26, 3); ctx.fill();
  ctx.strokeStyle = '#8a7a52'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(761, 410); ctx.lineTo(761, 432); ctx.stroke();
  // A worn path from the cottage to the lighthouse.
  ctx.strokeStyle = 'rgba(190,170,130,0.35)'; ctx.lineWidth = 12; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(1000, 436); ctx.quadraticCurveTo(760, 452, 470, 438); ctx.stroke();
}

// --- the cottage interior -------------------------------------------------
function paintCottageScene(ctx, state, t) {
  // Walls: warm plaster, wooden floor at the ground line (440).
  const wg = ctx.createLinearGradient(0, 0, 0, 440);
  wg.addColorStop(0, '#8a6a48'); wg.addColorStop(1, '#6b4a34');
  ctx.fillStyle = wg; ctx.fillRect(0, 0, 1280, 440);
  ctx.fillStyle = '#7a5a3a'; ctx.fillRect(0, 400, 1280, 40);
  ctx.strokeStyle = 'rgba(40,24,12,0.5)'; ctx.lineWidth = 2;
  for (let y = 408; y < 440; y += 12) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1280, y); ctx.stroke(); }
  // Wainscot line + a framed picture of a ship.
  ctx.fillStyle = '#5d4128'; ctx.fillRect(0, 300, 1280, 6);
  ctx.fillStyle = '#2c2f3a'; rr(ctx, 60, 150, 110, 84, 4); ctx.fill();
  ctx.fillStyle = '#27355e'; rr(ctx, 66, 156, 98, 72, 3); ctx.fill();
  ctx.fillStyle = '#141a2c';
  ctx.beginPath(); ctx.moveTo(80, 214); ctx.lineTo(150, 214); ctx.lineTo(138, 224); ctx.lineTo(92, 224); ctx.closePath(); ctx.fill();
  ctx.fillRect(108, 178, 4, 36);
  speckle(ctx, 0, 0, 1280, 440, 200, 61, '#2a1a10', 0.12);
  // Hanging oil lamp, centre-left, warm pool of light.
  ctx.strokeStyle = '#2c2418'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(500, 0); ctx.lineTo(500, 62); ctx.stroke();
  const lg = ctx.createRadialGradient(500, 88, 4, 500, 88, 130);
  lg.addColorStop(0, 'rgba(255,200,110,0.5)'); lg.addColorStop(1, 'rgba(255,200,110,0)');
  ctx.fillStyle = lg; ctx.fillRect(370, -40, 260, 260);
  ctx.fillStyle = '#3a2f2a'; rr(ctx, 488, 62, 24, 30, 4); ctx.fill();
  ctx.fillStyle = '#ffd98a'; circle(ctx, 500, 84, 9); ctx.fill();
  // Fireplace, left, with a living fire.
  ctx.fillStyle = '#3a2f2a'; rr(ctx, 150, 180, 190, 220, 8); ctx.fill();
  const flick = 0.75 + 0.25 * Math.sin(t * 7) * Math.sin(t * 3.1);
  const fg = ctx.createRadialGradient(245, 330, 6, 245, 330, 100);
  fg.addColorStop(0, 'rgba(255,190,90,' + (0.85 * flick) + ')');
  fg.addColorStop(0.5, 'rgba(230,110,40,' + (0.55 * flick) + ')');
  fg.addColorStop(1, 'rgba(230,110,40,0)');
  ctx.fillStyle = fg; ctx.fillRect(150, 230, 190, 170);
  ctx.fillStyle = '#ff9a3c';
  ctx.beginPath();
  ctx.moveTo(220, 380); ctx.quadraticCurveTo(235, 320 - flick * 14, 245, 310);
  ctx.quadraticCurveTo(255, 325, 270, 380); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(195, 376, 100, 14);
  // Kettle on the hearth.
  ctx.fillStyle = '#2c2f3a'; circle(ctx, 320, 366, 14); ctx.fill();
  ctx.fillStyle = '#2c2f3a'; ctx.fillRect(314, 348, 12, 8);
  // Framed signal chart on the wall.
  ctx.fillStyle = '#2c2f3a'; rr(ctx, 590, 110, 180, 120, 4); ctx.fill();
  ctx.fillStyle = '#e8ddba'; rr(ctx, 598, 118, 164, 104, 3); ctx.fill();
  ctx.fillStyle = '#2c2f3a'; ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'center';
  ctx.fillText('SIGNAL CHART', 680, 140);
  ctx.font = '13px Georgia'; ctx.textAlign = 'left';
  ctx.fillText('LONG — SHORT — LONG', 612, 170);
  ctx.fillText('is the Meridian’s code.', 612, 192);
  ctx.fillText('Answer it from the lamp.', 612, 212);
  // Desk + drawer, right, with books and a candle.
  ctx.fillStyle = '#5d4128'; rr(ctx, 830, 300, 260, 100, 6); ctx.fill();
  ctx.fillStyle = '#6e4f30'; ctx.fillRect(830, 300, 260, 12);
  ctx.fillStyle = state.flags.gotKey ? '#3d2c1c' : '#4a3220';
  rr(ctx, 880, 330, 90, 46, 4); ctx.fill();
  ctx.fillStyle = '#c9a24a'; circle(ctx, 925, 353, 5); ctx.fill();
  ctx.fillStyle = '#7a3a34'; rr(ctx, 1000, 282, 44, 16, 2); ctx.fill();
  ctx.fillStyle = '#3a5a7a'; rr(ctx, 1050, 284, 40, 14, 2); ctx.fill();
  ctx.fillStyle = '#e8ddba'; ctx.fillRect(1010, 268, 4, 16);
  ctx.fillStyle = '#ffcf7a'; circle(ctx, 1012, 266, 4); ctx.fill();
  // Window with moonlight, far right.
  ctx.fillStyle = '#2c2f3a'; rr(ctx, 1120, 130, 84, 110, 4); ctx.fill();
  ctx.fillStyle = '#1b2450'; rr(ctx, 1126, 136, 72, 98, 3); ctx.fill();
  ctx.fillStyle = '#efe9c8'; circle(ctx, 1180, 160, 12); ctx.fill();
  ctx.fillStyle = '#dfe6ff';
  ctx.beginPath(); ctx.arc(1150, 200, 1.6, 0, Math.PI * 2); ctx.arc(1185, 210, 1.4, 0, Math.PI * 2); ctx.arc(1165, 185, 1.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2c2f3a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(1162, 136); ctx.lineTo(1162, 234); ctx.moveTo(1126, 185); ctx.lineTo(1198, 185); ctx.stroke();
  // Shelf with the oil can, under the window.
  ctx.fillStyle = '#4a3220'; ctx.fillRect(1110, 268, 110, 8);
  if (!state.flags.gotOil) drawOilCan(ctx, 1150, 260, 0.8);
  // Rug.
  ctx.fillStyle = '#7a3a34'; rr(ctx, 480, 414, 320, 24, 12); ctx.fill();
  ctx.fillStyle = '#a85a4a'; rr(ctx, 500, 419, 280, 14, 7); ctx.fill();
  // Door back to the cliff, far right edge.
  ctx.fillStyle = '#3d2a1a'; rr(ctx, 1210, 240, 44, 160, 6); ctx.fill();
  ctx.fillStyle = '#c9a24a'; circle(ctx, 1220, 320, 4); ctx.fill();
}

// --- the lamp room --------------------------------------------------------
function paintLampScene(ctx, state, t) {
  const wg = ctx.createLinearGradient(0, 0, 0, 440);
  wg.addColorStop(0, '#1c2438'); wg.addColorStop(1, '#0e1424');
  ctx.fillStyle = wg; ctx.fillRect(0, 0, 1280, 440);
  ctx.fillStyle = '#241d18'; ctx.fillRect(0, 400, 1280, 40);
  speckle(ctx, 0, 0, 1280, 440, 200, 71, '#000000', 0.2);
  // Wall pipes for depth, left and right.
  ctx.strokeStyle = '#3a3f4a'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(60, 0); ctx.lineTo(60, 400); ctx.moveTo(1220, 0); ctx.lineTo(1220, 400); ctx.stroke();
  ctx.strokeStyle = '#565c6a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(60, 0); ctx.lineTo(60, 400); ctx.moveTo(1220, 0); ctx.lineTo(1220, 400); ctx.stroke();
  // Round window with the sea beyond.
  ctx.fillStyle = '#0a0e1a'; circle(ctx, 185, 210, 80); ctx.fill();
  ctx.save(); circle(ctx, 185, 210, 71); ctx.clip();
  ctx.translate(0, -90); paintSea(ctx, t, state.flags.won); ctx.restore();
  paintShip(ctx, 185, 255, 0.5, t);
  ctx.strokeStyle = '#6e6258'; ctx.lineWidth = 9; circle(ctx, 185, 210, 76); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(185, 134); ctx.lineTo(185, 286); ctx.moveTo(109, 210); ctx.lineTo(261, 210); ctx.stroke();
  // The great lens: concentric brass rings around a glowing core.
  const lit = state.flags.oilPoured || state.flags.won;
  const cx = 640, cy = 255;
  ctx.fillStyle = '#3a3226'; circle(ctx, cx, cy, 132); ctx.fill();
  ctx.strokeStyle = '#c9a24a'; ctx.lineWidth = 6;
  for (let r = 114; r >= 40; r -= 26) { circle(ctx, cx, cy, r); ctx.stroke(); }
  const core = ctx.createRadialGradient(cx, cy, 4, cx, cy, 106);
  if (lit) { core.addColorStop(0, '#fff3c0'); core.addColorStop(0.5, '#ffcf6a'); core.addColorStop(1, '#a86a20'); }
  else { core.addColorStop(0, '#4a5266'); core.addColorStop(1, '#1c2233'); }
  ctx.fillStyle = core; circle(ctx, cx, cy, 104); ctx.fill();
  // Beam when the lens is aligned and lit: narrow, nearly level.
  if (lit && state.flags.lensAligned) {
    const ang = -0.28 + Math.sin(t * 0.3) * 0.16;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
    const bg = ctx.createLinearGradient(0, 0, 620, 0);
    bg.addColorStop(0, 'rgba(255,220,130,0.38)'); bg.addColorStop(1, 'rgba(255,220,130,0)');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(620, -78); ctx.lineTo(620, 78); ctx.lineTo(0, 26); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // The lamp's oil reservoir under the lens.
  ctx.fillStyle = '#4a3a26'; rr(ctx, cx - 90, 392, 180, 30, 8); ctx.fill();
  ctx.fillStyle = state.flags.oilPoured ? '#c9a24a' : '#2c2418';
  rr(ctx, cx - 78, 398, 156, 9, 4); ctx.fill();
  // Crank, right of the lens.
  ctx.fillStyle = '#3a3f4a'; circle(ctx, 920, 360, 46); ctx.fill();
  ctx.strokeStyle = '#c9a24a'; ctx.lineWidth = 8;
  const ca = -0.6 + state.flags.crankTurns * 1.1;
  ctx.beginPath(); ctx.moveTo(920, 360); ctx.lineTo(920 + Math.cos(ca) * 46, 360 + Math.sin(ca) * 46); ctx.stroke();
  ctx.fillStyle = '#c9a24a'; circle(ctx, 920 + Math.cos(ca) * 46, 360 + Math.sin(ca) * 46, 9); ctx.fill();
  // Lever, left of the lens.
  ctx.fillStyle = '#3a3f4a'; rr(ctx, 330, 350, 26, 80, 6); ctx.fill();
  ctx.strokeStyle = '#c9a24a'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(343, 360); ctx.lineTo(state.flags.signalFlashed ? 300 : 386, 306); ctx.stroke();
  ctx.fillStyle = '#a83c2e'; circle(ctx, state.flags.signalFlashed ? 300 : 386, 306, 11); ctx.fill();
  // Stairs down, far right.
  ctx.fillStyle = '#2c2620';
  for (let i = 0; i < 5; i++) ctx.fillRect(1100 + i * 8, 428 - i * 12, 130 - i * 8, 10);
  ctx.fillStyle = '#e8ddba'; ctx.font = 'bold 14px Georgia'; ctx.textAlign = 'center';
  ctx.fillText('DOWN', 1160, 368);
  // Alignment hint on the floor.
  ctx.strokeStyle = 'rgba(200,180,120,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(520, 428); ctx.lineTo(760, 428); ctx.stroke();
  ctx.fillStyle = 'rgba(200,180,120,0.7)'; ctx.font = '13px Georgia'; ctx.textAlign = 'center';
  ctx.fillText(state.flags.lensAligned ? 'LENS ON THE MERIDIAN’S BEARING ✓' : 'turn the crank — aim the lens at the ship', 640, 420);
}

// --- characters -----------------------------------------------------------
function drawWren(ctx, x, y, facing, bob, walking, t) {
  // Wren, the apprentice: yellow oilskin, red scarf, dark hair — a silhouette
  // that reads at a glance even when the sheet shrinks her to a thumb.
  const b = walking ? Math.sin(t * 10) * 3 : Math.sin(t * 2) * 1.2;
  const legSwing = walking ? Math.sin(t * 10) * 9 : 0;
  ctx.save();
  ctx.translate(x, y + b * 0.3);
  ctx.scale(facing, 1);
  // Legs + boots.
  ctx.strokeStyle = '#2c2f3a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(-6 + legSwing * 0.4, 0); ctx.moveTo(0, -26); ctx.lineTo(6 - legSwing * 0.4, 0); ctx.stroke();
  // Oilskin coat.
  ctx.fillStyle = '#e8b73c';
  ctx.beginPath();
  ctx.moveTo(-16, -58); ctx.quadraticCurveTo(0, -66, 16, -58);
  ctx.lineTo(20, -18); ctx.lineTo(-20, -18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c9942a'; ctx.fillRect(-20, -34, 40, 5);
  // Arms.
  ctx.strokeStyle = '#e8b73c'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(-13, -52); ctx.lineTo(-20, -28); ctx.moveTo(13, -52); ctx.lineTo(20, -28); ctx.stroke();
  // Head + hair + red scarf.
  ctx.fillStyle = '#e8b98a'; circle(ctx, 0, -72, 13); ctx.fill();
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath(); ctx.arc(0, -74, 13, Math.PI, 0); ctx.fill();
  ctx.fillRect(-13, -76, 6, 14);
  ctx.fillStyle = '#a83c2e';
  ctx.beginPath(); ctx.moveTo(-12, -60); ctx.lineTo(12, -60); ctx.lineTo(10, -52); ctx.lineTo(-10, -52); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(8, -56); ctx.quadraticCurveTo(22, -48 + b, 18, -38); ctx.lineTo(12, -42); ctx.quadraticCurveTo(14, -50, 8, -54); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawBram(ctx, x, y, t) {
  // Bram, the old keeper, seated by the fire: grey beard, green shawl,
  // a blanket over his knees. He never leaves his chair — he remembers.
  ctx.save();
  ctx.translate(x, y);
  // Chair.
  ctx.fillStyle = '#4a3220'; rr(ctx, -46, -96, 92, 96, 8); ctx.fill();
  ctx.fillStyle = '#5d4128'; ctx.fillRect(-46, -96, 92, 10);
  // Blanket over the knees.
  ctx.fillStyle = '#5d5a7a';
  ctx.beginPath(); ctx.moveTo(-34, -30); ctx.lineTo(34, -30); ctx.lineTo(40, 0); ctx.lineTo(-40, 0); ctx.closePath(); ctx.fill();
  // Body + shawl.
  ctx.fillStyle = '#4a5d3a';
  ctx.beginPath(); ctx.moveTo(-26, -88); ctx.quadraticCurveTo(0, -96, 26, -88); ctx.lineTo(30, -28); ctx.lineTo(-30, -28); ctx.closePath(); ctx.fill();
  // Head, beard, cap.
  ctx.fillStyle = '#d8b08a'; circle(ctx, 0, -104, 15); ctx.fill();
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath(); ctx.moveTo(-14, -100); ctx.quadraticCurveTo(0, -78, 14, -100); ctx.lineTo(10, -84); ctx.lineTo(-10, -84); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3a4a2a'; ctx.beginPath(); ctx.arc(0, -112, 15, Math.PI, 0); ctx.fill(); ctx.fillRect(-15, -114, 30, 6);
  // A slow nod as he talks.
  const nod = Math.sin(t * 1.6) * 1.5;
  ctx.fillStyle = '#d8b08a'; circle(ctx, 0, -104 + nod, 15); ctx.fill();
  ctx.restore();
}

// --- inventory icons ------------------------------------------------------
function drawOilCan(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#8a8f9a';
  rr(ctx, -16, -22, 32, 34, 5); ctx.fill();
  ctx.fillStyle = '#6a6f7a'; ctx.fillRect(-16, -22, 32, 8);
  ctx.strokeStyle = '#8a8f9a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(14, -16); ctx.quadraticCurveTo(28, -14, 26, 2); ctx.stroke();
  ctx.fillStyle = '#c9a24a'; circle(ctx, 26, 4, 3); ctx.fill();
  ctx.fillStyle = '#3a3f4a'; ctx.fillRect(-5, -30, 10, 10);
  ctx.restore();
}

function drawKey(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = '#c9a24a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  circle(ctx, -10, -8, 10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(26, -8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(18, -8); ctx.lineTo(18, 2); ctx.moveTo(26, -8); ctx.lineTo(26, 2); ctx.stroke();
  ctx.restore();
}

function drawChart(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#e8ddba'; rr(ctx, -16, -20, 32, 40, 2); ctx.fill();
  ctx.strokeStyle = '#2c2f3a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-10, -8); ctx.lineTo(10, -8); ctx.moveTo(-10, 0); ctx.lineTo(2, 0); ctx.moveTo(-10, 8); ctx.lineTo(10, 8); ctx.stroke();
  ctx.restore();
}

// --- hotspot rings --------------------------------------------------------
function drawHotspotRing(ctx, x, y, r, t, label, forceLabel) {
  const pulse = 0.55 + 0.35 * Math.sin(t * 2.4);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,214,120,' + pulse.toFixed(2) + ')';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = -t * 14;
  circle(ctx, x, y, r); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,214,120,' + (pulse * 0.9).toFixed(2) + ')';
  circle(ctx, x, y - r - 6, 4); ctx.fill();
  if (label && (forceLabel || true)) {
    ctx.font = 'bold 15px Georgia';
    const w = ctx.measureText(label).width + 18;
    const lx = Math.max(w / 2 + 4, Math.min(1280 - w / 2 - 4, x));
    ctx.fillStyle = 'rgba(10,14,26,0.85)';
    rr(ctx, lx - w / 2, y - r - 34, w, 24, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,120,0.8)'; ctx.lineWidth = 1; rr(ctx, lx - w / 2, y - r - 34, w, 24, 6); ctx.stroke();
    ctx.fillStyle = '#ffe9b0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, lx, y - r - 22);
    ctx.textBaseline = 'alphabetic';
  }
  ctx.restore();
}
