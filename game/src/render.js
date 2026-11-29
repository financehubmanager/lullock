// Lullock's render: one soft night scene, drawn on a 2D canvas. The palette
// is low-contrast and stays readable as the room dims; nothing flashes, and
// the only motion is slow: twinkling stars, drifting fireflies, a ring turning
// at a gentle pace, and the breathing moon.
import { PALETTE } from './config.js';
import { BEAM_ANGLE_DEG, SCREEN_BREATHE, SCREEN_GOODNIGHT, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function smoothstep(t) {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  resize() {
    const width = this.canvas.clientWidth || 1280;
    const height = this.canvas.clientHeight || 480;
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    return { width, height };
  }

  draw(world, selectedRing) {
    const { width, height } = this.resize();
    const ctx = this.ctx;
    const dim = world.dim;
    const centre = world.wheelCentre(width, height);
    const outerRadius = world.ringRadius(world.rings.length - 1, width, height);

    this.drawSky(ctx, width, height, dim);
    this.drawStars(ctx, world, width, height);
    this.drawFireflies(ctx, world, width, height);

    const wheelAlpha = this.wheelAlpha(world);
    if (wheelAlpha > 0) {
      ctx.save();
      ctx.globalAlpha = wheelAlpha;
      this.drawBeam(ctx, centre, outerRadius, world, dim);
      this.drawRings(ctx, world, centre, width, height, selectedRing);
      this.drawHeart(ctx, centre, world, dim);
      ctx.restore();
    }

    // The night overlay: the scene darkens smoothly as rings settle. The
    // breathing moon is drawn after it, so it stays luminous; text is drawn
    // last, so it stays readable in the dark.
    if (dim > 0) {
      ctx.fillStyle = `rgba(${PALETTE.nightOverlay}, ${(dim * 0.5).toFixed(3)})`;
      ctx.fillRect(0, 0, width, height);
    }

    if (world.phase === SCREEN_BREATHE || world.phase === SCREEN_GOODNIGHT) {
      this.drawBreathingMoon(ctx, world, width, height);
    }

    this.drawText(ctx, world, width, height, selectedRing);
  }

  wheelAlpha(world) {
    if (world.phase === SCREEN_BREATHE) return 1 - smoothstep(world.breathTime / 2);
    if (world.phase === SCREEN_GOODNIGHT) return 0;
    return 1;
  }

  drawSky(ctx, width, height, dim) {
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    // A soft glow low on the horizon, like the last light of the day.
    const horizon = ctx.createRadialGradient(
      width * 0.5, height * 1.05, 10,
      width * 0.5, height * 1.05, width * 0.55,
    );
    horizon.addColorStop(0, `rgba(214, 178, 120, ${(0.16 * (1 - dim)).toFixed(3)})`);
    horizon.addColorStop(1, 'rgba(214, 178, 120, 0)');
    ctx.fillStyle = horizon;
    ctx.fillRect(0, 0, width, height);
  }

  drawStars(ctx, world, width, height) {
    const dim = world.dim;
    for (const star of world.stars) {
      const twinkle = 0.5 + 0.5 * Math.sin(world.time * star.speed + star.twinkle);
      const alpha = (0.25 + 0.45 * twinkle) * (1 - dim * 0.45);
      ctx.fillStyle = `rgba(223, 230, 255, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(star.x * width, star.y * height, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawFireflies(ctx, world, width, height) {
    const dim = world.dim;
    for (const fly of world.fireflies) {
      const driftX = Math.sin(world.time * fly.drift + fly.phase) * 14;
      const driftY = Math.cos(world.time * fly.drift * 0.8 + fly.phase) * 9;
      const pulse = 0.5 + 0.5 * Math.sin(world.time * 0.6 + fly.phase * 2);
      const alpha = (0.25 + 0.5 * pulse) * (1 - dim * 0.5);
      const x = fly.x * width + driftX;
      const y = fly.y * height + driftY;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, fly.radius * 4);
      glow.addColorStop(0, `rgba(255, 233, 168, ${alpha.toFixed(3)})`);
      glow.addColorStop(1, 'rgba(255, 233, 168, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, fly.radius * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawBeam(ctx, centre, outerRadius, world, dim) {
    const angle = toRad(BEAM_ANGLE_DEG);
    const endX = centre.x + Math.cos(angle) * (outerRadius + 8);
    const endY = centre.y + Math.sin(angle) * (outerRadius + 8);
    // The moonbeam: a soft wide glow with a brighter core, pointing up.
    ctx.save();
    ctx.strokeStyle = `rgba(242, 227, 174, ${(0.16 * (1 - dim * 0.4)).toFixed(3)})`;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(centre.x, centre.y);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.strokeStyle = `rgba(242, 227, 174, ${(0.5 * (1 - dim * 0.3)).toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(centre.x, centre.y);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.restore();
    // A small crescent moon where the beam leaves the wheel. It stays off
    // the title screen, where it would sit on the subtitle.
    if (world.phase !== SCREEN_TITLE) {
      const moonX = centre.x + Math.cos(angle) * (outerRadius + 26);
      const moonY = centre.y + Math.sin(angle) * (outerRadius + 26);
      this.drawCrescent(ctx, moonX, moonY, 13, PALETTE.moon, 0.9 * (1 - dim * 0.25));
    }
  }

  drawCrescent(ctx, x, y, radius, colour, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x + radius * 0.45, y - radius * 0.25, radius * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawRings(ctx, world, centre, width, height, selectedRing) {
    const dim = world.dim;
    const band = world.ringWidth(width, height);
    for (let index = 0; index < world.rings.length; index += 1) {
      const ring = world.rings[index];
      const radius = world.ringRadius(index, width, height);
      // The band itself: a quiet slate circle.
      ctx.save();
      ctx.strokeStyle = ring.settled ? PALETTE.ringBandSettled : PALETTE.ringBand;
      ctx.globalAlpha = ring.settled ? 0.85 : 0.95;
      ctx.lineWidth = band;
      ctx.beginPath();
      ctx.arc(centre.x, centre.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // The moonpetal: a glowing arc on the ring. Settled petals glow soft
      // and steady; an unsettled one glows brighter, asking to be turned.
      const span = toRad(world.petalSpan());
      const start = toRad(ring.angle - world.petalSpan() / 2);
      const end = toRad(ring.angle + world.petalSpan() / 2);
      const flash = ring.settleAnim > 0 ? ring.settleAnim * 0.5 : 0;
      const petalAlpha = ring.settled ? 0.7 + flash : 0.9 + world.settleFlash * 0.05;
      ctx.save();
      ctx.globalAlpha = clamp(petalAlpha, 0, 1);
      ctx.strokeStyle = ring.settled ? PALETTE.petalSettled : PALETTE.petal;
      ctx.lineWidth = band - 6;
      ctx.lineCap = 'round';
      ctx.shadowColor = PALETTE.petal;
      ctx.shadowBlur = ring.settled ? 8 : 16;
      ctx.beginPath();
      ctx.arc(centre.x, centre.y, radius, start, end);
      ctx.stroke();
      ctx.restore();
      // A bright core inside the petal so it reads at a glance when small.
      ctx.save();
      ctx.globalAlpha = clamp(petalAlpha * 0.8, 0, 1);
      ctx.strokeStyle = '#f7e8bd';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(centre.x, centre.y, radius, start + span * 0.18, end - span * 0.18);
      ctx.stroke();
      ctx.restore();

      // The selected ring gets a thin halo so keyboard players can see it.
      if (index === selectedRing && !ring.settled && world.phase === SCREEN_PLAY) {
        ctx.save();
        ctx.strokeStyle = `rgba(232, 228, 212, ${0.35 + 0.15 * Math.sin(world.time * 1.2)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(centre.x, centre.y, radius + band / 2 + 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  drawHeart(ctx, centre, world, dim) {
    const radius = 30 * (1 - dim * 0.15);
    const glow = ctx.createRadialGradient(centre.x, centre.y, 0, centre.x, centre.y, radius * 2.4);
    glow.addColorStop(0, `rgba(239, 227, 184, ${(0.5 * (1 - dim * 0.4)).toFixed(3)})`);
    glow.addColorStop(1, 'rgba(239, 227, 184, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(centre.x, centre.y, radius * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(239, 227, 184, ${(0.85 * (1 - dim * 0.3)).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(centre.x, centre.y, radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  drawBreathingMoon(ctx, world, width, height) {
    const centre = { x: width * 0.5, y: height * 0.46 };
    const state = world.phase === SCREEN_GOODNIGHT
      ? { phase: 'in', progress: 0 }
      : world.breathState();
    const swell = state.phase === 'in' ? smoothstep(state.progress) : 1 - smoothstep(state.progress);
    const radius = 62 + swell * 22;
    const glow = ctx.createRadialGradient(centre.x, centre.y, 0, centre.x, centre.y, radius * 2.6);
    glow.addColorStop(0, 'rgba(245, 238, 218, 0.4)');
    glow.addColorStop(1, 'rgba(245, 238, 218, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(centre.x, centre.y, radius * 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(245, 238, 218, 0.92)';
    ctx.beginPath();
    ctx.arc(centre.x, centre.y, radius, 0, Math.PI * 2);
    ctx.fill();
    // The moon's shadow crescent, so it reads as a moon, not a disc.
    ctx.fillStyle = 'rgba(14, 19, 38, 0.35)';
    ctx.beginPath();
    ctx.arc(centre.x + radius * 0.34, centre.y - radius * 0.18, radius * 0.82, 0, Math.PI * 2);
    ctx.fill();
    // Three small dots: one fills per slow breath.
    const done = world.phase === SCREEN_GOODNIGHT ? 3 : world.breathsDone();
    for (let index = 0; index < 3; index += 1) {
      const x = centre.x + (index - 1) * 26;
      const y = height * 0.78;
      ctx.fillStyle = index < done ? PALETTE.moon : 'rgba(232, 228, 212, 0.3)';
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawText(ctx, world, width, height) {
    const dim = world.dim;
    const textAlpha = 1 - dim * 0.2;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (world.phase === SCREEN_TITLE) {
      ctx.fillStyle = `rgba(232, 228, 212, ${textAlpha.toFixed(3)})`;
      ctx.font = '600 46px Georgia, "Times New Roman", serif';
      ctx.fillText('Lullock', width * 0.5, 46);
      ctx.fillStyle = `rgba(170, 179, 200, ${(textAlpha * 0.95).toFixed(3)})`;
      ctx.font = 'italic 17px Georgia, "Times New Roman", serif';
      ctx.fillText('a bedtime puzzle', width * 0.5, 76);
      ctx.fillStyle = `rgba(232, 228, 212, ${(textAlpha * 0.9).toFixed(3)})`;
      ctx.font = '16px Georgia, "Times New Roman", serif';
      ctx.fillText('One slow puzzle. No score, no timer — turn, settle, and breathe.', width * 0.5, height - 18);
      ctx.restore();
      return;
    }

    // Small wordmark, top left, during play.
    ctx.textAlign = 'left';
    ctx.fillStyle = `rgba(232, 228, 212, ${(textAlpha * 0.75).toFixed(3)})`;
    ctx.font = '600 20px Georgia, "Times New Roman", serif';
    ctx.fillText('Lullock', 26, 30);
    ctx.textAlign = 'center';
    this.drawProgressMoons(ctx, world, width);

    if (world.phase === SCREEN_PLAY) {
      ctx.fillStyle = `rgba(170, 179, 200, ${(textAlpha * 0.95).toFixed(3)})`;
      ctx.font = '15px Georgia, "Times New Roman", serif';
      const settled = world.settledCount;
      const hint = settled === 0
        ? 'Drag a ring to turn it — slowly. Meet its light with the moonbeam.'
        : settled === 1
          ? 'One light settled. The room grows darker.'
          : 'Two lights settled. One more, and the night is ready.';
      ctx.fillText(hint, width * 0.5, height - 18);
      // The keys line lives at the top, clear of the wheel, not under it.
      ctx.fillStyle = `rgba(232, 228, 212, ${(textAlpha * 0.5).toFixed(3)})`;
      ctx.font = '13px Georgia, "Times New Roman", serif';
      ctx.fillText('Keys 1–3 choose a ring · ← → turn it · R start again', width * 0.5, 20);
    } else if (world.phase === SCREEN_BREATHE) {
      const state = world.breathState();
      ctx.fillStyle = `rgba(232, 228, 212, ${textAlpha.toFixed(3)})`;
      ctx.font = '28px Georgia, "Times New Roman", serif';
      ctx.fillText(state.phase === 'in' ? 'Breathe in…' : 'Breathe out…', width * 0.5, height * 0.46 + 108);
      ctx.fillStyle = `rgba(170, 179, 200, ${(textAlpha * 0.9).toFixed(3)})`;
      ctx.font = '15px Georgia, "Times New Roman", serif';
      ctx.fillText('Slow breaths. Let the night take the day.', width * 0.5, height * 0.46 + 140);
    } else if (world.phase === SCREEN_GOODNIGHT) {
      ctx.fillStyle = `rgba(232, 228, 212, ${textAlpha.toFixed(3)})`;
      ctx.font = '30px Georgia, "Times New Roman", serif';
      ctx.fillText('Sleep well.', width * 0.5, height * 0.46 + 108);
      ctx.fillStyle = `rgba(170, 179, 200, ${(textAlpha * 0.9).toFixed(3)})`;
      ctx.font = '15px Georgia, "Times New Roman", serif';
      ctx.fillText('Press R to begin again.', width * 0.5, height * 0.46 + 140);
    }
    ctx.restore();
  }

  drawProgressMoons(ctx, world, width) {
    // Three small crescents, top right: one fills per settled ring. This is
    // the session's progress, not a score.
    for (let index = 0; index < world.rings.length; index += 1) {
      const x = width - 96 + index * 30;
      const y = 30;
      const settled = world.rings[index].settled;
      ctx.save();
      ctx.globalAlpha = settled ? 0.95 : 0.35;
      ctx.strokeStyle = PALETTE.moon;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, 9, Math.PI * 0.25, Math.PI * 1.65);
      ctx.stroke();
      if (settled) {
        ctx.fillStyle = PALETTE.moon;
        ctx.beginPath();
        ctx.arc(x, y, 9, Math.PI * 0.25, Math.PI * 1.65);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}
