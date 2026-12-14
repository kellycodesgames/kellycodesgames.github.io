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
