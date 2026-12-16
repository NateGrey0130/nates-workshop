# Rifts Coalition Wars: Siege on Tolkeen 3 - Sorcerers' Revenge — survey

**Status:** `imported` — the plan is done: batches 1-4 in, 27 notable NPCs (17-55) and the Shadow Dragon creature (109-112). Batch 5 was ruled out; what was left on purpose, and the rulings taken, are under *Extraction plan*. (2026-12-16)

**Rows citing this book:** notable_npcs 27, creatures 1

Slug `siege-on-tolkeen-3`. Cached 2026-12-14 from
`Rifts - Siege on Tolkeen 3 - Coalition Wars - Sorcerers_ Revenge.pdf`,
114 PDF pages, **text layer**. First printing October 2000, copyright 2000
(cache p003). The copyright page titles the book Rifts Coalition Wars:
Chapter Three; the title page (cache p004) prints Siege on Tolkeen Three and
Sorcerers' Revenge. The cover and "Coming Soon" list call the series Coalition
Wars One to Six.

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

## Page offset

The slug is not yet in `scripts/books.json`; the value below is the manifest's
measurement, checked by hand, and is the value to register.

`page_offset: 1`, `printed_pages: 112` - cache file page = printed folio + 1,
so printed folio F is `p<F+1>.txt` and `read-columns.py <F+1>`. No exceptions.

Checked by folio at printed 4 and 5 (renders of cache p005 and p006), and in
the cache text at printed 29, 49, 51, 59, 63, 89, 111 and 112. Cache p001 is
the cover and p114 the back cover (one image each, no text). The last folio is
112 on cache p113.

Manifest: no welded pages. Glyph-corrupt: cache p004, p005, p067, p096 (one or
two glyphs each; p005 is the Contents page, read from a render). Letters in
digit slots on 29 pages (cache p011-p113): read `!D4xlO` as 1D4x10, and read
any number that will be stored off a render.

## The book's authority tables

| page | table | states |
|---|---|---|
| **4** | Contents | every section and every named NPC with its page; read from a render |
| **5** | Quick Find, and Notable Tolkeen Guerilla Squads | an alphabetical second index by topic, with each NPC's class or race beside the name; the squads list gives each squad's page and whether it is good or evil; read from a render |

The Contents is the more valuable: it lists all 27 NPC entries by name and
agrees with the headings found in the body. The Quick Find agrees with it on
every page number the two share.

The book prints **no experience table**. Its three R.C.C.s are races that take
an O.C.C. and use that O.C.C.'s ladder. Nothing in the book carries a level or
a price that is stated twice, so every figure is printed once and is
transcribed, not reconciled.

## Inventory

Counted by structure over all 114 cached pages (label scan for `Alignment:`,
`R.C.C. Skills`, `O.C.C. Skills`, `Attribute Requirement`, `P.P.E.:`,
`M.D.C. by Location`, `Mega-Damage:`, `Payload:`, `Crew:`, percentile rows),
then headings on each hit page.

| section | printed pages | what is there |
|---|---|---|
| Opening fiction and reports | 6-8 | prose only |
| New D-Bees | 8-15 | 3 R.C.C. blocks: Auto-G 8-12 (abilities 10-11, stat block 11-12), D'norr Devilman 12-14, Larmac 14-15 |
| Tolkeen's Most Notorious | 16-55 | 6 squads; 24 named NPC stat blocks, 3 generic Simvan rank blocks, 3 mount stat blocks |
| The Vanguard | 55-60 | organization prose; Ernst Vinien 56 (no stat block); O.C.C. modification notes 60 (no class block) |
| Iron Juggernauts | 61-76 | 4 M.D.C.-by-location blocks with weapon systems; 1 hand-held TW weapon (63-64) |
| Adventure Generation Tables | 77-95 | percentile tables: disappearances, kidnapping, incidents, missing in action, random discovery, villain encounters, Coalition and Tolkeen encounters |
| Adventure Outline | 96-100 | one adventure (Prosek behind enemy lines); the impostor gets one line of stats on 98 |
| Blitzkrieg | 101-108 | campaign events and strategy, prose |
| Shadow Dragons | 109-112 | description 109-111; 1 creature stat block on 112 |

