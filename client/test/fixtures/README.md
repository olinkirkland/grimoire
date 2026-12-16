# Test fixtures

Hand-written saved characters matching the `Adventurer` shape in `src/adventurer.ts`:

- `fresh.json` - a brand new character
- `wizard.json` - filled Wizard with spellcraft/specialty-school `talentsData` and unicode in the names
- `bard.json` - a non-default path with CJK in the name
- `v0-partial.json` - an old unversioned save missing many fields, with partial specialty-school/spellcraft `talentsData`
- `v2/<path>.json` - one schema v2 save per path holding every Grimwild v1.4 talent of that path (renamed ones included), migrated to v3 in `src/schema/v3.test.ts`
- `v2/swashbuckler.json` - the Swashbuckler is a Community Edition path with no v1.4 save; its v2 save holds every CE Swashbuckler talent so the one-save-per-path check covers it
- `sheet/<path>.json` - schema v2 saves rendered by the sheet tests (`swashbuckler.json` is a v3 save)

Real exported saves (Export > JSON) can replace or extend these; drop them in this folder and add them to the list in `src/utils/adventurer-util.test.ts`.
