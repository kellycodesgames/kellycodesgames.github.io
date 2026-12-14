import art from '../assets/yeti.svg?raw';

// Separate the two mirrored sleeves from the feet, as in motions.html.
const template = new DOMParser().parseFromString(art, 'image/svg+xml').documentElement;
const side = template.querySelector('#side');
const arm = side.cloneNode(false);
arm.removeAttribute('id');
arm.append(...Array.from(side.children).slice(3));
const ease = t => t * t * (3 - 2 * t);
const clamp = t => Math.max(0, Math.min(1, t));

export function makeYeti(slot) {
  const svg = document.importNode(template, true);
  svg.classList.add('yeti-art');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('preserveAspectRatio', 'xMidYMax meet');
  const body = svg.querySelector('#yeti');
  body.removeAttribute('id');
  for (const use of body.querySelectorAll('use')) {
    const group = document.createElementNS(svg.namespaceURI, 'g');
    const mirrored = use.hasAttribute('transform');
    if (mirrored) group.setAttribute('transform', 'scale(-1 1)');
    const sleeve = document.importNode(arm, true);
    const pitching = mirrored === (slot === 0);
    sleeve.classList.add(pitching ? 'pitch' : 'balance');
    if (pitching) {
      // A snowball held in the throwing hand; it moves with the arm.
      const ball = document.createElementNS(svg.namespaceURI, 'circle');
      Object.entries({ class: 'held-ball', cx: 104, cy: 101, r: 16, fill: '#fff', stroke: '#8fbccd', 'stroke-width': 3 }).forEach(([k, v]) => ball.setAttribute(k, v));
      sleeve.append(ball);
    }
    group.append(sleeve);
    use.after(group);
    use.setAttribute('href', `#feet-${slot}`);
  }
  const shadow = svg.querySelector('ellipse');
  if (shadow) { shadow.setAttribute('rx', 82); shadow.setAttribute('ry', 8); shadow.setAttribute('cy', 132); shadow.setAttribute('opacity', '.55'); }
  svg.querySelector('#side').id = `feet-${slot}`;
  svg.querySelector('#fur').id = `fur-${slot}`;
  for (const path of svg.querySelectorAll('[fill="url(#fur)"]')) path.setAttribute('fill', `url(#fur-${slot})`);
  return svg;
}

// Each clue gives the player 8 seconds to answer.
export const RESPONSE = 8000;

const setArm = (node, angle) => node?.setAttribute('transform', `rotate(${angle} 67 -31)`);

// The yeti slowly raises its throwing arm as the clock runs down (fraction 0 → 1).
export function windUp(wrapper, fraction) {
  const t = ease(clamp(fraction / 0.85));
  setArm(wrapper.querySelector('.pitch'), -149 * t);
  setArm(wrapper.querySelector('.balance'), -30 * Math.sin(Math.PI * clamp(fraction)));
}

// The arm whips forward to throw; returns the hand position on screen for the snowball.
export function release(wrapper, ms = 260) {
  const arm = wrapper.querySelector('.pitch');
  const hand = arm ? new DOMPoint(104, 101).matrixTransform(arm.getScreenCTM()) : null;
  const begin = performance.now();
  const step = now => {
    const t = clamp((now - begin) / ms);
    setArm(arm, -149 + 166 * ease(t));
    if (t < 1) requestAnimationFrame(step);
    else setTimeout(() => setArm(arm, 0), 250);
  };
  requestAnimationFrame(step);
  return hand;
}

// Where each hit spot sits on the yeti drawing (in the drawing's own coordinates).
const SPOT_POINTS = {
  head: [12, -108],
  'left-shoulder': [-86, -30],
  'right-shoulder': [86, -30],
  belly: [4, 45],
  'left-side': [-58, 78],
  'right-side': [58, 78],
};
const CLUMP = '<path d="M-17 -3Q-19 -15 -7 -14Q-2 -22 7 -15Q18 -16 16 -4Q22 5 12 9Q9 18 -1 13Q-11 18 -13 9Q-22 6 -17 -3Z" fill="#fff" stroke="#9cc9da" stroke-width="2.5"/><circle cx="-5" cy="-6" r="3" fill="#e9f6fb"/><circle cx="-24" cy="-12" r="2.5" fill="#fff" stroke="#9cc9da" stroke-width="1.5"/><circle cx="22" cy="12" r="2" fill="#fff" stroke="#9cc9da" stroke-width="1.5"/>';

// The screen position of a hit spot, for aiming the player's snowball.
export function spotPoint(wrapper, spot) {
  const svg = wrapper.querySelector('.yeti-art');
  const [x, y] = SPOT_POINTS[spot] ?? [0, 0];
  const matrix = svg?.getScreenCTM?.();
  return matrix ? new DOMPoint(x, y).matrixTransform(matrix) : null;
}

// A clump of snow stuck to the yeti's fur where a hit landed. It stays until the yeti runs off.
export function addSnowMark(wrapper, spot) {
  const svg = wrapper.querySelector('.yeti-art');
  if (!svg || !SPOT_POINTS[spot]) return null;
  const [x, y] = SPOT_POINTS[spot];
  const turn = Object.keys(SPOT_POINTS).indexOf(spot) * 57;
  const mark = document.createElementNS(svg.namespaceURI, 'g');
  mark.setAttribute('class', 'snow-mark');
  mark.dataset.spot = spot;
  mark.setAttribute('transform', `translate(${x} ${y}) rotate(${turn})`);
  mark.innerHTML = CLUMP;
  svg.append(mark);
  return mark;
}
