# Ideas

- **Switch back to `main` (order agreed with the user 2026-12-19; steps 1–2 done).** The contents of `grimoire-worlds` replace `main`, by fast-forward. Facts checked 2026-12-19: `main` has no commits missing from `grimoire-worlds` (worlds is 468 ahead), `main` is unprotected and is the GitHub default branch, and the live legacy site deploys from `gh-pages`, so it is unaffected.
    1. ~~Stopping point: all workers done; archive worker sessions; remove their worktrees and local branches.~~ Done.
    2. ~~Save this order here.~~ Done.
    3. The user runs `/clear`; the fresh Repo Hub reads `AGENTS.md`, `.agents/ORCHESTRATION.md` and this file.
    4. `git pull --ff-only origin grimoire-worlds`.
    5. On `grimoire-worlds`, before the PR: delete `REVIEW.md` (outdated legacy of the old workflow); switch `AGENTS.md`, `.agents/ORCHESTRATION.md` and `TASKS.md` (incl. the "(branch `grimoire-worlds`)" heading) from `grimoire-worlds` to `main` where they mean the working branch; update the Hub's saved notes that mention `grimoire-worlds`. Commit and push to `grimoire-worlds`.
    6. Open a PR `grimoire-worlds` → `main` (`gh pr create --base main --head grimoire-worlds`). With the user's approval, fast-forward `main` with a plain, non-force push (`git push origin grimoire-worlds:main`); GitHub then marks the PR as merged. Do not delete `grimoire-worlds`. If the push is refused as non-fast-forward, stop and ask the user (never force).
    7. Check out `main`, `git pull --ff-only origin main`, and run the full checks (`cd client && npm test && npm run build && npx prettier --check src`). From then on workers branch from `main` and PRs target `main`.
