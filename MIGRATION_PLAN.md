# Prototype arcade migration

## Requirements

Use npm workspaces to organize game code, but one root Vite process and one landing page for the whole collection. A top-level Justfile supplies shared commands. Include every game in the catalog, including unfinished prototypes, with honest status labels. Do not filter games out based on readiness.

This migration preserves unfinished Snowdrift work; it does not add new gameplay features.

## Checklist

- [x] Confirm the revised plan and the requirement to include all prototypes.
- [x] Record the pre-move baseline: 81 tests, 79 passing and two existing Snowdrift UI failures.
- [x] Move the current game's source, assets, scripts, tests, and documentation into `games/snowday-math/` without losing work.
- [x] Configure npm workspaces and one root lockfile; retain shared development dependencies at the root.
- [x] Add a single catalog registry and red–green tests, including unfinished entries and a check that every game workspace is listed.
- [x] Build a responsive visual landing page generated from the catalog.
- [x] Configure one Vite server and a multi-page production build for all catalog entries.
- [x] Update game entry/asset paths and add a return-to-catalog link.
- [x] Add and check the root Justfile commands.
- [x] Check development and production navigation, direct game URLs, assets, and narrow layouts with a visible browser.
- [x] Compare tests with the pre-move baseline and document existing failures separately.
- [x] Update repository-wide working rules, setup instructions, and migration verification notes.

## Initial catalog

There is one implemented game workspace: Snowday Math. Its short, endless, and practice modes share that page. Factor Finder, Common Ground, and Number Words are ideas shown inside that game, not separate implemented games yet. All future game workspaces must be added to the registry, even if unfinished; automated tests will check this.

## Pre-existing failures

The interrupted gameplay work has two failing UI tests before migration: the expected live-target count after twelve endless matches, and immediate removal of all streak-cleared pile elements. Preserve this baseline and do not silently describe it as a clean test run.
