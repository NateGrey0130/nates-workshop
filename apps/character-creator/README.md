# Character Creator — Palladium Fantasy & Rifts

A persistent, multi-campaign character creator and journal. Build a character
through a guided wizard, keep a running session log, level up semi-automatically,
print the character sheet as it is laid out on screen, and import classes, skills,
spells, psionic powers and gear straight out of a sourcebook PDF.

Part of Nate's Workshop. Cloudflare Pages + D1, behind the site-wide Cloudflare
Access gate. No build step, no framework, no dependencies.

---

## Contents

The reference a reader needs first is here. Everything else is one file per subject,
under [`docs/`](docs/).

| file | what it answers |
|---|---|
| [`docs/house-rules.md`](docs/house-rules.md) | Where a number the books do not settle comes from, and the class key that overrides it. |
| [`docs/leveling.md`](docs/leveling.md) | What a class gains as it levels: fighting-style schedules, skill picks, staged classes, chosen powers, and the psychic tiers that gate them. |
| [`docs/starting-above-level-1.md`](docs/starting-above-level-1.md) | Building a character that begins at level 5 by replaying the level-up engine. |
| [`docs/spell-and-psionic-imports.md`](docs/spell-and-psionic-imports.md) | The catalog gaps per-level spell and psionic grants uncovered, and what closing them cost. |
| [`docs/race-and-occupation.md`](docs/race-and-occupation.md) | The R.C.C.-first wizard, how a race and an occupation compose, and the MOS packages that sit on top of an O.C.C. |
| [`docs/language-and-enchantments.md`](docs/language-and-enchantments.md) | Two rule families the catalog models as data rather than as code. |
| [`docs/wizard-and-sheet.md`](docs/wizard-and-sheet.md) | How the eleven-step wizard and the character sheet behave: tabs, pickers, drafts, blocked steps, and what the server refuses to take on trust. |
| [`docs/campaign-and-play.md`](docs/campaign-and-play.md) | Everything that happens at the table rather than during creation. |
| [`docs/catalog.md`](docs/catalog.md) | How catalog rows are shaped, filtered, matched and merged. |
| [`docs/importing-from-pdfs.md`](docs/importing-from-pdfs.md) | How a book becomes catalog rows now: cache, survey, extract or transcribe, check, data script. The in-app importer it used to describe was retired unused. |
| [`docs/operations.md`](docs/operations.md) | Bindings, the one-database decision, migrations, data scripts, and how to check that the live database still matches the repo. |
| [`docs/known-limitations.md`](docs/known-limitations.md) | The honest list, roughly by value. |
| [`docs/rules-audit.md`](docs/rules-audit.md) | Where each implemented rule comes from, by printed page. |
| [`docs/surveys/`](docs/surveys/) | One file per cached sourcebook: its offset, inventory, authority pages, catalog diff and per-PR ledger. Facts about each book; no prose from it. |
| [`docs/plans/`](docs/plans/README.md) | Design decisions and rejected alternatives, per planned PR. |

In this file:

