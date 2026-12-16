// Choreo: small pictures for the Programs menu (SVG strings, 80 × 80 box).
// Each element gets a pose that matches what skaters actually do.
const INK = '#1b2f57', SKIN = '#f3d9c4', HAIR = '#5b3a29', DRESS = '#3f78bd', ICE = '#9fc6ea', GOLD = '#e7b740';

// A limb or body line: thick and rounded.
const line = (pts, color = INK, w = 4.5) => `<polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const head = (x, y) => `<circle cx="${x}" cy="${y}" r="6" fill="${SKIN}" stroke="${INK}" stroke-width="1.6"/><path d="M${x - 6} ${y - 1} a6 6 0 0 1 12 0 q-6 -3 -12 0z" fill="${HAIR}"/>`;
const torso = (pts) => `<polygon points="${pts.map(p => p.join(',')).join(' ')}" fill="${DRESS}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`;
const blade = (x, y, len = 12, angle = 0) => {
  const a = angle * Math.PI / 180, dx = Math.cos(a) * len / 2, dy = Math.sin(a) * len / 2;
  return `<line x1="${x - dx}" y1="${y - dy}" x2="${x + dx}" y2="${y + dy}" stroke="#8aa3bf" stroke-width="2.5" stroke-linecap="round"/>`;
};
const ice = (y = 72, rx = 26) => `<ellipse cx="40" cy="${y}" rx="${rx}" ry="4" fill="#d6e9f8"/>`;
const swirl = (cy, rx) => `<path d="M${40 - rx} ${cy} A${rx} ${rx / 3.2} 0 0 0 ${40 + rx} ${cy}" fill="none" stroke="${ICE}" stroke-width="2.5" stroke-linecap="round"/>`;

// Jumps: mid-air, arms pulled in, ankles crossed, gold rings for the turns.
// A coloured disc tells the jumps apart; the number shows the turns for a single.
const JUMP_COLORS = { 'toe loop': '#dbe8fb', salchow: '#e6defc', loop: '#d7f0e6', flip: '#fde4d2', lutz: '#fbe0ea', axel: '#fff0c2', waltz: '#e2f4fb' };
const JUMP_TURNS = { 'toe loop': '1', salchow: '1', loop: '1', flip: '1', lutz: '1', axel: '1½', waltz: '½' };
function jump(key) {
  const half = key === 'axel' || key === 'waltz';
  const rings = key === 'waltz'
    ? `<path d="M26 46 A14 4 0 0 0 54 46" fill="none" stroke="${GOLD}" stroke-width="2.5" stroke-dasharray="4 3"/>`
    : `<ellipse cx="40" cy="46" rx="14" ry="4" fill="none" stroke="${GOLD}" stroke-width="2.5"/>${half ? `<path d="M22 52 A18 5 0 0 0 58 52" fill="none" stroke="${GOLD}" stroke-width="2.5" stroke-dasharray="4 3"/>` : ''}`;
  return `<circle cx="40" cy="38" r="34" fill="${JUMP_COLORS[key]}"/>
    ${ice(75, 16)}
    ${line([[37, 44], [42, 60]])}${line([[43, 44], [38, 60]])}
    ${blade(42, 62, 10)}${blade(38, 62, 10)}
    ${torso([[34, 24], [46, 24], [47, 45], [33, 45]])}
    ${line([[34, 27], [30, 33], [40, 32]], SKIN, 4)}${line([[46, 27], [50, 33], [41, 33]], SKIN, 4)}
    ${head(40, 16)}${rings}
    <text x="70" y="16" font-size="12" font-weight="700" text-anchor="end" fill="${INK}">${JUMP_TURNS[key]}</text>`;
}

