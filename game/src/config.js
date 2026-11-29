// Lullock — configuration: one slow rotating puzzle that dims you to sleep.
// Every number here serves the brief: nothing fast, nothing startling, no
// score, no timer, no fail state. The session is three rings, one moonbeam,
// and a breathing cue at the end.
export const STEP = 1 / 60;

// The wheel: three concentric rings the player turns. Each ring carries one
// glowing moonpetal; turn the ring until its petal meets the moonbeam above.
export const RING_COUNT = 3;
export const RING_RADII = [66, 112, 160];
export const RING_WIDTH = 26;
// A petal spans this many degrees of its ring.
export const PETAL_SPAN_DEG = 46;
// Close enough to the beam that the ring settles on its own, with a soft snap.
export const SETTLE_TOLERANCE_DEG = 5;
// How fast a ring may turn, degrees per second: deliberately slow.
export const TURN_SPEED_KEYS_DEG = 26;
export const TURN_SPEED_DRAG_MAX_DEG = 70;
// How quickly a settling ring eases into its locked angle.
export const SETTLE_EASE_PER_SEC = 3.2;

// The dim: each settled ring darkens the room by one third of the full dim.
export const DIM_PER_RING = 1 / 3;
export const DIM_MAX = 0.78;
// The dim eases toward its target; never a sudden jump in light.
export const DIM_EASE_PER_SEC = 0.22;

// The breathing cue: one slow breath is 4 s in, 6 s out; three breaths close
// the session.
export const BREATH_IN_SECONDS = 4;
export const BREATH_OUT_SECONDS = 6;
export const BREATH_CYCLES = 3;
// Seconds of quiet after the last ring settles before the breathing cue.
export const BREATHE_DELAY_SECONDS = 1.6;

// Palette: a calm low-contrast night that stays readable as it darkens.
export const PALETTE = {
  skyTop: '#1c2444',
  skyBottom: '#0e1326',
  nightOverlay: '5, 8, 18',
  star: '#dfe6ff',
  ringBand: '#39466b',
  ringBandSettled: '#2c3757',
  petal: '#e9c87e',
  petalSettled: '#c9a86a',
  beam: '#f2e3ae',
  moon: '#f5eeda',
  heart: '#efe3b8',
  firefly: '#ffe9a8',
  text: '#e8e4d4',
  textDim: '#b9bfae',
  hint: '#aab3c8',
};

export const STAR_COUNT = 90;
export const FIREFLY_COUNT = 14;

// Seeded layout: the same seed always builds the same night.
export const DEFAULT_SEED = 1;
