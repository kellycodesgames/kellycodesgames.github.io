// Include every game workspace, even broken or unfinished experiments.
// Adding a game means adding its card here; a test checks workspace coverage.
// Cards appear on the landing page in this order: mini-games first, then the Study Desk
// practice tiles (ids ending in -desk) last. Add new mini-games above the Study Desk entries.
export const games = [
  {
    id: 'snowday-math',
    title: 'Snowfall',
    description: 'Match squares and roots in practice or endless play.',
    href: '/games/snowday-math/',
    cover: new URL('./snowday-math/assets/snowfall-cover.svg', import.meta.url).href,
    skills: ['Perfect squares', 'Square roots', 'Fast recognition', 'Practice + arcade modes'],
    status: 'Prototype · work in progress',
  },
  {
    id: 'abominable',
    title: 'Abominable!',
    description: 'Match challenging words to their meanings and send cartoon yetis packing.',
    href: '/games/abominable/',
    cover: new URL('./abominable/assets/abominable-cover.svg', import.meta.url).href,
    skills: ['Vocabulary in context', 'Word meanings', 'Reading comprehension'],
    status: 'Prototype · playable build',
  },
  {
    id: 'factor-sprint',
    title: 'Factor Sprint',
    description: 'Enter every factor as you race; factor-rich numbers trigger a bigger speed burst.',
    href: '/games/factor-sprint/',
    cover: new URL('./factor-sprint/assets/factor-sprint-cover.svg', import.meta.url).href,
    skills: ['Factor fluency', 'Speed strategy', 'Race against a computer'],
    status: 'Playable prototype · work in progress',
  },
  {
    id: 'prime-slalom',
    title: 'Prime Slalom',
    description: 'Carve around primes or multiples of 2 to 11; look-alikes like 51 and 91 lie in wait.',
    href: '/games/prime-slalom/',
    cover: new URL('./prime-slalom/assets/prime-slalom-cover.svg', import.meta.url).href,
    skills: ['Prime numbers', 'Divisibility rules', 'Race + practice modes'],
    status: 'Playable prototype · work in progress',
  },
  {
    id: 'integer-shredder',
    title: 'Integer Shredder',
    description: 'Ride a halfpipe numbered from −10 to +10, then race down a coordinate grid that reaches into the air. Streaks earn bigger tricks.',
    href: '/games/integer-shredder/',
    cover: new URL('./integer-shredder/assets/integer-shredder-cover.svg', import.meta.url).href,
    skills: ['Adding and subtracting integers', 'Coordinate plane', 'Practice + race modes'],
    status: 'Prototype · work in progress',
  },
  {
    id: 'frost-patterns',
    title: 'Frost',
    description: 'Make a number pattern in ice, then predict terms near and far.',
    href: '/games/frost-patterns/',
    cover: new URL('./frost-patterns/assets/frost-patterns-cover.svg', import.meta.url).href,
    skills: ['nth-term rules', 'Repeating patterns', 'Square numbers'],
    status: 'Prototype · work in progress',
  },
  {
    id: 'choreo',
    title: 'Choreo',
    description: 'Predict a skater’s spins, twizzles and jumps: far ahead, by rule, and in whole programs.',
    href: '/games/choreo/',
    cover: new URL('./choreo/assets/choreo-cover.svg', import.meta.url).href,
    skills: ['Repeating patterns', 'Remainders', 'nth-term rules'],
    status: 'Prototype · Spins, Twizzles, Jumps',
  },
  {
    id: 'cozy-bakeshop',
    title: 'Cozy Bakeshop',
    description: 'Run a winter bakery shift: orders, the register and holiday cookies.',
    href: '/games/cozy-bakeshop/',
    cover: new URL('./cozy-bakeshop/assets/cozy-bakeshop-cover.svg', import.meta.url).href,
    skills: ['Signed numbers', 'Percents', 'LCM and GCF', 'Shift, practice + rush'],
    status: 'Playable prototype · work in progress',
  },
  {
    id: 'study-desk',
    title: 'Study Desk',
    description: 'Hunter-style math practice problems with feedback. Not affiliated with the school.',
    href: '/games/study-desk/',
    cover: new URL('./study-desk/assets/study-desk-cover.svg', import.meta.url).href,
    skills: ['Test-style problem solving', 'Common mistakes', 'Shortcuts and estimation'],
    status: 'Playable prototype · work in progress',
  },
  {
    id: 'shsat-desk',
    title: 'Study Desk · SHSAT',
    description: 'SHSAT-style math with fill-ins. Not affiliated with NYC Public Schools.',
    href: '/games/shsat-desk/',
    cover: new URL('./shsat-desk/assets/shsat-desk-cover.svg', import.meta.url).href,
    skills: ['Test-style problem solving', 'Fill-in answers', 'Common mistakes'],
    status: 'Playable prototype · work in progress',
  },
];

export function validateCatalog(entries) {
  const ids = new Set();
  const links = new Set();
  for (const game of entries) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(game.id ?? '')) throw new Error('Game IDs must be lowercase URL-safe names.');
    if (ids.has(game.id) || links.has(game.href)) throw new Error(`Duplicate game: ${game.id}`);
    if (game.href !== `/games/${game.id}/`) throw new Error(`Incorrect game route: ${game.id}`);
    for (const field of ['title', 'description', 'status', 'cover']) {
      if (typeof game[field] !== 'string' || !game[field].trim()) throw new Error(`Missing ${field}: ${game.id}`);
    }
    if (!Array.isArray(game.skills) || !game.skills.length || game.skills.some(skill => typeof skill !== 'string' || !skill.trim())) throw new Error(`Missing skills: ${game.id}`);
    ids.add(game.id); links.add(game.href);
  }
  // Readiness is informative, never a reason to hide a prototype.
  return entries;
}
