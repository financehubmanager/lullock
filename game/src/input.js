// Lullock's input: pointer dragging on a ring, or keys 1–3 plus arrows.
// Turning is always slow on purpose; there is no fast action anywhere.
import { SCREEN_GOODNIGHT, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

export class Input {
  constructor(canvas, world, onFirstGesture) {
    this.canvas = canvas;
    this.world = world;
    this.onFirstGesture = onFirstGesture;
    this.selectedRing = 0;
    this.draggingRing = -1;
    this.lastPointerAngle = 0;
    this.keys = new Set();
    this.attach();
  }

  attach() {
    this.canvas.addEventListener('pointerdown', (event) => this.onPointerDown(event));
    window.addEventListener('pointermove', (event) => this.onPointerMove(event));
    window.addEventListener('pointerup', () => { this.draggingRing = -1; });
    window.addEventListener('keydown', (event) => this.onKeyDown(event));
    window.addEventListener('keyup', (event) => this.keys.delete(event.code));
  }

  point(event) {
    const rect = this.canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  onPointerDown(event) {
    this.onFirstGesture();
    const { x, y } = this.point(event);
    const world = this.world;
    if (world.phase === SCREEN_TITLE) {
      world.begin();
      return;
    }
    if (world.phase !== SCREEN_PLAY) return;
    const ring = world.ringAtPoint(x, y, this.canvas.width, this.canvas.height);
    if (ring >= 0) {
      this.selectedRing = ring;
      this.draggingRing = ring;
      this.lastPointerAngle = world.angleAtPoint(x, y, this.canvas.width, this.canvas.height);
      this.canvas.setPointerCapture(event.pointerId);
    }
  }

  onPointerMove(event) {
    if (this.draggingRing < 0) return;
    const { x, y } = this.point(event);
    const world = this.world;
    const angle = world.angleAtPoint(x, y, this.canvas.width, this.canvas.height);
    let delta = angle - this.lastPointerAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    this.lastPointerAngle = angle;
    world.dragRing(this.draggingRing, delta);
  }

  onKeyDown(event) {
    this.onFirstGesture();
    const world = this.world;
    if (event.code === 'KeyR') {
      world.restart();
      this.selectedRing = 0;
      return;
    }
    if (world.phase === SCREEN_TITLE) {
      if (event.code === 'Enter' || event.code === 'Space') world.begin();
      return;
    }
    if (world.phase === SCREEN_GOODNIGHT) return;
    if (event.code === 'Digit1' || event.code === 'Digit2' || event.code === 'Digit3') {
      const index = Number(event.code.slice(-1)) - 1;
      if (index < world.rings.length) this.selectedRing = index;
      return;
    }
    this.keys.add(event.code);
  }

  /** Held keys turn the selected ring, a little at a time, every frame. */
  update(dt) {
    if (this.world.phase !== SCREEN_PLAY) return;
    if (this.keys.has('ArrowLeft')) this.world.turnRing(this.selectedRing, -1, dt);
    if (this.keys.has('ArrowRight')) this.world.turnRing(this.selectedRing, 1, dt);
  }
}
