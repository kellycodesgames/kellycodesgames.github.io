// Shared helpers for the *.check.js files (not used by the game itself).
export function seeded(seed = 1) { // small repeatable random-number generator, so checks give the same result every run
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
