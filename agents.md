# Agent working agreements

## Git workflow

- Use this repository's Git history to track changes. Review `git status`, the relevant diff, and recent commits before staging.
- Stage files explicitly. Check `git diff --cached --stat` and `git diff --cached --check` before committing. Inspect staged changes, not only the working tree.
- Keep commits focused. Use a short, plain-language message explaining the purpose of the change.
- **Do not sign commits.** Use `git -c commit.gpgsign=false commit --no-gpg-sign`. Do not add a Signed-off-by trailer or use `--signoff`.
- Do not change the user's global Git configuration or Git identity.
- Preserve user changes and unrelated files. Do not reset, discard, amend, rebase, or force-push without explicit permission.
- Commit when requested. Do not push or create a remote unless asked.
- Keep `package-lock.json` with dependency changes. Do not commit `node_modules/`, `dist/`, logs, secrets, or machine-specific temporary files. `.gitignore` records the generated-file patterns.
- Check the working-tree status after committing. Report the commit hash and any files left uncommitted.

## Development and verification

- Explain decisions in simple technical English. Avoid flattery and claims unsupported by checks.
- Use red–green TDD: write a test, observe the expected failure, implement, and rerun. Keep math rules separate from page controls.
- Use `npm test` and `npm run build` before committing game changes. Report checks that were not run or failed.
- Verify browser behavior with Vercel's `agent-browser` CLI in visible (`--headed`) mode so the user can follow along. Do not use headless mode. Ask for help if a visible browser cannot launch.
- `just browser-check` (or `npm run browser-check`) checks the root catalog and game navigation against the shared development server, using a visible browser and leaving it open. Set `ARCADE_URL` to check the production preview.
- Keep root migration checkboxes in `MIGRATION_PLAN.md` accurate. Each game's implementation, research, and verification notes live in its workspace. Snowday Math's notes are in `games/snowday-math/`.
- Preserve existing test failures during structure-only migrations and report them separately from new failures. Never suppress unfinished prototype tests just to obtain a green result.

## Prototype collection and catalog

- This repository is a collection of prototypes, not only the Hunter math game. Include **every game**, including unfinished or broken experiments, on the landing page so the user can test them.
- Organize games as npm workspaces under `games/<game-id>/`. Keep one root lockfile and shared development tools.
- Use one root Vite process and one website. Do not add a separate server per game. `just dev` serves `/` and `/games/<game-id>/`; `just build` includes every game's HTML entry.
- `games/catalog.js` is the single registry for card metadata and build entries. The agent adding or changing a game must update it. Do not create a second handwritten game list or filter entries by readiness. Catalog tests check workspace coverage.
- Give each prototype an honest status, a cover image, a short description, and skill labels. Keep the catalog keyboard/touch accessible.
- Every game must link back to `/`. Use relative entry scripts and module-relative asset URLs; do not assume separate per-game public folders.
- Root commands live in `Justfile` with npm equivalents. Keep the root README current when commands or organization change.
- Snowday Math retains its original snow-themed, quiet study-room appearance. Keep gameplay implementation and verification notes in its workspace; do not mistake gameplay work for repository migration work.
