# Shared prototype arcade — migration verification

Checked 2026-12-12. This was a code-organization and shared-entry-point change, not completion of the interrupted gameplay work.

## What changed

- Snowday Math moved to `games/snowday-math/`, including its unfinished source/tests, original assets, browser scripts, evidence, and game-specific documentation.
- Root npm workspaces use one lockfile and shared development tools. The game has a private workspace package.
- One root Vite process serves the visual landing catalog and every game route. The production build includes root `index.html` and `games/snowday-math/index.html`.
- `games/catalog.js` drives both game cards and production build inputs. No readiness filter is used. Tests require every game workspace to appear.
- The catalog currently has one game workspace, including its unfinished endless mode. Other named mini-games are still ideas, not separate pages to invent or hide.
- The game has an All games link, relative HTML entry paths, and a module-relative artwork URL that works at its nested route and in production.
- `Justfile`, root README, and `agents.md` document the shared commands and catalog-maintenance rule.

## Tests: baseline preserved, new catalog tests pass

Before migration: **81 tests: 79 passed, two failed**.

After migration: **99 tests: 97 passed, the same two failed**.

The two pre-existing failures are in `games/snowday-math/src/snowdrift-ui.test.js`:

1. `endless starts with four flakes, reports its range, and continues past twelve pairs`: expects six live flakes after twelve matches, but two remain in that snowfall.
2. `five clean matches visibly clear bonus pile flakes and announce the result`: expects three pile DOM elements immediately after the bonus, but sees five.

Neither failure was suppressed or fixed as part of migration. `just test` correctly exits nonzero. The recorded temporary logs are `/tmp/kelly-before-migration.log` and `/tmp/kelly-after-migration.log`.

The **18 new catalog tests** were first run against empty behavior and all failed. After implementation, all 18 pass with `just test-catalog`. They check workspace coverage, existing page/artwork files, unique safe IDs, matching routes, required metadata, all readiness statuses remaining included, card rendering/navigation targets, rerendering, empty state, and text-safe descriptions.

## Commands and build

- `just install` (`npm ci`): passed from the root lockfile.
- `just test-catalog`: 18 passed.
- `just build`: passed, with both landing and game HTML outputs.
- `npm audit`: zero known vulnerabilities at verification time.
- `git diff --check`: passed.
- `just --list` and dry runs of `dev`/`preview`/`browser-check`: parsed and routed to the documented npm commands. The already-running shared development and preview servers were used for browser checks; no per-game server was launched.

## Visible-browser checks

Used Vercel `agent-browser --headed`; no headless fallback. Both commands passed **15 assertions**:

```sh
just browser-check
ARCADE_URL=http://127.0.0.1:4173/ just browser-check
```

The first checks development at port 5173; the second checks the built website at port 4173. In each environment the catalog and game share the same origin/port/process.

Observed:

- Every registered game has a card and visible prototype status.
- Catalog cover artwork loads.
- Clicking a card opens the expected game on the same origin.
- All four current Snowday Math modes are present.
- Game artwork loads from the nested route.
- The unfinished endless prototype starts with four flakes and can be paused.
- The game and catalog fit 390px and 320px viewports without horizontal overflow.
- All games returns to the landing page.
- Opening the game URL directly works.
- A game card accepts keyboard focus and Enter opens it.
- No reported browser JavaScript errors.

The landing-page axe scans report zero violations and one incomplete category (contrast over gradients/artwork). This is not a complete accessibility certification.

Screenshots and machine-readable results are in root `verification/catalog-*`. Desktop and mobile catalog screenshots were inspected; no clipped or overlapping content was seen in those captures. The visible browser is left on the production catalog.

## Limits and deliberately unfinished work

- The two gameplay test failures remain, as does the interrupted gameplay feature checklist in the game workspace.
- Migration checks start and pause endless mode; they do not establish that its full difficulty curve, pile behavior, or bonus clearing is complete.
- The older game-specific Snowdrift browser script still expects its earlier rules and needs updating when gameplay work resumes. The root browser script is the migration/navigation check.
- Physical touch devices, screen readers, Safari/Firefox, public hosting, and hosting under a URL subpath were not verified.
- Future prototypes must have their own minimal HTML entry and catalog metadata, even if the game itself is incomplete.
