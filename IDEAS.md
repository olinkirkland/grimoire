# Ideas

- Since we've gotten the Worlds feature so far, I think it's time to merge back into `main` and start using that as the primary branch again. Discuss the following points, their order, and any steps I may have missed to achieve what I want:
    - Ensure we're at a good stopping point: All workers are done.
    - Prompt me to /clear the current hub and start fresh.
    - Pull `grimoire-worlds` to ensure latest version.
    - Remove REVIEW.md (it's outdated legacy, part of old workflow)
    - Make a PR into main from grimoire-worlds, but do not archive this branch. Merge the PR. I want the contents of the `grimoire-worlds` branch REPLACING the contents of `main`. Ideally it fast-forwards.
    - Update the AGENTS.md and ORCHESTRATION.md to refer to `main` instead of `grimoire-worlds` as appropriate.
    - Commit and push those changes.