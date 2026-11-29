// Input: drag a ring to turn it, arrow keys turn the selected ring,
// 1/2/3 select a ring, M mutes, R starts again. Nothing here is fast:
// a drag turns the ring exactly as far as the hand moves.
import { CONFIG } from './config.js';

export function attachInput(canvas, world, audio, onBegin, onRestart) {
  let drag = null;

  // Which ring, if any, lies under a point, and the pointer's angle
  // around the dial centre at that point.
  function ringAt(x, y) {
    const dx = x - CONFIG.centerX;
    const dy = y - CONFIG.centerY;
    const r = Math.hypot(dx, dy);
    let best = -1;
    let bestDist = 34;
    world.rings.forEach((ring, i) => {
      const d = Math.abs(r - ring.radius);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    return { ring: best, angle: (Math.atan2(dy, dx) * 180) / Math.PI };
  }

  function pos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  // Turn requests go through main.js (window.__lullockTurn) so a
  // settle is noticed in exactly one place.
  function turn(index, delta) {
    if (delta !== 0 && window.__lullockTurn) {
      if (window.__lullockTurn(index, delta)) drag = null;
    }
  }

  canvas.addEventListener('pointerdown', (event) => {
    audio.ensure();
    if (world.phase === 'title') {
      onBegin();
      return;
    }
    if (world.phase === 'end') {
      onRestart();
      return;
    }
    if (world.phase !== 'play') return;
    const p = pos(event);
    const hit = ringAt(p.x, p.y);
    if (hit.ring >= 0) {
      world.rings.forEach((ring, i) => {
        ring.selected = i === hit.ring;
      });
      drag = { ring: hit.ring, lastAngle: hit.angle };
      canvas.setPointerCapture(event.pointerId);
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!drag || world.phase !== 'play') return;
    const p = pos(event);
    const hit = ringAt(p.x, p.y);
    let delta = hit.angle - drag.lastAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    drag.lastAngle = hit.angle;
    turn(drag.ring, delta);
  });

  canvas.addEventListener('pointerup', () => {
    drag = null;
  });
  canvas.addEventListener('pointercancel', () => {
    drag = null;
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'm' || event.key === 'M') {
      audio.ensure();
      audio.toggleMute();
      return;
    }
    if (event.key === 'r' || event.key === 'R') {
      if (world.phase === 'end' || world.phase === 'breathe') onRestart();
      return;
    }
    if (world.phase === 'title' && (event.key === 'Enter' || event.key === ' ')) {
      audio.ensure();
      onBegin();
      return;
    }
    if (world.phase !== 'play') return;
    if (event.key === '1' || event.key === '2' || event.key === '3') {
      const i = Number(event.key) - 1;
      world.rings.forEach((ring, j) => {
        ring.selected = j === i;
      });
      return;
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      audio.ensure();
      const selected = world.rings.findIndex((ring) => ring.selected);
      if (selected >= 0) {
        turn(selected, event.key === 'ArrowRight' ? 1.6 : -1.6);
      }
      event.preventDefault();
    }
  });
}
