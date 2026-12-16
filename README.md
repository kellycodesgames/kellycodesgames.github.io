# Kelly Games — Prototype Arcade

[![Deploy to GitHub Pages](https://github.com/kellycodesgames/kellycodesgames.github.io/actions/workflows/deploy.yml/badge.svg)](https://github.com/kellycodesgames/kellycodesgames.github.io/actions/workflows/deploy.yml)

One website for a collection of prototype learning games. The landing page is the playtest catalog: **every game belongs in it, including unfinished or broken prototypes**. Status labels explain readiness; they never hide a game.

## Run the whole arcade

You need Node.js, npm, and optionally [just](https://just.systems/). This setup was verified with Node 26.15.0 and npm 11.21.3.

From the repository root:

```sh
just install
just dev
```

Open **http://127.0.0.1:5173/**. One Vite process serves the landing page and all game URLs, including **http://127.0.0.1:5173/games/snowday-math/** and **http://127.0.0.1:5173/games/abominable/**. Do not launch a separate server for each workspace. Ctrl+C stops the server.

Without `just`, use `npm ci` and `npm run dev`.

## Shared commands

| Just command | npm equivalent | Purpose |
| --- | --- | --- |
| `just install` | `npm ci` | Install every workspace from one root lockfile |
| `just dev` | `npm run dev` | Serve the catalog and all prototypes |
| `just test` | `npm test` | Run all tests, including unfinished game tests |
| `just test-catalog` | `npm run test:catalog` | Run catalog and registry tests only |
| `just build` | `npm run build` | Build the full site into root `dist/` |
| `just preview` | `npm run preview` | Serve that build, normally on port 4173 |
| `just browser-check` | `npm run browser-check` | Visible-browser catalog/navigation checks |

The current full-suite run reports **126 passing tests**. Abominable's 16 workspace tests and the production build pass; see `games/snowday-math/VERIFICATION.md` for Snowfall's gameplay verification.

## Organization

```text
catalog/                    Landing page code and tests
index.html                  Landing page HTML
games/catalog.js            Single game registry
games/snowday-math/          Snowfall math game workspace
  src/                      Game code and tests
  assets/                   Original SVG artwork
games/abominable/            Abominable! vocabulary snowball-fight game
  src/                      Game rules, vocabulary, UI, and tests
  assets/                   Original SVG art
  README.md                 Instructions and current limits
  RESEARCH.md               Yeti art and vocabulary references
  IMPLEMENTATION_PLAN.md     Current review and follow-up status
games/factor-sprint/         Factor Sprint visual-preview workspace
games/prime-slalom/          Prime Slalom ski race: primes and divisibility by 2–11 (see its README.md)
games/integer-shredder/      Integer Shredder halfpipe: integers on a number line, then a coordinate grid that reaches into the air (see its README.md)
games/choreo/                Choreo figure-skating sequences: Spins, Twizzles and Jumps built so far (see its README.md)
games/study-desk/            Study Desk test-style math practice and its 120-problem bank (see its README.md)
games/shsat-desk/            Study Desk · SHSAT: SHSAT-style practice and its 120-problem bank (see its README.md)
scripts/browser-check.mjs   Shared-site browser verification
verification/               Shared-site verification evidence
vite.config.js              One multi-page server/build configuration
Justfile                    Shared commands
agents.md                   Repository-wide working rules
MIGRATION_PLAN.md           Migration checklist
```

npm workspaces organize source code and game-specific dependencies. They are not separate deployed applications. Shared development tools live in the root `package.json`. Keep only the root `package-lock.json`.

To run tests for one workspace:

```sh
npm test --workspace @kelly-games/snowday-math
```

## Adding a prototype

1. Create `games/<game-id>/package.json` with a unique private npm workspace name and `"type": "module"`.
2. Add `games/<game-id>/index.html`, source code, and local artwork. HTML entry scripts use relative paths, such as `./src/main.js`.
3. Add an entry to **`games/catalog.js`**: ID, title, description, route, cover, skills, and an honest status. Include the game even if unfinished. The agent adding a game is responsible for updating this registry.
4. Add a link back to `/` in the game.
5. Reference assets from JavaScript using `new URL('../assets/example.svg', import.meta.url).href`, or from HTML using relative paths. Do not assume a per-game Vite public directory or use root `/src/...` paths.
6. Run `npm install` at the root to update the workspace lockfile, then tests and build. The registry feeds both the landing cards and production HTML entries automatically. A test checks that every game workspace is listed.
7. Check the new page through the shared dev server and production preview, not a game-specific server.

Snowfall and Abominable! are playable game prototypes. Factor Sprint is currently a visual preview. Prime Slalom is a playable prototype whose checks run with Node's built-in test runner rather than Vitest. Integer Shredder is a playable prototype (two practice levels and a race); its checks also use Node's test runner. Choreo is a playable prototype with Spins, Twizzles and Jumps (Pairs is planned); its checks also use Node's test runner. Factor Finder, Common Ground, and Number Words remain ideas shown inside Snowfall, not separate game pages.

## Browser verification

Install Vercel's `agent-browser` CLI and browser if needed:

```sh
npm install -g agent-browser
agent-browser install
```

Start `just dev` in another terminal, then run `just browser-check`. The script uses **`--headed`**, pauses between actions so you can follow along, and leaves the window open. It checks every registered game's route and return link. It never falls back to headless mode.

To check the production site, first run `just build` and start `just preview`, then:

```sh
ARCADE_URL=http://127.0.0.1:4173/ just browser-check
```

Viewport checks are not physical-phone tests. Automated accessibility scans are not full accessibility certification.

## Hosting

The site is live at **https://kellycodesgames.github.io/**. Every push to `main` runs `.github/workflows/deploy.yml`, which tests and builds the full site, then publishes the entire root `dist/` folder to GitHub Pages — not an individual workspace. The build contains `/index.html` and a nested HTML entry for every registered game. The current routes assume the website root; hosting under a URL subpath has not been verified.
