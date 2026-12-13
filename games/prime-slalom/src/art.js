// SVG drawings for the slope: trees, flags, trail signs and the skier. Shapes follow the approved look sketch.
export const SVG_NS = 'http://www.w3.org/2000/svg';
export const VIEW = { width: 740, height: 600, skierY: 500, rowPx: 210 };

export function svg(tag, attrs = {}, html = '') {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (html) el.innerHTML = html;
  return el;
}

export const DEFS = `
  <linearGradient id="ps-snow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6f1f8"/><stop offset="1" stop-color="#fbfdff"/></linearGradient>
  <g id="ps-tree"><path d="M0-46 L16-14 L8-14 L22 8 L-22 8 L-8-14 L-16-14Z" fill="#2f5d50"/><path d="M0-46 L8-30 L3-28 L0-33 L-3-28 L-8-30Z" fill="#fff"/><rect x="-3" y="8" width="6" height="8" fill="#6b4a33"/></g>`;

export const BACKDROP = `
  <rect width="740" height="600" fill="url(#ps-snow)"/>
  <path d="M0 0 H70 C60 160 95 330 62 600 H0Z" fill="#dce9f1"/>
  <path d="M740 0 H668 C680 170 645 360 676 600 H740Z" fill="#dce9f1"/>`;

/** One flag: a pole with a panel hanging on the side away from where the skier passes. */
export function flagMarkup(number, side) {
  const panel = side < 0
    ? 'M3 0 H71 V40 Q37 50 3 40Z'      // skier passes on the left, so the panel hangs right
    : 'M-71 0 H-3 V40 Q-37 50 -71 40Z'; // skier passes on the right, so the panel hangs left
  const textX = side < 0 ? 37 : -37;
  return `
    <rect class="hit" x="-78" y="-22" width="156" height="118" rx="12"/>
    <rect class="pick-ring" x="-80" y="-24" width="160" height="122" rx="12"/>
    <path class="panel" d="${panel}"/>
    <rect class="pole" x="-2.5" y="-8" width="5" height="88" rx="2"/><circle class="pole" cy="-9" r="4.5"/>
    <text class="num" x="${textX}" y="31">${number}</text>`;
}

export function signMarkup(section) {
  const width = 40 + section.short.length * 7.4;
  const left = -width / 2;
  const symbol = {
    green: `<circle cx="${left + 15}" cy="-13" r="8" fill="#2e8b3a"/>`,
    blue: `<rect x="${left + 7}" y="-21" width="16" height="16" fill="#1f5fbf"/>`,
    black: `<rect x="${left + 9}" y="-19" width="12" height="12" fill="#111" transform="rotate(45 ${left + 15} -13)"/>`,
    double: `<rect x="${left + 5}" y="-17" width="9" height="9" fill="#111" transform="rotate(45 ${left + 9.5} -12.5)"/><rect x="${left + 16}" y="-17" width="9" height="9" fill="#111" transform="rotate(45 ${left + 20.5} -12.5)"/>`,
  }[section.key];
  return `<rect x="-2" y="0" width="4" height="54" fill="#6b4a33"/>
    <rect x="${left}" y="-30" width="${width}" height="34" rx="5" fill="#fff" stroke="#1d2a35" stroke-width="1.5"/>${symbol}
    <text x="${left + 30}" y="-8" class="sign-text">${section.short}</text>`;
}

/** Signs stand on the left snow bank, so wide signs grow to the right. */
export const signX = section => 20 + (40 + section.short.length * 7.4) / 2;

/** The skier, seen from behind while carving up the slope. Parts have ids so the crash animation can move them. */
export const SKIER = `
  <g id="skier-body" class="skier-body">
    <ellipse class="snow-puff p1" cx="-30" cy="40" rx="12" ry="9"/>
    <ellipse class="snow-puff p2" cx="28" cy="46" rx="15" ry="11"/>
    <g id="ski-l" class="ski-l"><rect x="-17" y="20" width="7" height="50" rx="3" fill="#e2683c"/></g>
    <g id="ski-r" class="ski-r"><rect x="8" y="20" width="7" height="50" rx="3" fill="#e2683c"/></g>
    <g id="poles" class="poles"><line x1="-26" y1="0" x2="-36" y2="44" stroke="#3b4652" stroke-width="3" stroke-linecap="round"/><line x1="24" y1="0" x2="34" y2="44" stroke="#3b4652" stroke-width="3" stroke-linecap="round"/></g>
    <ellipse cx="0" cy="18" rx="13" ry="10" fill="#22436b"/>
    <path d="M-15 -2 Q0 -14 15 -2 L13 16 Q0 22 -13 16Z" fill="#1f8a8a"/>
    <path d="M-15 0 L-26 2 M15 0 L24 2" stroke="#1f8a8a" stroke-width="6" stroke-linecap="round"/>
    <circle cy="-12" r="10" fill="#f4f6f8" stroke="#1d2a35" stroke-width="1.5"/>
    <path d="M-8 -14 Q0 -20 8 -14" stroke="#e2683c" stroke-width="4" fill="none"/>
    <g class="stars"><path d="M-26 -40 l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/><path d="M20 -46 l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/></g>
  </g>`;