- [Where everything lives](#where-everything-lives)
- [Data model](#data-model)
- [Class definition format](#class-definition-format)
- [API surface](#api-surface)
- [Permissions](#permissions)
- [One place composes a class](#one-place-composes-a-class)
- [Hit points and S.D.C. come from the core rules](#hit-points-and-sdc-come-from-the-core-rules)
- [The scripts at the repo root](#the-scripts-at-the-repo-root)
- [A row can say where it came from](#a-row-can-say-where-it-came-from)
- [Local development](#local-development)

---

## Where everything lives

Everything the app reads at runtime is in D1. There are no static content files
— adding a class, a skill, a spell, or an item needs no commit and no redeploy.

**The tree below is a SELECTION, not a listing.** It names the files worth
knowing about and leaves the rest out — `js/` alone holds more than it shows.
Read a missing file as unremarkable, never as absent, and `ls` the directory
when you need the set. This is said here because the tree is drawn with box
characters, and a `└──` looks like the end of a directory rather than the end
of what was worth writing down: two of the ten `test/checks/` modules were
listed that way, which read as eight modules that did not exist.

```
FIVE APPS, ONE ENGINE. The wizard grew into five jobs and, on 2026-09-19, five
URLs with a tile each on the workshop hub. The PAGES moved; the shared modules
did NOT, because the Pages Functions import them from here by path - so
apps/character-creator/js is still where the engine lives and the other four
apps reach it by absolute URL. The old page paths stay as redirect stubs that
forward the query string, because a sheet URL is something you send to a player.

apps/character-creator/
├── index.html / app.js       Creation wizard (11 steps). app.js is an ES module.
│                             The Creator: the draft, and starting a character.
├── sheet.html                → /apps/character-sheet/ (redirect stub)
├── dashboard.html            → /apps/gm-tools/ (redirect stub)
├── campaign.html             → /apps/campaign/ (redirect stub)
├── catalog.html              → /apps/codex/catalog.html (redirect stub)
├── codex.html                → /apps/codex/ (redirect stub)
├── styles.css                Every page of all five apps, on /shared/styles.css
│
apps/character-sheet/         PLAY
├── index.html / sheet.js     Your characters when asked for none; otherwise the
│                             sheet, laid out after the printed Rifts sheet
apps/codex/                   CODEX
├── index.html / codex.js     Every spell, power, item, vessel, skill, class,
│                             Talent and super ability, with its text and stat
│                             block, for anyone. Read-only by construction —
│                             GETs only, no write path. One section per
│                             request. See plans 20 and 22 in docs/plans/
├── catalog.html / catalog.js Admin-only catalog editor, generated from the
│                             field config. catalog.js is an ES module.
apps/campaign/                CAMPAIGN
├── index.html / campaign.js  The tabs, the party stash and its gear catalog,
│                             and the G.M.'s statted NPCs, name generator and
│                             city maps. The log with search and Ask, the
│                             people, the handouts and the currency ledger are
│                             /shared/js/campaign/, shared with every game
apps/gm-tools/                GM TOOLS
├── index.html / dashboard.js Roster (with the G.M.'s pool, damage, undo and
│                             party-XP controls), GM notes and rest rates. The
│                             campaign journal and the Setting — the GM's own
│                             pages and the pictures hanging off them
│                             (migration 078) — are /shared/js/campaign/
├── present.html / present.js Present mode: the screen turned round at the
│                             table. Black, no shared header, one picture
│                             fitted to it, arrow keys through that page.
│                             SHOWING IS NOT REVEALING — it reads the GM's own
│                             pictures and writes nothing to the campaign until
│                             the reveal button on it is pressed. While a table
│                             is open, Show to table puts the picture on The
│                             Table's screens for the moment (apps/table/). The
│                             room view is
│                             /shared/js/campaign/present.js; this file adds
│                             the City Creator's maps and the way back
│
apps/character-creator/js/    THE ENGINE, shared by all five and by the API
├── js/parser.js              RCC/OCC markdown parser (ES module — also used by the API)
├── js/dice.js                Dice evaluator (ES module — also used by the API)
├── js/leveling.js            XP curve and the level-up diff (ES module — the API
│                             re-exports it; the wizard builds characters that
│                             start above level 1 from the same engine)
├── js/second-form.js         A second body as numbers - the class's second_form,
│                             the character's rolls and the Morphus rows folded
│                             (ES module - the sheet endpoint, PATCH and create
│                             validator all read it)
├── js/morphus.js             The Morphus generator: the "Creating the Nightbane"
│                             tables as a procedure, with its reroll rules as a
│                             map (ES module - the wizard and the tests; pure)
├── js/bio-e.js               Spending a Splicer's Bio-E: what a construct may
│                             buy, what it costs, the per-level ledger (ES
│                             module - pure; nothing calls it yet but the tests)
├── js/catalog-fields.js      What every catalog row looks like (ES module — the
│                             editor and the write endpoints both build
│                             themselves from it). SIX catalogs: skills,
│                             spells, psionics, enchantments, gear, vessels. A
│                             catalog gets duplicate review only if it also has
│                             a MERGE_REFS entry — enchantments and vessels do
│                             not, deliberately
├── js/derive.js              Attribute tables → combat bonuses, saves, percentages
│                             (classic script; both the wizard and the sheet use it)
├── js/rules.js               Closed lists the book fixes — the seven alignments,
│                             the currency names, the nine background tables,
│                             the rolled Educational Levels
│                             (classic script, same reason as derive.js)
├── js/psionics.js            Step 3: the Random Psionics Table, the tier rules,
│                             and folding a rolled tier into a class (ES module —
│                             the Workers runtime needs it too)
├── js/compose.js             The ONE place a character's classes become the
│                             thing it is played as (ES module)
├── js/api.js                 api(), the shared fetch helper bound to this
│                             app's base path, and errorDetails() (classic
│                             script; /shared/js/fetch-json.js loads before it)
│   (also loaded by every page: /shared/js/ui.js, for escHtml — see below)
├── js/picker.js              Catalog picker filtering — matching, the filter
│                             input, and caret restore (classic script, same
│                             reason as derive.js)
├── js/traditions.js          Splits spells into general ones and per-tradition
│                             folds, for the codex and the wizard (classic script)
├── js/class-template.js      Annotated OCC/RCC skeletons for writing a class by
│                             hand. Printed by scripts/new-class.mjs; a classic
│                             script because the page that used to load it was
│                             one
├── js/language-skills.js  The "once per language" rule for BOTH families (ES
│                             module — the server validator imports it, and the
│                             sheet reads its globalThis mirror via a module tag)
├── js/hand-to-hand.js        One Hand to Hand style per character, bought at the
│                             class's price: a style picked replaces the one
│                             held, after asking, and costs what
│                             `skills.hand_to_hand` says (ES module — both pick
│                             endpoints and the validator import it, and the
│                             sheet reads its globalThis mirror the same way)
├── js/abilities.js           Chosen and granted special abilities, and folding
│                             the held ones into a class (ES module; re-exported
│                             by js/parser.js, which is where to import it from)
├── js/class-tags.js          The class-tag vocabulary, derived and suggested
│                             tags (ES module; re-exported by js/parser.js)
├── js/combine.js             An R.C.C. and an O.C.C. folded into one class
│                             (combineClasses), its merge, level and bonus
│                             helpers (ES module; re-exported by js/parser.js)
├── js/categories.js          The related-skill category rules: what a category
│                             entry admits, the bonus it pays, and the floors
│                             (ES module; re-exported by js/parser.js)
├── db/*.sql                  One-shot SQL. NOT migrations — these change rows,
│                             not schema. See Data scripts below
├── docs/rules-audit.md       Where each implemented rule comes from, by page
├── docs/surveys/<slug>.md    One per cached book — the survey the book-survey
│                             skill writes and a fresh session boots from.
│                             Tracked on purpose; the OCR caches are not
├── docs/plans/               The planned PRs and shipped proposals, with
│                             their rejected alternatives
└── test/
    ├── smoke.mjs             The runner, and the rules half of the checks
    ├── harness.mjs           check(), section(), the counters and the summary
    ├── checks/               The rest of the suite, one module per subject.
    │                         `ls apps/character-creator/test/checks/` is the
    │                         list and it is the only one — nothing here
    │                         enumerates them and no count is written down,
    │                         because both rot the next time a module lands.
    │                         Each declares the sections it runs and smoke.mjs
    │                         checks that declaration both ways
    │                         The regression-*.mjs ones are regression.mjs's
    │                         steps 3 to 7, and declare no sections
    ├── regression.mjs        End-to-end: builds a throwaway D1, boots the
    │                         worker, drives the real endpoints over HTTP
    ├── dev-server.mjs        Free port, owner of a taken one, and proof the
    │                         server answering is the one this run started
    └── fixtures/*.md         Three real class files, parser test input only

functions/api/
├── _lib/access.js            Cloudflare Access identity + admin check (site-wide)
├── _lib/claude-client.js     The only place that calls the Anthropic API
├── claude.js                 HTTP proxy over claude-client, for browser callers
└── character-creator/
    ├── _lib/auth.js          Owner/GM/admin authorization, readJson
    ├── _lib/character-json.js  Decoding the character JSON columns, with the
    │                         right empty value per column
    ├── _lib/catalog.js       Cross-reference a class draft; create catalog stubs
    ├── _lib/catalog-redirects.js  Retired catalog keys keep resolving to their
    │                         replacement, so an old class file still loads
    ├── _lib/class-loader.js  Resolve a class_id to parsed frontmatter
    ├── _lib/class-store.js   Read stored classes; per-isolate parse cache. The
    │                         write half went with the in-app importer
    ├── _lib/paging.js        limit/offset + total, for the lists that grow
    ├── _lib/skill-picks.js   Spending granted skill picks, shared by the
    │                         level-up flow and the sheet
    ├── _lib/validate-character.js  The class rules, checked server-side
    ├── _lib/catalog-merge.js  Near-duplicate detection and merging
    ├── _lib/leveling.js      XP curve + level-up diff
    └── (endpoints — see API surface below)

db/
├── schema.sql                All tables, every statement IF NOT EXISTS.
│                             Also seeds schema_migrations, guarded per feature.
├── seed-catalogs.sql         One-time move of the original static content into D1
└── migrations/               One-shot ALTERs, each recording itself in
                              schema_migrations; see Production configuration
```

Twenty-eight modules are imported by both the browser and the Workers runtime, or
written to be: `js/parser.js`, `js/class-keys.js` (through the parser: the
class keys and how a race and an occupation merge each), `js/abilities.js`,
`js/class-tags.js`, `js/combine.js` and `js/categories.js` (through the parser
too, which re-exports all four: the ability grants, the class tags, the
combine rules and the related-skill category rules),
`js/dice.js`, `js/skill-base.js`,
`js/psionic-costs.js`, `js/catalog-fields.js`, `js/compose.js`, `js/psionics.js`
(through compose), `js/language-skills.js`, `js/hand-to-hand.js`,
`js/leveling.js`, `js/bio-e.js` (through leveling: a level-up banks each
construct's new Bio-E by its rules), `js/bio-e-builder.js` (the wizard's Bio-E
step: the wizard offers and spends by it, and the create endpoint takes from it
a construct's name and whether it takes a metabolism), `js/martial-forms.js`
(which martial art forms and Martial Art Powers a character may take: the wizard
offers by it, and the create and level-up endpoints refuse by it),
`js/named-programs.js` (the named skill programs a class picks by kind: the
wizard offers by it and the create endpoint refuses by it),
`js/cyber-account.js` (the cybernetics expense account, shared
the same way), `js/ppe-purchases.js` (what a class sells for P.P.E. at creation:
the parser validates by it and the create endpoint prices and applies by it),
`js/starting-invocations.js` (starting invocations a class rolls per spell level:
the wizard rolls and the create endpoint judges by it),
`js/second-form.js`, `js/derive.js`, `js/book-title.js` and
`js/book-registry.js` (the Codex route resolves each row's `source_book` to a
book with them; the second is generated from `scripts/books.json` by
`scripts/book-registry-module.mjs`, because Pages bundles nothing from
`scripts/`), and `js/npc-generate.js`
and `js/creature-roll.js` (both server-only today). `skill-base.js`
resolves a skill's starting percentage, including one game's own where it
differs from the catalog's (`BOOK-INGEST-AUDIT` F83), and since F102 a W.P.'s
bonus schedule the same way; `psionic-costs.js` does it for a psionic power's
I.S.P. price. `second-form.js` folds a
character's second body into numbers (`BOOK-INGEST-AUDIT` F74), and imports the
classic script `js/derive.js` for its side effect, so the Workers runtime runs
that file too and reads it off `globalThis.derive`.
That is why `app.js` and
`catalog.js` are loaded as `<script type="module">` while the other pages are
classic scripts — and why inline handlers in the wizard need explicit `window`
exposure (see the `Object.assign(window, …)` block at the bottom of `app.js`).
`catalog.js` avoids the problem entirely by binding with `addEventListener`.

`js/derive.js`, `js/picker.js`, `js/traditions.js` and `js/api.js` are deliberately *classic*
scripts rather than modules, so the plain-script pages can use them without
converting the whole file. `js/api.js` is loaded by every page that calls
this app's API, after `/shared/js/fetch-json.js`. It defines `api()`, which is
that helper with the base path in front, and `errorDetails()`. There used to be
five copies of `api()` in three variants, which is a nuisance while they agree and a bug when they do not — the
wizard and the sheet learned to carry a failed response's `violations` through
to the reader while the catalog editor and importer kept throwing that half
away, so the same 422 explained itself on one page and said
*"Request failed (422)"* on another.

`jsonReq` is deliberately **not** shared: the sheet's takes `(method, body)`, and
the retired importer's took `(body)` and always posted. Only the sheet's is left.

**Every page also loads `/shared/js/ui.js` first**, and this app uses exactly one
thing from it: `escHtml`, which is the escaper behind almost every template
literal here. It is a workshop-wide file rather than this app's, so changing it
touches MediaVault and FilamentForge too — they use its `openModal` /
`closeModal` / `copyWithFeedback`, which this app does not.

---

## Data model

Fifty-one tables in one shared D1 database (`nates-workshop-media`, bound as `DB`),
and one R2 bucket (`MEDIA`, same name) for the only binary this app stores.
**Shared by this app and the five split from it, and by no other app since
2026-09-25**, when each group of apps got a database of its own
(`groups.json`): Marvel Heroes' `msh_` tables are in `DB_MARVEL`
(`db/schema-marvel.sql`), and FilamentForge's `ff_` and MediaVault's
`media_` tables in `DB_TOOLS` (`db/schema-tools.sql`). Those prefixes
predate the split, from when they shared this database with tables that have
none. `claude_usage`
is the site's Claude-spend log (written fail-open by the `/api/claude` proxy
and the campaign Ask — see SETUP.md for the query), and `schema_migrations` is
database bookkeeping shared by all; the rest are this app.

**Character data**

| Table | Notes |
|---|---|
| `campaigns` | Top-level container. `gm_email` owns it. `gm_notes` is GM-only and stripped from non-GM API responses. `rest_rates` (JSON, per-hour recovery by pool, or NULL) is the table's own rest rates, set by the GM and preferred by the sheet over one device's (migration 054, UI-AUDIT F52) — no default numbers ship. `open` (default 1) is the join gate: 0 means only the GM and existing members may create a character in it — see [Membership is not a table](docs/campaign-and-play.md#membership-is-not-a-table). `deleted_at` (migration 092) NULL means live — deleting a campaign sets it rather than removing the row, so its characters, pages, stash, dossiers and pictures stay attached and every read skips the campaign and the characters in it; restoring is setting it back to NULL by SQL. |
| `characters` | See below — several JSON columns. `class_variant` names which `variants` entry the character is; NULL means the class as written. `occ_class_id` is the O.C.C. taken alongside an R.C.C.; NULL means none. `totem` is the `totems.slug` a class's `totem:` key had the player pick; NULL means none, and a class that picks none never stores one. `ppe_base_spent` (migration 065) is P.P.E. burned out of the base for good - a bought Talent, or a spell that takes it from the caster - and the EFFECTIVE P.P.E. maximum is `ppe_max - ppe_base_spent`: `ppe_max` stays what was rolled so the validator and the level-up and re-roll paths that rewrite it can neither refuse nor erase the spend. `BOOK-INGEST-AUDIT.md` F101. `kind` (migration 070) is `'pc'` or `'npc'` - an NPC is a character row the campaign's G.M. statted and owns. `deleted_at` (migration 091) NULL means live — deleting a character sets it rather than removing the row, so everything that hangs off the character stays and every read skips it; restoring is setting it back to NULL by SQL. |
| `enchantments` | What an alchemist can put into a weapon or a suit of armour, one row per property the book names. `cost` is the low end and `cost_note` the formula — *"2,000 gold per 20 S.D.C., 200 max on heavy armour"* is an arithmetic rule, not a number. `bonuses` is the **same JSON block** `skills.bonuses` uses, validated through the same `validateBonuses`, so `derive.js` needs no new cases. `limits` is what a picker has to act on: the Thunder Hammer is blunt weapons only. |
| `character_items` | Inventory join. `gear_slug` NULL means a freeform item (`custom_name` required). The slug is the **portable** key and, since migration 046, the only one: a gear id is insertion order and means nothing in another database, where a slug means the same thing everywhere. The wizard still POSTs a numeric id and the slug is derived from it inside the insert. `removed_at` NULL means currently held — removals are soft, so history survives. `enchantments` is a JSON array of `enchantments.slug`, on the **instance** rather than the catalog row. `ammo_current` is the rounds a carried weapon has left, NULL meaning full - the magazine size is the gear row's payload (migration 083). |
| `character_vehicles` | The vessel a character owns, and the damage it carries. Migration 052. **Not a column on `character_items`**: that table's `CHECK` and its `gear(slug)` foreign key are load-bearing, the sheet's inventory table renders every row that endpoint returns (so a robot would arrive as a line item with a quantity box), and a quantity box and an equipped tick are the wrong questions about a robot, where `mdc_current` is the right one. `vehicle_slug` NULL means a freeform vessel (`custom_name` required), the same shape inventory uses. **`mdc_current` is JSON keyed by LOCATION NAME** — the maxima are catalog data in `vehicle_locations` and the damage is per-instance, since two Glitter Boys take different hits to the same arm. A location absent from the object is undamaged, so a fresh vessel is `{}`; that also means correcting a location's M.D.C. in the catalog does not rewrite every character who owns one. `removed_at` NULL means still owned — removal is soft, as inventory's is. `nickname` is what the player calls it; the catalog name is the model. |
| `journal_entries` | `character_id` NULL means a campaign-level entry. |
| `level_history` | One row per confirmed level-up; `changes` is a JSON diff of what was actually applied. |
| `pending_skill_picks` | Skill picks a level-up granted and nobody has spent yet. One row per **grant**, not per pick, so "2 picks from level 3" stays itemised. `categories` is copied from the class at level-up time — the class can change later, what you were granted cannot. |
| `pending_power_picks` | The same for spells and psionic powers, Talents, and (since migration 090) a class ability picked at a set level, whose option list rides in `from_names` and which is spent into the character's abilities rather than its powers, and (since migration 100) a Ninjas & Superspies Martial Art Power a form grants at a set level, spent into its powers. `spell_levels` is the cap the granting level carried, copied for the same reason — a Ley Line Walker's level-4 pair stays capped at spell level 4 however the class is later re-imported. `spell_traditions` is the tradition allowance copied the same way (migration 055); NULL on an older row is unrestricted. |
| `character_grants` | What a table handed a character outside its class schedule — skills, and seven more kinds the `CHECK` names but nothing implements yet. The granted SKILL itself lives in `characters.skills` as a `type: 'gm'` entry, because level-up advances that array and a composed row would never improve; this table is its provenance. `reason` is required: the player enters their own grants, so the record is what carries the weight rather than a permission wall. Removal is a hard `DELETE`, logged to `play_events`. |
| `campaign_items` | The party stash: `character_items`' shape - `gear_slug` and no id - owned by a campaign. `removed_at` NULL means still held; `claimed_by_character_id` says it left for a sheet rather than being spent or lost. |
| `campaign_currency` | Party money as an append-only **ledger**. The balance is `SUM(delta)`, so no stored total can disagree with its own history. `currency` is free text — the two systems use different coin. |
| `journal_fts` | FTS5 index over `journal_entries`. External-content: it holds no copy of the text, and three triggers keep it current. |
| `npcs` | One dossier per person per campaign — `UNIQUE (campaign_id, name COLLATE NOCASE)` is what makes `@Kevik` resolve to a person rather than three rows. `portrait_key` is an R2 object key. `character_id` (migration 071) is the statted `kind = 'npc'` sheet behind the dossier, when there is one; `ON DELETE SET NULL`. |
| `campaign_entries` | The GM's own pages (migration 078): `kind` is place / faction / lore / handout / prep, plus a title and a body. **GM-only for as long as it exists** - `entries` refuses a non-GM outright rather than returning a trimmed row, because nothing here is ever revealed. The pictures hang off it, or off nothing at all. |
| `campaign_images` | The pictures (migration 078), each an R2 object like `npcs.portrait_key`. `revealed_at` NULL is the GM's alone and a timestamp is shown-to-the-party; `caption` is **the only text a player ever reads from this feature**. `entry_id` is nullable for a handout with no page behind it. The bytes are served by `campaigns/[id]/images/[imageId]`, which refuses an unrevealed image to a player with a 404 - not a 403, which would tell them it exists. |
| `table_sessions` | The Table (migration 088): one row per live table a G.M. opened for a campaign. `closed_at` NULL means the table is open under `code` - at most one per campaign, a partial unique index. The live room is a Durable Object (`workers/table-room/`) that never reads D1; on close its whole feed lands in `feed` as JSON, **GM-only rolls included**, each carrying its `visibility`, and `table/sessions` filters it per reader by the room's own rule (`workers/table-room/src/visibility.js`). `closed_reason` is `gm`, `idle` (closed itself after twelve hours with nobody connected; the campaign page saves it on the G.M.'s next visit) or `lost`. Sheet rolls are in `play_events` too, written by the sheet - this is the table's record, not a second session log. |
| `npc_library` | A G.M.'s own statted NPCs, belonging to no campaign (migration 079). `owner_email` owns it and nobody else reads it - a 404, not a 403, to anyone else. `sheet` is a JSON snapshot of the character row and its open picks, grants, items and vehicles; `source` is how it arrived (`notable`, `creature`, `generated`, `campaign`); `notes` is the G.M.'s note on the entry. `npc-library/[id]/pull` writes an independent `kind = 'npc'` copy into a campaign the caller runs, refusing a different game with a 409 until the request says `force`. |
| `cities` | The City Creator's saved cities (migration 080), each in a campaign. `data` is the whole city as generated - overview, districts, places, shops, NPCs, quirks, rumours, map, AI name pool and theme - with a `reveal` flag per pin and a `public` text per entry. No owner column: its G.M. is always its campaign's G.M. `show_map` lets the players see the map. To anyone but the G.M. a whole city is a 404; the list shows them only shown cities, as summaries. |
| `city_themes` | A G.M.'s saved City Creator themes (migration 084), for reuse. `pack` is the whole theme - its title, tables, overview lines, shop kinds, role classes, street plan, a named race's own lines and its name pool - checked by the engine's `validateSavedTheme` on every write. **Owner only**, a 404 to anyone else. One game per theme (`system`); `adapted_from` points at the theme it was adapted from for another game. A city made from one keeps its own copy. |
| `npc_mentions` | Which entries mention whom. `source` is `'mention'` (a person typed `@`) or `'ai'` (the sweep inferred it) — a decision made by software should be visible as one. |
| `npc_sweeps` | Which entries the sweep has already read. Written only after a successful call, so a failed one is retried rather than skipped. |
| `npc_proposals_dismissed` | Names a human has said are not people. Without it the sweep proposes `the guard` again every time and the button becomes noise. |

`characters` stores thirteen JSON columns rather than a very wide table — the list
lives in `_lib/character-json.js` as `CHARACTER_JSON_COLUMNS`:

| Column | Shape |
|---|---|
| `attributes` | `{ "IQ": 12, "ME": 14, … }` |
| `attribute_bonuses` | `{ "PS": 3 }` — what a class's **dice** attribute bonuses rolled, kept because a roll cannot be re-run per render |
| `rolled_bonuses` | `{ "combat": { "initiative": 3 } }` — the same, for a class's **dice** combat and save bonuses |
| `skills` | `[{ name, category, pct, per_level, type: "occ"\|"related"\|"secondary" }]` — plus `iq_bonus`, and `gained_at_level` / `override` on level-up picks |
| `powers` | `[{ type: "spell"\|"psionic", name, level?, category?, cost, cost_note? }]` — `cost_note` carries a variable-cost schedule; `cost` is the minimum the use button deducts |
| `abilities` | `["Super-Tough", "Shape Shifter", "Shape Shifter"]` — powers chosen from a class's list. A list, not a set: **duplicates are meaningful**. A G.M.-assigned power is an object entry, `{ name, gm: true }` |
| `bio` | race, alignment, age, height, sentiments, native languages … |
| `combat` | attacks, initiative, strike, parry, dodge, punches — **overrides only** |
| `saves` | save vs magic, psionics, poison, insanity … — **overrides only** |
| `armor` | `[{ name, ar, mdc_current, mdc_max, weight, cost, prowl }]` |
| `second_form` | `{}`, or a second body's state (migration 069): `{ active: "first"\|"second", form_rolls, hp_rolls: [7, 9], results: [{ key, sub_choice, rolls }], sdc_current, hp_current }`. **Rolls, never totals** — see [A second body](docs/race-and-occupation.md#a-second-body) |
| `martial_arts` | `[]`, or the martial art forms studied (migration 099, Ninjas & Superspies p47): `[{ name, role: "primary"\|"secondary", form_level: null\|int }]`. `name` is a `martial_art_forms.name`; `form_level` NULL advances with the character's level |
| `bio_e` | `[]`, or a Splicer's constructs (migration 102): `[{ construct, metabolism, ledger: [{ level, rolled, spent, banked }], items: [{ slug, count, level }] }]`. `construct` is a `bio_e_items.constructs` value (host-armor, wing-pack, gorehound, …); `items[].slug` is a `bio_e_items.slug`. Rolled by the wizard from the class's `bio_e_pools` (`js/leveling.js` `rollBioE`: each construct's `dice` at the level it joined, plus its metabolism's bonus when one is chosen, and `per_level` after), stored on create as sent and returned on load. The sheet's Constructs box shows each construct's items and its statistics after them (`js/bio-e.js` `deriveConstruct`: Host Armor's printed base, Splicers pp.70-72, plus each item's `effects`) |

`combat` and `saves` hold **only what a human typed**. A missing or blank key
falls back to the value derived from the attributes, so nothing goes stale when
an attribute changes. Paired `*_max` / `*_current` columns cover hp, sdc, mdc,
ppe, isp and chi — for the FIRST form; a second form's pools live in `second_form`.
Chi (migration 099) is Ninjas & Superspies' third pool, which converts to
neither P.P.E. nor I.S.P.; `chi_polarity` is `positive`, `negative` or NULL.

**Content catalogs** — all editable at runtime

| Table | Notes |
|---|---|
| `imported_classes` | Class definitions as markdown. `status` is `draft` or `published`; only published classes appear in the app. `deleted_at` NULL means live — retiring a published class hides it from the pickers without destroying it, and drafts are still deleted outright. |
| `gear` | Gear catalog. `slug` is what `equipment_starting[].item_id` references, and since migration 046 the only key inventory holds — `NOT NULL` since 047, because `UNIQUE` alone permits any number of NULLs. Carries a stat block — damage, is_mega_damage, range, payload, rate_of_fire, ar, **sdc**, mdc — null wherever it does not apply, so one table covers weapons, armour and general kit. `sdc` is what the object TAKES before it breaks; `damage` is what it deals, and "1D6 S.D.C." on a knife is the second. `source_book` may say [not book-verified](#a-row-can-say-where-it-came-from). Named `gear`, not `items`, to stay clear of MediaVault's `media_items`. `vehicle_slug` (migration 053) means **this row is really a vessel**, recorded in `vehicles` under that slug — the row stays here because class markdown cites gear by slug and `catalog_redirects` cannot forward a key out of its own catalog. NULL on almost every row, and no foreign key, so a pointer to a vessel a later book session has not imported yet is inert rather than broken. `BOOK-INGEST-AUDIT.md` F41. `metal` (migration 096) is 1 for a metal item, the gear Splicers' Nanobot Plague attacks, which that book forbids to every O.C.C. but the Technojacker; 0, the default, means not metal or never asked, and only Splicers gear is set. |
| `vehicles` | Power armour, robots, drones, borg models, combat vehicles and ships - everything `gear` has never been able to hold. `mdc_main_body` is the **main body only**; every other part is a `vehicle_locations` row, so a reader wanting a total must sum them rather than trust the column. **The column's NAME is not its unit** — `is_mega_damage` is (migration 062). 0 means the number in `mdc_main_body` *and* in that vehicle's `vehicle_locations` rows is **S.D.C.**, which is what Heroes Unlimited prints; one M.D.C. point absorbs a hundred S.D.C., so writing a Patton's 1000 S.D.C. into a field read as M.D.C. would say it survives what a Glitter Boy survives. It defaults to 1 because every row in the table when the flag landed was a Rifts vessel. `ar` arrives with it: an Armour Rating is a to-hit threshold the rules read, the same number `gear.ar` holds for body armour, and it stays NULL for M.D.C. vessels, which do not have one. `vehicle_class` is free text on purpose: books invent categories, and a `CHECK` would reject a book rather than record it. **It is normalised by convention rather than by constraint** — `power-armor`, `robot`, `drone`, `borg`, `vehicle`, `ship` or `other` — because the column is what a vessel list shows in its meta column, and a list reading `robot` on one row and `Multi-purpose sea vessel.` on the next reads as a defect. Ingestion writes what the book gives; `zzzzzz-vehicle-class-vocabulary.sql` mapped the 50 rows that had arrived that way and **prepended each book phrase to its own `description`**, all 50 having been checked absent from it first. Keep both halves when a new book lands: one of the seven here, the book's own words there. Migration 048, from `BOOK-INGEST-AUDIT.md` F3. |
| `vehicle_locations` | M.D.C. **by location** - one row per named part, which is the whole reason the table exists. `mdc` is NULL where a book prints a formula instead, and `mdc_note` carries it. `ordinal` preserves the printed order so a renderer can set the block the way the book does. |
| `vehicle_weapons` | The numbered weapon systems a vessel carries - five to eight of them, each with its own damage, rate of fire, range and payload, where `gear` has one of each column. `ordinal` is the book's own numbering. |
| `totems` | The totem animals Spirit West prints on printed 96-105, one row each, shared by every class whose frontmatter says `totem:`. `skills` is JSON shaped like an `occ_skills` list, and `bonuses` a class bonuses block with dice and pools allowed, because a totem's apply at creation the way a class's do. `bonus_note` holds what that block cannot. `powers` is the Totem Warrior's giant-form text, shown only where the class key says `powers: true`. Slug-keyed: `characters.totem` holds the slug, with no foreign key. Migration 056, `BOOK-INGEST-AUDIT.md` F56. |
| `skills` | `base` 0 means non-percentile (W.P.s, hand to hand). `base_formula` overrides it with an attribute-derived percentage such as `PP*5`, for a book that states one that way; `base` stays the fallback. `systems` is a JSON array; NULL means both. `note` carries oddities like `40%/30% climb/rappel`. `bonuses` applies always; `level_bonuses` is a per-level schedule — see [A fighting style is a level schedule](docs/leveling.md#a-fighting-style-is-a-level-schedule). |
| `skill_system_bases` | A skill's percentage where one GAME prints a different one (`BOOK-INGEST-AUDIT` F83, migration 061). Keyed `(skill_name, system)`; `base` and `per_level` are each nullable, so a book that changes only the per-level gain states only that and the reader coalesces. Keyed on the NAME because `skills.id` is AUTOINCREMENT and differs per environment, with `ON UPDATE CASCADE` so a rename carries the override. Heroes Unlimited prints its own figure for every skill and disagrees with the catalog on nearly every shared name. Since migration 075 (`BOOK-INGEST-AUDIT` F102) a row may instead carry `level_bonuses`, a W.P.'s whole schedule in that game, which REPLACES the skill's own rather than merging into it - a W.P. is `base 0 / per_level 0`, so this is the only column its override can use. **The row count belongs in `docs/operations.md`'s clean-run table, which `test/regression.mjs` pins.** Prose copies of it are not kept here any more: every copy that existed on 2026-09-14 said 48 while the table held 59. |
| `psionic_system_costs` | A psionic power's I.S.P. price where one GAME prints a different one (`BOOK-INGEST-AUDIT` F102, migration 076) - the sibling of `skill_system_bases`. Keyed `(power_name, system)` on the NAME, `ON UPDATE CASCADE`. `isp` and `isp_note` mean what they mean on `psionic_powers`, and NULL in either is the catalog's own, so a book printing two prices for one power stores the lower as `isp` and the other in the note. Applied to the ROW (`js/psionic-costs.js`), so every path that turns a power into a character's stored cost reads this game's price without knowing the table exists. A row also OFFERS the power to its game, whatever single game the power itself is tagged for (`priced_in`, `BOOK-INGEST-AUDIT` F203), so a row at the held price is not redundant there. |
| `spells` | `system` NULL means unrestricted. name, level, ppe, plus a stat block (range, duration, damage, saving throw, area of effect, casting time, description). The stat block is TEXT — books write "100 feet per level" as often as a number. `tradition` (migration 055) names the family - warlock, ocean, dolphin, spellsong, cloud, shaman - and NULL is a general invocation; a level-gated pick reaches a tradition only if the class's `magic.spell_traditions_allowed` names it. `ppe_permanent` (migration 067) is P.P.E. the spell burns out of the CASTER'S base, as a dice expression; the sheet rolls it into `characters.ppe_base_spent` when the player says the spell's condition was met, and the condition itself stays in the description. `BOOK-INGEST-AUDIT.md` F101. |
| `psionic_powers` | name, category (Healing/Physical/Sensitive/Super), isp, plus range, duration, saving throw and description — the same field names spells use. `min_tier` is the psychic tier a book states is required; NULL means no restriction beyond the category. `variant_note` carries what an older book states instead — the later book is authoritative (RUE over the Book of Magic, either over Palladium Fantasy) and the losing number is kept rather than discarded. |
| `super_abilities` | name, tier (minor/major), plus range, duration, damage, saving throw and description - the same field names spells and psionic powers use. **Neither a cost nor a level**, which is what separates these from both: a Heroes Unlimited super ability is a permanent trait, and the stat block describes it in use rather than pricing it. `variant_note` carries what an earlier book states instead, as in `psionic_powers`. Added by migration 057 for decision D3 of the Heroes Unlimited batch, and declared in `js/catalog-fields.js`, so the editor and the write endpoints both read it from there. |
| `talents` | name, tier (common/elite), plus range, duration, saving throw and description - the same field names spells, psionic powers and super abilities use. **Two costs, which is what separates these from all three**: a Nightbane Talent is bought once with a permanent P.P.E. expenditure (`acquire_ppe`) and paid for again on every activation (`ppe`), so a Talent stored in `spells` or `psionic_powers` silently loses a number. `ppe` is the activation MINIMUM and `ppe_note` carries the schedule, exactly as on `spells` - only three of the 25 Talents are a clean acquire/activate pair and the other 22 state a third term, so the note is the common case here rather than the exception. `form_required` (morphus/facade/both) is free text because the book gives four answers across 25 rows, one of them silence; `min_character_level` is an integer because the ten level-gated Talents spell the level six different ways; `prerequisite` is another Talent or a Morphus characteristic. Added by migration 063 for `BOOK-INGEST-AUDIT.md` F76, and declared in `js/catalog-fields.js`, so the editor and the write endpoints both read it from there - the ninth catalog to do so. |
| `martial_art_powers` | Ninjas & Superspies' Martial Art Powers and Mystic China's: name, `category` (invisibility, atemi, body_hardening, chi_mastery, techniques, special_kata, zenjoriki, and Mystic China's advanced_atemi, advanced_chi_mastery, demon_hunter_body_hardening, chi_kata), `polarity` (automatic/positive/negative/either, NULL when not stated), `chi_cost` with `chi_note` for a cost that is not one number, `form` (NULL = any martial art form; a kata printed inside one form names it), `alignment` and `min_level`, plus range, duration, damage, saving throw, description and `variant_note` - the field names `talents` and `super_abilities` use. `category` and `polarity` are free text, as `talents.tier` is. A table of its own rather than `special_abilities` copies on every class, where 17 of N&S's 49 survive as Rifts Japan wordings, or rows in `super_abilities`, whose tier is minor/major (ruling of 2026-12-20). Added by migration 097 and declared in `js/catalog-fields.js`; the wizard's Martial Arts step picks from it (`js/martial-forms.js`). |
| `martial_art_forms` | Ninjas & Superspies' martial art forms and Mystic China's, **keyed on (name, system)**: `exclusive` (0/1), `years` and `secondary_years` (NULL = not offered as a secondary form), `level_bonuses` (the `skills.level_bonuses` shape, `attacks_base` the total at level 1), `bonuses` (the class `bonuses` shape, applied once, with `pools.chi`, `pools.sdc` and a `chi_multiplier`), `power_categories` (`martial_art_powers.category` values), `power_picks` (`{ "<level>": count }`), `requirements` (on unmodified attributes), `skills_included`, then description and `variant_note`. The five JSON columns are `CHECK`ed `json_valid`. A table of its own rather than `skills` rows named `Hand to Hand: <Form>`: ten such names are Rifts-only skills already and `skills.name` is UNIQUE (ruling of 2026-12-20). Added by migration 098 and declared in `js/catalog-fields.js`; the wizard's Martial Arts step picks from it (`js/martial-forms.js`). |
| `bio_e_items` | Splicers' Bio-E enhancements, the points-buy a construct is built from, **keyed on `slug`**: `name`, `grp` (one of eleven groups, `CHECK`ed: sensory, defense, anatomical, limb, legs, flight, tail, melee, ranged, light-cell, ranged-upgrade), `cost` in Bio-E, `step_cost` and `cap` (NULL = bought once, no cap), `unit` (what one purchase buys), `constructs` (JSON list of host-armor, living-body-armor, wing-pack, war-mount, gorehound, biotic-body, proto-host-armor), `metabolisms` (JSON `{"only":[...]}` or `{"except":[...]}`), `requires` (JSON list of slugs) and `replaces` (one slug, a growth chain), `damage`, `effects` (JSON, shaped as a class's bonuses block plus `mdc_by_location`), description, `source_book` and `page`. The four JSON columns are `CHECK`ed `json_valid`. A table of its own because `talents` prices in P.P.E. and `gear` in credits (ruling of 2026-12-20). Added by migration 101 and declared in `js/catalog-fields.js`; the wizard's Bio-E step sells from it (`js/bio-e-builder.js`). |
| `named_skill_programs` | The named skill programs of Ninjas & Superspies, Splicers and Beyond the Supernatural, one shared catalog **keyed on (name, system)**: `kind` (the book's division of programs - N&S prints gizmoteer, medical, espionage, military and basic - free text, as `talents.tier` is), `skills` (JSON `[{ name, bonus, choose_group }]`: a `skills.name`, the program's +% for it or NULL, and NULL for a skill granted outright or the group of a select-N part), `choose` (JSON `[{ group, count }]`, NULL = nothing to choose), `note`, `source_book` and description. Both JSON columns are `CHECK`ed `json_valid`. A shared catalog rather than `skills.mos` copies written into every class that offers a program (ruling of 2026-12-20). Distinct from `skills.skill_programs`, which grants a whole category at a fixed base. Added by migration 103 and declared in `js/catalog-fields.js`; the wizard's Skills step offers its rows by kind (`js/named-programs.js`). |
| `morphus_characteristics` | The Nightbane Morphus tables (migration 068, survey D5): one row per **entry** of the 19 percentile tables on printed 91-106, plus an `intro` row per table for its preamble, with `roll_low`/`roll_high` as the band (0/0 on an intro row). `kind` is effect, route, combination or intro. `bonuses` is a class `bonuses` block through the same `validateBonuses`; `horror_factor` is added and `horror_factor_set` replaces, because a few entries set it; `horror_factor` is TEXT, a whole number or a dice expression (`1d4+1`) rolled once when the Morphus is made. `routes` is a JSON list of `{table, count}` - a table the book never prints (Bear, Amphibian) is still named, and the generator rerolls it - and `sub_choices` a JSON list of strings. **Keyed on `key`**, `<table_name>: <name>`, because an entry's name repeats across tables and the catalog editor keys on one column; a CHECK keeps it equal to its parts. The wizard's Morphus step fetches the rows from `catalogs/traits` and generates from them (`js/morphus.js`), and the second body adds up the ones a character holds (`js/second-form.js`). |
| `notable_npcs` | The named people the books stat, one row each (migration 072) - the mayor, the cult leader, the Lord Magus. The book's FIXED numbers for one person: `attributes`, `combat` and `skills` (`[{ name, pct }]`) are JSON a sheet reads, the pools are columns, and magic, psionics, super powers and gear are prose. `campaigns/[id]/npcs/from-notable` copies one into a campaign as a `kind = 'npc'` character with class_id `notable:<slug>`, one-way and with no class rules applied. Read in the codex's `notables` section. |
| `stat_attacks` | A stat block's attacks, one row each (migration 073), for any owner: `(owner_kind, owner_slug)` is `notable_npc` now and `creature` when the bestiary lands. No foreign key; `UNIQUE (owner_kind, owner_slug, name)`. |
| `creatures` | The species the books stat, one row each (migration 074) - the Feathered Death, the Grimbor. The book's DICE for a kind of creature, where `notable_npcs` holds one person's numbers: `attributes` is JSON of the sheet's keys to formulas (`"2D6"`, `"4D6 min 17"` for a floor the book prints, or `"N/A"` for an attribute the species lacks), and hp / sdc / mdc / ppe / isp are formulas that may name an attribute (`"PE+20"`, `"PEx10"`), in the one strict grammar of `js/creature-roll.js`. `combat`, `ar` and `horror_factor` are fixed numbers; `playable` marks a species the book offers as a player race. Attacks are `stat_attacks` rows with `owner_kind = 'creature'`. `campaigns/[id]/npcs/from-creature` rolls individuals from it. |
| `creature_locations` | A creature's S.D.C. and M.D.C. **by location** (migration 095) - one row per named part, as `vehicle_locations` is for a vessel, because Dead Reign's zombies and Splicers' War Mounts print hands, arms, legs, head and main body separately. `sdc` and `mdc` are TEXT, a formula or a number as printed, where `vehicle_locations.mdc` is an integer; `creatures.sdc` / `.mdc` stay the whole-body figure. `note` holds printed wording a formula cannot; `ordinal` is the printed order. `UNIQUE (creature_slug, location)`, and the rows go with their creature (`ON DELETE CASCADE`). The codex shows them on the creature, and `campaigns/[id]/npcs/from-creature` rolls them with the individual (`js/creature-roll.js`). |

Every catalog carries `source_book`, so an entry's provenance is visible and
the same skill from two books can coexist under distinguished names. The
retired session importers composed it **per row** — the session's book label
resolved through `scripts/books.json`, plus that row's own page range
normalised to `p.N-M` — because one session covered many ranges. A data script
writes the same shape by hand now, for the same reason: a book with no pages on
it is a row neither `class-check --field-sources` nor
`scripts/source-coverage.mjs` can trace back to a printed page.

`skills`, `spells` and `psionic_powers` also carry `source` (`seed` \| `import`),
and a stub the class importer created is spotted by that plus zeroed numbers.
**`gear` has no `source` column.** It never did, so its stub marker is the
description instead: rows created by a class import open with `STUB —` (today
that means a data script, and `class-check` generates the SQL), and a
row edited by hand loses the prefix and correctly stops counting as one. The four `isStub` rules lived together in
`_lib/import-engine.js`, which went with the in-app importer; the marker is
what survives it, and `scripts/source-coverage.mjs` is what still counts them.

Data scripts that create such a row must build that em-dash with
`'STUB ' || char(8212) || ' ...'` rather than embedding it, or the marker
arrives as mojibake and the row is a stub nothing can find.

**Working state** — not content, and not a character

| Table | Notes |
|---|---|
| `character_drafts` | One unfinished wizard build per person, `UNIQUE (owner_email)`. `state` is the build as JSON — deliberately not the catalogs it was built against. Its own table rather than a `draft` status on `characters`; see [Unfinished builds are saved](docs/wizard-and-sheet.md#unfinished-builds-are-saved). |
| `catalog_redirects` | Where a retired key went. Written when a merge deletes a row or a key is renamed by hand, so class markdown citing the old slug or name keeps resolving. Polymorphic by design — `catalog` names which table `to_id` points into — so there is no foreign key. See [Retired keys keep resolving](docs/catalog.md#retired-keys-keep-resolving). |
| `catalog_pair_dismissals` | A suggested duplicate pair somebody looked at and judged **distinct**, so `Find duplicates` stops proposing it. It records only the NO: a confirmed duplicate is merged, and the merge deletes the losing row, so that pair can never be suggested again. The two keys are stored **sorted**, because the detector walks rows in id order and which one is `a` differs between databases. No foreign key, so a dismissal survives one of its rows being merged away later. See [Retired keys keep resolving](docs/catalog.md#retired-keys-keep-resolving) for the other half, and `BOOK-INGEST-AUDIT.md` F33. |
| `play_events` | Play mode's action log, append-only. `payload` is JSON — a note, and `{from, to}` changes for undo. `undone_at` NULL means the event stands; undo marks, never deletes. Commentary, not a ledger: the character row stays the source of truth and nothing replays events |
| `data_script_runs` | Which `apps/character-creator/db/*.sql` data scripts have run here, and when. One row per **run**, not per file — those scripts guard every statement, so one is safe to re-run and safe to run early, and an applied-once flag would record a deliberate no-op as done. `note` non-NULL means the run was asserted rather than observed. See [Data scripts](docs/operations.md#data-scripts). |

---

## Class definition format

A class is a markdown file: YAML frontmatter for structured data, body prose for
display. Stored in `imported_classes.markdown`, parsed by `js/parser.js`.

```yaml
---
id: cyber-knight              # kebab-case slug, required
name: Cyber-Knight            # required
system: rifts                 # rifts | palladium-fantasy | nightbane, required
source_book: Rifts Ultimate Edition p.61-66   # required; the book as printed
category: occ                 # rcc | occ, required
attribute_requirements:       # minimums, OCC style
  ME: 12
attribute_dice:               # racial rolls, RCC style
  PS: "4d6+12"
hit_points_base: "P.E. + 1d6 per level"
sdc_base: 30
mdc_base: "1d4x100"
ppe_base: "1d6 x10"
skills:
  occ_skills:
    - { name: "Radio: Basic", base: 40, per_level: 5 }
    - { choose: 2, from: ["Pilot: Hovercycle", "Pilot: Truck"], base: 45, per_level: 5 }
    - { choose: 2, categories: ["Pilot"], base: 45, per_level: 5 }
    - { name: "Hand to Hand: Expert", note: "May swap for Martial Arts at a cost." }
  occ_related_skills:
    count: 6
    # A category is a plain string (any skill in it) or an object narrowing it.
    # `only` and `except` are mutually exclusive — setting both is an error.
    # `bonus` is the percentage the page prints beside the category and may
    # accompany either of them.
    categories:
      - "Physical"
      - { name: "Espionage", only: ["Escape Artist"] }
      - { name: "Science", except: ["Anthropology"] }
      - { name: "Technical", bonus: 10 }
    schedule: [{ level: 3, count: 1 }, { level: 6, count: 1 }]
    # A FLOOR per category, spent out of `count` above rather than on top of it.
    # An entry names one category or a list satisfied by any of them.
    minimums:
      - { count: 2, category: "Espionage" }
  secondary_skills:
    count: 2
    schedule: [{ level: 4, count: 1 }]   # secondary grants schedule too
starting_money: "2d6x10"      # a formula or a flat number; coin only
equipment_starting:
  - { item_id: "ns-turbo-cyclone", qty: 1 }          # qty may be a roll: "1d6"
  - { choose: 1, label: "energy pistol", qty: 1, from: ["ng-33-northern-gun-laser-pistol", "wilk-s-320-laser-pistol"] }
psionics:
  type: "major"               # minor | major | master
  isp_base: "1d4x10+20"
  powers: ["Sixth Sense"]     # powers the class automatically knows
  powers_starting: 3          # how many the player picks, IN TOTAL
  powers_from: ["Mind Block", "See Aura", ...]   # the exact list to pick FROM
  # A book may SPLIT the starting pick across restrictions rather than give one
  # open count - the Delphi Juicer's "3 Physical + 1 Super". The counts must sum
  # to powers_starting, which stays the total. A group naming no categories (or
  # no `from`) inherits the block's; one that names its own REPLACES them, the
  # same rule a level-up grant follows.
  powers_starting_groups:
    - { count: 3, categories: ["Physical"] }
    - { count: 1, categories: ["Super"] }
# psionics_allowed: false     # a race with NO psychic potential (troll, orc);
                              # skips the Random Psionics Table entirely
magic:
  type: "innate"
  spells_starting: 6
  spell_levels_allowed: [1, 2]
  spells_from: ["Air: Stop Wind", ...]  # the exact list the starting pick draws
                                        # from; REPLACES spell_levels_allowed,
                                        # exactly as powers_from replaces the
                                        # category gate
  spells_starting_groups:               # the same split, for spells
    - { count: 1, from: ["Air: Stop Wind", ...] }
  spells: ["Globe of Daylight"]   # only if the book names specific spells
super_abilities:                # Heroes Unlimited's fifth power kind, granted
                                # by a Power Category in the R.C.C. slot
  abilities_starting: 2         # how many the player picks, IN TOTAL
  tiers_allowed: ["minor"]      # minor | major - a CLOSED set of two, and not a
                                # ladder: a major is a different pool, not a
                                # better minor. Omit to allow both.
  abilities: ["Extraordinary Speed"]   # granted outright, not picked
  abilities_from: ["Growth", ...]      # the exact list to pick FROM; REPLACES
                                       # the tier gate, as powers_from does
  # Every Power Category that grants any splits them by tier - "one major super
  # ability, and one minor" (printed 56) - so this is the normal form here
  # rather than the exception it is for spells. The counts sum to
  # abilities_starting, which stays the total.
  abilities_starting_groups:
    - { count: 1, tiers: ["major"] }
    - { count: 1, tiers: ["minor"] }
  # THERE IS NO abilities_per_level AND NO abilities_schedule, and stating
  # either is an ERROR rather than a no-op. A banked grant is a
  # `pending_power_picks` row, whose restriction columns are a spell level, a
  # tradition, a category and a name list - there is nowhere to put a tier, so
  # a banked super-ability grant would come back ungated. BOOK-INGEST-AUDIT F81
  # is a neighbouring finding; the reasoning is in js/leveling.js.
talents:                        # Nightbane Talents, the ninth catalog. The
                                # only power here that costs something to HAVE
                                # as well as to USE - both costs are on the
                                # catalog row, not on the grant.
  talents_starting: 1           # the book gives ONE free at first level
  tiers_allowed: ["common"]     # common | elite - a CLOSED set of two. Elite
                                # Talents are gated on the character's Morphus
                                # results, which nothing checks yet (the Morphus
                                # is stored - see second_form), so a class that offers
                                # them says so here. Omit to allow both.
  talents: ["Shadow Shield"]    # granted outright, not picked
  talents_from: ["Doorway", ...]  # the exact list to pick FROM; REPLACES the
                                  # tier gate, as abilities_from does
  talents_starting_groups:      # when the level-1 pick splits by tier
    - { count: 1, tiers: ["common"] }
  # UNLIKE super abilities, A SCHEDULE IS SUPPORTED, and the difference is
  # storage rather than taste. Printed 106 gives one free Talent at first
  # level and one more at levels four, seven, ten and twelve. A banked talent
  # grant needs NO restriction column - the gate is the catalog row's own
  # min_character_level and prerequisite, checked when the pick is spent - so
  # migration 064 widened the `kind` CHECK and added no column.
  talents_schedule:
    - { level: 4, count: 1 }
    - { level: 7, count: 1 }
  talents_per_level: 1          # or a flat one every level, if a book says so
  # Talents the character may BUY, at level one and every level after - two,
  # printed 106 - each for its `acquire_ppe` taken permanently out of the P.P.E.
  # base (ppe_max - ppe_base_spent). Unused purchases bank as their own
  # `talent_purchase` grant (migration 066) and are spent on the sheet.
  talents_purchases_per_level: 2
special_abilities:
  - { name: "Psi-Sword", description: "..." }
  # An ability the player CHOOSES may carry what it grants, and may be
  # repeatable with a different second-take meaning. See the section below.
  - name: "Super-Tough"
    description: "Add 1D6 to P.E. and 3D4x10 to M.D.C."
    bonuses: { attributes: { PE: "1d6" }, pools: { mdc: "3d4x10" } }
  # An option may carry a whole `super_abilities` block, which is how a book
  # that rolls for a PACKAGE is modelled - Heroes Unlimited's Experiments has
  # six outcomes on one table, "one major and three minor" against "four minor".
  # A choice group is the only shape here that can offer one instead of another.
  - name: "Four minor super abilities"
    description: "Table C, 21-40."
    super_abilities: { abilities_starting: 4, abilities_starting_groups: [{ count: 4, tiers: ["minor"] }] }
  - { choose: 3, from: ["Psi-Sword", "Super-Tough"] }
bonuses:                      # mechanical grants — see the section below
  pools: { ppe: "4d6" }              # ADDED to a pool's own formula; dice or flat
  attributes: { PS: 2, PE: "1d4" }   # a flat number OR dice
  attribute_minimums: { PS: 22 }     # a floor applied AFTER the bonus lands.
                                     # NOT attribute_requirements, which gates
                                     # whether the class may be taken at all
  combat: { attacks: 1 }
  at_level: [{ level: 5, combat: { attacks: 1 } }]
level_progression:
  - { level: 2, grants: ["+1 attack per melee"] }
second_form:                  # a SECOND BODY the character changes into in play -
  name: "Morphus"             # the Nightbane's Morphus. The class's own block is
  first_name: "Facade"        # the first form; this says how the second differs
  bonuses:                    # a bonuses block, ON TOP of the first form's, in
    attributes: { PS: 10, PE: 10, Spd: 10, PP: 6 }   # the second form only
    pools: { sdc: "2d6x10" }  # sdc and hp only; dice rolled once and stored
    combat: { strike: 2 }
  hit_points_base: "P.E. x2 + 2d6 per level"   # REPLACES hit points, read
                                               # against the second form's P.E.
  horror_factor: 6            # the second form's base, and the most its
  horror_factor_max: 18       # table results may raise it to
  traits_from: morphus        # the catalog its results are rows of
restrictions: ["..."]
side_effects: "Free text — substantial drawback mechanics. Display only."
extraction_notes: "Free text — anything the importer could not map cleanly."
---

## Lore
Free prose, shown when browsing a class and on the sheet.

## GM Notes
Optional, table-specific advice.
```

**Skill entry shapes.** An entry with a `name` is a fixed skill; adding `choose: N`
means it is taken N times. An entry *without* a name is a choice-group — "pick N"
— using either an enumerated `from` list or `categories` resolved against the
skill catalog. Any entry may carry a free-text `note`.

**Omit what does not apply.** An absent field means "not applicable". Do not
encode absence as `"none"` or a note.

**Advisory-only fields**, captured for display and never mechanically enforced:
`note`, `restrictions`, `side_effects`, `extraction_notes`, and
`level_progression[].grants`.

`occ_related_skills.schedule` **is** enforced: crossing one of its levels grants
that many extra skill picks. See [Level-up skill picks](docs/leveling.md#level-up-skill-picks).

`supersedes_race: true` on an O.C.C. **is** enforced: composition is
race-primary by default, and this inverts it for a class whose book says the
character stops being what it was. Pools, `starting_money` and `xp_table` become
the occupation's, its `occ_skills` replace the race's rather than unioning, and
`attribute_dice` are compared per attribute and the higher kept. The
Cosmo-Knight is the only class that carries it. See
[Race and occupation](docs/race-and-occupation.md).

`second_form` **is** enforced, end to end: the parser refuses a malformed block,
composition keeps the race's (an occupation's falls through, a superseding one
replaces it), `characters.second_form` stores what was rolled for it, the create
endpoint refuses a roll its dice could not make, level-up rolls the form's own
hit point dice, and the sheet toggles between the two forms with each form's
S.D.C. and hit points tracked separately. **It is not `variants`**, which is a
kind of the class picked once. See
[A second body](docs/race-and-occupation.md#a-second-body).

`occ_related_skills.minimums` **is** enforced. It is the only floor in the block
- `count`, `categories`, `only` and `except` are all ceilings - and it exists
because classes across several books print a rule like *"select 8 other
skills, but at least two must be selected from espionage and two from rogue
skills"*. The wizard shows a running total per floor; the server refuses a
character that can NO LONGER reach one, rather than one that has not reached it
yet, so a half-built character still saves.

The parser supports a YAML subset: nested maps, block and inline sequences,
inline objects, and `|` / `>` block scalars. Block-scalar bodies are taken raw,
so prose containing `#` survives; blank lines become paragraph breaks. A `#`
only starts a comment at line start or after whitespace.

---

## API surface

All under `/api/character-creator/`. Reads are open to any authenticated user;
writes are gated (see [Permissions](#permissions)).

| Endpoint | Method | Purpose |
|---|---|---|
| `me` | GET | Caller's email and `is_admin` |
| `me/holdings` | GET | Which of the **caller's own** characters (`player_email` = caller, `kind = 'pc'`) hold which skills, powers, gear, vessels and classes, keyed as the codex keys its entries — the codex's *yours* marks and *Your characters with this* line. Takes no parameters, so nothing in a request can widen it |
| `classes` | GET | Published classes, parsed. `?system=` `?category=` `?include_retired=1`; `?names=1` is the id→name label projection (unfiltered, retired included). Sends an `ETag`, so a warm boot revalidates to an empty 304 instead of re-downloading every class's markdown (~750KB on 2026-08-23, and it grows with every import) |
| `catalogs` | GET | Skills, spells, psionic powers in one call — trimmed projection the wizard boots on. Sends an `ETag`, so a warm load revalidates to an empty 304 instead of re-sending ~25KB gzipped. The validator is a **hash of the body**, not the count-and-`max(updated_at)` aggregate `classes` uses: no catalog table has a timestamp column, and the editor's PATCH changes a value in place without moving a count or a max id |
| `codex` | GET | `?section=<name>` — one catalog **with its descriptions and stat blocks** — what `catalogs` deliberately omits. Sections are `spells`, `psionics`, `gear`, `vehicles`, `skills`, `classes` (a summary — name, type, system, book and a lore excerpt, never the markdown; UI-AUDIT F48), `talents` (Nightbane's, with **both** costs — the permanent one to acquire and the one paid per use; [plan 22](docs/plans/22-codex-powers-and-talents.md)), `super-abilities` (Heroes Unlimited's, as a **list with no descriptions** and a `has_text` flag — with its text that one catalog is 323 KB gzipped, more than the first four sections together — beside `super-ability&name=<name>`, which sends one entry's text when the page opens its row: 400 without a name, 404 for an unknown one; plan 22 D1), and `index` (one count per tab, so the tab bar is labelled before any catalog is fetched). Any authenticated reader, not just an admin: it only reads. Its own route rather than a wider `catalogs`, because that payload is paid on every wizard boot and every sheet load and this one is paid by whoever opens the codex. **One section per request**, because all four in one response is 261 KB gzipped against a 25 KB boot payload. **`section` is required** — a missing or unknown one is a 400 naming every section, since a default would be a second contract to keep working and silently serving the wrong catalog is worse than an error. Body-hash `ETag` **with the section in it**, so two catalogs that serialise identically (two empty ones, on a fresh database) cannot revalidate into each other. See [plan 20](docs/plans/20-power-descriptions.md) |
| `catalogs/traits` | GET | `?catalog=morphus` - every row of a catalog a class's `second_form.traits_from` may name, JSON decoded, descriptions included. **Not** in `catalogs`: 22KB gzipped that the wizard fetches only when its Morphus step first renders, instead of every boot and sheet load paying for it. Any authenticated reader; refuses any other catalog. Body-hash `ETag`. See [A second body](docs/race-and-occupation.md#a-second-body) |
| `catalogs/rows` | GET / POST / PATCH | Admin. Whole rows for one catalog (`?catalog=`), create, and update (`&id=`). No delete |
| `catalogs/duplicates` | GET / POST | Admin. Suggested duplicate pairs for a catalog; POST merges two rows. `?counts_only=1` returns just the per-tier counts, for the badge |
| `catalogs/redirects` | GET / DELETE | Admin. Retired keys and where they resolve (`?catalog=`); DELETE stops forwarding one (`&id=`). No POST — redirects are written by merges and renames |
| `items` | GET | Gear catalog (table is `gear`), plus retired slugs as `redirects`. `?system=` — a NULL system is unrestricted, matching how `skills.systems` reads. Each row carries `metal`, because the wizard's Equipment step offers a Splicers character Splicers, `both` and NULL gear only, and no metal unless its class states `nanobot_immune: true`; the create endpoint refuses the rest as `gear_not_offered`, except gear the class's `equipment_starting` grants (`gearOffered` in `js/class-keys.js`). Every other game's list is unfiltered |
| `campaigns` | GET / POST | List (`?system=`, `?limit=`, `?offset=`), each row carrying `can_join` for THIS caller; create (caller becomes GM; `description` and `open` optional, and no character needed) |
| `campaigns/[id]` | GET / PATCH / DELETE | Details (`gm_notes` stripped for non-GM, and `is_member`); edit `gm_notes` and the `open` join gate, **GM only**; delete, **its G.M. only** and refused while another player has a live character in it, which **marks it deleted** (migration 092) and removes nothing, its pictures in R2 included |
| `campaigns/[id]/search` | GET | FTS5 search over the campaign's notes (`?q=`, `?author=`, `?since=`). Free and instant — this is what runs as you type |
| `campaigns/[id]/ask` | POST | `{question}` → a written answer over the notes, stash and ledger, citing the entries it used. One model call per press; see [Search is free, asking costs a call](docs/campaign-and-play.md#search-is-free-asking-costs-a-call) |
| `campaigns/[id]/items` | GET / POST | The party stash (`?include_removed=1` for history); add a catalog or freeform item |
| `campaigns/[id]/items/[itemId]` | PATCH / DELETE / POST | qty/notes, which no page offers; soft remove; **POST claims it onto a character's sheet in one batch** — or `qty` of a stack, leaving the rest and a history row for the part taken |
| `campaigns/[id]/currency` | GET / POST | Balances and the ledger behind them; append a signed entry |
| `journal/[entryId]` | PATCH / DELETE | Edit or delete one entry — the author, or the GM. A body edit **reconciles its `@mentions`** |
| `campaigns/[id]/npcs` | GET / POST | The dossier roster (`?status=`, `?faction=`, `?q=`), with a mention count; create one by hand |
| `campaigns/[id]/npcs/[npcId]` | GET / PATCH / DELETE | The dossier **and every entry that mentions them, oldest first**, with `can_delete`; edit (any member); delete (its creator or the G.M.; the notes are untouched) |
| `campaigns/[id]/npcs/[npcId]/portrait` | GET / POST / DELETE | Stream, upload (raw `image/*` body, 5MB) and remove. **Never a public bucket URL** — every read goes through the membership check |
| `campaigns/[id]/entries` | GET / POST | The GM's own pages (`?kind=`, `?q=`), with each one's picture and revealed counts; write one. **GM only, both verbs** |
| `campaigns/[id]/entries/[entryId]` | GET / PATCH / DELETE | One page with its pictures; edit; delete - which removes its images' **R2 objects** in the same request, because no cascade reaches a bucket. **GM only** |
| `campaigns/[id]/entries/[entryId]/images` | POST | Add a picture (raw `image/*` body, 5MB, max 20 a page). It arrives **unrevealed**. **GM only** |
| `campaigns/[id]/images/[imageId]` | GET / PATCH / DELETE | The bytes - **the GM always, a member only once revealed, and an unrevealed one is a 404 to them rather than a 403**; caption, order and reveal; delete with its object |
| `campaigns/[id]/handouts` | GET | What the party has been shown: revealed pictures and captions, newest first. Members only, and **no title or body ever** |
| `campaigns/[id]/npcs/sweep` | POST | Propose the people nobody tagged. `?accept=1` creates the dossier a proposal named; `?dismiss=1` stops offering that name |
| `campaigns/[id]/names` | GET | **G.M. only.** `?theme=&kind=&gender=&shape=&count=&avoid=` - a list of names from one theme of `shared/js/namegen.js`, none of them already a dossier, character or NPC in this campaign and none of the repeated `avoid` names (the chips on screen). `count` is clamped to 1-12. Returns `{ names, exhausted, reason }`: a theme that runs out returns **fewer, with the reason** - never a repeat or a borrowed name. An unknown theme, or a kind or shape the theme does not have, is a 400 |
| `names` | GET | Any signed-in user. The campaign-free list, for the character wizard's 🎲: the same parameters as `campaigns/[id]/names` (`?theme=&kind=&gender=&shape=&count=&avoid=`), and `{ names, exhausted, reason }` back, but no campaign's names are left out - only the `avoid` chips. Refuses rather than pads |
| `names/themes` | GET | Any signed-in user. `?system=` - the themes that game can use (its own and the generic ones) with their game and culture tags, the kinds each names and the shapes its people take, plus the class-to-theme, game-to-theme and game-to-places-theme default maps. No word lists |
| `campaigns/[id]/npcs/generate` | POST | **G.M. only.** Roll statted NPCs: `{ class_id, class_variant?, occ_class_id?, occ_class_variant?, level?, count? (1-10), name?, name_theme?, name_gender?, name_shape? }`. `name_theme` gives each NPC its own name from that theme, chosen before anything is written - a batch the theme cannot name is a **422 `names_exhausted`** and no NPCs; `name` and `name_theme` together are a 400. Each is a `characters` row with `kind = 'npc'`, owned by the G.M. and invisible to everyone else, written by the same `createCharacter()` a player's character goes through - so it is validated against its class the same way. Dice and choices are `js/npc-generate.js`. Spells, psionics and Talents the class lets the NPC choose are **banked** for the sheet's picks panel; powers it grants are held. A class it cannot build legally is a **422 naming what stopped it** (`code`: `needs_occupation`, `second_form`, `pool_exhausted`, ...) - never a padded pick |
| `campaigns/[id]/npcs/from-notable` | POST | **G.M. only.** `{ slug, name? }` - copy a `notable_npcs` row into this campaign as a `kind = 'npc'` character: the book's attributes, pools, combat numbers and skills as printed, class_id `notable:<slug>`, and its attacks and prose in the sheet's notes. **Not** through `createCharacter()`: a book NPC has no class to validate against, and composing one over the book's totals would count its bonuses twice. One-way - the copy is the table's |
| `campaigns/[id]/npcs/from-creature` | POST | **G.M. only.** `{ slug, count? (1-12), name? }` - roll `count` individuals of a `creatures` row into this campaign, each separately: its attribute and pool formulas rolled through `js/creature-roll.js`, class_id `creature:<slug>`, `kind = 'npc'`, and its attacks and prose in the sheet's notes. **Refuses** 422 naming the field when a formula is outside the grammar, and writes nothing - never a substitute number. Not through `createCharacter()`, for from-notable's reason. |
| `npc-library` | GET / POST | The caller's NPC library (migration 079), **theirs alone**: GET lists their entries as summaries (name, game, source, class, level - no sheet), paged by `limit`/`offset` (200 a page, 500 at most) with `total` and a `next_offset` that is null on the last page; POST `{ character_id }` keeps a snapshot of a statted NPC from a campaign they run (a player's character is a 400). The three rollers take `to_library: true` to roll straight in: the roll runs its usual path, is snapshotted, and leaves nothing in the campaign |
| `npc-library/[id]` | PATCH / DELETE | One entry; PATCH renames it or sets the G.M.'s note on it; DELETE leaves copies already pulled. **Owner only - a 404, not a 403, to anyone else**, another G.M. included |
| `npc-library/[id]/pull` | POST | `{ campaign_id, force? }` - an INDEPENDENT copy in a campaign the caller runs (`requireCampaign` G.M.): a new `kind = 'npc'` row with the entry's picks, grants, items and vehicles, its notes ending with where it came from. A different game is a **409 `system_mismatch`** until `force` |
| `npc-library/[id]/transfer` | POST | `{ to_email, campaign_id, force? }` - **G.M. only, a MOVE**: the entry becomes `to_email`'s `kind = 'pc'` character in a campaign the caller runs, and leaves the library. Same guards and **409 `system_mismatch`** as `pull`; `to_email` must be on `MV_SHARE_CANDIDATES` (a **403 `not_a_candidate`** otherwise, checked first). The notes, and its gear's and vehicles' notes, do not travel: the notes are one line saying where it came from |
| `campaigns/[id]/cities` | GET / POST | The City Creator's saved cities in a campaign (migration 080). GET: the G.M. lists every one, anyone else only those whose map is shown - summaries only, never a city's contents. POST `{ city }` (**G.M. only**) saves one as generated |
| `cities/[id]` | GET / PATCH / DELETE | **G.M. only; a 404 to anyone else**, whether or not the map is shown - the players' view is a separate, smaller thing the server builds. PATCH `{ city?, show_map?, reveal?: {entryId: bool}, public?: {entryId: text} }` re-saves the city, shows the map, reveals a pin, or sets what the players read about an entry |
| `cities/[id]/view` | GET | **the players' view**: the map, the revealed pins and the players' lines, built from an allowlist so nothing else in the city is sent. The G.M. always; anyone else only while the map is shown, and a 404 otherwise |
| `city-themes` | GET / POST | The caller's own saved City Creator themes (migration 084). GET: summaries, `?system=` for one game's. POST `{ pack, name?, adapted_from? }` saves one; the pack is checked by the engine's `validateSavedTheme` and a 400 says what is wrong |
| `city-themes/[id]` | GET / PATCH / DELETE | **Owner only; a 404 to anyone else.** GET: the whole pack. PATCH `{ name?, pack? }` renames it or replaces its pack - checked again, and it stays the same game |
| `draft` | GET / PUT / DELETE | The caller's own unfinished wizard build. No id in the route — a draft belongs to a person, not a collection. One each. **PUT states the version it is replacing** in `expect_updated_at` and is refused 409 otherwise; see [Two tabs cannot overwrite each other](docs/wizard-and-sheet.md#two-tabs-cannot-overwrite-each-other) |
| `transfer-candidates` | GET | `{ candidates }` - who the caller can transfer a character to: `MV_SHARE_CANDIDATES` minus the caller, lowercased. **Empty when the list is unset** |
| `characters` | GET / POST | List (`?campaign_id=`, `?mine=1` for the caller's own, `?limit=`, `?offset=`); create at the starting level — **validated against the class rules, creation-time powers included, pool maxima capped to the class formulas for non-GM creators** — and refused 403 in a closed campaign unless the caller is its GM or already a member |
| `characters/[id]` | GET / PATCH / DELETE | Sheet + inventory, with `can_write` / `is_gm`; edit pools, notes, and the bio/combat/saves/armor sections. Also returns `skill_level_notes` and `weapon_bonuses` — what a skill grants that is not a summable number; see [A fighting style is a level schedule](docs/leveling.md#a-fighting-style-is-a-level-schedule) — and `power_descriptions`, what each HELD power does, keyed by the lowercased name the character holds it under and resolved through `catalog_redirects`. Only this character's powers: the two catalogs' whole description corpus is sixteen times bigger and deliberately stays out of `catalogs`. See [plan 20](docs/plans/20-power-descriptions.md). DELETE is **soft** — owner or GM — and only stamps `deleted_at`: every read then skips the character, while its journal entries, inventory, history and play log stay attached as they were |
| `characters/[id]/transfer` | POST | `{ to_email }` - **the campaign's G.M., on a character they own**, MOVES it to a player on `MV_SHARE_CANDIDATES` (a **403 `not_a_candidate`** otherwise, checked first): `player_email` becomes theirs, `kind` `pc`, `notes` one line saying where it came from, and the play log is cleared - and an NPC's gear and vehicle notes. Instant, no accept step; a closed campaign is no bar; a linked dossier stays the G.M.'s. A player's character is a **403**, to its G.M. too |
| `characters/[id]/items` | POST | Add inventory row (catalog slug or freeform) |
| `characters/[id]/items/[itemId]` | PATCH / DELETE | qty/equipped/notes; soft remove |
| `characters/[id]/items/[itemId]/stash` | POST | give it (or `qty` of it) back to the character's campaign stash, in one guarded batch, logged as a `stash` play event; refuses an enchanted item and a part-used weapon, because the stash has no column for the enchantments or the rounds left |
| `characters/[id]/vehicles` | POST | Give this character a vessel (catalog slug or freeform). Migration 052. No quantity and no equipped flag — the wrong questions about a robot |
| `characters/[id]/vehicles/[vehicleId]` | PATCH / DELETE | Nickname, notes, and **M.D.C. by location**; soft remove. M.D.C. is sent ONE location at a time with the number it replaces, `{location, mdc: {from, to, absent}}`, and answers 409 with both sides when that location no longer holds `from`: the whole object was stored as sent until 2026-10-12, so two browsers on one vessel put each other's locations back. `to: null` puts a location back to undamaged. The location is checked against THAT vessel's own `vehicle_locations` rows and one naming no location is refused, because stored unchecked it renders as a damaged part that does not exist. A freeform vessel joins to no catalog row and so takes damage anywhere — the same concession a freeform item gets for enchantments. Values may go NEGATIVE: Palladium blows straight through zero, and clamping would quietly disagree with the table |
| `characters/[id]/xp` | POST | `{delta}` or `{total}`; returns a proposed level-up diff |
| `characters/[id]/power-picks` | POST | Spends spell and psionic grants banked at a level-up; `characters/[id]` lists them as `pending_powers`. Each carries the spell-level cap the granting level came with, so a re-import between banking and spending cannot change what was granted |
| `characters/[id]/ppe-burn` | POST | `{ name }` - burn a held spell's `ppe_permanent` out of the character's P.P.E. base. The SERVER rolls the catalog's dice, because `ppe_base_spent` is not player-editable, adds the result to it and clamps current P.P.E.; the request names only the spell. No play event and no undo: the book calls the burn permanent. `BOOK-INGEST-AUDIT.md` F101 |
| `characters/[id]/variant` | POST | Owner/GM. `{to_variant}` proposes a change of stage; add `confirm: true` with the accepted attributes and pools to apply it |
| `characters/[id]/level-confirm` | POST | Apply a confirmed diff, write `level_history`. `picks` spends granted skill picks; unspent ones are banked. A Splicer's constructs roll each crossed level's Bio-E here and bank it, nothing spent. Validated |
| `characters/[id]/picks` | POST | Owner/GM. Spends unspent skill picks, which `characters/[id]` lists as `pending_picks`. Validated |
| `characters/[id]/grants` | POST | Hands this character something outside its class schedule; `characters/[id]` lists what it has as `grants`. Owner **or** G.M., deliberately — the G.M. says the grant out loud and the player types it in. `{kind, name, reason}`; `reason` is required. Only `kind: 'skill'` is live. A granted skill lands in `characters.skills` as `type: 'gm'`, which every class-allowance and category check ignores by construction |
| `characters/[id]/grants/[grantId]` | DELETE | Take a grant back. Owner or G.M., and logged to `play_events`. The row goes for good — a grant is current state, not a ledger |
| `characters/[id]/events` | GET / POST | Play events. GET lists recent (`?since=`, `?limit=`); POST applies a play action and records it in one batch — `{kind, note, changes}` with absolute from/to values. Rolls carry no changes and are pure records. `private: true` on a roll marks one the player sent To the GM at [The Table](../table/README.md): GET then shows it to the owner and the G.M. only, filtered in the SQL so `?limit=` still counts what the reader can see. Opt into `guard: true` and each pool's `from` becomes a condition on the UPDATE, so a replayed change refuses with a 409 carrying both sides rather than overwriting someone — see [A change that could not be sent waits in a queue](docs/campaign-and-play.md#a-change-that-could-not-be-sent-waits-in-a-queue) |
| `characters/[id]/events/undo` | POST | Owner/GM. Reverses the **latest** not-undone event that carries changes and stamps `undone_at` — "take back the last thing", never a history editor. A stored event naming a character field outside the events route's pools is a **409** and writes nothing |
| `table/open` | POST | `{ campaign_id }` - open The Table for a campaign, **G.M. only**. Hands back a four-letter code, or the code of the table already open; a table that closed itself while idle is saved first and a new one opened |
| `table/access` | GET | `?code=` - what the caller may be at that table: `gm`, `player` (with which of their `kind = 'pc'` characters) and `display`. 404 for a code this game has no open table under, 403 to someone with no character in the campaign |
| `table/join` | GET | The WebSocket, `?code=&as=gm\|player\|display`. **The role comes from D1, never from the page**: this route decides it and hands it to the room Worker (`workers/table-room/`) on the upgrade, stripping any `X-Table-*` header the browser sent |
| `table/close` | POST | `{ campaign_id }` - **G.M. only**. Closes the room, writes its whole feed to `table_sessions`, and only then tells the room to forget it, so a failed write leaves the feed in the room for the next try |
| `table/status` | GET | `?campaign_id=` - the G.M. and the campaign's players: is a table open, under which code, and whether its room has closed itself (`room: closed`, which the G.M.'s page answers with `table/close`). The G.M. alone also gets `shown`, the picture on the table, for Present mode |
| `table/sessions` | GET | `?campaign_id=` - the campaign's saved table sessions, newest first, each feed **filtered for the reader by the rule the room used live**: GM-only rolls to the G.M. alone, a To-GM roll to the G.M. and its roller |
| `table/roll` | POST | `{ character_id, note, visibility }` - a sheet roll, carried to the table while that character is seated there. **Owner only.** Writes nothing: the sheet has already saved the roll to `play_events` |
| `table/seat` | GET | `?character_id=` - owner only: is this character seated at an open table, and under which code |
| `table/show` | POST | `{ campaign_id, kind: 'image'\|'city', id }` - **G.M. only**, from Present mode. Puts one of the campaign's pictures (or a kept city's map) on the table; the caption is the picture's own, from D1. **Not Reveal**: writes nothing to the campaign |
| `table/clear` | POST | `{ campaign_id }` - **G.M. only**. Takes the picture down |
| `table/roster` | GET | `?campaign_id=` - **G.M. only**. Who the G.M. may add to initiative at The Table: the campaign's player characters and its statted NPCs, each with its initiative bonus and attacks per melee, derived as the sheet derives them |
| `table/image` | GET | `?code=&kind=&id=` - the picture on the table, `no-store`, to someone connected there as the G.M., the display or a seated player (`workers/table-room/src/showing.js`). **Every refusal is a 404**: before Show, after Clear, another picture, anyone not at the table. A city is an SVG drawn from the players' view only |
| `admin/audit` | GET | Admin, read-only. Which existing characters break their class rules |
| `journal` | GET / POST | By campaign; `?character_id=`, `?include_campaign=1`, `?limit=`, `?offset=` |

Also at the site level: `/api/claude` (Anthropic proxy, default model and text only),
`/api/media-vault/*` (MediaVault), and `/api/table/lookup` (which game a
table code belongs to; Marvel's own `table/*` routes are under
`/api/marvel-heroes/`, over the same shared handlers in
`functions/api/_lib/table-room.js`).

---

## Permissions

Four layers, all built on one identity read.

1. **Identity** — `_lib/access.js` `getAccessEmail()` reads the
   `Cf-Access-Authenticated-User-Email` header that Cloudflare Access injects.
   This is the only place that header is parsed. `_lib/auth.js`
   `getUserEmail()` uses it, and on `localhost` or `127.0.0.1`, where Access
   is not in front of the app, falls back to `dev@localhost`.

   When `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` are both set,
   `functions/api/_middleware.js` also verifies the `Cf-Access-Jwt-Assertion`
   token on every `/api/*` request against the team's signing keys
   (`verifyAccessJwt()` in `functions/api/_lib/access-jwt.js`), and refuses one
   whose email claim does not match the header. With either variable unset it
   passes every request through. It also passes localhost, where no Access
   exists to mint a token.
2. **Character: owner / GM** — `characterAccess()` lets a character's
   `player_email` or its campaign's `gm_email` write it. Anyone authenticated
   may read it, with two exceptions that answer as if the character did not
   exist: an NPC (`kind = 'npc'`) to anyone but its campaign's GM
   (`isHiddenNpc()`), and a deleted character, or one in a deleted campaign, to
   everybody.

   Endpoints reach it through **`requireCharacter(request, env, id)`**, which
   returns `{ res }` to return or `{ email, access }` to use — the same shape
   `requireAdmin()` uses. Pass `{ write: false }` for a read. The order within
   it is load-bearing: **404 before 403**, so probing ids cannot distinguish a
   character that is not yours from one that does not exist.
3. **Campaign: member / GM** — `campaignAccess()` makes a person a **member**
   if they are the GM or own a non-deleted character in the campaign; there is
   no membership table. Members may write (`canWrite` is membership), and
   `isGm` is returned separately for the actions that stay GM-only. A deleted
   campaign is not found by anybody.

   Endpoints reach it through **`requireCampaign(request, env, id)`**, again
   404 before 403: `{ gm: true }` refuses anyone but the GM, `{ write: false }`
   stops after the existence check. **`requireMember()`** is the default guard
   under a name for member-only reads; the campaign's currency, handouts, items,
   images, NPCs and NPC portraits GET through it. The campaign's own GET
   is open to anyone authenticated, but strips `gm_notes` unless the caller is
   the GM.
4. **Admin** — `isAdminEmail()` compares the identity against the `ADMIN_EMAIL`
   environment variable and **fails closed** when unset. Admin gates
   the catalog editor's endpoints (`catalogs/rows`, `catalogs/duplicates` and
   `catalogs/redirects`), which touch global catalogs rather than one campaign,
   and the read-only `admin/audit`. It gated both in-app importers until they
   were retired.

Clients hide controls they cannot use, but the server enforces independently —
the UI check is a convenience, never the boundary.

---

## One place composes a class

Turning a character's classes into the thing it is played as takes ten steps,
and the order matters:

1. **apply each class's variant** — a Dragon hatchling is not an adult
2. **land an ability's pool base** — on the half, race or occupation, whose option states it
3. **compose race with occupation** — into one class-shaped object
4. **fill in the core pools** — the hit points and S.D.C. a class leaves out
5. **keep the O.C.C. skill penalty** — the occupation's, which step 3 drops
6. **fold in the chosen MOS** — its skills join the O.C.C. skills
7. **fold in the chosen totem** — after the MOS, so its +10% sees an MOS skill
8. **fold in chosen abilities** — powers the player picked from a class's list
9. **fold in rolled psionics** — a tier the character rolled, not one the class declared
10. **add the skills' bonuses** — last, and only when the caller supplies the catalog rows

Six places did this by hand: the class loader, the sheet's endpoint, the
stage-change endpoint, the admin audit, and the wizard twice. They agreed only
by luck, and each time a step was added, all six had to learn it.

Adding the O.C.C. step meant touching all six. Adding the psionics step meant
touching all six again — and **one was missed**, so the sheet showed a rolled
major psychic a save target of 15 where the level-up path correctly had 12. That
bug is why [`js/compose.js`](js/compose.js) exists.

```js
composeClass({ rcc, occ, character })
```

What still differs per caller is how a class is **fetched** — some await D1, the
audit reads a preloaded map, the sheet's endpoint tolerates a retired class, the
wizard has them in memory. That part is genuinely different and stays at the call
site. What is identical everywhere is what to do once you have them.

A smoke check fails the build if any source file calls `combineClasses(`
directly, because that is what re-implementing the sequence looks like. It scans
every page script, every module under `js/`, and every function, exempting only
the two files the sequence is built from: `parser.js`, which declares
`combineClasses`, and `compose.js`, which is the one legitimate caller.

## Hit points and S.D.C. come from the core rules

Most class pages print neither. That is not an omission — p.18 states both
once, for every character, and a class page only speaks up when its O.C.C.
differs from the standard:

| | base |
|---|---|
| hit points | the **P.E. attribute** plus 1D6, and another 1D6 per level |
| S.D.C. | **3D6** for men of arms, **1D6** for practitioners of magic, scholars and everyone else |

The app used to read that silence as "this character has none" and store
`hp_max` NULL. About half of the published classes state no hit point
formula, so this was the common path, not an edge case — two Priests of Light
reached production with no hit points and no S.D.C., and nothing on the sheet
suggested anything was missing.

So [`js/compose.js`](js/compose.js) fills both in when a class states neither.
A class that states its own formula always wins; the default only fills a gap,
and an M.D.C. being is left alone because it tracks M.D.C. **instead** — there,
silence really is the statement.

### Which classes are men of arms

A class that prints no S.D.C. formula says which group it is in, in its own
frontmatter: `men_of_arms: true` (3D6) or `false` (1D6), read off the section
headings in the book. `category` only separates O.C.C. from R.C.C., so it cannot
say this. Until 2026-09-25 the grouping was a map in `js/compose.js`, which every
class import appended to; its entries and their reasons moved into the classes
with `db/~001-men-of-arms-frontmatter.sql`.

The **occupation** decides it, not the race: what makes a character a man of
arms is the job, so a dragon that took a Merc Soldier rolls the soldier's 3D6.

A class that states no S.D.C. and no `men_of_arms` gets **no S.D.C. at all**
rather than a guessed 1D6, which would quietly under-roll every new man of
arms. Smoke and regression both fail on such a class, so adding one forces the
decision instead of hiding it. A class that prints its own formula needs no
line.

**Two games do not read that line.** Dead Reign rolls one flat formula for every
O.C.C. (`CORE_SDC_BY_SYSTEM` in `js/compose.js`). Beyond the Supernatural asks
the character: a military, police, detective or athletic background rolls 3D6 and
any other 2D6 (p.10). The wizard asks it on the Occupation step, or on the Race
step for a class that takes no education, and stores the answer in
`bio.sdc_background`. A military Educational Level states 3D6 and keeps it
whatever is answered. The rule is `SDC_BACKGROUNDS` in `js/class-keys.js`.

Characters already saved without pools were repaired by
[`db/backfill-core-pools.sql`](db/backfill-core-pools.sql), which rolls them
the way the wizard would have at creation. It skips M.D.C. beings, anyone
above level 1 ("+1D6 per level" needs one die per level, which a single
UPDATE cannot express), and any class it cannot classify.

---

## The scripts at the repo root

The README's file map covers `apps/character-creator/`. These live one level up
because they are not app code - they talk to D1, to books, or to the repo
itself.

```
scripts/
├── d1-apply.mjs            Apply .sql to --local or --remote, in sorted order.
│                           Refuses non-ASCII, honours `-- local-only`, and
│                           enforces each script's read-back assertions - in a
│                           scratch replay before applying, and on the target after
├── d1-gate-lib.mjs         Whether a --remote apply may go: its files are on
│                           main, or in a green pull request at this commit
├── d1-query-lib.mjs        One statement, one line, rows back. The banner-skip
│                           and buffer size that every caller needs
├── d1-backup.mjs           One JSON file per table, on disk, because
│                           `wrangler d1 export` REFUSES this database — one
│                           fts5 virtual table makes the whole of it
│                           un-exportable. Derives what to skip rather than
│                           naming it. See docs/operations.md Recovery
├── d1-backup-weekly.mjs    All three databases into a dated folder outside the
│                           repo, newest 8 kept; --check fails past 8 days.
│                           Also mirrors the R2 bucket, new keys only
├── ofd-refresh.mjs         Snapshot the Open Filament Database into ff_brands
│                           and ff_filaments — FilamentForge's catalog. The app
│                           reads the snapshot; only this script talks to OFD
├── ofd-refresh-lib.mjs     Its deterministic half — CSV in, ASCII SQL out —
│                           so FilamentForge's smoke test can run it
├── msh-extract.py          Marvel Heroes' power texts, from the Ultimate Powers
│                           Book PDF into the gitignored .cache/msh/, for
│                           msh_power_text. Never committed: see that app's README
├── audit-citations.mjs     Which live classes cite which audit finding, and
│                           which of those passages describe an app LIMIT that a
│                           taken finding may have lifted. Retired citers are
│                           listed apart, not dropped. Parses no outcome notes
│                           and sets no exit code, deliberately
├── drift-check.mjs         Repo vs live database: migrations, data scripts,
│                           tables, columns, classes, and an advisory citation
│                           check against every cached book books.json knows
├── deploy-sweep.mjs        Did anything merged actually SHIP? TWO halves, because
│                           the site deploys two ways. Pages: the last twenty
│                           merge commits on origin/main, naming any whose
│                           check-run is not success or that has none at all -
│                           65 consecutive merges once failed with a perfectly
│                           clear signal nobody read. Then the Worker,
│                           table-room, which a merge does
│                           NOT deploy and which therefore has no check-run. It reads the GIT_SHA binding off
│                           the live Worker and answers with git log, falling back
│                           to a timestamp compare only when that binding is absent
│                           - and saying which. Report only, no exit code
├── deploy-sweep-lib.mjs    The half of deploy-sweep that decides: a commit with no
│                           check-run, or one stuck pending, is lost only if
│                           nothing newer deployed - a build publishes the
│                           whole root. Pure, so smoke drives it
├── deploy-table-room.mjs   The ONE way to deploy table-room, The Table's live
│                           room. Always passes --var GIT_SHA, because the flag was
│                           documented in bold and a 2026-09-02 hand deploy dropped
│                           it anyway, and refuses a dirty tree, because a sha that
│                           names a commit whose content did not ship is worse than none
├── deploy-worker-lib.mjs   The body both deploy scripts share. One script per
│                           Worker, never a --worker flag: a forgotten flag would
│                           deploy the OTHER Worker, successfully
├── sourcebooks.mjs         The hub's Sourcebooks pages: every book whose data is
│                           in the app, per system, built from the surveys and
│                           registries. Run it after a book PR; each group's
│                           smoke suite fails on a stale list (--check)
├── menu-check.mjs          Does a new claim about ANOTHER file say where it was
│                           read? Every false premise on SHIP-PR-AUDIT was that
│                           one shape, and audit-menu already carried five rules
│                           that would have caught them. Flags the phrasing, not
│                           the truth - a backticked path is NOT a citation.
│                           Runs in CI on the lines a PR ADDS, so no existing
│                           menu is retrofitted
├── retro-check.mjs         Does a class DENY a key it already carries? The data
│                           is right, so nothing fails; only the sentence is
│                           false, and it tells the next reader not to try. NOT a
│                           capability-vs-date diff - that is 11% precision,
│                           because every capability here has a meaningful unset
│                           default. Reports only, NO exit code, and it fires
│                           every regex at a specimen of the defect first, so a
│                           quiet pass cannot be mistaken for a broken matcher.
│                           RETRO-AUDIT R8
├── catalog-match-lib.mjs   Matching a book's names to the catalog's. Exact
│                           first; a relaxed match only when unambiguous on
│                           BOTH sides. See below - do NOT merge this with
│                           catalog-merge.js
├── catalog-diff.mjs        That, behind a CLI: disagree / missing / matched /
│                           extra, plus the vocabulary warning
├── catalog-inserts-lib.mjs Which catalog keys two data scripts insert with
│                           DIFFERENT values, where OR IGNORE drops one row
│                           silently. Read by smoke's "Catalog rows inserted
│                           by two scripts", which carries the baseline
├── insert-conflicts.mjs    What each baselined conflict cost: replays the
│                           inserts in filename order, then compares the winner
│                           with a clean build (--build, from rebuild-local.mjs)
│                           and production (--remote). Read-only
├── repo-vs-live.mjs        Can the repo rebuild the live catalog, row for row?
│                           Builds from scratch and diffs the NAMES, then every
│                           COLUMN of the rows whose names match. A missing or
│                           extra row exits 1; a wrong VALUE is reported and
│                           exits 0, because the value comparison began life
│                           with 413 findings
├── rebuild-local.mjs       The same build in ~20 seconds instead of an hour,
│                           one file at a time so a failure names its file.
│                           node:sqlite, not workerd - a DEVELOPMENT tool;
│                           repo-vs-live.mjs stays the authority
├── bestiary-sql.mjs        A book's reconciled creature / notable-NPC JSON to
│                           ONE data script: columns from db/schema.sql checked
│                           against the migrations, creatureFormulaGaps, ASCII,
│                           an 8-word copy check of the prose fields against
│                           the cached book, 50-row INSERTs, read-backs, the
│                           data_script_runs footer. Opt-in; never overwrites
│                           a script. --self-test plants a copied sentence
├── vessel-sql.mjs          Reconciled vehicle JSON, with its locations and
│                           weapons lists, to ONE data script over vehicles,
│                           vehicle_locations and vehicle_weapons. Refuses a
│                           Main Body that disagrees with mdc_main_body.
│                           Opt-in; never overwrites a script; --self-test
├── rows-sql.mjs            The same for flat rows - spells, gear, skills,
│                           psionic powers, enchantments - keyed on name or
│                           slug, never an id; INSERT OR IGNORE, so a held row
│                           is left as it is
├── class-fix-sql.mjs       Finished class markdown to ONE script that replaces
│                           each class whole, guarded on a sentence of the old
│                           text and its exact stored length (--remote reads it
│                           from production). Refuses markdown that does not parse
├── sql-gen-lib.mjs         What those three share: the column reader, the
│                           refusals, batching, read-backs, the footer
├── readback-lib.mjs        A data script's read-back assertions (`AS assertion`,
│                           `AS got`, `AS want`) and the scratch replay that
│                           evaluates them at the script's own position, which
│                           d1-apply runs BEFORE applying anything
├── trace-row.mjs           Replay a rebuild and print every file that changes
│                           ONE row. Finds the guard that matched nothing
│                           because an earlier script renamed its string
├── source-coverage.mjs     Can what SHIPPED still be traced back to a cached
│                           page? Every class and catalog row bucketed
│                           traceable / not-a-book / no-source-book /
│                           no-page-range / unknown-book / not-cached /
│                           outside-cache, plus the importer stub backlog.
│                           Advisory, always exits 0 - the caches are
│                           gitignored and a clean clone traces nothing.
│                           --values asks the NEXT question: is the number
│                           printed on the page the row cites? Gear
│                           numerics only, and every miss is classed late /
│                           early / absent, because a short citation on an
│                           entry that straddles a page break is a different
│                           defect from a wrong value
├── same-spell-lib.mjs      Comparing a spell to the row it is a RETELLING
│                           of, for `spells.same_spell_as`. Pure, so the
│                           smoke test pins it against fixtures taken from
│                           the real rows. Compares the NUMBERS rather than
│                           the prose: two books describe one spell in their
│                           own words, and metric conversions round
│                           differently
├── source-coverage-lib.mjs Its pure half: one source_book string in, one
│                           bucket out, so the smoke test pins the bucketing
│                           against a fixture and never against live caches
├── source-book-lib.mjs     Composing the `source_book` a row is written
│                           with: the book resolved through books.json
│                           rather than taken verbatim, the pages
│                           normalised to `p.N-M`. Lived under
│                           `functions/_lib/` until its JSON import broke
│                           every production deploy for two days - Pages
│                           compiles every file under functions/, and its
│                           esbuild cannot read an import attribute. It
│                           had no route calling it by then; see its header
├── ocr-book.py             Cache a sourcebook into .cache/books/<slug>/ - the ONE
│                           front door, either kind of book. A text layer is
│                           detected and read through read-columns.py (no OCR,
│                           no cost); a scan is rendered and OCR'd at --psm 3
│                           with geometry and a Palladium wordlist. --probe
│                           says which it is and writes nothing
├── ocr-fields-lib.mjs      Typed readers for the numbers OCR gets confidently
│                           wrong - `Ibs`, `18.000`, `LS.P.` See below
├── palladium-words.txt     That wordlist. Committed; the OCR output is not
├── read-columns.py         Read a multi-column page in READING order, from a
│                           PDF that HAS a text layer. Columns found by gap,
│                           not by an assumed count. A CLI for reading a page
│                           range straight out of a PDF, and the reader
│                           `ocr-book.py` imports for its text-layer path -
│                           imported, never copied
├── parse-pf-spell-index.mjs        The Palladium Fantasy book's two spell
│                           authority tables, reconciled against each other
├── parse-pf-spell-descriptions.mjs Stat block and prose for named spells out of
│                           the same book's description pages
├── class-check.mjs         One class file, against the parser the app uses
├── class-check-lib.mjs     Its pure half, so the smoke test can call it
├── class-tags.mjs          Backfills authored class tags one system at a
│                           time: --suggest writes a review table of guesses
│                           from production, a person edits it, --emit turns
│                           it into a guarded ~NNN- data script
├── class-tags-lib.mjs      Its pure half: the review table and the script
├── new-class.mjs           A commented starting point for writing a class BY
│                           HAND, occ or rcc. The template it prints is the one
│                           the retired importer carried; this is its front
│                           door. Everything it prints parses as-is, so
│                           class-check is clean before you write a word
├── extract-class.mjs       One class out of a cached book, into a DRAFT .md.
│                           The backend half of what import.html used to do:
│                           printed page range in, cached OCR text (not a PDF
│                           slice) to the model, markdown out, metered to
│                           claude_usage. REFUSES a page whose cached text is
│                           a few bytes - that is a full-page illustration,
│                           and sending it is how a class loses a third of
│                           itself. Drafts only; class-check is the next step
├── extraction-prompt.mjs   The class extraction prompt, and the schema it
│                           documents. ONE system prompt, for cached text whose
│                           columns are ALREADY resolved and must not be
│                           re-ordered. A second, for a PDF page image, went
│                           when the in-app importer did - its header says so
├── books.json              The book registry: one entry per sourcebook the
│                           catalog cites, keyed by its .cache/books slug. The
│                           canonical title, every OTHER spelling production
│                           actually contains, the source PDF, the last printed
│                           folio and the printed-to-cache page offset. The last
│                           two gate the citation check: a cache shorter than
│                           the BOOK is not consulted, whatever its PDF held
├── books-lib.mjs           Reading it, and cacheCoverage - is this cache long
│                           enough to be believed? The title matching is in
│                           class-check-lib.mjs, which stays free of file I/O
├── book-registry-module.mjs  Writes js/book-registry.js from books.json: the
│                           titles and spellings as a module the Codex route
│                           can import, since Pages bundles nothing from
│                           scripts/. Run it after any books.json change;
│                           --check exits 1 on a stale copy, and smoke runs it
├── book-rows-lib.mjs       Rows citing each book, per table, for the
│                           `**Rows citing this book:**` line every survey
│                           carries; test/regression.mjs checks each one
│                           against a clean build
├── build-local-d1.mjs      A local D1 built from the repo, from nothing, into
│                           any directory: schema, seed, every data script, one
│                           wrangler call. regression.mjs and book-worktree.mjs
│                           both use it, so a clean build means one thing
├── build-preview-d1.mjs    The same clean build into the three *-preview D1s,
│                           --remote: drops everything first, loads no player
│                           data, refuses any name not ending in -preview
├── book-worktree.mjs       One worktree per book, beside the main checkout: its
│                           own local D1 built fresh, the OCR cache and D1 env in
│                           its settings.local.json, memory linked. --remove
│                           refuses on any junction inside the tree
├── group-worktree.mjs      One worktree per group of apps (palladium, marvel,
│                           tools), set up the way a book's is, so sessions
│                           on different groups never share a tree
├── worktree-lib.mjs        The setup and the guarded removal both worktree
│                           scripts share: own local D1, env in the tree's
│                           settings.local.json, memory linked
├── ground-truth.mjs        What is TRUE right now, to check a memory or a
│                           handoff against: origin/main, every worktree
│                           (pushed, merged, LOCAL ONLY, uncommitted), stray
│                           branches, open PRs with a CI verdict, running dev
│                           servers, junctions to unlink before a removal.
│                           Read-only but for a fetch. A probe that fails
│                           prints UNKNOWN and the run exits 2
├── book-board.mjs          Where every book stands and who is on it: survey
│                           status and rows, worktree, <slug>- branches, open
│                           PRs; --remote adds production's rows per book.
│                           Read-only, reports only. --merge-check is the
│                           check before merging a batch (next entry)
├── merge-check-lib.mjs     Will the open PRs merge TOGETHER: the order (a PR
│                           carrying another's commits goes after it), a trial
│                           merge of all of them at origin/main in a throwaway
│                           tree, --tests runs CI's suites on that tree and
│                           --remote traces what production has that it does
│                           not to the worktree or branch holding it. Exits 1
│                           on a conflict, a red suite, an unexplained drift,
│                           or GitHub moving while it ran (re-run it then)
├── agent-usage.mjs         Which subagent has been spawned how often, from
│                           this machine’s session transcripts. Reads nothing
│                           in this repo, and nothing gates on it. The block
│                           is named `Agent`, not `Task`, and the dedupe key
│                           is the block id - both rules are in its header,
│                           because this measurement has been hand-built
│                           three times and two of the three got one wrong
├── groups.mjs              Which group owns a path or a table - Palladium,
│                           Marvel, tools, or shared - as the file at the
│                           repo root, groups.json, says. --check holds that every file
│                           and table has one owner, and runs in CI on every
│                           pull request
├── readme-section.mjs      One section of this README by heading, bounded by
│                           the next heading of ANY depth; no arguments prints
│                           the heading index. The alternative kept being the
│                           whole file, which is working memory nobody needs
├── q.mjs                   One ad-hoc question to D1, from a shell. The
│                           alternative kept being a throwaway `node -e` that
│                           got the Windows quoting wrong a new way each time.
│                           `--batch file.sql` runs many statements in ONE
│                           wrangler invocation, numbered results back.
│                           --local or --remote is REQUIRED; no default
└── sql-statements.mjs      Splitting SQL for wrangler, which truncates a
                            --command at the first newline
```

**The table is pinned by the smoke test.** `read-columns.py` and
`ocr-fields-lib.mjs` both lived here undocumented for several PRs - the first
arrived with the Knight import and is now the whole basis of every Palladium
Fantasy extraction. A file map that quietly stops being a map is worse than
none, so a check fails on a script this list does not name and on a name that
no longer exists.

## A row can say where it came from

`source_book` normally names a book and a page. Twenty-three gear rows instead say:

```
Web reference (not book-verified)
```

That is not a placeholder waiting to be tidied. It is the honest value, and
it exists because the alternative was worse: naming a page nobody checked.

The reason is a near miss. The first stat block found for the Glitter Boy gave
820 M.D.C. and a 40 million credit price, and was only obviously wrong because
that page declared itself homebrew. The official figure is 770. Nothing about
the numbers themselves said which was which.

**And on 2026-09-09 the rule fired exactly as designed.** Rifts Ultimate
Edition printed 71-72 turned out to stat the Glitter Boy in full, and all seven
of the figures this row had stored from the web - 770 main body among them - are
printed there verbatim. The row is now cited to that book, and the one number the
book contradicted (a 20-year nuclear charge against the printed 25) was corrected
in the same script. **The marker did the job this section claims for it: the book
correction knew what it was overwriting.** See `BOOK-INGEST-AUDIT.md` F41.

This count said *Forty* until that day and measured **28**. `F46` then found three more of them in Rifts Ultimate Edition - the C-18 laser pistol on printed 257, Cyber-Armor on 65 and the hatchet on 56 - so it is **24** now. `F47` then found the hand axe too, on printed 99, so it is **23** now - and **not one of those 23 carries a combat number any more.** The rule the estimate tier states explicitly now happens to hold for the web marker as well, by searching rather than by fiat.

So the rule for anything transcribed from the open web:

- **`source_book` says the source was the web**, in those words, so a reader
  can tell a checked row from an unchecked one at a glance and a book
  correction knows what it is overwriting.
- **Uncertainty goes in `description`**, where a player reads it, not into a
  number that then looks like fact. The Dog Pack riot armor says its M.D.C. is
  for one pattern and that others differ; the air filter says two sources
  disagree on its price; the small mallet says its figures are a claw
  hammer's, because no mallet is priced anywhere findable.
- **A range stays a range.** Where a source gives one, the column holds the low
  end and the description gives the span. A backpack is "100 to 200 credits",
  and writing 100 alone would read as precision the source does not have.
- **What cannot be confirmed is left a stub.** Clothing, traveling clothes and
  food rations are still unpriced because no Rifts pricing for them exists on
  the open web — food and drink pricing is absent from most of the books
  outright. Inventing a number there would be inventing a rule.

Every data script that writes web-sourced values says so in its header too, so
the provenance survives in `db/` as well as in the row.

### A third tier, for what nothing publishes

Some things have no published price anywhere. The equipment chapter prices
no clothing — its alphabetical list runs straight from Cigarettes to Compass
to Cross/Crucifix — and no food at all. The open web has none either, and what
it offers for Palladium Fantasy is a generic fantasy list in gold that only
"references Palladium as a baseline", or pages that declare themselves
fan-made.

Those rows carry:

```
Estimate - no published price found
```

Grep for it to find every value in the catalog that **no source stands
behind**. A stub with no price cannot be bought at a table; a marked
estimate can, and is replaced the moment a real page turns up.

**Only things that cannot change a roll are estimated.** No estimated row
carries M.D.C., damage or an armour rating, and the smoke test enforces it.
A guessed price is a shopping inconvenience; a guessed damage die decides
fights and is indistinguishable from a real one once it is in the table. So
the weapons, the armour, the Juicer's drug harness and the Techno-Wizard
weapons stay stubs until a book says otherwise.

Weight is left NULL on estimated rows for the same reason. Cost at least has
the book's own scale to anchor against — a bedroll is 30 credits, a heavy
blanket 20 — but a weight would be invention with nothing behind it, and
encumbrance is what it would quietly affect.

---

## Local development

Run from the repo root. There is no build step.

```bash
npx wrangler d1 execute DB --local --file db/schema.sql
npx wrangler d1 execute DB --local --file db/seed-catalogs.sql
npx wrangler pages dev
```

The app is served at <http://localhost:8788/apps/character-creator/> — the path
mirrors the repo layout, because `pages_build_output_dir` is the repo root and
nothing rewrites it. `/character-creator/` is *not* the URL; it silently returns
the workshop landing page, since Pages falls back to the root `index.html` for
paths it cannot match.

**8788 is a convention, not a reservation, and a second checkout makes it a
trap.** Three separate audits found it already listening and moved to another
port: `UI-AUDIT.md` (*"which belongs to another worktree"*), `BULK-AUDIT.md`
(ran on 8801), `ISBN-AUDIT.md` (*"already listening, owned by another
process"*). The failure is not the collision — `pages dev` says plainly that the
port is taken. It is what happens when you *do* get 8788 and it is serving
**another worktree's** code: the page loads, it looks like your app, and it is
not. Verification then passes against something you did not write.

So before trusting anything you see there, confirm the page carries a string
your branch added. A screenshot proves nothing about which checkout produced it.

A database created before the `db/migrations/` files existed also needs those,
once each — see [Production configuration](docs/operations.md#production-configuration).

**`seed-catalogs.sql` seeds the three classes as they were originally written,
not as the rules audit corrected them.** The corrections live in
`apps/character-creator/db/fix-*.sql` and `apply-*.sql` and have to be applied on
top, or you are developing against class definitions the audit found wrong — see
[Data scripts](docs/operations.md#data-scripts). Each guards on the text it replaces, so applying
them to an already-corrected database does nothing.

Optional character/campaign test rows:

```bash
npx wrangler d1 execute DB --local --file apps/character-creator/db/seed-dev.sql
```

**Apply that one with plain `wrangler`, as above — not through `d1-apply.mjs`.**
That script skips any file carrying the `-- local-only` marker on **both**
targets, printing the skip, whether the file arrived through a glob or was
named outright.

The `--remote` half has always been true and protects production. The `--local`
half is newer and protects the RUN: `seed-dev.sql`'s inserts are unguarded, it
sorts well down the glob, and the gear row it inserts has already been created
by an earlier script by the time a glob reaches it — so it fails on the FIRST
pass from an empty database, not on a second. `d1-apply.mjs` stops at the first
failure, so that one file used to strand **everything that sorts after it**:
`shifter-spells-per-level.sql`, `untag-cross-system.sql` and every `z`-prefixed
correction in the repo, across all seventeen tiers. See
[REBUILD-AUDIT.md](REBUILD-AUDIT.md) F1.

**No count is quoted here on purpose.** This sentence used to say *"sorts 264th
of 295"* and *"the **31** that sort after it"*; on 2026-09-21 it was 599th of
759 with **160** after it, and both numbers had been wrong for long enough that
nobody could say when they stopped being right. Nothing pins them — they are
prose, not one of the counts `test/regression.mjs` reads out of this file — so
they rotted silently. The shape of the failure is the durable part and the
tally is not: it moves with every import.

Smoke test (parser + schema):

```bash
node apps/character-creator/test/smoke.mjs
```

End-to-end regression — slower, and the one that exercises **requests**:

```bash
node apps/character-creator/test/regression.mjs
```

It builds its own D1 in a scratch `--persist-to` directory from `schema.sql`,
`seed-catalogs.sql` and every data script, boots `wrangler pages dev` on a
**free port the OS picks for that run**, so your own dev server and another
worktree's run can both stay up, then drives the real endpoints:
the wizard's boot calls, a campaign, a validated character, inventory (added,
updated, soft-removed, and the refusals), XP crossing a threshold, a confirmed
level-up, play events with an undo, journal, drafts, paging and the admin audit.
It deletes the scratch database afterwards and never touches yours.

**It refuses to test a server it did not start.** Until 2026-09-17 it took a
fixed 8799 and accepted any 200 from `/me`, so a stale `workerd` left on that
port by another worktree's run answered for it, and the suite reported *that*
tree's catalog counts and a block of FAILs as a regression in this one. Now it
writes a per-run marker row into the database it builds and does not start
until the answering server returns it; `REGRESSION_PORT` pins a port, and a
pinned port that is taken is refused before anything is built, naming the
process that holds it. `play-flow.mjs` does the same (`PLAY_FLOW_PORT`). See
`test/dev-server.mjs`.

**This is the layer `smoke.mjs` does not cover.** That suite proves the parser,
the dice and the composition rules are right, which is not the same as proving a
request works. The fresh-database bug — two columns missing from `schema.sql`,
so `/catalogs` 500'd — passed every one of its 768 checks and would have failed
here on the first run.

Copy `.dev.vars.example` to `.dev.vars`. Set `ANTHROPIC_API_KEY` to exercise
the campaign Ask and the NPC sweep locally, and `ADMIN_EMAIL=dev@localhost` for
the catalog editor. `.dev.vars` is gitignored. To test owner/GM rules, send an explicit
`Cf-Access-Authenticated-User-Email` header.

### Checking a class before it lands

No class is extracted in the app: `import.html`, the page that did it, was
retired unused. A class is transcribed by hand from its book's cached pages, or
drafted from them by `scripts/extract-class.mjs` and corrected, and ships as a
`db/*.sql` data script. [`docs/importing-from-pdfs.md`](docs/importing-from-pdfs.md)
has the route.

That path once had no validator. The frontmatter contract lived in `js/parser.js` and
the catalog cross-reference lived on the server, so writing a class by hand
meant applying the script to find out whether it was right:

```bash
node scripts/class-check.mjs draft.md
node scripts/class-check.mjs apps/character-creator/db/add-mystic-class.sql
```

It parses through `parseClassMarkdown` and cross-references through
`crossReference` — the parser the app itself loads a class with, and the
catalog lookup the retired importer's `import/recheck` and Confirm used, not
reimplementations. A checker that agreed with the app *most* of the time would
be worse than none: you would iterate against it, get a clean run, and still
ship a class the app reads differently.

Given a `.sql` file it reads the markdown back out of the `imported_classes`
INSERT, so the artifact that actually ships is the one checked, and it repeats
d1-apply's ASCII/CRLF pre-flight early — at apply time those findings mean
coming back to the file cold. It prints the stub SQL for missing catalog rows in
the form the data script wants, with the `char(8212)` splice already in place.

`--remote` checks against production, `--no-catalog` skips D1 entirely. Unlike
`d1-apply.mjs` it defaults its target (`--local`), because that script refuses to
guess only where an accidental `--remote` would *write*.

#### `--field-sources`

The free-text fields — `starting_money` and the equipment prose — are the
fields no test pins, and both on-record transcription errors were the same
shape: a value read from a paragraph that continued past a page break the
reading stopped at (fixed in PR #280). `--field-sources` traces those fields
back to the page-addressed OCR cache under `.cache/books/<slug>/txt/` and
prints the lines each value was drawn from — and whenever a source span ends
near the bottom of its page, the first lines of the *following* page, which is
where the missing half of a broken paragraph lives. Entirely offline and
deterministic; it skips the D1 catalog pass.

The cached book is matched from `source_book` — first against
`scripts/books.json`, which lists each book's canonical title and every other
spelling production actually contains, then by the two older heuristics (the
slug as an initialism of the title, or the manifest's PDF name). `--book
<slug>` overrides. A registered book with no cache here resolves to *nothing*
rather than to the nearest-looking cache. The page window
comes from the title's `p.N-M` suffix, and the printed-page → PDF-page offset
is READ, not re-derived: `--offset <n>`, then `scripts/books.json` (which
answers per printed page, because `pf`'s offset is +1 for printed 1-16 and +2
after), then the cache manifest, then a majority vote over the bare page numbers
the pages show, then 0 — and it prints which. A disagreement between what is
recorded and what the pages vote is advisory: it is the signature of a re-cached
book or a page duplicated in the scan, and it never changes the exit code. When the window
matches nothing, it names the strongest-matching pages elsewhere in the book,
which is what a wrong offset looks like from inside the window. It reads best
right after transcribing: seeing a neighbouring class's Money paragraph beside
the one you used is exactly the check that the figure came from the right stat
block.

**Errors and pre-flight failures set the exit code; warnings and unmodelled keys
do not.** They are judgement calls, and a script that exited non-zero on them
would train you to stop reading the output.

#### Unmodelled keys

A top-level frontmatter key the app does not read parses cleanly, stores
cleanly, and then does nothing at all — which is how a class ships looking
complete. The list of keys the app reads is `CLASS_KEYS` in `js/class-keys.js`.
The checker lists any key outside it under `UNMODELLED`.

It is a decision, not a defect, and both answers are legitimate: move the
mechanic into the body as prose so the class can ship now, or model it —
`parser.js`, `validate-character.js`, `compose.js`, the wizard, the sheet, a
smoke case, and `CLASS_KEYS`. The Godling's occupation-demanding Magic Powers
and the staged-R.C.C. `variants` block both started as exactly this shape.

The smoke test asserts every shipped class comes back with no unmodelled key, so
`CLASS_KEYS` going stale fails loudly rather than turning the check into noise.

---
