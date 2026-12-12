import oval from '../assets/oval.svg?raw';
import { RACE_LAPS } from './game.js';

export function mountOval(root) {
  root.innerHTML = oval;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function position(id, progress, radius) {
    const { x, y, forward, turn } = pointOnOval(progress, radius);
    const stride = reduced.matches ? 0 : Math.sin(progress * 48 * Math.PI);
    const width = Math.sign(forward || 1) * (0.48 + Math.abs(forward) * 0.52);
    const skater = root.querySelector('#' + id);
    skater.setAttribute('transform', `translate(${x} ${y}) skewX(${turn * -9}) scale(${width} ${1 + stride * .055})`);
  }
  return race => {
    position('you', race.playerProgress, 180);
    position('cpu', race.opponentProgress, 112);
    const lap = Math.min(RACE_LAPS, 1 + Math.floor(race.playerProgress));
    root.querySelector('#lap').textContent = race.status === 'ready' || race.status === 'racing'
      ? `LAP ${lap} / ${RACE_LAPS}` : 'FINISH';
  };
}

// Both lanes use the same reference distance. Each bend takes the same fraction
// of a lap, and racers at equal distances stay side by side all the way round.
export function pointOnOval(laps, radius) {
  const bend = Math.PI * 146;
  const distance = (laps % 1) * (804 + 2 * bend);
  const half = 402 + bend;
  const side = distance < half ? 1 : -1;
  const d = distance % half;
  const angle = Math.max(0, Math.min(Math.PI, (d - 201) / 146));
  const x = d < 201 ? d : d > 201 + bend ? half - d : 201 + radius * Math.sin(angle);
  return { x: 450 + side * x, y: 311 + side * radius * Math.cos(angle),
    forward: side * Math.cos(angle), turn: side * Math.sin(angle) };
}
