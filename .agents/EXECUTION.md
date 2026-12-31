# Task Execution & Verification

Read [`.agents/ORCHESTRATION.md`](.agents/ORCHESTRATION.md) alongside this file when coordinating work.

## Main Session vs. Workers

- **Main Session (Repo Hub):** Default for `S` tasks and `M` tasks contained within a few known files. Work on a `feat/<id>-<slug>` branch with a PR.
- **Worker Session (Worktree):** Use only for independent task bundles running in parallel, `L` tasks, or changes touching many files.
    - Edit only assigned files (plus new non-overlapping helpers in `components/ui/` or `utils/`).
    - Never touch `TASKS.md`, `IDEAS.md`, or `main` directly.
    - Rename branch to `feat/<id>-<slug>` (`feat/60-61-slug` for bundles), run `cd client && npm run verify`, commit, push, and open a PR into `main`. Never merge PRs.

## Manual Visual Verification

Workers and the Main Session must never use browsers or screenshot tools. When a task changes visual layouts, responsiveness, or interactive user flows (skip for copy-only or non-visual refactors):

1. Once review and `npm run verify` pass, the Main Session merges the PR into `main` (standing user approval).
2. Provide the user the exact command (`npm run dev`) and URL/steps to open the feature.
3. Ask a short numbered list of **multiple-choice questions** (`A`/`B`/`C`/`D`, always including an `Other / Describe issue` option) checking layout, spacing, responsiveness, and interactive states.
4. Put any fixes from the user's answers into a follow-up PR.
