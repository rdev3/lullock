// Drawing: a dark sky, three slow rings, and the breathing cue. The
// whole scene is drawn from the world state each frame, so the dim
// and the breathing are smooth by construction.
import { CONFIG } from './config.js';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function mixColor(c1, c2, t) {
  return `rgb(${Math.round(lerp(c1[0], c2[0], t))}, ${Math.round(lerp(c1[1], c2[1], t))}, ${Math.round(lerp(c1[2], c2[2], t))})`;
}

function withAlpha(rgb, a) {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${a})`;
}

export function draw(ctx, world, time) {
  const { width, height, centerX, centerY, palette } = CONFIG;
  const dim = 1 - world.brightness; // 0 bright, grows as rings settle
  const bg = mixColor(palette.bg, palette.bgDim, dim);

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Faint background stars, twinkling almost too slowly to notice.
  for (const s of world.stars) {
    const a = (0.25 + 0.2 * Math.sin(time * 0.4 + s.twinkle)) * world.brightness;
    ctx.fillStyle = withAlpha(palette.star, Math.max(0.05, a));
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  if (world.phase === 'breathe' || world.phase === 'end') {
    drawBreathing(ctx, world, time, dim);
    return;
  }

  drawDial(ctx, world, time, dim);
  drawText(ctx, world, dim);
}

function drawDial(ctx, world, time, dim) {
  const { centerX, centerY, palette } = CONFIG;
  const b = world.brightness;

  // The moon at the centre, dimming with the room.
  const moon = ctx.createRadialGradient(centerX, centerY, 8, centerX, centerY, 64);
  moon.addColorStop(0, withAlpha(palette.star, 0.85 * b));
  moon.addColorStop(0.55, withAlpha(palette.star, 0.28 * b));
  moon.addColorStop(1, withAlpha(palette.star, 0));
  ctx.fillStyle = moon;
  ctx.beginPath();
  ctx.arc(centerX, centerY, 64, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = withAlpha(palette.star, 0.9 * b);
  ctx.beginPath();
  ctx.arc(centerX, centerY, 30, 0, Math.PI * 2);
  ctx.fill();

  world.rings.forEach((ring, i) => {
    const ringColor = ring.settled ? palette.ringSettled : palette.ring;
    // The ring track.
    ctx.strokeStyle = withAlpha(ringColor, (ring.selected ? 0.75 : 0.4) * b);
    ctx.lineWidth = ring.selected ? 3 : 2;
    ctx.beginPath();
    ctx.arc(centerX, centerY, ring.radius, 0, Math.PI * 2);
    ctx.stroke();

    // Faint guide marks: where the stars belong.
    for (let k = 0; k < ring.dots; k++) {
      const a = ((k * (360 / ring.dots) + ring.target) * Math.PI) / 180;
      ctx.strokeStyle = withAlpha(palette.guide, 0.35 * b);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(centerX + Math.cos(a) * (ring.radius - 9), centerY + Math.sin(a) * (ring.radius - 9));
      ctx.lineTo(centerX + Math.cos(a) * (ring.radius + 9), centerY + Math.sin(a) * (ring.radius + 9));
      ctx.stroke();
    }

    // The stars on the ring, turning with it.
    for (let k = 0; k < ring.dots; k++) {
      const a = ((k * (360 / ring.dots) + ring.angle) * Math.PI) / 180;
      const x = centerX + Math.cos(a) * ring.radius;
      const y = centerY + Math.sin(a) * ring.radius;
      const glow = ring.settled ? 0.95 : 0.55 + 0.15 * Math.sin(time * 0.8 + k + i * 2);
      const grad = ctx.createRadialGradient(x, y, 1, x, y, 16);
      grad.addColorStop(0, withAlpha(palette.star, glow * b));
      grad.addColorStop(1, withAlpha(palette.star, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = withAlpha(palette.star, Math.min(1, glow + 0.25) * b);
      ctx.beginPath();
      ctx.arc(x, y, ring.settled ? 6 : 5, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function drawText(ctx, world, dim) {
  const { width, height, palette } = CONFIG;
  const b = world.brightness;
  ctx.textAlign = 'center';
  if (world.phase === 'title') {
    ctx.fillStyle = withAlpha(palette.text, 0.95);
    ctx.font = '600 72px Georgia, serif';
    ctx.fillText('Lullock', width / 2, 132);
    ctx.fillStyle = withAlpha(palette.textDim, 0.9);
    ctx.font = '26px Georgia, serif';
    ctx.fillText('a slow puzzle for winding down', width / 2, 172);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Drag a ring to turn it. Settle all three rings, then breathe.', width / 2, height - 92);
    ctx.fillText('Click anywhere to begin  ·  M mutes', width / 2, height - 58);
    return;
  }
  // During play: one quiet line, and how many rings have settled.
  ctx.fillStyle = withAlpha(palette.textDim, 0.85 * b);
  ctx.font = '20px system-ui, sans-serif';
  const settled = world.settledCount;
  const line =
    settled === 0
      ? 'Turn a ring until its stars meet their guides.'
      : settled < 3
        ? `${settled} of 3 rings settled. The room grows darker and quieter.`
        : '';
  if (line) ctx.fillText(line, width / 2, height - 42);
  ctx.fillStyle = withAlpha(palette.textDim, 0.5 * b);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('1 2 3 select a ring · arrow keys turn it · M mutes · R starts again', width / 2, height - 18);
}

function drawBreathing(ctx, world, time, dim) {
  const { width, height, centerX, centerY, palette } = CONFIG;
  const { breatheInSeconds, breatheOutSeconds, breaths } = CONFIG;
  const cycle = breatheInSeconds + breatheOutSeconds;
  const t = world.breathe.t % cycle;
  const breathingIn = t < breatheInSeconds;
  const phaseT = breathingIn ? t / breatheInSeconds : (t - breatheInSeconds) / breatheOutSeconds;
  // Slow ease so the circle never jumps.
  const eased = breathingIn
    ? phaseT * phaseT * (3 - 2 * phaseT)
    : 1 - (1 - phaseT) * (1 - phaseT) * (3 - 2 * (1 - phaseT));
  const radius = 62 + eased * 92;
  const b = Math.max(0.3, world.brightness);

  ctx.strokeStyle = withAlpha(palette.star, 0.5 * b);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.stroke();
  const glow = ctx.createRadialGradient(centerX, centerY, 4, centerX, centerY, radius);
  glow.addColorStop(0, withAlpha(palette.star, 0.16 * b));
  glow.addColorStop(1, withAlpha(palette.star, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  if (world.phase === 'breathe') {
    ctx.fillStyle = withAlpha(palette.text, 0.9);
    ctx.font = '34px Georgia, serif';
    ctx.fillText(breathingIn ? 'Breathe in…' : 'Breathe out…', width / 2, 128);
    ctx.fillStyle = withAlpha(palette.textDim, 0.8);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(`Breath ${world.breathe.breathsDone + 1} of ${breaths}`, width / 2, height - 48);
  } else {
    ctx.fillStyle = withAlpha(palette.text, 0.95);
    ctx.font = '600 56px Georgia, serif';
    ctx.fillText('Sleep well.', width / 2, 132);
    ctx.fillStyle = withAlpha(palette.textDim, 0.85);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Click or press R to begin again.', width / 2, height - 58);
  }
}
