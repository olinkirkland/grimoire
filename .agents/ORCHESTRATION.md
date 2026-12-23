# Repo Hub Orchestration Playbook

Read only files needed for the work at hand. The Hub does smaller tasks itself and uses workers only where they pay off (§1.5). All state commits and pull requests target `main`.

**Saving tokens:** `TASKS.md` holds the state, so suggest a fresh session after every bundle or two, on Sonnet for routine work and Opus for planning or tricky reviews.

## 0. Backlog Grooming (`IDEAS.md` -> `TASKS.md`)

- **Trigger:** User request, or `TASKS.md` has zero `[ ]` tasks (check §4 Archiving first).
- **Process:** Review `IDEAS.md` items **one at a time** using the AskUserQuestion tool to lock scope, acceptance criteria, size (`S`/`M`/`L`), and priority.
- **Sync:** Move confirmed ideas to `TASKS.md` with permanent IDs (`#1`, `#2`, ...), then delete them from `IDEAS.md`. Delete dropped ideas; leave deferred ideas in `IDEAS.md`. Never alter `IDEAS.md` outside this flow. Commit both files together on `main` and push.

## 1. Plan & Approve

1. **Archive Check:** If `TASKS.md` has **20+** `[x]` tasks, run **§4** first.
2. **Select:** Pick the next `[ ]` tasks from `TASKS.md` in order (or run **§0** if none exist).
3. **Size:** **S (1 pt)** small edits/types/config/docs (fast model) · **M (3 pts)** components/routes/schemas/features (standard model) · **L (5 pts)** complex pipelines/multi-system integrations (high-reasoning model, or split).
4. **Bundle:** Max **5 pts/bundle** (**L** runs alone). Max **2 parallel bundles/batch** with **zero overlapping files**. Single-file doc/config edits with zero runtime impact can be `Fast-Path` (Hub commits directly on `main` after approval).
5. **Choose who does it:**
    - **Hub:** small tasks, and medium ones in a few known files (§2A).
    - **Parallel workers:** two independent bundles that can run at the same time (§2B).
    - **One worker:** a large task, or one touching many files, to keep the Hub's context small (§2B).
6. **Gate:** Output table and ask for approval to start (use 2–4 choices to resolve ambiguities):
   `Bundle | Task IDs | Points | Model | Files | Execution (Hub / Worker / Parallel workers / Fast-Path)`

## 2A. Hub Work (Post-Approval)

1. Verify `git status` is clean on `main`, pull latest, and create `feat/<id>-<slug>` in this checkout. Don't edit the same files as a running worker.
2. Make the change, one commit per task, following `AGENTS.md`. Keep `TASKS.md` and `IDEAS.md` out of the branch.
3. Run `cd client && npm run verify`, push, and open a PR into `main`.
4. Continue with §3, reading your own full diff as a reviewer would before merging.

## 2B. Workers (Post-Approval)

1. Verify `git status` is clean on `main` and pull latest (`git pull --ff-only origin main`).
2. Launch one isolated worker per bundle on branch `feat/<id>-<slug>` (`use_worktree: true`; naming per `AGENTS.md` Branch naming). The brief's first step is `git branch -m feat/<id>-<slug>`, replacing the app's auto-generated branch name.
3. Worker prompt brief:
    - **Scope:** Exact `#ID` tasks and strictly allowed files (plus new non-overlapping files under `components/ui/` or `utils/` when extracting shared patterns).
    - **Forbidden:** Unassigned existing files, `TASKS.md`, `IDEAS.md`, or merging branches.
    - **Hygiene:** Read only relevant docs/in-scope files; verify via CLI rather than UI previews.
    - **Done:** Run full verification (`cd client && npm run verify`), commit with LF endings, leave worktree clean, push the branch (`git push -u origin feat/<id>-<slug>`), and open a PR into `main` (`gh pr create --base main`, body ending with the Claude Code attribution line). Opening it from the worker session binds the PR to that session for auto-archive on merge. Report the PR link, branch name, and a 2-line change summary. Push any review fixes to the same branch.

## 3. Review & Merge (Hub and worker PRs)

1. Inspect `git diff main...<branch> --stat` and review changed files against the brief and Guardrails.
2. Verify typecheck/lint/tests/build pass and zero CRLF (`\r`) or NUL bytes exist.
3. **Visual checks:** The Repo Hub **never opens a browser** (no Browser pane, no preview_start, no screenshots). When a change is visible in the app, ask the user the Manual Verification Questions (step 4) instead, for a **1280x720** desktop window only. Skip narrow/mobile checks—the user tests those separately.
4. Report per bundle: **Branch/PR** and **Changes**.
5. **Merge first, then ask (standing user approval, 2026-12-21):** once steps 1–2 pass, merge without asking. Merge only through the pull request:
    - Run `gh pr merge <n> --merge`, then `git pull --ff-only origin main`. Never merge branches locally.
    - Delete the branch on GitHub (`git push origin --delete <branch>`) and locally (`git branch -d <branch>`, after the worker's worktree is archived or detached).
    - Mark completed tasks `- [x] #ID <task>` in `TASKS.md`, commit on `main`, and push.
    - Verify `main`, **then** ask the **Manual Verification Questions** (when required by `AGENTS.md` for layout/flow changes), naming `main` as the branch to test. Fixes from the answers go in a follow-up PR: small ones by the Hub, larger ones by the same worker if it is still open.
6. **Archiving workers:** Auto-archive (on) archives a worker session and its worktree when its PR merges. If a PR wasn't bound to its worker session, archive the worker manually after the merge. Never archive while a worker is waiting on the user or still running.

## 4. Archiving `TASKS.md`

- **Trigger:** **20+** `[x]` tasks in `TASKS.md`, checked at every grooming (§0) and after every merge, whether or not tasks are open.
- **Action:** Move every `[x]` task line, grouped under its `##` heading, into `archived-tasks/tasks_<YYYY-MM-DD>.md` (suffix `_2`, `_3` if same day). In `TASKS.md`, keep the `<!-- Next available ID: #N -->` comment (never reset numbering), all `[ ]` tasks, and their headings; drop headings left empty. Commit both on `main` (`"Archive done tasks"`) via `Fast-Path` and push.
