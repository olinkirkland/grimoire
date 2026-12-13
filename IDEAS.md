# Ideas

Raw idea inbox. Groomed into `TASKS.md` by the Repo Hub (see `.agents/ORCHESTRATION.md` §0).

- **Dynamic character sheet — full rollout (deferred until #10 is reviewed):** all paths, PNG/PDF export from the dynamic sheet, page-overflow rules, multi-language sheets, then remove the 15 PNG templates and `sheet-data.json`.
- **Talent data keys that disagree (found by #7's types):** Pact's default data has `followerSize` but its step writes `followers`; Spellcraft, Arcane Training and Alchemist default to `spellCrucibles.focus` but their steps write `spellCrucibles.form`. Fixing it changes saved data, so it needs a schema migration (v1 → v2) and user approval; consider pairing with #8, which reads these fields for the sheet notes.
