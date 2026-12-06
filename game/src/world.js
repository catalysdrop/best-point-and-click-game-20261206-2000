// The world: what is lit, what the player found, and what Mira says.
// One job: the puzzle rules and the dialogue they produce. It knows nothing
// about the canvas or the keyboard.
//
// The errand: dusk is falling over the harbour of Teluk Senja and its three
// lights are dark. Mira the lantern keeper carries an oil flask and a flint
// striker. Light the harbour lantern, the rowboat's bow lamp and the great
// lighthouse lamp before the tide turns, and the harbour glows again.
import { HOTSPOTS, ITEMS } from './config.js';

export const EVENT_NONE = 0;
export const EVENT_LIGHT = 1 << 0;
export const EVENT_LOCKED = 1 << 1;
export const EVENT_KEY = 1 << 2;
export const EVENT_WIN = 1 << 3;

const INTRO_LINE =
  'Dusk is falling and the harbour lights are dark. I must light all three before the tide turns.';
const WIN_LINE =
  'Look — the harbour glows again! Three lights, one keeper, and the tide can wait.';

const FLAVOUR = {
  'harbor-lantern':
    'The harbour lantern burns steady and gold. The gulls are already circling it.',
  rowboat:
    'The bow lamp sways with the boat, throwing gold ripples across the water.',
  'lighthouse-door':
    'The great lamp turns above us now, sweeping its beam over the dark sea.',
};

/**
 * A fresh world. `random` seeds the stars, fireflies and wave phases so a
 * seeded run always looks the same.
 */
export function createWorld(random) {
  const stars = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({
      x: random() * 1280,
      y: random() * 300,
      r: 0.6 + random() * 1.6,
      twinkle: random() * Math.PI * 2,
    });
  }
  const fireflies = [];
  for (let i = 0; i < 14; i += 1) {
    fireflies.push({
      x: 60 + random() * 1160,
      y: 380 + random() * 170,
      phase: random() * Math.PI * 2,
      speed: 0.4 + random() * 0.8,
    });
  }
  const waves = [];
  for (let i = 0; i < 9; i += 1) {
    waves.push({ y: 384 + i * 9, offset: random() * Math.PI * 2, speed: 0.5 + random() * 0.7 });
  }

  const state = {
    stars,
    fireflies,
    waves,
    time: 0,
    // Puzzle state.
    lit: { 'harbor-lantern': false, rowboat: false, 'lighthouse-door': false },
    keyFound: false,
    doorOpen: false,
    won: false,
    steps: 0,
    // Dialogue: the line showing now, and how much of it has typed out.
    speaker: 'Mira',
    line: INTRO_LINE,
    lineShown: 0,
    // Inventory: both objects are carried from the start; the player picks
    // one to use, or none to just look.
    selectedItem: null,
    items: ITEMS.map((item) => item.id),
    // Which hotspot the mouse is over / the keyboard has focused, or -1.
    hovered: -1,
    focused: -1,
  };

  function setLine(speaker, line) {
    state.speaker = speaker;
    state.line = line;
    state.lineShown = 0;
  }

  function lightsLit() {
    return Object.values(state.lit).filter(Boolean).length;
  }

  function checkWin() {
    if (!state.won && lightsLit() === 3) {
      state.won = true;
      setLine('Mira', WIN_LINE);
      return EVENT_WIN;
    }
    return EVENT_NONE;
  }

  function lightLantern(id) {
    state.lit[id] = true;
    state.steps += 1;
    if (id === 'harbor-lantern') {
      setLine('Mira', 'The harbour lantern blooms gold. One light down, two to go.');
    } else if (id === 'rowboat') {
      setLine('Mira', 'The rowboat’s bow lamp flickers awake. Two lights burning now.');
    }
    return EVENT_LIGHT | checkWin();
  }

  /**
   * Use the selected inventory item (or just look) on a hotspot.
   * Returns an event bitmask the loop turns into sound.
   */
  function activateHotspot(id) {
    if (state.won) return EVENT_NONE;
    if (id === 'harbor-lantern' || id === 'rowboat') {
      if (state.lit[id]) {
        setLine('Mira', FLAVOUR[id]);
        return EVENT_NONE;
      }
      return lightLantern(id);
    }
    // The lighthouse door.
    if (state.lit['lighthouse-door']) {
      setLine('Mira', FLAVOUR['lighthouse-door']);
      return EVENT_NONE;
    }
    if (!state.keyFound) {
      state.keyFound = true;
      state.steps += 1;
      setLine(
        'Mira',
        'Locked fast. But something glints under the doormat — a brass key! The keeper must have hidden it there.',
      );
      return EVENT_KEY;
    }
    if (!state.doorOpen) {
      state.doorOpen = true;
      state.steps += 1;
      setLine('Mira', 'The key turns! Up the winding stair — the great lamp is waiting.');
      return EVENT_KEY;
    }
    state.lit['lighthouse-door'] = true;
    state.steps += 1;
    setLine('Mira', 'The great lamp catches with a soft whoomph, and its beam sweeps the sea.');
    return EVENT_LIGHT | checkWin();
  }

  function selectItem(id) {
    state.selectedItem = state.selectedItem === id ? null : id;
    if (state.selectedItem !== null) {
      const item = ITEMS.find((entry) => entry.id === id);
      setLine('Mira', `${item.name} — ${item.blurb}`);
    }
    return EVENT_NONE;
  }

  function reset() {
    state.lit = { 'harbor-lantern': false, rowboat: false, 'lighthouse-door': false };
    state.keyFound = false;
    state.doorOpen = false;
    state.won = false;
    state.steps = 0;
    state.selectedItem = null;
    state.hovered = -1;
    state.focused = -1;
    setLine('Mira', INTRO_LINE);
  }

  /** Advance the clock: typewriter, twinkle, bobbing boat, sweeping beam. */
  function step(dt) {
    state.time += dt;
    if (state.lineShown < state.line.length) {
      state.lineShown = Math.min(state.line.length, state.lineShown + dt * 55);
    }
  }

  return {
    state,
    reset,
    step,
    activateHotspot,
    selectItem,
    setLine,
    lightsLit,
    hotspotById(id) {
      return HOTSPOTS.find((spot) => spot.id === id);
    },
  };
}
