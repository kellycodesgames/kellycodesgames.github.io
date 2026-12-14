// The path of the player's snowball: a throwing arc, like a ball tossed through the air.
// It moves across at an even pace while rising and falling along a smooth curve (a parabola),
// so it never changes direction suddenly, and it lands exactly on the chosen spot.
export function arcPath(x0, y0, x1, y1, { steps = 30 } = {}) {
  // Arc height: enough to be coming down as it lands, higher for longer upward throws.
  const height = Math.min(170, Math.max(40, (y0 - y1) / 4 + 30));
  const path = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    path.push({
      t,
      x: x0 + (x1 - x0) * t,
      y: y0 + (y1 - y0) * t - 4 * height * t * (1 - t),
      scale: 1.25 - 0.55 * t, // shrinks gently as it flies away from the player
    });
  }
  return path;
}
