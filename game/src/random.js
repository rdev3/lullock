// Seeded random numbers, so a ?seed=N link always builds the same
// dial. The targets stay fixed by config; the seed only varies the
// starting rotations and the faint background stars.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Read ?seed=N from the page address, defaulting to 1.
export function seedFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const n = Number.parseInt(params.get('seed') ?? '1', 10);
  return Number.isFinite(n) ? n : 1;
}
