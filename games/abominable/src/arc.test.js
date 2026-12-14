import { describe, expect, it } from 'vitest';
import { arcPath } from './arc.js';

// Throws from each word position to spots on the yeti, in screen pixels (laptop and phone layouts).
const THROWS = [
  [130, 700, 470, 420], [370, 700, 560, 300], [610, 700, 530, 470], [850, 700, 470, 380],
  [100, 640, 230, 420], [280, 700, 150, 330], [280, 640, 200, 470],
];
const turn = (a, b, c) => {
  const d1 = Math.atan2(b.y - a.y, b.x - a.x), d2 = Math.atan2(c.y - b.y, c.x - b.x);
  return Math.abs(((d2 - d1 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) * 180 / Math.PI;
};

describe('the player snowball path', () => {
  it.each(THROWS)('starts at the word and ends exactly on the spot (%i,%i → %i,%i)', (x0, y0, x1, y1) => {
    const path = arcPath(x0, y0, x1, y1);
    expect(path[0]).toMatchObject({ x: x0, y: y0 });
    expect(path.at(-1)).toMatchObject({ x: x1, y: y1 });
  });

  it.each(THROWS)('never turns sharply between neighboring points (%i,%i → %i,%i)', (x0, y0, x1, y1) => {
    const path = arcPath(x0, y0, x1, y1);
    expect(path.length).toBeGreaterThanOrEqual(16);
    for (let i = 1; i < path.length - 1; i++) expect(turn(path[i - 1], path[i], path[i + 1])).toBeLessThan(20);
  });

  it.each(THROWS)('rises above the straight line, then comes down onto the spot, moving across at an even pace (%i,%i → %i,%i)', (x0, y0, x1, y1) => {
    const path = arcPath(x0, y0, x1, y1);
    const mid = path[Math.floor(path.length / 2)];
    expect(mid.y).toBeLessThan((y0 + y1) / 2 - 20); // up is smaller y on screen
    const steps = path.slice(1).map((p, i) => p.x - path[i].x);
    for (const step of steps) expect(Math.abs(step - steps[0])).toBeLessThan(0.5);
    expect(path.at(-1).y).toBeGreaterThan(path.at(-2).y); // falling as it lands
  });

  it('shrinks gently as it flies away from the player', () => {
    const path = arcPath(130, 700, 470, 420);
    for (let i = 1; i < path.length; i++) expect(path[i].scale).toBeLessThanOrEqual(path[i - 1].scale);
    expect(path[0].scale).toBeGreaterThan(path.at(-1).scale);
  });
});
