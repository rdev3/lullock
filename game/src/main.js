// Lullock: one slow rotating puzzle that dims and quiets, then ends
// on a breathing cue. Wires the world, input, sound and drawing
// together and runs the frame loop.
import { CONFIG } from './config.js';
import { mulberry32, seedFromUrl } from './random.js';
import { AudioEngine } from './audio.js';
import { makeWorld, resetWorld, turnRing, updateWorld } from './world.js';
import { attachInput } from './input.js';
import { draw } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = new AudioEngine();
const rng = mulberry32(seedFromUrl());
const world = makeWorld(rng);

const params = new URLSearchParams(window.location.search);
const shotMode = applyShot(world, params);

// One place where a turn is applied, so a settle is noticed once:
// it locks the ring, chimes, dims the room and quiets the pad.
window.__lullockTurn = (index, delta) => {
  const settled = turnRing(world, index, delta);
  if (settled) {
    audio.chime();
    audio.setPadLevel(CONFIG.padGain[world.settledCount]);
  }
  return settled;
};

function begin() {
  audio.ensure();
  audio.setPadLevel(CONFIG.padGain[0]);
  world.phase = 'play';
}

function restart() {
  resetWorld(world, mulberry32(seedFromUrl()));
  applyShot(world, params);
  audio.setPadLevel(CONFIG.padGain[0]);
}

attachInput(canvas, world, audio, begin, restart);

let last = performance.now();
let frames = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  updateWorld(world, dt, now / 1000);
  draw(ctx, world, now / 1000);
  frames += 1;
  // Let two frames settle, then tell the shot tool the frame is ready.
  if (shotMode && frames >= 2 && !window.__shotReady) {
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
