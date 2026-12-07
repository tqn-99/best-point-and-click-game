// dialogue.js — every word Bram and Wren say. Bram is the game's memory:
// what he tells you depends on what you have already done, and he says so.
// The dialogue box shows one line at a time; a click advances it.
'use strict';

// Open a dialogue: speaker name + an array of lines. Returns the queue.
function openDialogue(state, speaker, lines) {
  state.dialogue = { speaker: speaker, lines: lines.slice(), index: 0 };
  playBlip(660, 0.05);
}

// Advance the open dialogue one line. Returns true while lines remain.
// When the last line closes, a queued afterDialogue callback runs once
// (used by the lighthouse door: unlock, read the lines, walk straight in).
function advanceDialogue(state) {
  if (!state.dialogue) return false;
  state.dialogue.index += 1;
  playBlip(520, 0.04);
  if (state.dialogue.index >= state.dialogue.lines.length) {
    state.dialogue = null;
    if (state.afterDialogue) {
      const cb = state.afterDialogue;
      state.afterDialogue = null;
      cb(state);
    }
    return false;
  }
  return true;
}

function currentDialogueLine(state) {
  if (!state.dialogue) return null;
  return { speaker: state.dialogue.speaker, text: state.dialogue.lines[state.dialogue.index] };
}

// Bram's lines, chosen by what he remembers. He is the only NPC, so his
// memory IS the game's depth: talk to him before and after each step and
// he answers differently, naming what you did.
function bramLines(state) {
  const f = state.flags;
  if (f.won) {
    return [
      'Bram: You did it, Wren. The Meridian answered — LONG, SHORT, LONG, right back at us.',
      'Bram: Sixty years I kept this light. Tonight it was yours. Dawn will find the ship safe.',
      'Bram: Go on, get some sleep. Tomorrow the lamp is yours again — and so is the cape.',
    ];
  }
  if (f.signalFlashed) {
    return ['Bram: The code is out there now. Watch the horizon, Wren. Watch for her answer.'];
  }
  if (f.lensAligned) {
    return [
      'Bram: The lens is on her bearing — I can feel it hum from here.',
      'Bram: Now the lever, Wren. LONG — SHORT — LONG, like the chart says. Flash it true.',
    ];
  }
  if (f.oilPoured) {
    return [
      'Bram: She drinks the oil — good. But a lit lamp with a blind lens is just a candle in a storm.',
      'Bram: Turn the crank till the lens locks on the Meridian’s bearing. Three turns, no more.',
    ];
  }
  if (f.lampUnlocked) {
    return [
      'Bram: You’re in the lamp room, then. The lamp is dry as bone — she needs oil before anything.',
      'Bram: The can’s on the shelf by the door, if you haven’t taken it. Then the crank. Then the code.',
    ];
  }
  if (f.gotKey) {
    return [
      'Bram: That key’s been in my drawer since before you were born, Wren.',
      'Bram: The lamp-room door will take it. Mind the crank — three turns, and don’t force it.',
    ];
  }
  if (f.bramToldKey) {
    return [
      'Bram: The drawer, Wren. Bottom drawer of my desk — the key’s in there, under the charts.',
      'Bram: And mind you take the oil can too. A lamp without oil is just a very tall candle.',
    ];
  }
  if (f.readLogbook) {
    return [
      'Bram: So you read the log. Then you know — the Meridian’s due before dawn, and she’ll find the rocks without our light.',
      'Bram: The lamp-room key’s in the bottom drawer of my desk. Take it. And the oil can on the shelf.',
      'Bram: I’d climb up myself, but these knees haven’t climbed since the storm of ’49. It’s your lamp tonight, Wren.',
    ];
  }
  if (f.metBram) {
    return [
      'Bram: You’re back. The logbook’s out on the rock by the path, Wren — read it first. A keeper who doesn’t read the log is just a tourist with a lamp.',
      'Bram: The Meridian’s coming tonight. Read the log, then come talk to me again.',
    ];
  }
  return [
    'Bram: Wren. First night alone, and the lamp’s dark. The Meridian’s due before dawn — no light, no ship.',
    'Bram: Start with the logbook, out on the rock by the path. It’ll tell you what tonight needs. Then come back to me.',
  ];
}

// The logbook's own text: the story's first puzzle piece, and the reason
// the signal code matters.
const LOGBOOK_LINES = [
  'Logbook — Cape Morrow, last entry, Bram’s hand:',
  '“Meridian due before dawn. Lamp dark — oil gone, lens blind, crank seized twice this week.”',
  '“Signal code is on the cottage chart: LONG — SHORT — LONG. Flash it true and she answers.”',
  '“If the lamp stays dark, she’ll find the rocks. God keep her. — B.”',
];

// Narrator one-liners for looking at things. Shown above the strip.
function narratorLine(state, text, ms) {
  state.narrator = text;
  state.narratorUntil = performance.now() + (ms || 4200);
}

// Draw the dialogue box (floating panel over the lower scene) or nothing.
function drawDialogueBox(ctx, state) {
  const d = currentDialogueLine(state);
  if (!d) return;
  // The box sits BELOW the ground line (440) on the foreground apron, so it
  // never covers a character: the ground line is the top of the box's world.
  const x = 40, y = 462, w = 900, h = 106;
  ctx.save();
  ctx.fillStyle = 'rgba(8,12,24,0.88)';
  rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = '#c9a24a'; ctx.lineWidth = 2; rr(ctx, x, y, w, h, 10); ctx.stroke();
  // Speaker tab.
  ctx.fillStyle = '#c9a24a';
  rr(ctx, x + 14, y - 16, 120, 26, 6); ctx.fill();
  ctx.fillStyle = '#14100a'; ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'center';
  ctx.fillText(d.speaker.toUpperCase(), x + 74, y + 2);
  // Wrapped text.
  ctx.fillStyle = '#f2ead6'; ctx.font = '19px Georgia'; ctx.textAlign = 'left';
  const lines = wrapText(ctx, d.text, w - 40);
  lines.slice(0, 3).forEach(function (ln, i) { ctx.fillText(ln, x + 20, y + 34 + i * 25); });
  // Continue chevron.
  const blink = (state.time % 1) < 0.6;
  if (blink) {
    ctx.fillStyle = '#c9a24a'; ctx.font = 'bold 16px Georgia'; ctx.textAlign = 'right';
    ctx.fillText('▼', x + w - 16, y + h - 12);
  }
  ctx.restore();
}

function wrapText(ctx, text, maxW) {
  const words = text.split(' ');
  const out = [];
  let line = '';
  for (let i = 0; i < words.length; i++) {
    const test = line ? line + ' ' + words[i] : words[i];
    if (ctx.measureText(test).width > maxW && line) { out.push(line); line = words[i]; }
    else { line = test; }
  }
  if (line) out.push(line);
  return out;
}
