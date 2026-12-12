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
- `node scripts/browser-check.mjs` runs the visible-browser flow against the running development server and leaves its window open.
- Keep implementation checkboxes in `IMPLEMENTATION_PLAN.md` accurate. Record research in `RESEARCH.md` and actual verification results and limits in `VERIFICATION.md`.
- The first game has an original snow-themed, quiet study-room appearance. Review it with the user before implementing the later mini-games.
