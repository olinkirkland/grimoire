# Repo Hub Orchestration Playbook

Read only files needed for the work at hand. The Hub does smaller tasks itself and uses workers only where they pay off (§1.5). All state commits and pull requests target `main`.

**Saving tokens:** `TASKS.md` holds the state, so suggest a fresh session after every bundle or two (Sonnet for routine work; Opus for planning or tricky reviews).

## 0. Backlog Grooming (`IDEAS.md` -> `TASKS.md`)

- **Trigger:** User request, or `TASKS.md` has zero `[ ]` tasks (check §4 Archiving first).
- **Process:** Review `IDEAS.md` items using `AskUserQuestion` (or numbered multiple-choice questions if unavailable) to discuss the ideas and lock scope, acceptance criteria, and size (`S`/`M`/`L`).
- **Sync & Clear:** Add confirmed tasks to `TASKS.md` with permanent IDs (`#1`, `#2`, ...) in `- [ ] **[Size]** #ID Title — notes` format. Delete dropped ideas, then **clear `IDEAS.md` completely** (0 bytes—no `# Ideas` header or placeholder text). Never alter `IDEAS.md` outside this flow. Commit both files together on `main` and push.

## 1. Plan & Approve

1. **Archive Check:** If `TASKS.md` has **20+** `[x]` tasks, run **§4** first.
2. **Select:** Pick the next `[ ]` tasks from `TASKS.md` in order (or run **§0** if none exist).
3. **Size:** **S (1 pt)** small edits/types/config/docs (fast model) · **M (3 pts)** components/routes/schemas/features (standard model) · **L (5 pts)** complex pipelines/multi-system integrations (high-reasoning model, or split).
4. **Bundle:** Max **5 pts/bundle** (**L** runs alone). Max **2 parallel bundles/batch** with **zero overlapping files**. Single-file doc/config edits with zero runtime impact can use `Fast-Path` (Hub commits directly on `main` after approval).
5. **Assign Execution:**
    - **Hub:** Default for `S` tasks, and `M` tasks in a few known files (§2A).
    - **Parallel workers:** Two independent bundles that can run at the same time (§2B).
    - **One worker:** An `L` task, or one touching many files, to keep the Hub's context small (§2B).
6. **Gate:** Output table and ask for approval to start (use 2–4 choices to resolve ambiguities):
   `Bundle | Task IDs | Points | Model | Files | Execution (Hub / Worker / Parallel workers / Fast-Path)`

## 2A. Hub Work (Post-Approval)

1. Verify `git status` is clean on `main`, pull latest, and create `feat/<id>-<slug>` (`feat/60-61-slug` for bundles). Don't edit files assigned to a running worker.
2. Mark active tasks `- [~]` in `TASKS.md` on `main` if helpful, or update on merge. Keep `TASKS.md` and `IDEAS.md` out of feature branches.
3. Make the change (one commit per task), run `cd client && npm run verify`, push, and open a PR into `main`.
4. Continue with §3, reviewing your own full diff before merging.

## 2B. Workers (Post-Approval)

1. Verify `git status` is clean on `main` and pull latest (`git pull --ff-only origin main`).
2. Launch one isolated worker per bundle on branch `feat/<id>-<slug>` (`use_worktree: true`). The brief's first step is `git branch -m feat/<id>-<slug>` to replace the auto-generated branch name.
3. Worker prompt brief:
    - **Scope:** Exact `#ID` tasks and strictly allowed files (plus new non-overlapping helpers under `components/ui/` or `utils/`).
    - **Forbidden:** Unassigned existing files, `TASKS.md`, `IDEAS.md`, or merging branches.
    - **Hygiene:** Read only relevant docs/in-scope files; verify via CLI rather than UI previews.
    - **Done:** Run `cd client && npm run verify`, commit with LF endings, leave worktree clean, push (`git push -u origin feat/<id>-<slug>`), and open a PR into `main` (`gh pr create --base main`, body ending with the Claude Code attribution line). Opening from the worker session binds the PR for auto-archive on merge. Report PR link, branch name, and a 2-line change summary. Push review fixes to the same branch.

## 3. Review & Merge (Hub and Worker PRs)

1. Inspect `git diff main...<branch> --stat` and review changed files against the brief and `AGENTS.md`.
2. Verify `npm run verify` passes and zero CRLF (`\r`) or NUL bytes exist.
3. **Visual checks:** Never open a browser or take screenshots. When a change is visible in the app, prepare Manual Verification Questions (step 5) for a **1280x720** desktop window only (skip narrow/mobile checks).
4. Report per bundle: **Branch/PR** and **Changes**.
5. **Merge first, then ask (standing user approval, 2026-12-21):** Once steps 1–2 pass, merge without asking via PR only:
    - Run `gh pr merge <n> --merge`, then `git pull --ff-only origin main`. Never merge branches locally.
    - Delete the remote branch (`git push origin --delete <branch>`) and local branch (`git branch -d <branch>`, after worker worktree is archived/detached).
    - Mark completed tasks `- [x] **[Size]** #ID <task>` in `TASKS.md`, commit on `main`, and push.
    - Verify `main`, **then** ask a short numbered list of **multiple-choice Manual Verification Questions** (`A`/`B`/`C`/`D`, always including `Other / Describe issue`) when layout/flow changed, naming `main` as the branch to test. Fixes go in a follow-up PR.
6. **Archiving workers:** Auto-archive archives a worker session and worktree when its PR merges. If unbound, archive manually after merge—never while a worker is waiting or running.

## 4. Archiving `TASKS.md`

- **Trigger:** **20+** `[x]` tasks in `TASKS.md`, checked at every grooming (§0) and after every merge.
- **Action:** Move every `[x]` task line, grouped under its `##` heading, into `archived-tasks/tasks_<YYYY-MM-DD>.md` (suffix `_2`, `_3` if same day). In `TASKS.md`, keep `<!-- Next available ID: #N -->` (never reset numbering), all `[ ]`/`[~]` tasks, and non-empty headings. Commit both on `main` (`"Archive done tasks"`) via `Fast-Path` and push.
