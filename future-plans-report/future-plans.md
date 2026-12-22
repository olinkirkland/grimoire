# Grimoire: Future Plans

_Prepared 2026-12-22 from a 20-question interview. Recommendations are marked **→**._

## 1. Where Grimoire is headed

Grimoire is moving from a Grimwild character keeper to a **general sheet generator and character keeper** for narrative tabletop games, with online campaigns:

- GMs host a game and invite players by link.
- GMs see and edit players' sheets.
- The party shares an inventory and notes page.
- There's a shared dice log.

It stays a **free public hobby project**, built by **you plus Claude agents**, hosted **out of pocket** on **your own server**, with **no fixed timeline**.

## 2. Your answers at a glance

| # | Topic | Your answer |
| --- | --- | --- |
| 1 | Audience | Public hobby project |
| 2 | Multi-system approach | One generic engine; every system is a World JSON |
| 3 | Target systems | PbtA family, Forged in the Dark |
| 4 | Where play happens | Mostly at the table |
| 5 | Key device | Phone |
| 6 | Backend | Own server |
| 7 | Identity | GMs need an account to host and share; players use local identities until they choose to make an account |
| 8 | Sync | Realtime |
| 9 | Offline | Nice to have (read offline; edits need a connection) |
| 10 | GM powers | View/edit sheets, shared inventory and notes, push world updates, GM-only info |
| 11 | Group sheets (crew, bonds) | Yes, first-class in the World format |
| 12 | Character sheet | Designed in the Designer, defined by the World |
| 13 | Dice | Yes, with a shared roll log |
| 14 | Content sharing | Community library |
| 15 | Funding | Out of pocket |
| 16 | Builders | Just you + Claude |
| 17 | Integrations | None for now |
| 18 | Next milestone | Designed character sheet |
| 19 | World changes | Characters always follow the latest world |
| 20 | Horizon | No timeline |

## 3. Which other systems are popular, and which fit

The market splits roughly in two:

- **Crunchy, mainstream games**: D&D 5e, Pathfinder 2e, Call of Cthulhu. These have big audiences, but strong official or entrenched tools already exist (D&D Beyond, Pathbuilder, and others). Their rules are heavy (spell lists, equipment math, multiclassing), and much of their content can't be redistributed.
- **Narrative indie games**: Powered by the Apocalypse, Forged in the Dark, Grimwild, Mothership, Year Zero, Cypher, Fate, Daggerheart and similar. These are underserved by tools, and their sheets are mostly playbooks, picks, tracks and clocks: exactly what a block-based World JSON engine is good at.

**→ Your PbtA + FitD choice is the right one.** These games fit the engine and have engaged communities that already pass around fan sheets.

They also stress the format in useful ways:

- **PbtA**: playbooks with exclusive moves, stats from −1 to +3, Hx/bonds between characters, and "pick 2 of these" lists. Pick and Reject and Choice already cover the last of these.
- **FitD**: action dots, stress and trauma, load, clocks, and a crew sheet with its own upgrades and claims.

Later candidates that fit well: **Mothership** (light sheet, panic and stress), **Year Zero** games, and **Daggerheart**. Check Daggerheart's current community license before shipping anything for it.

## 4. Recommended architecture

### 4.1 The World format grows up

Do this before any server work. Everything online depends on it.

