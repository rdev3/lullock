// The puzzle state: three rings, a slow dim, and the phases of one
// session. No score, no timer, no fail state, nothing is timed against
// the player.
import { CONFIG } from './config.js';

export function makeWorld(seedRandom) {
  const world = {
    phase: 'title', // title | play | breathe | end
    rings: [],
    settledCount: 0,
    brightness: 1.0,
    stars: [],
    breathe: { t: 0, breathsDone: 0 },
    endAt: 0,
  };
  resetWorld(world, seedRandom);
  return world;
}

// Fill a world in place, so input handlers holding the same object
// keep working after a restart.
export function resetWorld(world, seedRandom) {
  world.phase = 'title';
  world.rings = CONFIG.rings.map((def, i) => ({
    radius: def.radius,
    target: def.target,
    dots: def.dots,
    // Each ring starts turned away from its target by a wide margin.
    angle: (def.target + 90 + i * 47 + seedRandom() * 40) % 360,
    settled: false,
    selected: i === 0,
  }));
  world.settledCount = 0;
  world.brightness = 1.0;
  // Background stars, placed once per session.
  world.stars = Array.from({ length: 90 }, () => ({
    x: seedRandom() * CONFIG.width,
    y: seedRandom() * CONFIG.height,
    r: 0.6 + seedRandom() * 1.4,
    twinkle: seedRandom() * Math.PI * 2,
  }));
  world.breathe = { t: 0, breathsDone: 0 };
  world.endAt = 0;
}

// Shortest signed distance between two angles, in degrees.
export function angleDiff(a, b) {
  let d = (a - b) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

// Turn one ring by delta degrees. A settled ring is locked and does
// not move. Returns true when this turn settles the ring.
export function turnRing(world, index, delta) {
  const ring = world.rings[index];
  if (!ring || ring.settled) return false;
  ring.angle = (ring.angle + delta + 360) % 360;
  if (Math.abs(angleDiff(ring.angle, ring.target)) <= CONFIG.settleDegrees) {
    ring.angle = ring.target;
    ring.settled = true;
    world.settledCount += 1;
    if (world.settledCount === world.rings.length) {
      world.phase = 'breathe';
      world.breathe = { t: 0, breathsDone: 0 };
    }
    return true;
  }
  return false;
}

// Ease the brightness toward its target for the settled count, and
// advance the breathing cue. dt is seconds since the last frame.
export function updateWorld(world, dt, time) {
  const target = CONFIG.brightness[world.settledCount];
  world.brightness += (target - world.brightness) * CONFIG.dimEase * dt * 60;
  if (world.phase === 'breathe') {
    world.breathe.t += dt;
    const cycle = CONFIG.breatheInSeconds + CONFIG.breatheOutSeconds;
    const done = Math.floor(world.breathe.t / cycle);
    if (done >= CONFIG.breaths) {
      world.phase = 'end';
      world.endAt = time;
    } else {
      world.breathe.breathsDone = done;
    }
  }
}
