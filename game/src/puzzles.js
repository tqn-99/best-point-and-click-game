// puzzles.js — the lamp room's three-step relight, in story order: oil,
// then crank, then the signal code. Each step refuses politely when its
// predecessor is missing, and says why — the puzzle teaches itself.
'use strict';

// Step 1: prime the lamp with oil. The oil can must be in the inventory.
function useLamp(state) {
  const f = state.flags;
  if (f.oilPoured) {
    narratorLine(state, f.lensAligned
      ? 'The lamp burns bright, the lens on her bearing. Now the lever — LONG, SHORT, LONG.'
      : 'Primed and waiting. The lens is dark — turn the crank to aim it at the Meridian.');
    return;
  }
  if (state.inventory.indexOf('oil') === -1) {
    narratorLine(state, 'Dry as bone. It needs oil — the can is on the cottage shelf.');
    return;
  }
  f.oilPoured = true;
  // The can is spent: remove it so the strip never shows a used-up item.
  const oi = state.inventory.indexOf('oil');
  if (oi !== -1) state.inventory.splice(oi, 1);
  openDialogue(state, 'Wren', [
    'Wren: Oil in. The wick drinks it — one spark and she’ll burn.',
    'Wren: But a lit lamp with a blind lens is just a candle in a storm. The crank next.',
  ]);
  playChime();
}

// Step 2: three turns of the crank align the lens on the Meridian's bearing.
function turnCrank(state) {
  const f = state.flags;
  if (!f.oilPoured) {
    narratorLine(state, 'The crank won’t budge — the lamp is dry. Oil first.');
    return;
  }
  if (f.lensAligned) {
    narratorLine(state, 'The lens is aligned, locked on the Meridian’s bearing. Now the lever.');
    return;
  }
  f.crankTurns += 1;
  playBlip(300 + f.crankTurns * 120, 0.08);
  if (f.crankTurns >= 3) {
    f.lensAligned = true;
    openDialogue(state, 'Wren', [
      'Wren: Three turns — the lens locks onto the Meridian’s bearing. There she is.',
      'Wren: Now the lever. LONG — SHORT — LONG, like the chart says. Flash it true.',
    ]);
    playChime();
  } else {
    narratorLine(state, 'The crank groans. Turn ' + f.crankTurns + ' of 3 — the lens swings toward the sea.');
  }
}

// Step 3: pull the lever to flash the signal code. The ship answers.
function pullLever(state) {
  const f = state.flags;
  if (!f.oilPoured) {
    narratorLine(state, 'The lever is stiff. The lamp is dry — oil first, then the crank, then this.');
    return;
  }
  if (!f.lensAligned) {
    narratorLine(state, 'The lever is stiff. The lens must be aligned first — turn the crank.');
    return;
  }
  if (f.signalFlashed) {
    narratorLine(state, 'The code is already out there. Watch the horizon for her answer.');
    return;
  }
  f.signalFlashed = true;
  state.flashStartedAt = state.time;
  playLeverClunk();
  openDialogue(state, 'Wren', [
    'Wren: LONG… SHORT… LONG. The code flashes out across the black water.',
    'Wren: And there — far across the water — a light answers. The Meridian. She sees us.',
  ]);
}

// Called every frame by the loop: once the signal has been out for a beat,
// the ship's answer becomes the win.
function checkWin(state) {
  if (state.flags.signalFlashed && !state.flags.won
      && state.flashStartedAt !== undefined
      && state.time - state.flashStartedAt > 2.2) {
    state.flags.won = true;
    playWinArpeggio();
  }
}
