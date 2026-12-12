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
    sleeve.classList.add(mirrored === (slot === 0) ? 'pitch' : 'balance');
    group.append(sleeve);
    use.after(group);
    use.setAttribute('href', `#feet-${slot}`);
  }
  svg.querySelector('#side').id = `feet-${slot}`;
  svg.querySelector('#fur').id = `fur-${slot}`;
  for (const path of svg.querySelectorAll('[fill="url(#fur)"]')) path.setAttribute('fill', `url(#fur-${slot})`);
  return svg;
}

// The decision clock starts only when both labeled balls are readable.
export const WINDUP = 680;
export const FLIGHT = 1250;
export const STAGGER = 160;
export const RESPONSE = 8000;

export function throwWord(wrapper, ball, delay) {
  const arm = wrapper.querySelector('.pitch');
  const balance = wrapper.querySelector('.balance');
  let origin;
  const setArm = (node, angle) => node.setAttribute('transform', `rotate(${angle} 67 -31)`);
  return elapsed => {
    const ms = elapsed - delay;
    const t = clamp(ms / WINDUP);
    const follow = clamp((ms - WINDUP) / 390);
    const angle = t < .76 ? -149 * ease(t / .76) : -149 + 37 * ease((t - .76) / .24);
    if (!origin) {
      setArm(arm, angle);
      const hand = new DOMPoint(111, 111).matrixTransform(arm.getScreenCTM());
      ball.style.transform = 'none';
      const box = ball.getBoundingClientRect();
      const size = Math.min(.4, wrapper.clientWidth * .23 / box.width);
      const scene = ball.parentNode.getBoundingClientRect();
      const inset = size * box.width / 2;
      const x = Math.max(scene.left + inset, Math.min(hand.x, scene.right - inset)) - box.left - box.width / 2;
      const y = Math.max(scene.top + inset, hand.y) - box.top - box.height / 2;
      if (t === 1) origin = { x, y, size, arc: Math.min(75, Math.max(8, hand.y - ball.parentNode.getBoundingClientRect().top - box.width * .4)) };
      ball.style.opacity = clamp(ms / 100);
      ball.style.pointerEvents = 'none';
      ball.style.transform = `translate(${x}px,${y}px) scale(${size})`;
    }
    setArm(balance, -38 * Math.sin(Math.PI * t * .72) * (1 - follow));
    if (origin) {
      setArm(arm, -112 * (1 - ease(follow)) + 17 * Math.sin(Math.PI * follow));
      const flight = clamp((ms - WINDUP) / FLIGHT);
      const approach = clamp((ms - WINDUP - FLIGHT) / RESPONSE);
      const remaining = (1 - flight) ** 2;
      const x = origin.x * remaining;
      const y = origin.y * remaining - 4 * origin.arc * flight * (1 - flight) - 8 * (1 - approach) * (1 - remaining);
      const scale = .88 - (.88 - origin.size) * remaining + .12 * ease(approach);
      ball.style.transform = `translate(${x}px,${y}px) scale(${scale})`;
      if (flight > .3) ball.style.removeProperty('pointer-events');
    }
  };
}
