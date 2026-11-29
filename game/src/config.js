// Tuning and palette for Lullock. One place holds every number that
// shapes the mood, so the feel can be adjusted without touching logic.
export const CONFIG = {
  width: 1280,
  height: 720,
  centerX: 640,
  centerY: 372,
  // Three rings, outer to inner. Each ring has six stars and one target
  // rotation; turning a ring to its target settles it.
  rings: [
    { radius: 252, target: 37, dots: 6 },
    { radius: 186, target: 83, dots: 6 },
    { radius: 120, target: 128, dots: 6 },
  ],
  // A ring counts as settled when it is this close to its target, degrees.
  settleDegrees: 5,
  // How fast the scene dims toward its target brightness, per frame.
  dimEase: 0.004,
  // Brightness by how many rings have settled: 0, 1, 2, 3.
  brightness: [1.0, 0.78, 0.58, 0.42],
  // Pad volume by how many rings have settled.
  padGain: [0.05, 0.04, 0.03, 0.02],
  // Breathing cue: seconds in, seconds out, breaths before the end screen.
  breatheInSeconds: 4,
  breatheOutSeconds: 6,
  breaths: 4,
  palette: {
    bg: [16, 20, 42],
    bgDim: [8, 10, 22],
    ring: [72, 84, 128],
    ringSettled: [120, 140, 190],
    star: [245, 233, 200],
    guide: [140, 150, 190],
    text: [232, 230, 220],
    textDim: [160, 164, 180],
  },
};
