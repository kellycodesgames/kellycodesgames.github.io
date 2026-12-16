import { readFileSync, writeFileSync } from 'node:fs';
// Rebuilds assets/choreo-cover.svg from the game's own drawing code.
// Run from the repository root: node games/choreo/scripts/make-cover.mjs
const dir = new URL("..", import.meta.url).pathname.replace(/\/$/, "");
const { drawRink, drawCloseupAt } = await import(`${dir}/src/art.js`);
const css = readFileSync(`${dir}/src/style.css`, 'utf8');
const rules = css.slice(css.indexOf('.boards'), css.indexOf('@media (prefers-reduced-motion'))
  .split('\n').filter(l => !/^\.(closeup|rink-wrap|skater-turn)|^#|^\s/.test(l)).join('\n');
const r = { level: 1, start: 'N', turn: 2 };
// After spin 2 of quarter turns from N the skater faces S, so the close-up shows the front.
const rink = drawRink(r, [1, 2]).replace('<g id="skater-turn">', '<g id="skater-turn" transform="rotate(180)">');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 30 760 420" role="img" aria-labelledby="name">
<title id="name">Choreo: a figure skater on a rink seen from above, spinning a quarter turn each time; arrows show spins 1 and 2 facing E and S, with a close-up of the skater facing us</title>
<style>
svg{--ink:#1b2f57;--ink-soft:#4a6a9c;--accent:#2a4f8f;--ice:#9fc6ea;--frost:#cfe3f4;--gold:#e7b740}
text{font-family:Verdana,'DejaVu Sans',sans-serif}
${rules}
.dir{font-size:20px;font-weight:700;fill:#2a4f8f;text-anchor:middle}
.ghost-label{font-size:14px;font-weight:700;fill:#4a6a9c;text-anchor:middle}
</style>
<rect y="30" width="760" height="420" fill="#e4f2fc"/>
${rink}
<g transform="translate(548 52)">
  <rect width="190" height="300" rx="18" fill="#ffffffe8" stroke="#c9def1" stroke-width="4"/>
  <svg x="0" y="6" width="190" height="289" viewBox="0 0 250 380">${drawCloseupAt('dress', 180)}</svg>
</g>
</svg>
`;
writeFileSync(`${dir}/assets/choreo-cover.svg`, svg);
