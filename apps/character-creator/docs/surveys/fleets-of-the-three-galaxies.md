# Rifts Dimension Book 13: Fleets of the Three Galaxies — survey

**Status:** `imported` — all 72 spells, 17 gear rows (printed 99-107), the 6 notable NPCs and all 26 vehicles (printed 33-112, the Altess Advocate robot among them) are in; lore, fleet organisation, ship-building rules and the brief summaries were left on purpose, as *What remains* records. (2026-12-04)

**Rows citing this book:** gear 17, vehicles 26, spells 72, notable_npcs 6

Slug `fleets-of-the-three-galaxies`. Cached 2026-12-03 from
`Rifts- Dimension Book 13 Phaseworld Fleets of the Three Galaxies.pdf`, 130 PDF
pages, **text layer**. First printing July 2009 (copyright page, cache p003).

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

## Page offset

**Read from `scripts/books.json`**: `page_offset: 1`, printed folio F is cache
`p<F+1>`. Folios read on renders at printed 4-6, 34, 37, 99, 100, 114, 118, 121,
123 and 125; the last folio, 128, is cache p129. p130 is the back cover.

Welded: cache p119 (printed 118, spells) and p130. One corrupt glyph each on
cache p004, p033, p035, p036, p104, p105. About 45 pages hold letters in digit
slots.

## The book's authority tables

| page | table | states |
|---|---|---|
| 4-5 | Contents and Quick Find | every section and entry with its page |

There is no experience table and no spell index. Spell levels come from section
headings.

## Inventory

Counted by field labels over the cache. Page ends come from the Contents and the
labels; check them on renders.

| section | printed pages | what is there |
|---|---|---|
| time-line, fleets and classifications | 7-18 | no rows |
| ship-building and brief ship summaries | 19-29 | mostly reprints, see below |
| the eight fleets, with NPCs and ships | 30-98 | vessels and NPCs |
| gear | 99-106 | about 20 items and 1 robot |
| auxiliary craft | 107-112 | tugs, tender, dry dock, escape capsule |
| space magic | 112-128 | 72 spells |

| category | count | how reached |
|---|---|---|
| spells | 72: 64 in levels 1-15, 8 New Temporal Magic (126-128) | 72 saving-throw lines; Nova Blast's P.P.E. label is mis-read |
| vessels | 25, plus 1 robot (Altess Advocate, 104): 26 vehicle rows | stat-block labels |
| vehicle weapons | about 65 | an estimate from weapon-purpose lines |
| notable NPCs | 6 quick-stat blocks: Jelko Rodula 33, Horace Shaw 40, Gaus Binjo 53, Upov Esunawey 71, Yarrl Adan 82, Kern Haze Pennington 94 | label scan |
| gear | about 20, pp.99-106, plus 3 Techno-Wizard missiles (about 91) | headings |
| classes, creatures, psionics, super abilities, skills | 0 | label scan: no attribute-requirement, O.C.C.-skills, experience-table or I.S.P. power block |

**Vessels:** Yannar 33-35, Zhokil 35-36, Araneae 40-42, Emancipation 42-45,
Dominator Star Fortress 48-49, Jesstra 53-54, Haelra 54-56, Bindas 56-57,
Sylnor 57-60, Fire-Spitter 64-65, Naruni Audit Ship 65-66, Commodity 66-68,
Splugorth Raider 71-73, Servitude 73-75, Taskmaster 75-77, Etherium 82-84,
Executioner 84-87, Brightwander 94-97, Tangent Station 97, Sentinel platform 98,
Bullock tug 107-108, Cargo Runabout 108-109, Dray tender 109-110, Artisan dry
dock 110-111, escape capsule 111-112.

Gear: Burning Ring, Breaching Gel, nuclear and anti-matter cruise missiles, Hull
Patcher, light, medium and heavy environmental armor, two EVA packs, Pilot's
Survival Pack, Spacer's Friend, Officer Jump Suit, two Golgan guard armors, G-44
pistol, G-88 rifle. A Repo-Bot entry (63-64) appears to be lore only.

**Brief summaries (22-28):** most repeat ships already held from Phase World and
its Sourcebook; those are reprints, not rows. Named there with no full block here
and no production row: Dragon Fang, Nova Bomber, Star Hawk, Arcane Mk XV, Shadow
Ship, Ton-ban, Auntin, Corister, Explorer, Nexus, Stonewall. Leave them for their
source books. The Assault Shuttle is the held CAF one.

## Catalog diff

Run against **production** (`--remote`), 2026-12-03.

- spells: 0 of the 72 matched, of 1422 rows. The 8 temporal spells should follow
  the existing `Temporal: <name>` convention.
