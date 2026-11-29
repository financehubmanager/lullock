// Lullock's bootstrap: build the world, wire input and sound, run the slow
// loop, and stage a screenshot scene when ?shot= is given. In shot mode the
// world is staged once and then frozen, so the frame never changes and the
// same seed always gives the same screenshot.
import { STEP } from './config.js';
import { LullabyAudio } from './audio.js';
import { Input } from './input.js';
import { Renderer } from './render.js';
import { stageShot } from './shots.js';
import { World } from './world.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;

const world = new World();
const audio = new LullabyAudio();
world.attachAudio(audio);
const input = new Input(canvas, world, () => audio.resume());
const renderer = new Renderer(canvas);

let shotMode = false;
if (params.has('shot')) {
  const staged = stageShot(params.get('shot') || 'start', world);
  void staged;
  world.frozen = true;
  shotMode = true;
} else {
  world.reset(seed);
}

function describeScreen() {
  if (world.phase === 'title') return 'Lullock, a bedtime puzzle. Press any key to begin.';
  if (world.phase === 'play') {
    return `Lullock. ${world.settledCount} of 3 lights settled. Turn a ring until its light meets the moonbeam.`;
  }
  if (world.phase === 'breathe') {
    const breath = world.breathState();
    return `Lullock. ${breath.phase === 'in' ? 'Breathe in' : 'Breathe out'}. Breath ${world.breathsDone() + 1} of 3.`;
  }
  return 'Lullock. Sleep well.';
}

let last = performance.now();
let lastStatus = '';
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  if (!shotMode) {
    input.update(dt);
    world.step(dt);
  }
  renderer.draw(world, input.selectedRing);
  const text = describeScreen();
  if (text !== lastStatus) {
    status.textContent = text;
    lastStatus = text;
  }
  requestAnimationFrame(frame);
}

// For probes and playtests: the live state, read-only from the outside.
window.LULLOCK = {
  get screen() {
    return world.screen;
  },
  get state() {
    return {
      phase: world.phase,
      time: world.time,
      dim: world.dim,
      settled: world.settledCount,
      breathsDone: world.breathsDone(),
      rings: world.rings.map((ring) => ({
        angle: ring.angle,
        target: ring.target,
        settled: ring.settled,
      })),
    };
  },
  begin() {
    world.begin();
  },
  turnRing(index, direction, dt) {
    world.turnRing(index, direction, dt || STEP);
  },
  restart() {
    world.restart();
  },
};

requestAnimationFrame(frame);