`Alignment:` labels: 33 in all - 3 R.C.C.s, 24 named NPCs, 2 of the 3 generic
Simvan ranks (the Throka block on 36 prints none), 3 mounts, 1 Shadow Dragon.
Pages 77-108 carry no stat-block label at all.

### Zero of these, and how that was checked

- **O.C.C.s: 0.** No `O.C.C. Skills`, `Attribute Requirement` or
  `Standard Equipment` label anywhere. The Vanguard notes on p.60 restrict
  members to four existing O.C.C.s (Ley Line Walker, Mystic, Techno-Wizard,
  Conjurer) and add four modification notes; that is a variant rule, not a
  class.
- **Spells: 0.** Every `P.P.E.:` hit is a line in an NPC or R.C.C. stat block.
  The Juggernaut section (p.61) sends the reader to Conversion Book One, the
  Rifts RPG and Federation of Magic for spells.
- **Psionic powers: 0.** `I.S.P.:` hits are stat-block lines; the Auto-G lists
  held powers by name.
- **Skills: 0.** No skill description block.
- **Stand-alone gear section: 0.** Weapon lines with `Mega-Damage:` and
  `Payload:` on pp.18-55 sit inside NPC kit and name Northern Gun, Triax,
  Wellington and Coalition models from other books.

### Notable NPCs (printed page of the stat block)

- 1st Calgary Volunteers (17): Sir Bokobo 17-18 (Cyber-Knight 7), Ghilmon
  18-19 (Aarden Tek Mystic 7), Tronk 19-20 (Grackle Tooth Operator 6), Yuryo
  21-22 (Yeno Commando 9), Chucklebones 22-23 (Greot Hunter Bounty Hunter 6).
- Caliber Street Irregulars (23): Musashi 24-25 (Kremin Cyborg 10, M.D.C. by
  location), El Cid 25-26 (Tirrvol Sword-Fist City Rat 7), Jitter 26-28
  (Quick-Flex Alien Gunfighter 8), Auger 28-29 (Vanguard Brawler 8), Thankless
  29-30 (Trimadore 6).
- Vultures of Tolkeen (30): Lord Murgesh 30-32 (Simvan Monster Rider 9), and
  three generic ranks with typical stats - Simvan Heska 33-34 (lieutenant,
  6th level stats), Simvan Guress 34-35 (sergeant, 4th level stats), Simvan
  Throka 36 (2nd level stats).
- The Jorukeva (37): Joromir 37-38, Rusemel 38, Keridu 39, Vallacon 39-40 -
  four human Warlocks, each 9th level (Water, Earth, Air, Fire).
- Kado and company (40): Major Jara Kado 40-42 (Ley Line Walker 9), Captain
  Talon Bircheley 42-43 (Techno-Wizard 6), The Revenant 44-45 (Mystic Knight
  8), Skeevo Challis 45-46 (Psi-Tech 5), Redmoon 46-48 (Loup Garou 4),
  Gr'tkkt 48-49 (Armored Slayer, M.D.C. by location, no level).
- The Dark Cabal (49): Lord Ultim 49-51 (Lord Magus 10), Lagouda the Hideous
  51-53 (Temporal Raider 10), Galvan Darkseed 53-55 (Necromancer 10).

Named with no stat block: Ernst Vinien (56), the two former Dark Cabal
members named on 51, the Auto-G impostor of the adventure (one line on 98),
Emperor Prosek and the Dragon Kings (typical figures only, 112).

### Creatures

- R.C.C. stat blocks: Auto-G 11-12, D'norr Devilman 12-14, Larmac 14-15.
- Mounts, each a single animal's block under its rider: Lord Murgesh's Fury
  Beetle 32-33, Heska Rhino-Buffalo 34, Guress Ostrasaurus 35-36. All three
  carry M.D.C. by location. The book spells the last one Ostrasaurus.
- Shadow Dragon 112 (description from 109): one block giving two tiers, the
  shadow of an ancient dragon and the shadow of an adult.

### Vehicles and their weapons

Warhawk Iron Juggernaut 61-65 (stat block from 63), Iron-Dragonfly Heavy Air
Juggernaut 68-70, Sea Viper Iron Juggernaut 70-74, Earthwake Iron Juggernaut
74-76. Each prints a full M.D.C.-by-location table (the Warhawk's has 10
lines), speeds, statistical data, numbered weapon systems and a spell list
with P.P.E. costs. Main body: Warhawk 770, Iron-Dragonfly 1210, Sea Viper
690, Earthwake 1187. None prints a price.