- vehicles: none of the 25 vessels found by name search. The held Splugorth
  Slaver Raider (World Book 6) is a different craft.
- gear: a name search found no overlap.
- NPC names were not searched.

## Extraction plan

1. Spells, 72, pp.112-128, batched by level heading, read from renders where
   welded or damaged.
2. Gear, about 23, pp.91 and 99-106.
3. Vehicles, 26, with locations and about 65 weapons, pp.30-112, via
   `vessel-sql.mjs`, one slice per fleet.
4. Notable NPCs, 6, via `bestiary-sql.mjs`.

Left on purpose: lore, fleet organisation, ship-building rules, brief summaries.

## Schema gaps

The vehicle tables hold these ships. Complements and carried fighter wings go in
crew, passengers or description text. There is no FTL column (the Sourcebook
import used `speed_air`) and no link from a carrier to its craft.

## Overlap to settle

The Three Galaxies (DB 6) is cited here for hull breachers, a mini-missile, a
shadow ship, fighters and a scanner. Diff the Techno-Wizard missiles and gear
against it before either imports them. Every spell's level and P.P.E. was read
off a render in the two spells batches (Meteor Swarm in Space is level 12).

## Open for Nate

1. Does the Dominator Star Fortress, a mobile planet, get a vehicle row?
2. Are the double-P.P.E. space spells ordinary catalog spells, or restricted to
   Three Galaxies casters?
3. Are the three environmental armor grades rows, or prose on one row?

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-03 | `pal/docs/dimension-books-surveys` | cache built, survey written, `fleets-of-the-three-galaxies` registered; no rows |
| 2026-12-03 | `pal/data/fleets-of-the-three-galaxies-spells-1` | the 32 space spells of levels one to seven (printed 113-119), each named `Space: <name>` in tradition `space` (ruling 2026-12-03); every name, level, cost and stat line read off a render; re-diffed against production first, none held; catalog moves by spells +32; applied `--remote` before the merge |
| 2026-12-04 | `pal/data/fleets-of-the-three-galaxies-spells-2` | the 32 space spells of levels eight to fifteen (printed 119-126) as `Space: <name>` in tradition `space`, and the 8 New Temporal Magic spells (126-128) as `Temporal: <name>` in tradition `temporal` (ruling 2026-12-03); every name, level, cost and stat line read off a render; re-diffed against production first, none held; catalog moves by spells +40; applied `--remote` before the merge |
| 2026-12-04 | `pal/data/fleets-of-the-three-galaxies-gear-npcs` | 17 gear rows (printed 99-107: boarding tools, two cruise missiles, the hull patcher, the three environmental armor grades, two EVA packs, the survival pack, the multi-tool, the Altess Officer Jump Suit, two Golgan armors, the G-44 and G-88) and the 6 notable NPCs (33, 40, 53, 71, 82, 94); the held AMM-Mark 12 and NM-Mark 20 brought to p.91 with the old figures noted; every figure read off a render; re-diffed against production first, none held; catalog moves by gear +17, notable NPCs +6; applied `--remote` before the merge |
| 2026-12-04 | `pal/data/fleets-of-the-three-galaxies-vehicles-1` | 9 vessels of printed 33-60 (Altess Yannar and Zhokil, CAF Araneae and Emancipation, the Dominator Star Fortress, Golgan Jesstra, Haelra, Bindas and Sylnor) with 96 locations and 32 weapon entries, via `vessel-sql.mjs`; every figure read off a render and re-checked by an independent pass; re-diffed against production first, none held; catalog moves by vehicles +9; applied `--remote` before the merge |
| 2026-12-04 | `pal/data/fleets-of-the-three-galaxies-vehicles-2` | 8 vessels of printed 64-87 (the Naruni NCD-02 Fire-Spitter, Audit ship and Commodity-class super cruiser; the Splugorth Raider, Servitude and Taskmaster; the TGE Etherium prototype and Executioner) with 78 locations and 26 weapon entries, via `vessel-sql.mjs`; every figure read off a render and re-checked by an independent pass; re-diffed against production first, none held; catalog moves by vehicles +8; applied `--remote` before the merge |
| 2026-12-04 | `pal/data/fleets-of-the-three-galaxies-vehicles-3` | 9 vehicles of printed 94-112 (the UWW Brightwander capital ship, Tangent space station and Sentinel Mk. 6 platform; the Altess Advocate AD-88 robot; the Bullock tug, EVR-150 cargo runabout, Dray tender, Artisan mobile dry dock and lifeboat/escape capsule) with 61 locations and 11 weapon entries, via `vessel-sql.mjs`; every figure read off a render and re-checked by an independent pass; re-diffed against production first, none held; catalog moves by vehicles +9; applied `--remote` before the merge |

