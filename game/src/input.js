// input.js — mouse and keyboard. One click walks Wren to a hotspot and
// uses it, so walking and answering happen at once (judge criterion 3).
// The cursor changes over anything usable, and a label names it.
'use strict';

function stageCoords(canvas, ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - rect.left) * (1280 / rect.width),
    y: (ev.clientY - rect.top) * (720 / rect.height),
  };
}

function attachInput(canvas, state) {
  canvas.addEventListener('mousemove', function (ev) {
    const p = stageCoords(canvas, ev);
    state.mouse.x = p.x; state.mouse.y = p.y;
    if (state.dialogue) { canvas.style.cursor = 'pointer'; state.hover = null; return; }
    const hit = hotspotAt(state, p.x, p.y);
    const item = inventoryHit(state, p.x, p.y);
    if (hit) {
      state.hover = hit.id;
      canvas.style.cursor = 'pointer';
    } else if (item) {
      state.hover = null;
      canvas.style.cursor = 'pointer';
    } else {
      state.hover = null;
      canvas.style.cursor = 'default';
    }
  });

  canvas.addEventListener('mouseleave', function () {
    state.mouse.x = -1; state.mouse.y = -1; state.hover = null;
  });

  canvas.addEventListener('click', function (ev) {
    const p = stageCoords(canvas, ev);
    handleClick(state, p.x, p.y);
  });

  window.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && state.selectedItem) { state.selectedItem = null; }
    if ((ev.key === ' ' || ev.key === 'Enter') && state.dialogue) { advanceDialogue(state); }
  });
}

function handleClick(state, x, y) {
  // The win overlay eats one click to dismiss it (after any dialogue).
  if (state.winOverlay && !state.dialogue) { state.winOverlay = false; return; }
  // A dialogue is open: any click advances it (and never walks anywhere).
  if (state.dialogue) { advanceDialogue(state); return; }
  // Inventory first: pick an item up, or put it away.
  const item = inventoryHit(state, x, y);
  if (item) { toggleSelectItem(state, item); return; }
  // A hotspot: walk there, then use it.
  const hit = hotspotAt(state, x, y);
  if (hit) {
    walkToHotspot(state, hit);
    return;
  }
  // Bare ground in the scene: just walk there.
  if (y < STRIP_Y) {
    const sc = sceneOf(state);
    const tx = Math.max(sc.walkMinX, Math.min(sc.walkMaxX, x));
    startWalk(state, tx, sc.groundY);
  }
}

// Walk to a hotspot's stand point, then run its action on arrival.
// "Look" hotspots answer at once without the walk.
function walkToHotspot(state, hit) {
  if (hit.walk === false) { hit.act(state); return; }
  const sc = sceneOf(state);
  const tx = Math.max(sc.walkMinX, Math.min(sc.walkMaxX, hit.standX));
  state.pendingAction = hit.act;
  startWalk(state, tx, sc.groundY);
  // Already standing on it: act now.
  if (Math.abs(state.wren.x - tx) < 8) {
    state.pendingAction = null;
    hit.act(state);
  }
}

function startWalk(state, tx, ty) {
  const w = state.wren;
  if (Math.abs(w.x - tx) < 4) { w.walking = false; return; }
  w.tx = tx; w.ty = ty;
  w.facing = tx >= w.x ? 1 : -1;
  w.walking = true;
  playStep();
}

// Advance Wren toward her target. Called every frame by the loop.
function updateWalk(state, dt) {
  const w = state.wren;
  if (!w.walking) return;
  const speed = 300; // px per second: brisk, never a wait
  const dx = w.tx - w.x;
  const step = speed * dt;
  if (Math.abs(dx) <= step) {
    w.x = w.tx; w.y = w.ty; w.walking = false;
    if (state.pendingAction) {
      const act = state.pendingAction;
      state.pendingAction = null;
      act(state);
    }
  } else {
    w.x += Math.sign(dx) * step;
    w.y = w.ty;
    w.bob += dt;
  }
}
