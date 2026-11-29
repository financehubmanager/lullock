// The screenshot scenes behind ?shot=start|play|dim|breathe. Each one plays
// the real rules forward from a fresh world for a fixed number of steps, so
// the frame is what a short session really looks like and the same seed always
// gives the same frame. The four shots tell the session as it goes: the puzzle
// near its start, one light settled, the room dimmed with two lights settled,
// and the closing breathing cue.
import { STEP, TURN_SPEED_KEYS_DEG } from './config.js';
import { SCREEN_BREATHE, SCREEN_GOODNIGHT, SCREEN_PLAY, SCREEN_TITLE, normDeg } from './world.js';

const SAMPLE = STEP;

/** Step the world forward by `seconds` at the fixed step size. */
function runFor(world, seconds) {
  for (let t = 0; t < seconds; t += SAMPLE) world.step(SAMPLE);
}

/**
 * Turn one ring toward its target with the same gentle pace a player uses,
 * for at most `maxSeconds`; true when the ring settles.
 */
function settleRing(world, index, maxSeconds) {
  for (let t = 0; t < maxSeconds; t += SAMPLE) {
    if (world.turnTowardTarget(index, SAMPLE, TURN_SPEED_KEYS_DEG * 2.2)) return true;
    world.step(SAMPLE);
  }
  return world.rings[index].settled;
}

/** Turn a ring part of the way toward its target, leaving it mid-turn. */
function turnPartway(world, index, fraction, maxSeconds) {
  const ring = world.rings[index];
  const startError = world.angleError(index);
  const goal = normDeg(ring.angle + startError * fraction);
  for (let t = 0; t < maxSeconds; t += SAMPLE) {
    const remaining = normDeg(goal - ring.angle);
    if (Math.abs(remaining) < 0.5) break;
    const step = Math.max(-TURN_SPEED_KEYS_DEG * 2.2 * SAMPLE, Math.min(TURN_SPEED_KEYS_DEG * 2.2 * SAMPLE, remaining));
    ring.angle = normDeg(ring.angle + step);
    world.step(SAMPLE);
    if (ring.settled) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * Any other name is the start scene.
 */
export function stageShot(name, world) {
  world.reset(1);
  if (name !== 'play' && name !== 'dim' && name !== 'breathe') {
    // Start: the title over a fresh, bright night, a few seconds in.
    runFor(world, 4);
    return { screen: SCREEN_TITLE };
  }

  world.begin();
  if (name === 'play') {
    // Play: the first ring settled, the second mid-turn, the room a little dimmer.
    settleRing(world, 0, 30);
    turnPartway(world, 1, 0.55, 12);
    runFor(world, 1);
    return { screen: SCREEN_PLAY };
  }

  if (name === 'dim') {
    // Dim: two lights settled, the third a few degrees short, the room dark.
    settleRing(world, 0, 30);
    settleRing(world, 1, 30);
    turnPartway(world, 2, 0.9, 14);
    runFor(world, 2);
    return { screen: SCREEN_PLAY };
  }

  // Breathe: every ring settled, deep into the second slow breath.
  settleRing(world, 0, 30);
  settleRing(world, 1, 30);
  settleRing(world, 2, 30);
  runFor(world, 1.6);
  runFor(world, 13);
  return { screen: world.phase === SCREEN_GOODNIGHT ? SCREEN_GOODNIGHT : SCREEN_BREATHE };
}