Choices in the spells-1 batch: the printed P.P.E. is stored and the optional
double cost for casters not native to the Three Galaxies (p.112) is a sentence
in each description; a variable cost keeps its minimum in `ppe` and the
schedule in `ppe_note`; Distress Call keeps both of the durations its stat block
and description give; Locate Life Signs keeps the printed 100 miles over the
metric misprint.

Choices in the spells-2 batch: the same P.P.E. handling as spells-1; each
space level comes from its section heading (Meteor Swarm in Space under Level
Twelve, p.123) and each temporal spell from its own "Considered an Nth level
spell" line; Nova Blast stores 30, the render's figure, over the mis-set text
layer; two misprints are read as meant (Micrometeorites' "+5 M.D. per to
level" as per level, Summon Ion Storm's "1 mile (1.6 m)" as 1.6 km).

Choices in the gear-npcs batch: the three environmental armor grades are three
rows (ruling 2026-12-03) and each stores the book's shared low price, 35,000,
with the 35,000 to 300,000 range in `cost_note`, and the low end of its
main-body M.D.C. range; the G-44 and G-88 store cost NULL with the price they
might fetch in `cost_note` (not taken: 17,000 and 42,000 as the cost); the
Officer Jump Suit and both Golgan armors are off the market, cost NULL. Gaus
Binjo's `real_name` is Elia (p.53); Kern Haze Pennington's race is NULL, his
page not giving it; Yarrl Adan keeps the quick-stat name Yarrl, with Rylcus in
the description. Of the Techno-Wizard missiles of p.91, all three were already
held from Dimension Book 6: the AMM-Mark 12's prices and the NM-Mark 20's size
limit take this book's figures with the old ones noted, and both rows keep
their Dimension Book 6 citation, so neither survey's row count moves. The
Altess Advocate robot (104-105) is left for the vehicles rows.

Choices in the vehicles-1 batch: the Dominator Star Fortress is a vehicle row
(ruling 2026-12-03), its Dominator technology of p.48 in its description and
its temporal shielding a numbered weapon as the book numbers it; seven ships
print no main body, so `mdc_main_body` is NULL and the forward, midships and
aft hull sections are locations with what losing each does in `mdc_note`; FTL
goes in `speed_air` as the Sourcebook import stored it, carried craft and
troops in `passengers`, force fields as locations; numbered entries that are
not weapons (systems of note, the Jesstra's bonuses, the Sylnor's ECM field)
are described in the row; book slips (the Araneae's force field total, the
Dominator's shield diameter, the Jesstra's missile payload) are stored as
printed and named in the row.

Choices in the vehicles-2 batch: the same storage as vehicles-1 (FTL in
`speed_air`, carried craft and troops in `passengers`, force fields as
locations, hull sections as locations where no main body is printed, which is
four of these eight); the Splugorth Raider is a row of its own, not the World
Book 6 Slaver Raider already held; numbered entries that are not weapons (the
Fire-Spitter's enhanced performance, the Audit ship's Direct Interface, the
Raider's stealth coating, the Servitude's warding, the Etherium Stealth Field)
are described in the row; book slips (the Servitude's troop and slicer-cannon
counts, the Raider's missile range, the Taskmaster's mass-driver figures, the
Executioner's crew sum) are stored as printed and named in the row.

Choices in the vehicles-3 batch: the same storage as vehicles-1 and -2 (FTL in
`speed_air`, carried craft and troops in `passengers`, force fields as
locations, hull sections as locations where no main body is printed, which is
the Brightwander, Dray and Artisan); the Altess Advocate robot is a vehicle row
of class `robot`, its standard-issue NE-1000 rifle its one weapon row and its
combat bonuses, sensors and skill program described in the row; the Tangent's
fighters and additional features, the Bullock's magnetic grapples and the
capsule's standard features are described in the row, not weapon rows; the
EVR-150's speed says only what printed 109 gives (no FTL is printed); book
slips (the Dray's printed beam of 1025. m, the Bullock's height with no unit,
its engine sections with no count) are stored as printed and named in the row.

### What remains

Nothing under *Extraction plan*: all four steps are done. 26 vehicles went in
as planned, with 235 locations and 69 weapon entries; 17 gear rows rather than
the about 23 estimated, because the three TW missiles were already held and the
counts were headings.

Left on purpose, by the rulings of 2026-12-03: lore, fleet organisation,
ship-building rules, the brief summaries, adventures and GM random generators.
Left as the schema stands: the vehicle tables have no FTL column and no link
from a carrier to its craft (see *Schema gaps*); FTL is prose in `speed_air`
and the carried craft are prose in `passengers`. No finding was filed for
either. Nothing is blocked.
