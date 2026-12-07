// state.js — the game's single source of truth: where Wren is, what she
// carries, what Bram remembers, and which puzzles are solved. Every other
// file reads this object and never keeps its own copy of a flag.
'use strict';

const GAME_TITLE = 'The Last Light of Cape Morrow';
const GAME_GOAL = 'Relight the lamp before dawn — the Meridian is coming.';

// A fresh game. Shot-staging (main.js) mutates a copy of this, never the
// definition, so a real play-through always starts clean.
function newGameState() {
  return {
    scene: 'cliff', // 'cliff' | 'cottage' | 'lamp'
    // Wren, the apprentice keeper. x/y are feet position on the 1280x720 stage.
    wren: { x: 640, y: 440, tx: 640, ty: 440, facing: 1, walking: false, bob: 0 },
    flags: {
      readLogbook: false,   // Wren read the logbook on the cliff rock
      metBram: false,       // first talk with Bram in the cottage
      bramToldKey: false,   // Bram told Wren where the brass key hides
      gotKey: false,        // brass key taken from the drawer
      gotOil: false,        // oil can taken from the cottage shelf
      gotChart: false,      // signal chart taken from the cottage wall
      lampUnlocked: false,  // lighthouse door opened with the brass key
      oilPoured: false,     // lamp primed with oil
      crankTurns: 0,        // 0..3 turns of the lens crank
      lensAligned: false,   // crankTurns reached 3: lens on the Meridian's bearing
      signalFlashed: false, // lever pulled: the code flashed to the ship
      won: false,           // the Meridian answered the signal
    },
    inventory: [],          // item ids in strip order: 'oil' | 'key' | 'chart'
    selectedItem: null,     // item id the player picked to use on a hotspot
    dialogue: null,         // { speaker, lines: [..], index } or null
    narrator: '',           // one-line narrator text shown above the strip
    narratorUntil: 0,       // performance.now() deadline for the narrator line
    hover: null,            // hotspot id under the mouse, or null
    mouse: { x: -1, y: -1 },
    showLabels: false,      // shot staging forces hotspot labels visible
    time: 0,                // seconds since boot, drives ambient animation
    shot: null,             // '?shot=' staging name, or null in real play
  };
}

// Item catalogue: what the inventory strip draws and what each item is for.
const ITEMS = {
  oil:   { name: 'Oil Can',    blurb: 'Lamp oil, sloshing half full. The lamp drinks it.' },
  key:   { name: 'Brass Key',  blurb: 'Heavy, warm from Bram’s pocket. Fits the lamp-room door.' },
  chart: { name: 'Signal Chart', blurb: 'Bram’s hand: LONG — SHORT — LONG. The Meridian’s answer-code.' },
};

// Puzzle progress as a single number the HUD and the win screen share.
function puzzlesSolved(state) {
  let n = 0;
  if (state.flags.readLogbook) n += 1;
  if (state.flags.gotKey) n += 1;
  if (state.flags.oilPoured) n += 1;
  if (state.flags.lensAligned) n += 1;
  if (state.flags.signalFlashed) n += 1;
  return n;
}
