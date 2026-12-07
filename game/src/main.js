// main.js — boot, the frame loop, and the render order: scene, hotspot
// rings, characters, labels, inventory strip, dialogue box, win overlay.
// Also stages screenshots: ?shot=cover|cottage|lamp|win jumps the game to
// a rich mid-game state and freezes time, so the shot is deterministic.
'use strict';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const state = newGameState();
window.__gameState = state; // debug handle for automated playtests; no gameplay effect

const keysDown = {};
window.addEventListener('keydown', function (ev) {
  keysDown[ev.key] = true;
  // Enter/Space with no dialogue: use the nearest hotspot, if one is close.
  if ((ev.key === 'Enter' || ev.key === ' ') && !state.dialogue && !state.winOverlay) {
    const near = nearestHotspot(state, 140);
    if (near) walkToHotspot(state, near);
    ev.preventDefault();
  }
});
window.addEventListener('keyup', function (ev) { keysDown[ev.key] = false; });

function nearestHotspot(state, maxDist) {
  let best = null, bestD = maxDist;
  visibleHotspots(state).forEach(function (h) {
    const d = Math.hypot(h.x - state.wren.x, h.y - state.wren.y);
    if (d < bestD) { bestD = d; best = h; }
  });
  return best;
}

function updateKeyboardWalk(state, dt) {
  if (state.dialogue) return;
  const sc = sceneOf(state);
  const w = state.wren;
  let dir = 0;
  if (keysDown['ArrowLeft'] || keysDown['a']) dir -= 1;
  if (keysDown['ArrowRight'] || keysDown['d']) dir += 1;
  if (dir !== 0) {
    w.facing = dir;
    w.walking = true;
    w.x = Math.max(sc.walkMinX, Math.min(sc.walkMaxX, w.x + dir * 300 * dt));
    w.bob += dt;
  } else if (!state.pendingAction) {
    w.walking = false;
  }
}

function render(state) {
  const t = state.time;
  ctx.clearRect(0, 0, 1280, 720);
  // 1. The painted scene.
  sceneOf(state).paint(ctx, state, t);
  // 2. Hotspot rings, pulsing so they read as usable; labels show on hover
  // or all at once in a staged shot.
  visibleHotspots(state).forEach(function (h) {
    const showLabel = state.showLabels || state.hover === h.id;
    drawHotspotRing(ctx, h.x, h.y, h.r, t, showLabel ? h.label : null, showLabel);
  });
  // 3. Characters: Wren always; Bram in his chair in the cottage.
  if (state.scene === 'cottage') drawBram(ctx, 430, 440, t);
  const w = state.wren;
  drawWren(ctx, w.x, w.y, w.facing, w.bob, w.walking, t);
  // 4. Hover label follows the mouse when it is over a hotspot.
  if (state.hover && state.mouse.x >= 0 && !state.showLabels) {
    const h = visibleHotspots(state).find(function (hh) { return hh.id === state.hover; });
    if (h) {
      ctx.save();
      ctx.font = 'bold 15px Georgia';
      const label = h.label + ' — ' + h.verb;
      const wpx = ctx.measureText(label).width + 18;
      const lx = Math.max(10, Math.min(1280 - wpx - 10, state.mouse.x + 14));
      const ly = Math.max(10, state.mouse.y - 30);
      ctx.fillStyle = 'rgba(10,14,26,0.9)';
      rr(ctx, lx, ly, wpx, 24, 6); ctx.fill();
      ctx.fillStyle = '#ffe9b0'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(label, lx + 9, ly + 12);
      ctx.restore();
    }
  }
  // 5. Inventory strip (always visible: two objects, once under way).
  drawInventoryStrip(ctx, state);
  // 6. Dialogue box.
  drawDialogueBox(ctx, state);
  // 7. Win overlay.
  if (state.flags.won && state.winOverlay !== false) drawWinOverlay(ctx, state);
}

