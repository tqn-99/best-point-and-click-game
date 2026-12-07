// scenes.js — the three rooms of Cape Morrow and everything in them you can
// click. A hotspot is: where it is, what it is called, when it shows, and
// what happens when Wren walks to it and uses it. Puzzles live in
// puzzles.js; this file only wires them to places.
'use strict';

function goToScene(state, scene, x, y) {
  state.scene = scene;
  state.wren.x = x; state.wren.y = y;
  state.wren.tx = x; state.wren.ty = y;
  state.wren.walking = false;
  state.selectedItem = null;
  state.hover = null;
  playBlip(440, 0.05);
}

const SCENES = {
  cliff: {
    paint: paintCliffScene,
    groundY: 440,
    walkMinX: 70, walkMaxX: 1210,
    entry: { x: 640, y: 440 },
    hotspots: [
      {
        id: 'lighthouseDoor', x: 430, y: 400, r: 48, standX: 430, standY: 440,
        label: 'Lamp-Room Door', verb: 'unlock',
        when: function (s) { return true; },
        act: function (s) {
          if (s.flags.lampUnlocked) { goToScene(s, 'lamp', 1080, 440); return; }
          if (s.inventory.indexOf('key') !== -1) {
            s.flags.lampUnlocked = true;
            openDialogue(s, 'Wren', [
              'Wren: The Brass Key turns — stiff, then smooth. The lamp room is open.',
              'Wren: Up there. The lamp, the crank, the lever. Everything tonight depends on.',
            ]);
            // Walk straight in once the lines are read — no second click.
            s.afterDialogue = function (st) { goToScene(st, 'lamp', 1080, 440); };
            playChime();
            return;
          }
          narratorLine(s, 'Locked. The old brass lock needs its key — Bram keeps it in the cottage.');
        },
      },
      {
        id: 'cottageDoor', x: 1114, y: 394, r: 48, standX: 1050, standY: 440,
        label: 'Keeper’s Cottage', verb: 'enter',
        when: function (s) { return true; },
        act: function (s) { goToScene(s, 'cottage', 1150, 440); },
      },
      {
        id: 'logbook', x: 760, y: 420, r: 44, standX: 760, standY: 440,
        label: 'Logbook', verb: 'read',
        when: function (s) { return true; },
        act: function (s) {
          s.flags.readLogbook = true;
          openDialogue(s, 'Logbook', LOGBOOK_LINES);
        },
      },
      {
        id: 'ship', x: 165, y: 348, r: 60, standX: 220, standY: 440, walk: false,
        label: 'The Meridian', verb: 'look',
        when: function (s) { return true; },
        act: function (s) {
          narratorLine(s, s.flags.won
            ? 'The Meridian rides safe at anchor, her lamps answering ours.'
            : 'The Meridian — due before dawn. Without our light she’ll find the rocks.');
        },
      },
    ],
  },

  cottage: {
    paint: paintCottageScene,
    groundY: 440,
    walkMinX: 90, walkMaxX: 1200,
    entry: { x: 1150, y: 440 },
    hotspots: [
      {
        id: 'bram', x: 430, y: 450, r: 58, standX: 520, standY: 440,
        label: 'Bram — Talk', verb: 'talk',
        when: function (s) { return true; },
        act: function (s) {
          const lines = bramLines(s); // read first: Bram answers from memory
          s.flags.metBram = true;
          if (s.flags.readLogbook && !s.flags.bramToldKey) s.flags.bramToldKey = true;
          openDialogue(s, 'Bram', lines);
        },
      },
      {
        id: 'drawer', x: 925, y: 353, r: 44, standX: 900, standY: 440,
        label: 'Desk Drawer', verb: 'open',
        when: function (s) { return true; },
        act: function (s) {
          if (!s.flags.bramToldKey) {
            narratorLine(s, 'Stuck fast. Bram would know how it opens — talk to him first.');
            return;
          }
          if (s.flags.gotKey) { narratorLine(s, 'Empty now, but for old charts and a pencil stub.'); return; }
          s.flags.gotKey = true;
          s.inventory.push('key');
          openDialogue(s, 'Wren', [
            'Wren: The Brass Key — heavy, warm from Bram’s pocket all these years.',
            'Wren: This opens the lamp-room door. One step closer to the light.',
          ]);
          playChime();
        },
      },
      {
        id: 'oilCan', x: 1150, y: 258, r: 42, standX: 1080, standY: 440,
        label: 'Oil Can', verb: 'take',
        when: function (s) { return !s.flags.gotOil; },
        act: function (s) {
          s.flags.gotOil = true;
          s.inventory.push('oil');
          narratorLine(s, 'Oil Can taken — lamp oil, sloshing half full. The lamp drinks it.');
          playBlip(760, 0.06);
        },
      },
      {
        id: 'chart', x: 680, y: 170, r: 48, standX: 680, standY: 440,
        label: 'Signal Chart', verb: 'take',
        when: function (s) { return !s.flags.gotChart; },
        act: function (s) {
          s.flags.gotChart = true;
          s.inventory.push('chart');
          openDialogue(s, 'Wren', [
            'Wren: The Signal Chart — LONG, SHORT, LONG. The Meridian’s answer-code.',
            'Wren: Flash it true from the lamp and she answers. Flash it wrong and she turns away.',
          ]);
          playChime();
        },
      },
      {
        id: 'cottageExit', x: 1232, y: 320, r: 44, standX: 1180, standY: 440,
        label: 'Back to the Cliff', verb: 'exit',
        when: function (s) { return true; },
        act: function (s) { goToScene(s, 'cliff', 1010, 440); },
      },
    ],
  },

  lamp: {
    paint: paintLampScene,
    groundY: 440,
    walkMinX: 90, walkMaxX: 1210,
    entry: { x: 1080, y: 440 },
    hotspots: [
      {
        id: 'lamp', x: 640, y: 255, r: 110, standX: 640, standY: 440,
        label: 'The Great Lamp', verb: 'use',
        when: function (s) { return true; },
        act: function (s) { useLamp(s); },
      },
      {
        id: 'crank', x: 920, y: 360, r: 52, standX: 880, standY: 440,
        label: 'Lens Crank', verb: 'turn',
        when: function (s) { return true; },
        act: function (s) { turnCrank(s); },
      },
      {
        id: 'lever', x: 343, y: 350, r: 50, standX: 400, standY: 440,
        label: 'Signal Lever', verb: 'pull',
        when: function (s) { return true; },
        act: function (s) { pullLever(s); },
      },
      {
        id: 'window', x: 185, y: 210, r: 70, standX: 300, standY: 440, walk: false,
        label: 'Round Window', verb: 'look',
        when: function (s) { return true; },
        act: function (s) {
          narratorLine(s, s.flags.won
            ? 'Through the glass: the Meridian at anchor, dawn breaking over the water.'
            : 'Through the glass: black water, and somewhere out there, the Meridian coming.');
        },
      },
      {
        id: 'stairs', x: 1160, y: 400, r: 48, standX: 1120, standY: 440,
        label: 'Stairs Down', verb: 'exit',
        when: function (s) { return true; },
        act: function (s) { goToScene(s, 'cliff', 470, 440); },
      },
    ],
  },
};

function sceneOf(state) { return SCENES[state.scene]; }

function visibleHotspots(state) {
  return sceneOf(state).hotspots.filter(function (h) { return h.when(state); });
}

function hotspotAt(state, x, y) {
  const list = visibleHotspots(state);
  for (let i = list.length - 1; i >= 0; i--) {
    const h = list[i];
    const dx = x - h.x, dy = y - h.y;
    if (dx * dx + dy * dy <= h.r * h.r) return h;
  }
  return null;
}