The Warhawk's TW Pole Arm, called Heaven's Light (63-64), is weapon system 1
of the Warhawk and has its own M.D.C. line (200); it is not sold or priced.

## Classes

### Playable R.C.C.s (3), pages 8-15

| class | pages | XP table |
|---|---|---|
| Auto-G | 8-12 | none printed; takes an O.C.C. and uses its ladder |
| D'norr Devilman | 12-14 | none printed; takes an O.C.C. |
| Larmac | 14-15 | none printed; takes an O.C.C. |

All three are **already published** as `auto-g`, `dnorr-devilman` and `larmac`,
and all three class markdowns already mention this book. No id collision to
solve; no class to add.

### Named, not defined here

Cyber-Knight, Mystic Knight, Lord Magus, Temporal Raider, Necromancer,
Psi-Tech, Loup Garou, Armored Slayer, Kremin Cyborg, Tirrvol Sword-Fist,
Quick-Flex Alien, Vanguard Brawler, Trimadore, Aarden Tek, Grackle Tooth,
Yeno, Greot Hunter and Simvan Monster Rider are each the class or race of one
NPC, and the book points to Rifts Canada, Coalition War Campaign, Sourcebook
One, Lone Star, Rifts England or Mystic Russia for them.

## Catalog diff

Run against **production** (`--remote`), 2026-12-14, with
`node scripts/catalog-diff.mjs --remote --table <t> --entries <names>.json`.
No row in `vehicles`, `notable_npcs`, `creatures`, `gear` or `spells` has a
`source_book` naming Tolkeen or Coalition Wars.

### notable_npcs: 27 missing, 0 false gaps

1024 rows; **matched 0, missing 28** of 28 names sent (the 27 stat blocks and
Ernst Vinien, who has no stat block and is not a gap). Near-matches checked:

| book | nearest held | verdict |
|---|---|---|
| Tronk | Trok (Old Ones p.189, distance 1) | different character; new row |
| Auger | Algor (Dragons and Gods p.102-103, distance 2) | different character; new row |
| Yuryo | Surya (distance 2) | different; new row |
| every other name | distance 3 or more | new row |

Emperor Karl Prosek and Joseph Prosek II are held from Coalition War Campaign
p.214-216; this book gives neither a stat block.

### creatures: 1 missing, 1 false gap

981 rows; **matched 5, missing 2** of 7.

| book | catalog holds | verdict |
|---|---|---|
| Auto-G | `auto-g`, D-Bees of North America p.27-31 | held from the later book; no row |
| D'norr Devilman | `dnorr-devilman`, D-Bees of North America p.71-72 | held; no row |
| Larmac | `larmac`, D-Bees of North America p.118-120 | held; no row |
| Fury Beetle | `fury-beetle`, Canada p.152-154 | held; this book's block is one rider's animal |
| Rhino-Buffalo | `rhino-buffalo`, New West p.158-160 | held; one rider's animal |
| Ostrasaurus | `ostrosaurus`, New West p.153-155 (distance 1) | **false gap**: a spelling difference, same animal |
| Shadow Dragon | nearest Hydra Dragon (distance 4); no `Shadow Dragon` row | **missing**; new row |

### imported_classes: 0 missing

968 rows; **matched 3, missing 0**. See *Classes*.

### vehicles: 0 missing

964 rows; **matched 4, missing 0**. All four are held from Rifts Book of Magic
p.344-346, a later reprint, with the same main-body M.D.C. this book prints
(770, 1210, 690, 1187). The held rows are abridged: each has 1
`vehicle_locations` row (main body) and 3 or 4 `vehicle_weapons` rows, where
this book prints the whole location table and each weapon system in full.

### gear: 0 missing

5736 rows. `Heaven's Light` matches no gear row (nearest: Heaven's Wings,
distance 4, unrelated), and is not a gap: the held Warhawk row already carries
it as its weapon `Pole Arm`. The NPC kit checked by name is held (for example
`WI-NFT-1 Napalm-P Flame Thrower`, Juicer Uprising p.71-76); NPC kit was not
diffed line by line.

