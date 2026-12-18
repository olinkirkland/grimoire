# Repo Hub Orchestration Playbook

Read only files needed for planning and review. Never write implementation code except approved `Fast-Path` doc/config edits.

## 0. Backlog Grooming (`IDEAS.md` -> `TASKS.md`)

- **Trigger:** User request, or `TASKS.md` has zero `[ ]` tasks (check §4 Archiving first).
- **Process:** Review `IDEAS.md` items **one at a time** using multiple-choice questions to lock scope, acceptance criteria, size (`S`/`M`/`L`), and priority.
- **Sync:** Move confirmed ideas to `TASKS.md` with permanent IDs (`#1`, `#2`, ...), then delete them from `IDEAS.md`. Delete dropped ideas; leave deferred ideas in `IDEAS.md`. Never alter `IDEAS.md` outside this flow. Commit both files together on `main`.

## 1. Plan & Approve

1. **Archive Check:** If `TASKS.md` has **20+** `[x]` tasks, run **§4** first.
2. **Select:** Pick the next `[ ]` tasks from `TASKS.md` in order (or run **§0** if none exist).
3. **Size:** **S (1 pt)** small edits/types/config/docs (fast model) · **M (3 pts)** components/routes/schemas/features (standard model) · **L (5 pts)** complex pipelines/multi-system integrations (high-reasoning model, or split).
4. **Bundle:** Max **5 pts/bundle** (**L** runs alone). Max **2 parallel bundles/batch** with **zero overlapping files**. Single-file doc/config edits with zero runtime impact can be `Fast-Path` (Hub commits directly on `main` after approval).
5. **Gate:** Output table and ask for dispatch approval (use 2–4 choices to resolve ambiguities):
   `Bundle | Task IDs | Points | Model | Files | Execution (Parallel / Sequenced / Fast-Path)`

## 2. Dispatch (Post-Approval)

1. Verify `git status` is clean on `main`.
2. Mark dispatched tasks `- [~] #ID <task> _(in progress: \`feat/<id>-<slug>\`)\_`in`TASKS.md`and commit on`main` **before** creating worktrees.
3. Launch one isolated worker per bundle on branch `feat/<id>-<slug>` (`use_worktree: true`; naming per `AGENTS.md` Branch naming). The brief's first step is `git branch -m feat/<id>-<slug>`, replacing the app's `claude/…` name.
4. Worker prompt brief:
    - **Scope:** Exact `#ID` tasks and strictly allowed files.
    - **Forbidden:** Unassigned files, `TASKS.md`, `IDEAS.md`, merging to `main`.
    - **Hygiene:** Read only relevant docs/in-scope files; verify via CLI rather than UI previews unless requested.
    - **Done:** Run full verification, commit with LF endings, leave branch clean, then push the branch (`git push -u origin feat/<id>-<slug>`) and open a pull request into the integration branch (`gh pr create --base grimoire-worlds`, body ending with the Claude Code attribution line). Opening it from the worker session binds the PR to that session, so the app's auto-archive (on) archives the worker once the PR merges. Report the PR link, branch name and a 2-line change summary. Review fixes are pushed to the same branch.

## 3. Review & Merge

1. Inspect `git diff grimoire-worlds...<branch> --stat` and review changed files against brief and Guardrails.
2. Verify typecheck/lint/tests/build pass and zero CRLF (`\r`) or NUL bytes exist.
3. **Visual checks:** when a change is visible in the app, the Hub checks it in the Browser pane at **1280x720 only** (`resize_window` width 1280, height 720). No phone or narrow-width checks: the user tests those separately on their own devices.
4. Report per bundle: **Branch/PR**, **Changes**, **Manual Verification Needed**.
5. **Merge only through the pull request, and only with explicit user approval** (never into `main` without it either). All merges go through GitHub so they show there and locally: `gh pr merge <n> --merge`, then `git pull --ff-only origin grimoire-worlds`. Never merge worker branches locally. Then delete the branch on GitHub (`git push origin --delete <branch>`) and locally (`git branch -d <branch>`, after the worker's worktree is archived or detached). Post-merge, mark tasks `- [x] #ID <task>` in `TASKS.md`, commit on `grimoire-worlds` and push it.
6. **Archiving workers:** auto-archive (an app setting, on) archives a worker session and its worktree when its PR merges. If a PR wasn't bound to its worker session, archive the worker by hand after the merge. Skip archiving while a worker is waiting on the user or still running its own sessions.
7. **Roadmap:** After every merge into `grimoire-worlds`, update the JSON block in `ROADMAP.html` (milestone statuses, `doneOn` dates, `updated`) and commit it with the `TASKS.md` update. Also expand it whenever plans grow (new milestones from grooming or design decisions, reworded goals, a longer horizon) without waiting to be asked. Milestones give an overview; never list individual tasks there.

## 4. Archiving `TASKS.md`

- **Trigger:** **20+** `[x]` tasks in `TASKS.md`, checked at every grooming (§0) and after every merge, whether or not tasks are open.
- **Action:** Move every `[x]` task line, grouped under its `##` heading, into `archived-tasks/tasks_<YYYY-MM-DD>.md` (suffix `_2`, `_3` if same day). In `TASKS.md` keep the `<!-- Next available ID: #N -->` comment (never reset numbering), all `[ ]`/`[~]` tasks and their headings; drop headings left empty. Commit both on `main` (`"Archive done tasks"`) via `Fast-Path`.