const PICTURES = {
  // Upright spin: tall, arms in a ring over the head, free foot crossed in front.
  upright: () => `${ice()}${swirl(30, 26)}${swirl(52, 20)}
    ${line([[38, 46], [38, 70]])}${line([[42, 46], [44, 58], [37, 64]])}${blade(38, 71, 12)}
    ${torso([[34, 28], [46, 28], [48, 47], [32, 47]])}
    <path d="M34 30 C 24 18, 30 4, 40 4 C 50 4, 56 18, 46 30" fill="none" stroke="${SKIN}" stroke-width="4" stroke-linecap="round"/>
    ${head(40, 20)}`,
  // Sit spin: low on a bent knee, the free leg stretched out in front.
  sit: () => `${ice()}${swirl(56, 28)}
    ${line([[38, 52], [30, 60], [36, 70]])}${line([[40, 52], [66, 50]])}${blade(36, 71, 12)}
    ${torso([[32, 34], [42, 36], [44, 54], [34, 54]])}
    ${line([[38, 38], [56, 44]], SKIN, 4)}${line([[36, 40], [54, 48]], SKIN, 4)}
    ${head(32, 28)}`,
  // Camel spin: body level, free leg stretched straight back, arms out.
  camel: () => `${ice()}${swirl(40, 30)}
    ${line([[44, 42], [44, 70]])}${line([[46, 40], [72, 36]])}${blade(44, 71, 12)}
    ${torso([[22, 36], [44, 36], [46, 44], [22, 44]])}
    ${line([[28, 42], [22, 56]], SKIN, 4)}${line([[30, 38], [36, 26]], SKIN, 4)}
    ${head(15, 39)}`,
  // Spiral: gliding on one foot, body forward, free leg lifted high behind.
  spiral: () => `${ice()}<path d="M8 74 H72" stroke="${ICE}" stroke-width="2.5" stroke-dasharray="3 5"/>
    ${line([[40, 46], [40, 70]])}${line([[42, 44], [62, 24]])}${blade(40, 71, 14)}
    ${torso([[22, 40], [40, 38], [44, 46], [24, 48]])}
    ${line([[28, 44], [12, 50]], SKIN, 4)}${line([[30, 40], [18, 30]], SKIN, 4)}
    ${head(16, 40)}`,
  // Spread eagle: gliding on both feet with toes turned out, legs wide, arms open.
  spread: () => `${ice()}<path d="M6 76 Q40 66 74 76" stroke="${ICE}" stroke-width="2.5" fill="none" stroke-dasharray="3 5"/>
    ${line([[38, 46], [22, 70]])}${line([[42, 46], [58, 70]])}${blade(22, 71, 12)}${blade(58, 71, 12)}
    ${torso([[34, 26], [46, 26], [47, 47], [33, 47]])}
    ${line([[34, 30], [18, 22]], SKIN, 4)}${line([[46, 30], [62, 22]], SKIN, 4)}
    ${head(40, 18)}`,
  // Step sequences: the path traced on the ice.
  straight: () => `<rect x="6" y="18" width="68" height="44" rx="20" fill="#fff" stroke="${ICE}" stroke-width="2.5"/>
    <path d="M14 54 l8 -6 l-2 6 l8 -8 l-1 6 l9 -9 l-2 6 l9 -8 l-1 6 l8 -9" fill="none" stroke="${DRESS}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M60 30 l6 -6 m-6 0 h6 v6" fill="none" stroke="${DRESS}" stroke-width="2.5" stroke-linecap="round"/>`,
  circular: () => `<rect x="6" y="18" width="68" height="44" rx="20" fill="#fff" stroke="${ICE}" stroke-width="2.5"/>
    <path d="M40 24 c 18 0, 26 8, 26 16 s -8 16, -26 16 s -26 -8, -26 -16 s 8 -14, 22 -16" fill="none" stroke="${DRESS}" stroke-width="2.5" stroke-dasharray="5 3" stroke-linecap="round"/>
    <path d="M36 20 l5 4 l-5 4" fill="none" stroke="${DRESS}" stroke-width="2.5" stroke-linecap="round"/>`,
};

export function tilePicture(key) {
  const art = PICTURES[key] ? PICTURES[key]() : jump(key);
  return `<svg viewBox="0 0 80 80" aria-hidden="true">${art}</svg>`;
}