## Extraction plan

Phase 4 costs money; everything above was free. One future PR per batch.

1. **Notable NPCs, 10**, pp.17-30: the 1st Calgary Volunteers (5) and the
   Caliber Street Irregulars (5). `bestiary-sql.mjs`.
2. **Notable NPCs, 8**, pp.30-40: Lord Murgesh, the three generic Simvan ranks
   (Heska, Guress, Throka) and the four Jorukeva Warlocks. Each rider's mount
   block (32-36) goes in the rider's row as prose, not as a creature row.
   `bestiary-sql.mjs`.
3. **Notable NPCs, 9**, pp.40-55: Kado and company (6) and the Dark Cabal (3).
   `bestiary-sql.mjs`.
4. **Creature, 1**, pp.109-112: Shadow Dragon, storing the ancient-dragon
   tier with the adult tier in `pools_note`. `bestiary-sql.mjs`. Small enough
   to ride with batch 3.
5. **Optional, for Nate to rule on: vehicle enrichment, 4 held rows**,
   pp.61-76: add this book's location tables and full weapon systems to the
   four held Book of Magic rows in place, keeping their `source_book`. This
   is an update to held rows, not new rows; `vessel-sql.mjs` builds new
   vehicles, so check whether it can express an update before planning on it.

Fields for the NPC batches: every figure is printed once, so each row is read
off a render of its page (digit substitution reaches 29 pages). Re-run the
`--remote` diff for a batch right before writing its script.

What is deliberately left, with the reason for each:

- Auto-G, D'norr Devilman, Larmac (classes and creature rows) - held from
  D-Bees of North America, the later printing.
- Fury Beetle, Rhino-Buffalo, Ostrasaurus - held; the blocks here are single
  animals belonging to NPCs.
- The four Iron Juggernauts as new rows - held from Book of Magic.
- Heaven's Light as a gear row - it works only for the Warhawk and is held as
  that vehicle's weapon.
- Vanguard O.C.C. modification notes (60) - a variant rule on four held
  classes, with no class block; see *Schema gaps*.
- Ernst Vinien (56), the Auto-G impostor (98), the Dragon Kings (112) - no
  stat block.
- Adventure Generation Tables (77-95) and the encounter entries inside them
  (Skelebot platoon 90, Grave Ghouls 95, armored hunter team 94) - GM random
  generators, out by the standing ruling.
- The adventure (96-100), Blitzkrieg (101-108), the opening fiction (6-8),
  the Vanguard history (55-59), Operation Falling Star and the Meganomicon
  (40-42, 49-51) - adventure and lore; the last two have no stats.
- Batch 5, enriching the four held Iron Juggernaut rows - ruled out (below).

Rulings taken (Nate approved the plan with no changes on 2026-12-15, taking
the recommended option on each):

- The three generic Simvan ranks (Heska, Guress, Throka) went in as notable
  NPC rows, named as printed. Not taken: leave them out as templates.
- The Shadow Dragon is one creature row with both tiers: the ancient dragon's
  or Dragon King's shadow stored, the adult dragon's shadow in `pools_note`
  and in each attack's note. Not taken: two rows.
- The four held Iron Juggernaut rows are not enriched from this book: that is
  an update to held rows, which `vessel-sql.mjs` does not build. Not taken:
  enrich them in place.

## Schema gaps

Candidates for `BOOK-INGEST-AUDIT.md`. The second was filed as a finding with
the Shadow Dragon batch (2026-12-16); the other three stay candidates.

- An organization-wide class modifier: the Vanguard notes (60) change Hand to
  Hand upgrade cost and open five skill categories for any of four O.C.C.s.
  Nothing in a class row expresses a modifier applied across classes.
- A creature whose pools are a fraction of another creature's: the Shadow
  Dragon's M.D.C. and P.P.E. are a percentage of its creator's, and its
  creator's pools drop while it exists (112). `creatures` stores fixed
  figures; the rule would be prose.
- A generic rank template with typical stats (the three Simvan ranks) is
  neither a named NPC nor a species; `notable_npcs` takes it only by
  convention.
- A mount tied to its rider has no link column; it becomes prose in the
  rider's row.

## Open for Nate

