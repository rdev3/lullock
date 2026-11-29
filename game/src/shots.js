// Screenshot modes for the maker's own shots: ?shot=title, play, dim
// or breathe. Each one puts the game in a fixed state and raises
// window.__shotReady once it has been drawn, so the shot tool knows
// the frame is ready.
import { CONFIG } from './config.js';

export function applyShot(world, params) {
  const shot = params.get('shot');
  if (!shot) return false;
  if (shot === 'title') {
    world.phase = 'title';
  } else if (shot === 'play') {
    world.phase = 'play';
    // One ring settled, the middle ring half-turned: a game in progress.
    world.rings[0].angle = world.rings[0].target;
    world.rings[0].settled = true;
    world.settledCount = 1;
    world.rings[1].angle = (world.rings[1].target + 42) % 360;
    world.brightness = CONFIG.brightness[1];
  } else if (shot === 'dim') {
    // Two rings settled, the third still turning: the dim middle of
    // a session, before the breathing cue.
    world.phase = 'play';
    world.rings[0].angle = world.rings[0].target;
    world.rings[0].settled = true;
    world.rings[1].angle = world.rings[1].target;
    world.rings[1].settled = true;
    world.rings[2].angle = (world.rings[2].target + 58) % 360;
    world.settledCount = 2;
    world.brightness = CONFIG.brightness[2];
  } else if (shot === 'breathe') {
    world.phase = 'breathe';
    world.rings.forEach((ring) => {
      ring.angle = ring.target;
      ring.settled = true;
    });
    world.settledCount = 3;
    world.breathe = { t: 2.0, breathsDone: 0 };
    world.brightness = CONFIG.brightness[3];
  } else {
    return false;
  }
  return true;
}
