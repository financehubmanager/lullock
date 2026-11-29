// Lullock's world: one slow rotating puzzle, its dim, and its breathing cue.
// The session has four phases and nothing else: title, play, breathe and
// goodnight. There is no score, no timer and no fail state anywhere here.
import {
  BREATHE_DELAY_SECONDS,
  BREATH_CYCLES,
  BREATH_IN_SECONDS,
  BREATH_OUT_SECONDS,
  DEFAULT_SEED,
  DIM_EASE_PER_SEC,
  DIM_MAX,
  DIM_PER_RING,
  FIREFLY_COUNT,
  PETAL_SPAN_DEG,
  RING_COUNT,
  RING_RADII,
  RING_WIDTH,
  SETTLE_EASE_PER_SEC,
  SETTLE_TOLERANCE_DEG,
  STAR_COUNT,
  TURN_SPEED_KEYS_DEG,
} from './config.js';
import { mulberry32, range } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATHE = 'breathe';
export const SCREEN_GOODNIGHT = 'goodnight';

// The moonbeam the petals must meet: straight up from the wheel's centre.
export const BEAM_ANGLE_DEG = -90;

export function normDeg(angle) {
  let a = angle % 360;
  if (a > 180) a -= 360;
  if (a < -180) a += 360;
  return a;
}