function drawWinOverlay(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,12,26,0.45)';
  ctx.fillRect(0, 0, 1280, 600);
  const x = 290, y = 150, w = 700, h = 260;
  ctx.fillStyle = 'rgba(10,16,32,0.96)';
  rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = '#ffd678'; ctx.lineWidth = 3; rr(ctx, x, y, w, h, 12); ctx.stroke();
  ctx.fillStyle = '#ffd678'; ctx.font = 'bold 34px Georgia'; ctx.textAlign = 'center';
  ctx.fillText('THE MERIDIAN IS SAFE', 640, y + 62);
  ctx.fillStyle = '#f2ead6'; ctx.font = '19px Georgia';
  ctx.fillText('Dawn breaks over Cape Morrow. The lamp burns,', 640, y + 110);
  ctx.fillText('the code was answered — LONG, SHORT, LONG —', 640, y + 138);
  ctx.fillText('and the ship rides safe at anchor.', 640, y + 166);
  ctx.fillStyle = '#c9b98a'; ctx.font = '15px Georgia';
  ctx.fillText('3 rooms  ·  5 puzzles  ·  1 keeper who remembers', 640, y + 205);
  ctx.fillStyle = '#8fa3c8'; ctx.font = 'italic 14px Georgia';
  ctx.fillText('Click to keep exploring the cape.', 640, y + 236);
  ctx.restore();
}

// --- screenshot staging ---------------------------------------------------
// ?shot=cover jumps to a rich mid-game moment: lamp lit, two objects in the
// strip, a dialogue line open, every hotspot labelled. The other shots stage
// the cottage talk, the aligned lens, and the dawn win. Time freezes, so a
// screenshot is the same on every run.
function stageShot(state, name) {
  const f = state.flags;
  state.shot = name;
  state.showLabels = true;
  state.time = 8; // frozen
  const hint = document.getElementById('hint');
  if (hint) hint.style.display = 'none';
  if (name === 'cover') {
    state.scene = 'cliff';
    f.readLogbook = true; f.metBram = true; f.bramToldKey = true;
    f.gotKey = true; f.gotOil = true; f.oilPoured = true;
    state.inventory = ['oil', 'key'];
    state.wren.x = 620; state.wren.y = 440; state.wren.tx = 620; state.wren.facing = -1;
    openDialogue(state, 'Wren', [
      'Wren: The lamp burns — but the lens is blind. The crank, then the code.',
    ]);
  } else if (name === 'cottage') {
    state.scene = 'cottage';
    f.readLogbook = true; f.metBram = true; f.bramToldKey = true;
    f.gotKey = true; f.gotOil = true;
    state.inventory = ['oil', 'key'];
    state.wren.x = 560; state.wren.y = 440; state.wren.tx = 560; state.wren.facing = 1;
    openDialogue(state, 'Bram', [
      'Bram: The lamp-room key’s in the bottom drawer of my desk. Take it — and the oil can on the shelf.',
    ]);
  } else if (name === 'lamp') {
    state.scene = 'lamp';
    f.readLogbook = true; f.metBram = true; f.bramToldKey = true;
    f.gotKey = true; f.gotOil = true; f.gotChart = true;
    f.lampUnlocked = true; f.oilPoured = true; f.crankTurns = 3; f.lensAligned = true;
    state.inventory = ['key', 'chart'];
    state.wren.x = 780; state.wren.y = 440; state.wren.tx = 780; state.wren.facing = -1;
    openDialogue(state, 'Wren', [
      'Wren: Three turns — the lens locks onto the Meridian’s bearing. Now the lever.',
    ]);
  } else if (name === 'win') {
    state.scene = 'cliff';
    Object.keys(f).forEach(function (k) { if (typeof f[k] === 'boolean') f[k] = true; });
    f.crankTurns = 3;
    state.inventory = ['key', 'chart'];
    state.wren.x = 220; state.wren.y = 440; state.wren.tx = 220; state.wren.facing = 1;
    state.showLabels = false;
    state.winOverlay = true;
  }
  render(state);
  setTimeout(function () { window.__shotReady = true; }, 450);
}

// --- boot + loop ----------------------------------------------------------
function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;
  if (!state.shot) state.time += dt;
  updateWalk(state, dt);
  updateKeyboardWalk(state, dt);
  checkWin(state);
  if (state.flags.won && state.winOverlay === undefined) state.winOverlay = true;
  render(state);
  requestAnimationFrame(frame);
}

(function boot() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  attachInput(canvas, state);
  if (shot) {
    stageShot(state, shot);
  } else {
    narratorLine(state, 'First night alone at Cape Morrow. The lamp is dark — read the logbook on the rock.', 6000);
    requestAnimationFrame(frame);
  }
})();