1. **Sheet types.** A world defines one or more sheet types: `character` (always) plus optional group types such as `crew` or `party`, each with its own fields, creation flow and sheet layout.
2. **Designed sheets.** The sheet is a block layout like the creation steps. Phone-first: horizontal frames (#164) stack under `max-md`, and blocks need compact "play" variants: trackers, clocks, checkboxes, stat rows, move lists with roll buttons.
3. **References between sheets.** A field type for "another character in this campaign" (Hx, bonds, rivals) and "this character's group".
4. **Roll definitions.** Dice are data, not code:

   ```json
   { "pool": "2d6", "add": "stats.cool", "outcomes": [{"min": 10, "label": "Strong hit"}, {"min": 7, "label": "Weak hit"}, {"label": "Miss"}] }
   ```

   FitD (roll N d6, keep the highest; 6 = success, a double 6 = critical) and Grimwild pools are just other definitions. A block or move points at a roll.
5. **Field visibility.** Fields and blocks can be marked `gm-only`. It means nothing offline; online, the server enforces it.

**→ Build a small FitD-style test world while doing 4.1–4.4.** Crew sheets, clocks and action dots will expose the format's gaps far sooner than Grimwild will.

### 4.2 Server

You chose your own server, out of pocket.

**→ Node + TypeScript + Postgres on one small VPS**, reusing your legacy Express experience.

| Concern | Recommendation |
| --- | --- |
| Host | One small VPS (a few dollars a month at budget providers), Postgres on the same box, Caddy for HTTPS |
| API | REST for campaigns, invites and the library; WebSocket for live sheet sync and the dice log |
| Storage | Sheets as JSONB documents with a `version` counter; worlds as JSONB, with a hash |
| Backups | Nightly `pg_dump` to cheap object storage; test a restore once |
| Abuse | Rate limits on invites, the library and WebSockets; size limits on worlds and images (image URLs only, no uploads at first) |

Keep the client fully usable without the server. Online features layer on top; local play stays free and private.

### 4.3 Identity

Your preference: **GMs need an account; players are local until they choose otherwise.**

**→ Recommended model:**

- **GM account**: sign in with an email magic link or with OAuth (Google or Discord login isn't an "integration" in the heavy sense, and it avoids sending email). Passkeys are a nice later addition.
- **Player local identity**: when a player opens an invite link, the device gets a random secret player token tied to that campaign seat, stored through `storage-util`. The player can show it as a QR code or "copy to another device" link.
- **Upgrade path**: a player who later makes an account "claims" their tokens, which moves their seats to the account.
- **Recovery**: the GM can reissue a seat's token if a player loses their phone. This matters at the table.

### 4.4 Realtime sync

You chose realtime.

**→ Use server-authoritative field patches, not CRDTs.** Sheets are structured fields, not free text, so:

- clients send small patches (`set stats.cool = 2`, `push inventory item`, `tick clock 3`) over the WebSocket;
- the server validates each patch against the world schema and the sender's role, applies it, bumps the version and broadcasts it;
- conflicts are rare and field-sized: last write wins per field, and list operations are ops (add/remove by id), not whole-array replaces;
- free-text notes can start last-write-wins per field, with Yjs added later only if people really co-edit long notes.

This keeps one source of truth, and the same validation code the client already has (zod) runs on the server.

**Offline (nice to have).** A PWA that caches the app and the last sheet state, so a sheet can be read at a table with bad signal. Queue edits made offline and replay them as patches on reconnect, with a visible "unsynced" badge.

### 4.5 Campaigns and GM tools

| Feature | Notes |
| --- | --- |
| Invite links | One link per campaign, or per seat; revocable; with an expiry |
| GM view | Grid of player sheets; open any sheet in edit mode; changes appear live |
| Shared party page | A group sheet (crew/party) from 4.1, so inventory, coin, notes and clocks use the same blocks and sync |
| Push world updates | The GM edits the campaign's world; players get it live (see §5 on why the campaign holds its own copy) |
| GM-only info | Visibility from 4.1, filtered **on the server** before anything is sent to players, never just hidden in the UI |
| Dice log | Rolls are broadcast and stored per campaign (last N rolls), with who rolled, what, and the outcome label |

### 4.6 Community library

- Publish a world: name, system, description, license field, author handle (GM account required).
- Browse, search by system, "Use this world" (copies it locally).
- **Moderation from day one**: report button, unlisting, a takedown contact. If you serve US users, look into registering a DMCA designated agent; it's cheap and gives safe-harbor protection.
- **Licensing**: require authors to state the license, and only feature worlds whose rules text is open (e.g. the Blades in the Dark SRD under CC-BY 3.0, with attribution). Mechanics are generally fine; copied rulebook text and art are where the trouble starts.

## 5. Tensions to resolve

1. **"Always follow latest" vs. community worlds and campaigns.** Following the latest version is fine for your own local worlds. But if a library author edits or deletes a world, every character built on it changes under its players.
   **→** A campaign (and a "Use this world" copy) should own **its own copy** of the world. "Latest" then means the latest version of *that copy*, which only its GM changes. This also fits "push world updates" exactly.
2. **Realtime + solo + out of pocket.** Realtime is the most expensive feature to build and run.
   **→** Build the patch protocol once and use it for everything (sheets, party page, dice log), so it's one system, not three.
3. **Phone-first vs. a designer that builds sheets.** The Designer is a desktop tool, but the sheets it makes must work on a phone.
   **→** Make a phone-width preview in the Designer's Test mode, and have the validator warn about layouts that will be cramped (e.g. 3+ horizontal columns).
4. **"No integrations" vs. sign-in.** OAuth sign-in (Google/Discord) is the cheapest secure GM login for a solo dev.
   **→** Count sign-in as infrastructure, not an integration.

## 6. Suggested roadmap (no dates)

| Phase | Goal | Contents | Size |
| --- | --- | --- | --- |
| **0** | Finish creation | Current backlog (#157–#166) | in progress |
| **1** | Designed sheet, phone-first | Sheet layouts in the World; play blocks (trackers, clocks, stat rows, moves); phone preview; print styles | L |
| **2** | Prove the engine | Roll definitions + local dice roller; sheet types incl. a group sheet; references between sheets; a FitD-style test world, then a PbtA one | L |
| **3** | Server foundation | Node/Postgres/Caddy on a VPS; GM accounts; campaigns; invite links and player tokens; campaign-owned world copies | L |
| **4** | Live play | WebSocket patch protocol; GM view/edit; shared party page; dice log; GM-only filtering | L |
| **5** | Community | Library publish/browse/copy; reports and takedowns; license field | M |
| **6** | Polish | PWA offline reading + queued edits; passkeys; player account claiming | M |

**→ The most important move is Phase 2 before Phase 3.** Designing the server around a World format that has only ever described Grimwild would mean redoing it. A second and third system will reshape the format, and that's cheap now and expensive once campaigns hold real data.

## 7. Risks

| Risk | Mitigation |
| --- | --- |
| Scope is very large for one person | Strict phases; each phase ships something usable; local play never depends on the server |
| Security of a public server | Server-side validation of every patch; role checks; rate limits; no user file uploads at first; dependency updates |
| Data loss | Nightly backups with a tested restore; export a campaign as JSON |
| Library abuse or copyright claims | Moderation tools before launch; takedown process; license field |
| Hosting costs grow | One VPS goes a long way for text-only JSON data; watch WebSocket connection counts; add donations later if needed |