/** Shortest signed difference from `from` to `to`, in degrees. */
export function angleDiff(from, to) {
  return normDeg(to - from);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export class World {
  constructor() {
    this.seed = DEFAULT_SEED;
    this.phase = SCREEN_TITLE;
    this.time = 0;
    this.dim = 0;
    this.dimTarget = 0;
    this.rings = [];
    this.stars = [];
    this.fireflies = [];
    this.breatheTimer = 0;
    this.breathTime = 0;
    this.settleFlash = 0;
    this.frozen = false;
    this.audio = null;
    this.reset(DEFAULT_SEED);
  }

  attachAudio(audio) {
    this.audio = audio;
  }

  reset(seed) {
    this.seed = seed;
    this.phase = SCREEN_TITLE;
    this.time = 0;
    this.dim = 0;
    this.dimTarget = 0;
    this.breatheTimer = 0;
    this.breathTime = 0;
    this.settleFlash = 0;
    const rng = mulberry32(seed);
    // Every ring's target is the moonbeam itself, straight up: turn the ring
    // until its petal meets the beam. Each petal starts a good turn away so
    // the player has something slow to do.
    const offsets = [150, -115, 80];
    this.rings = [];
    for (let index = 0; index < RING_COUNT; index += 1) {
      const target = BEAM_ANGLE_DEG;
      this.rings.push({
        radius: RING_RADII[index],
        width: RING_WIDTH,
        angle: normDeg(target + offsets[index]),
        target,
        settled: false,
        settleAnim: 0,
      });
    }
    this.stars = [];
    for (let index = 0; index < STAR_COUNT; index += 1) {
      this.stars.push({
        x: rng(),
        y: rng() * 0.85,
        radius: range(rng, 0.6, 1.8),
        twinkle: range(rng, 0, Math.PI * 2),
        speed: range(rng, 0.25, 0.7),
      });
    }
    this.fireflies = [];
    for (let index = 0; index < FIREFLY_COUNT; index += 1) {
      this.fireflies.push({
        x: range(rng, 0.15, 0.85),
        y: range(rng, 0.2, 0.85),
        phase: range(rng, 0, Math.PI * 2),
        drift: range(rng, 0.008, 0.02),
        radius: range(rng, 1.2, 2.4),
      });
    }
  }

  get settledCount() {
    return this.rings.filter((ring) => ring.settled).length;
  }

  get screen() {
    return this.phase;
  }

  /** The wheel's centre, in fractions of the canvas. */
  wheelCentre(width, height) {
    return { x: width * 0.5, y: height * 0.56 };
  }

  /** A ring's radius in pixels for this canvas size. */
  ringRadius(index, width, height) {
    const scale = Math.min(width, height) / 480;
    return this.rings[index].radius * scale;
  }

  ringWidth(width, height) {
    return RING_WIDTH * (Math.min(width, height) / 480);
  }

  begin() {
    if (this.phase === SCREEN_TITLE) {
      this.phase = SCREEN_PLAY;
      if (this.audio) this.audio.resume();
    }
  }

  restart() {
    this.reset(this.seed);
  }

  /** Keyboard turning: a slow, steady turn while the key is held. */
  turnRing(index, direction, dt) {
    const ring = this.rings[index];
    if (!ring || ring.settled || this.phase !== SCREEN_PLAY) return;
    ring.angle = normDeg(ring.angle + direction * TURN_SPEED_KEYS_DEG * dt);
  }

  /** Pointer dragging: the ring follows the pointer, gently rate-limited. */
  dragRing(index, deltaDeg) {
    const ring = this.rings[index];
    if (!ring || ring.settled || this.phase !== SCREEN_PLAY) return;
    ring.angle = normDeg(ring.angle + clamp(deltaDeg, -1.2, 1.2));
  }

  /** Signed degrees from a ring's petal to its target. */
  angleError(index) {
    const ring = this.rings[index];
    return angleDiff(ring.angle, ring.target);
  }

  /** Turn a ring toward its target at a gentle pace; true once it settles. */
  turnTowardTarget(index, dt, speedDegPerSec) {
    const ring = this.rings[index];
    if (!ring || ring.settled) return true;
    const error = this.angleError(index);
    const step = clamp(error, -speedDegPerSec * dt, speedDegPerSec * dt);
    ring.angle = normDeg(ring.angle + step);
    return false;
  }

  /** Which ring's band holds this point, or -1 when the point is elsewhere. */
  ringAtPoint(x, y, width, height) {
    if (this.phase !== SCREEN_PLAY) return -1;
    const centre = this.wheelCentre(width, height);
    const distance = Math.hypot(x - centre.x, y - centre.y);
    const band = this.ringWidth(width, height);
    for (let index = 0; index < RING_COUNT; index += 1) {
      const radius = this.ringRadius(index, width, height);
      if (Math.abs(distance - radius) <= band / 2 + 8) return index;
    }
    return -1;
  }

  /** Angle of a point around the wheel's centre, in degrees. */
  angleAtPoint(x, y, width, height) {
    const centre = this.wheelCentre(width, height);
    return (Math.atan2(y - centre.y, x - centre.x) * 180) / Math.PI;
  }

  step(dt) {
    if (this.frozen) return;
    this.time += dt;
    if (this.settleFlash > 0) this.settleFlash = Math.max(0, this.settleFlash - dt * 1.4);

    if (this.phase === SCREEN_PLAY) {
      for (const ring of this.rings) {
        if (ring.settled) continue;
        if (Math.abs(angleDiff(ring.angle, ring.target)) <= SETTLE_TOLERANCE_DEG) {
          ring.angle = ring.target;
          ring.settled = true;
          ring.settleAnim = 1;
          this.settleFlash = 1;
          if (this.audio) this.audio.chime();
        }
      }
      for (const ring of this.rings) {
        if (ring.settleAnim > 0) ring.settleAnim = Math.max(0, ring.settleAnim - dt * SETTLE_EASE_PER_SEC);
      }
      if (this.settledCount === RING_COUNT) {
        this.breatheTimer += dt;
        if (this.breatheTimer >= BREATHE_DELAY_SECONDS) {
          this.phase = SCREEN_BREATHE;
          this.breathTime = 0;
        }
      }
    }

    if (this.phase === SCREEN_BREATHE) {
      this.breathTime += dt;
      const total = BREATH_CYCLES * (BREATH_IN_SECONDS + BREATH_OUT_SECONDS);
      if (this.audio) {
        const cycle = this.breathTime % (BREATH_IN_SECONDS + BREATH_OUT_SECONDS);
        if (cycle < BREATH_IN_SECONDS) this.audio.setBreath(cycle / BREATH_IN_SECONDS, 'in');
        else this.audio.setBreath((cycle - BREATH_IN_SECONDS) / BREATH_OUT_SECONDS, 'out');
      }
      if (this.breathTime >= total) {
        this.phase = SCREEN_GOODNIGHT;
        if (this.audio) this.audio.silence();
      }
    }

    // The dim eases toward where the session has reached: one third darker
    // per settled ring, a little darker still while breathing.
    let target = this.settledCount * DIM_PER_RING * DIM_MAX;
    if (this.phase === SCREEN_BREATHE || this.phase === SCREEN_GOODNIGHT) target = DIM_MAX + 0.07;
    this.dimTarget = target;
    const rate = DIM_EASE_PER_SEC * dt;
    this.dim += clamp(target - this.dim, -rate, rate);
    if (this.audio) this.audio.setDim(this.dim);
  }

  /** Current breath: 'in' or 'out', and progress 0..1 through that half. */
  breathState() {
    const cycleSeconds = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
    const cycle = this.breathTime % cycleSeconds;
    if (cycle < BREATH_IN_SECONDS) return { phase: 'in', progress: cycle / BREATH_IN_SECONDS };
    return { phase: 'out', progress: (cycle - BREATH_IN_SECONDS) / BREATH_OUT_SECONDS };
  }

  /** How many slow breaths have finished. */
  breathsDone() {
    const cycleSeconds = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
    return Math.floor(this.breathTime / cycleSeconds);
  }

  /** Petal span, in degrees, for drawing. */
  petalSpan() {
    return PETAL_SPAN_DEG;
  }
}