All three answered 2026-12-15; see *Rulings taken* under *Extraction plan*.

1. Do the three generic Simvan ranks go in as notable NPC rows (recommended:
   yes, named as printed), or stay out as templates?
2. Is batch 5 wanted - enriching the four held Juggernaut rows from this
   book's fuller text?
3. Does Shadow Dragon get one row with both tiers, or two rows?

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-14 | `pal/docs/siege-on-tolkeen-surveys` | cache built (114 pp), survey written, offset +1 verified |
| 2026-12-16 | `pal/data/siege-on-tolkeen-3-calgary-caliber` | batch 1: 10 notable NPCs, the 1st Calgary Volunteers (Sir Bokobo, Ghilmon, Tronk, Yuryo, Chucklebones; 17-23) and the Caliber Street Irregulars (Musashi, El Cid, Jitter, Auger, Thankless; 23-30), with 63 attacks; every weapon and suit named in prose and attacks, not imported as gear; armor-only M.D.C. in `bonuses_note`, `mdc` the character's own (Musashi's main body 280, his locations in `bonuses_note`); the text layer's `!D4xlO`-style dice read as the dice they can only be. Production matched none of the ten (`--remote`, 1052 rows). No new app gap. Catalog moved by notable_npcs +10 (1052 to 1062). `~542` applied `--remote` before the merge |
| 2026-12-16 | `pal/data/siege-on-tolkeen-3-vultures-jorukeva` | batch 2: 8 notable NPCs, the Vultures of Tolkeen (Lord Murgesh and the three generic Simvan ranks Heska, Guress and Throka, named as printed per Nate's 2026-12-15 ruling; 30-37) and the Jorukeva (Joromir, Rusemel, Keridu, Vallacon; 37-40), with 45 attacks. Each rider's mount (Fury Beetle, Rhino-Buffalo, Ostrasaurus) is prose in the rider's `weapons_and_equipment`, not a creature row; Vallacon's printed self-reference for his weapons is read as Joromir's and says so. Production matched none of the eight (`--remote`, 2026-12-16). No new app gap beyond the two *Schema gaps* already lists (rank templates, mounts with no link). Catalog moved by notable_npcs +8 (1062 to 1070). `~543` applied `--remote` before the merge |
| 2026-12-16 | `pal/data/siege-on-tolkeen-3-kado-dark-cabal` | batch 3: 9 notable NPCs, Kado and company (Major Jara Kado, Talon Bircheley, the Revenant, Skeevo Challis, Redmoon, Gr'tkkt; 40-49) and the Dark Cabal (Lord Ultim, Lagouda the Hideous, Galvan Darkseed; 49-55), with 38 attacks. Every weapon, TW armor and vehicle is prose and attacks, not gear rows; armor-only M.D.C. in `bonuses_note`; Gr'tkkt's body locations and its separate 64 M.D.C. organism in `bonuses_note`, `mdc` the body's 400; Redmoon's three forms and her die-twice rule in `natural_abilities`; skills printed only as bonuses (Ultim, Darkseed) kept as prose in `skills_note`, not as invented totals. Operation Falling Star and the Meganomicon stay lore. Production matched none of the nine (`--remote`, 2026-12-16). No new app gap beyond the two *Schema gaps* already lists. Catalog moved by notable_npcs +9 (1070 to 1079). `~544` applied `--remote` before the merge |

| 2026-12-16 | `pal/data/siege-on-tolkeen-3-shadow-dragon` | batch 4, the last: 1 creature, the Shadow Dragon (109-112), with 6 attacks, as one row with both tiers per the 2026-12-15 ruling: the ancient dragon's or Dragon King's shadow stored, the adult dragon's shadow in `pools_note` and each attack's note. `mdc` and `ppe` NULL, the 20% rule and the printed ranges in `pools_note`, filed as `BOOK-INGEST-AUDIT.md` F159; flight in `pools_note`. The Dragon Kings' typical figures and the penalties to the creator stay lore. Production matched neither Shadow Dragon nor Shadow Dragon Essence (`--remote`, 2026-12-16). Catalog moved by creatures +1. `~545` applied `--remote` before the merge |

### What remains

Nothing from the extraction plan: batches 1-4 are in and batch 5 was ruled
out. The *Schema gaps* candidates other than F159 stay unfiled.
