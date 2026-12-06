// Every tuning number, colour and hotspot in one place. The scene is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

// The simulation's fixed step, in seconds: 60 updates a second whatever the
// display's rate.
export const STEP = 1 / 60;

// The three hotspots the player can use, in the order Tab cycles them.
// Each one is a painted object in the scene with a pulsing gold ring, so it
// reads as usable at a glance.
export const HOTSPOTS = [
  {
    id: 'harbor-lantern',
    label: 'Harbor Lantern',
    verb: 'Light it',
    // The hanging lamp on the pier post, left side.
    x: 128, y: 296, w: 116, h: 150,
    ringX: 186, ringY: 352, ringR: 62,
  },
  {
    id: 'rowboat',
    label: 'Old Rowboat',
    verb: 'Light its bow lamp',
    // The moored boat bobbing on the water, centre-right.
    x: 788, y: 372, w: 250, h: 98,
    ringX: 913, ringY: 430, ringR: 54,
  },
  {
    id: 'lighthouse-door',
    label: 'Lighthouse Door',
    verb: 'Open it',
    // The door at the foot of the lighthouse, far right.
    x: 1108, y: 452, w: 96, h: 112,
    ringX: 1156, ringY: 508, ringR: 58,
  },
];

// The two objects in the inventory strip, there from the first frame so the
// strip always shows two objects.
export const ITEMS = [
  { id: 'oil', name: 'Oil Flask', blurb: 'Lamp oil, half full.' },
  { id: 'flint', name: 'Flint Striker', blurb: 'Sparks on the first strike.' },
];

// Where Mira, the lantern keeper, stands on the pier.
export const MIRA = { x: 560, feetY: 566, height: 196 };

// The pier deck and the sea behind it.
export const PIER = { topY: 470, bottomY: 648 };
export const SEA = { topY: 372, bottomY: 470 };

export const PALETTE = {
  skyTop: '#241a4e',
  skyMid: '#5b2a63',
  skyHorizon: '#e8734a',
  seaDeep: '#1d2f57',
  seaLight: '#3a5a8c',
  moon: '#ffe9b0',
  pierWood: '#6b4a2f',
  pierWoodDark: '#4e3421',
  pierWoodLight: '#8a6242',
  rope: '#c9a86a',
  brass: '#d9a441',
  brassDark: '#8a6420',
  glassWarm: '#ffd97a',
  flame: '#ffb347',
  lighthouse: '#f3e6d0',
  lighthouseBand: '#b8452f',
  houseWall: '#3a2b4d',
  houseRoof: '#241a33',
  windowLit: '#ffcf6e',
  miraCloak: '#2f7d6d',
  miraCloakDark: '#1f5c50',
  miraSkin: '#f2c9a0',
  miraHair: '#3a2417',
  miraScarf: '#e8734a',
  parchment: '#f6e8c8',
  parchmentDark: '#d9c08a',
  ink: '#33241a',
  mutedInk: '#6b543a',
  panel: '#241a33',
  gold: '#ffd97a',
  text: '#f6e8c8',
  muted: '#b9a58c',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const UI_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best (fewest) steps to light the harbour is kept between visits. */
export const BEST_KEY = 'lantern-keeper.best-steps';
