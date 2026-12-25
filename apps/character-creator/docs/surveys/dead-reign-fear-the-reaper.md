# Dead Reign Sourcebook 4: Fear the Reaper — survey

**Status:** `imported` — 11 vehicles, 1 gear row (the motorcycle helmet), 1 creature (the Terror Zombie) and the eight specializations, as variants of the core Reaper. What was left out is under *What was not imported*; four swim speeds are still owed. System `dead-reign`. (2026-12-25)

**Rows citing this book:** creatures 1, gear 1, vehicles 11

Slug `dead-reign-fear-the-reaper`. Cached 2026-12-20, 50 PDF pages, **text
layer**. Copyright 2013 (introductions dated November 2013); the copyright page
prints PDF Edition September 2015. Cat. No. 234, 48 printed pages. Written by
Matthew Clements, additional text by Kevin Siembieda.

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

A sourcebook for the **Dead Reign** game (`dead-reign.md`, whose *Game system*
section is the rules baseline this book modifies). Its subject is the Road
Reapers: the biker variant of the core book's Reaper O.C.C., their history,
organisation, random tables, specializations, vehicle rules and one new zombie.

## Page offset

From `scripts/books.json`:

`page_offset: 1` — cache file page = printed folio + 1, so printed folio F is
`p<F+1>.txt` and `read-columns.py <F+1>`. `printed_pages` is 48.

Verified on every page p002-p049: the folio is the last line, or a bare number
earlier in the file where a quote attribution or trademark closes the page
(printed 2, 3, 6, 11, 16, 33, 34, 45). One region, no exceptions. Cache p001 is
the front cover and p050 the back cover; neither carries a folio. Printed 5, 8,
15 and 46 are art pages carrying only a folio.

Curly quotes and em-dashes throughout: strip before any SQL.

## The book's authority tables

| page | table | states |
|---|---|---|
| **4** | *Contents* | section starts; two entries disagree with the pages (below) |
| **4** | *Quick Find* | a second index, short, at the foot of the Contents |
| **26-27** | *Optional Road Reaper Specializations* | the eight skill packages and their percentile ranges |
| **28-29** | terrain penalties | the movement penalties by terrain for foot, horse and vehicle |
| **40-41** | engine noise | four noise levels against zombie detection range by pack size |

Contents and pages disagree twice. Contents puts the Terror Zombie at 46, which
is a full art page; the heading and stat block start on 47. Contents puts The
Code at 14 and Quick Find puts it at 16: both are right, the heading and its
introduction are on 14 and the Code itself on 16.

No cost or level is printed twice. Vehicle costs are printed once, as ranges.

## Inventory

Counted by structure over all 50 cached pages, not by reading prose. Printed
folios throughout.

| section | printed pages | what is there |
|---|---|---|
| Front matter | 1-4 | warning, credits, Contents, Quick Find |
| Road Reaper history and lore | 6-19 | founding, the Battle of Chicago, Brad Ashley, human enemies, the Code, recruits, chapters and ranks; 0 stat blocks |
| Unit size | 20-21 | percentile table, 6 entries |
| Pack types | 22 | percentile table, 6 entries, each with an alignment mix |
| Personality | 23-24 | percentile table, 10 entries, each with bonuses |
| Rank | 24 | percentile table, 4 entries (Prospect, Road Reaper, Veteran, Road Captain), descriptive |
| Background | 25 | percentile table, 5 entries |
| Type of bike | 25 | percentile table, 6 entries |
| Favorite weapons | 25-26 | percentile table, 9 loadouts with ammunition dice |
| Special item or supply | 26 | percentile table, 10 entries |
| Specializations | 26-27 | 8 skill packages |
| Life on the road, terrain | 27-29 | 6 terrains |
| Bases, havens, areas of operation | 29-31 | 3 base types (Observation Site, Secret Training Center, Supply Cache) |
| Missions | 32-33 | 8 mission types |
| Strategies, booby-traps, caches | 33-36 | prose |
| Motorcycle and vehicle combat | 37-39 | 3 numeric shooting rules, 7 named group tactics |
| Bikes and gear | 39-43 | 6 motorcycle types without stats; scooter and snowmobile with stats; engine noise; 9 bike accessories; weapon notes |
| Boats and ships | 43-44 | 9 boats with stat lines |
| Zombies in the water | 43-44 | swim speeds for existing types; Floaters; submerged zombies |
| Aircraft | 44-45 | prose only |
| Terror Zombie | 46-48 | 1 full creature stat block (art 46), 4 behavioural types, a 4-entry optional insanity table |

### Categories this book defines none of

| category | how checked (grep over the cache, hits) |
|---|---|
| O.C.C.s / R.C.C.s | `O\.C\.C\. Skills` 0; `O\.C\.C` 3, all the *Road Reapers with Other O.C.C.s* heading and prose (p.20) and Contents |
| XP tables | `Experience` 3, all prose (p.11, 19, 20) |
| New skills | `Base Skill` 0; `per level` 0 |
| NPC stat blocks | `Hit Points` 5, `Alignment:` 1, `Attacks per Melee` 1, all in the personality bonuses (p.23) or the Terror Zombie. Brad Ashley (p.10), Big Gus (p.9) and the Death Cult deity Brulyx (p.32) are named with no stats |
| Weapon stat lines | `Damage:` 0; `Weight:` 0; `Payload` 0. The weapon notes (p.42-43) are prose |
| Spells, psionics | `Spell` 0; `Psionic` 0; `I.S.P.` 1 (trademark notice, p.2) |
| Mega-Damage | `M.D.C` 1 (trademark notice, p.2) |
| Aircraft stats | the aircraft section (p.44-45) has no stat line; `Cost:` 11 hits, all scooter, snowmobile and boats |
| Motorcycle stats | the six types (Standard, Cruiser, Dirt Bike/ATV, Dual-Sport, Sport Bike, Touring, p.39-40) carry none; the book points to the core rulebook (p.121) and Endless Dead (p.31) |

## Rules it adds or changes

Each one line; "code" says whether the creator would need code to offer it.
Most are GM-side play rules and need nothing on the character sheet.

| page | rule | creator needs |
|---|---|---|
| 20-21 | Unit size table: seven sizes from a lone rider to a Town on Wheels of 6D6x10+150 | nothing (GM table) |
| 22 | Pack type table, each type with a percentage alignment mix | nothing (GM table) |
| 23-24 | Personality table: ten types, each granting attribute or combat bonuses (e.g. +1 P.E., +1D6 Spd and +1D6 H.P.; +2 I.Q. and +1D4 M.A.; berserk bonuses against zombies and cultists) | **code**: an optional rolled background table with real bonuses, beside the core book's Special Aptitude Bonuses (`dead-reign.md` gap 5) |
| 24-26 | Rank, background, bike type, favorite weapons and special item tables | code only if offered at creation; data otherwise |
| 26 | A specialization replaces the character's Elective Skills; a skill already held takes the bonus again | **code**: see *Classes* |
| 28-29 | Terrain penalties for foot, horse (lameness chance) and vehicle (speed cut, Control Roll penalty by speed); deep snow on foot -1 attack and -2 to combat bonuses; ordinary vehicles bog down after 2D6 ft | nothing (play rule) |
| 29 | Terrain penalties halved for dirt bikes and ATVs; snowmobiles ignore snow and ice | nothing |
| 30 | Observation Site of 3D4 riders that leaves in 1D4 minutes; Training Center of 1D4x10+6 prospects with 2D6 Road Reapers and 3D6 survivors | nothing |
| 36 | A crowd of 100 or more zombies breaks a barrier in 1D6 melee rounds | nothing |
| 37 | Shooting from a moving bike: driver -3 one-handed, -5 two-handed; passenger -1 / -2; stopping to shoot removes the penalty and allows aiming | nothing (play rule) |
| 40 | Dirt bikes and small ATVs at half speed on streets | nothing |
| 40-41 | Engine noise: four levels by fraction of speed, each with a zombie detection range by pack size (6 or fewer, 7-24, 25+; up to one mile at full throttle); ranges -75% against dormant zombies | nothing |
| 41 | Knee and shoulder plates +1 damage to knee, elbow and shoulder attacks; motorcycle helmet A.R. 14, S.D.C. 50, +2 damage to head butts | data (gear row); the damage bonus is a note |
| 41 | A bike converted to alcohol fuel can no longer burn gasoline | nothing |
| 42 | Sidecar: top speed -20%, piloting -15%, +20% against flipping | nothing (note on a gear row) |
| 43 | Heavy machine-guns -4 to strike without a mount; sawed-off shotgun range 60 ft | nothing |
| 44 | Swim speeds by zombie type (Fast Attack 2D4+4; Mock, Impersonator and Thinker 1D4+2; Pattern 1D4+1; the rest cannot swim); Floaters in groups of 6D6+4 at sea | nothing until the core zombies are rows; then a note on each |
| 47 | Terror Zombie: destroying its Mock head enrages the rest (+1 strike, +1D4 Spd); every head must be destroyed | nothing (creature row) |

## Classes

**No O.C.C.s.** The book treats the Road Reaper as the core rulebook's Reaper
O.C.C. and adds options to it, not a class.

### Optional Road Reaper Specializations (8) — pages 26-27

Each is five skill lines, several of them an either/or, each with a bonus. A
character who takes one gives up the Reaper's Elective Skills for it (p.26); a
skill the character already has takes the bonus as an additional bonus. There
are no special abilities and no XP table.

| specialization | page | roll |
|---|---|---|
| Boater | 26 | 01-10 |
| Ex-Con | 26 | 11-20 |
| Scout | 26 | 21-30 |
| Fix-It Man | 26 | 31-50 |
| Makeshift Doctor | 27 | 51-65 |
| Aircraft Pilot | 27 | 66-80 |
| Gun Hobbyist | 27 | 81-90 |
| Road Captain | 27 | 91-00 |

**How they would map.** As an optional package on the Reaper O.C.C. (a
`dead-reign` class from the core book), chosen or rolled at creation, the same
shape as the Soldier's M.O.S. and the Survivor's occupation that `dead-reign.md`
gap 1 already names: a second choice that supplies a skill package. Two
differences from that shape: the package **replaces** the Elective Skills
rather than adding to them, and its "X or Y" lines are a pick within the
package. If the M.O.S./occupation mechanism is built as data (program skill
rows and `pending_skill_picks`), the specializations ride on it; the
replace-the-Electives rule and the duplicate-skill-takes-the-bonus-again rule
are what it would need in addition.

The ranks (p.19, 24) are descriptive and carry no mechanics.

## Catalog diff

Run against **production** (`--remote`) on 2026-12-20. The catalog has **no
`dead-reign` system yet**: every existing row below is Rifts, Heroes Unlimited
or Nightbane, and an import would REUSE the skill names (skills are not keyed
by system) and add `dead-reign` rows for gear, vehicles and creatures.

| table | book entries | matched | missing | false gaps | true gaps |
|---|---|---|---|---|---|
| skills | 52 | 47 | 5 | 4 | 1 |
| gear | 19 | 1 | 18 | 5 | 13 (none with full stats) |
| vehicles | 11 | 0 | 11 | 0 | 11 |
| creatures | 6 | 0 | 6 | 0 | 1 stat block, 5 rules |

### skills: 1 missing, 4 false gaps

`node scripts/catalog-diff.mjs --remote --table skills --entries drfr-skills.json`
returns **matched 47, missing 5**, plus 5 matched only by an alias (Boat: Sail
Types, Pick Pocket, Helicopters, W.P. Hunting, Archery). Every skill the book
names is one the core rulebook defines; the book adds none.

| book prints | catalog holds | verdict |
|---|---|---|
| Boat: Motor, Race & Hydrofoil Types | Boat: Motor, Race & Hydrofoil | same skill; alias |
| Boat: Ships/Seamanship | Boat: Ships | same skill (core p.194 prints the long form); alias |
| Swim | Swimming | same skill (core p.193 prints Swim); alias |
| Aircraft: Airplanes: Propeller Types | Airplane | same skill (core p.194 prints Airplanes: Propeller Types); alias |
| Munitions Expert | — (nearest Field Armorer & Munitions Expert, a Rifts skill) | **true gap**: a core Dead Reign skill (core list p.193, description p.202); belongs to the core book's import, not this one |

W.P. Hunting is how p.27 prints it; the core skill list has Hunting (a
Wilderness skill), and the alias resolves it there.

### gear: 13 missing, 5 false gaps

`--table gear --entries drfr-gear.json` returns **matched 1 (Food/Rations),
missing 18**.

| book prints | catalog holds | verdict |
|---|---|---|
| Walkie-Talkie Set (p.26) | Walkie-Talkie (rifts) | same item; reuse as a `dead-reign` row |
| Tool Box (motorcycle) (p.26) | Tool Kit (rifts) | same item |
| Medical Supplies kit (p.26) | Medical Kit (rifts) | same item |
| Machine-Gun, .30/.50 cal (p.43) | Light Machinegun / Heavy Machinegun (HU, Nightbane) | same weapons; the book prints only a -4 note |
| Sawed-Off Shotgun (p.43) | Rifts named models only | no generic row, but the book prints only a 60 ft range: nothing to import |

True gaps: Motorcycle Helmet (A.R. 14, S.D.C. 50, p.41; the HU/Nightbane
Padded, Riot and Combat Helmets are different items); knee and shoulder plates
(p.41, no A.R. or S.D.C.); bike armor, alcohol fuel conversion, crash cage,
cruise control, twin foot brakes, hand brakes (p.41-42, no stats); sidecar
(p.42, modifiers only); gas can, the Road Reapers' Survival Guide, maps, extra
ammunition (p.26, random-table items). Only the helmet carries numbers a row
can use.

### vehicles: 11 missing, 0 false gaps

`--table vehicles --entries drfr-vehicles.json` returns **matched 0, missing
11**: Scooter/Moped and Snowmobile (p.40); Life Raft/Lifeboat, Small
Canoe/Kayak, Large Canoe/Rowboat, Jet Ski, Cabin Cruiser, Small Sailboat (p.43);
Large Sailboat/Yacht (p.43-44); Cargo Freighter and Cruise Ship/Super-Freighter
(p.44). Every near-match is a named Rifts M.D.C. design (Bronco Scooter, Legion
2/20 Snowmobile, CS Navy Jet Ski); the catalog has no generic S.D.C. civilian
boat, scooter or snowmobile. All eleven are true gaps. Each prints A.R.,
S.D.C., passengers, speed, range and cost; S.D.C. is a dice formula on the
larger boats (1D4x100 to 2D6x100), and costs are ranges.

### creatures: 1 stat block, 5 rule entries

`--table creatures --entries drfr-creatures.json` returns **matched 0, missing
6**. The catalog holds no Dead Reign zombie at all (its zombies are Rifts and
Palladium Fantasy creatures). The Terror Zombie (p.46-48) is the one true gap
with a stat block: attributes, A.R. 14, Horror Factor 16, P.P.E. 2D6, four
attacks, and **S.D.C. by body location** for a variable number of hands, arms,
feet, legs, jaws, necks and heads plus a main body. The other five (Floaters,
submerged zombies, and the water rules for Fast Attack, Mock/Impersonator/
Thinker and Pattern zombies, p.44) are rules on the core book's zombies, not
creatures of their own.

## Extraction plan

Nothing is importable until the core book's *What the creator would need*
lands: a `dead-reign` value in the `system` CHECK constraints and
`GAME_SYSTEMS`, and the core book's own classes, skills and zombies. Then:

1. **11 vehicles** from pp.40-44 as `dead-reign` rows: `ar`, S.D.C. in
   `mdc_main_body` with `is_mega_damage` 0, passengers, `speed_ground` or
   `speed_water`, cost range in `cost_note`. One batch.
2. **1 gear row**, the motorcycle helmet (p.41), plus the sidecar and plates as
   note-only rows if the gear picker should offer them. Walkie-talkie, tool kit
   and medical kit as `dead-reign` copies of the existing generic rows, if the
   core import has not already added them.
3. **1 creature**, the Terror Zombie (pp.47-48), after the core zombies set
   the convention for per-location S.D.C.; the four behavioural types and the
   insanity table go in its description.
4. **The eight specializations** (pp.26-27) as an optional package on the core
   Reaper O.C.C., once the package mechanism exists (gap 1 below).
5. The swim speeds (p.44) as one note each on the core zombie rows.

What is deliberately left, with the reason for each:

- History, lore, the Code, recruits, chapters, missions and strategies
  (pp.6-19, 27-36) — setting prose, no data.
- Unit size, pack type, rank, background, bike type, favorite weapon and
  special item tables (pp.20-26) — GM tables; offered only if the personality
  table is (gap 2).
- The six motorcycle types (pp.39-40) — no stats here; the core book and
  Endless Dead carry them.
- Aircraft (pp.44-45) — prose only.
- Vehicle combat, terrain, engine noise and weapon notes (pp.28-43) — play
  rules with nothing on the character sheet.
- Brad Ashley, Big Gus, Brulyx — named with no stat block.

## Gaps to file

For `BOOK-INGEST-AUDIT.md` (not edited by this survey):

1. A class option that **replaces** a skill block: the Road Reaper
   Specializations (p.26-27) swap out the Reaper's Elective Skills for a
   five-line package with either/or picks; the M.O.S./occupation mechanism the
   core survey names adds rather than replaces. **Not filed (2026-12-25):** a
   variant with `related_skills_count: 0` and `skills_additional` does it.
2. A duplicate skill granted by a package takes its bonus again rather than
   being lost (p.26); the skill merge has no such rule. **2026-12-25:** a named
   grant is stored at the sum of both bonuses. An either/or line that offers a
   held skill cannot be a pick group: the existing `BOOK-INGEST-AUDIT.md` F202,
   which now names this class as its second case.
3. The Personality table (p.23-24) grants attribute and combat bonuses from a
   roll: an optional creation table with real bonuses, beside the core book's
   Special Aptitude Bonuses. **Filed 2026-12-25:** `BOOK-INGEST-AUDIT.md` F229.
   It needs data, not the code the *Rules* table above says.
4. Creatures with a variable number of heads and limbs and S.D.C. by location
   (Terror Zombie, p.47-48): the `creatures` table has one `sdc` column.
   **Not filed (2026-12-22):** `creature_locations` (migration 095) holds the
   S.D.C. by location, and a printed count range stays in the location's name
   (`Hands (3-6)`), as the Fused Zombie's rows already do.
5. Vehicle S.D.C. given as a dice formula (1D4x100 to 2D6x100, p.43) and cost
   as a range: check that `mdc_main_body` and `cost` accept them or that the
   formula goes to a note. **Not filed (2026-12-21):** both columns are
   INTEGER, so as ruled 2026-12-20 the roll goes to the Main Body location's
   `mdc_note` with `mdc_main_body` NULL, and the range to `cost_note` with its
   low end in `cost`. The schema comment on `vehicle_locations.mdc` allows NULL
   for a printed formula and the character sheet and the Codex show
   `mdc_note` when `mdc` is NULL, so the rows lose nothing a reader needs (the
   same ruling as the CAI-V50 claws in `BOOK-INGEST-AUDIT.md`).
6. Munitions Expert, a core Dead Reign skill this book names (p.27), is not in
   the catalog; it belongs to the core book's skill import. **In the catalog by
   2026-12-25:** the Gun Hobbyist offers it.

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-20 | `pal/docs/dead-reign-survey` | survey written; nothing imported |
| 2026-12-21 | `pal/data/dead-reign-fear-the-reaper-vehicles` | 11 vehicles (Scooter/Moped and Snowmobile p.40; nine boats p.43-44) with 3 `vehicle_locations` rows carrying the rolled S.D.C. of the Cabin Cruiser, Small Sailboat and Large Sailboat/Yacht (`~699-`), and 1 gear row, the Motorcycle Helmet p.41 (`~700-`); vehicles +11, gear +1. The Life Raft/Lifeboat stores the raft's A.R. 7 and S.D.C. 20, the lifeboat's A.R. 8 and S.D.C. 30 are in its description. Not written: the six motorcycle types (no stats), the plates, sidecar and bike accessories (no numbers a row can use), and the p.26 Walkie-Talkie Set, Tool Box and Medical Supplies (production holds the same items). No new finding (gap 5 above). Applied `--remote` before the merge |
| 2026-12-22 | `pal/data/dead-reign-fear-the-reaper-terror-zombie` | 1 creature, the Terror Zombie p.47-48 (`~749-`), with 5 attacks and 8 `creature_locations` rows (`~750-`), and the Impersonator Zombie's p.44 swim speed as a sentence on its `skills_note` (`~751-`); creatures +1. The four behavioural types and the insanity table are in the description. No new finding (gap 4 above). Applied `--remote` before the merge |
| 2026-12-25 | `pal/data/dead-reign-fear-the-reaper-packages` | the eight specializations p.26-27 as variants of `dead-reign-reaper` (`fix-dead-reign-reaper-specializations.sql`): 15 variants, the unchanged Reaper first, then six specializations at one each and Scout and Road Captain at four each. No catalog total moved: the class cites the core book, and this one in its extraction notes. New finding F229 (gap 3), and a second case on F202 (gap 2). Applied `--remote` before the merge |

### Swim speeds still owed (p.44)

Printed 44 gives five types a swim speed. Only the Impersonator Zombie was a
production row on 2026-12-22. The other four have since come in with the core
book, and on 2026-12-25 none of their four rows in production mentions this
figure in its `skills_note`. Each still needs a note on its row, from a script
that sorts after the one that inserts it:

| zombie | swim Spd | condition |
|---|---|---|
| Fast Attack | 2D4+4 | swims by nature |
| Mock | 1D4+2 | only if it could swim in life |
| Thinker | 1D4+2 | only if it could swim in life |
| Pattern | 1D4+1 | only if it swam often in life and still follows that pattern |

### Choices taken

Nate ruled "yes to all recommendations" on 2026-12-20. For the
specializations that meant an optional package on the core Reaper; the option
not taken was a class per specialization. How each was stored (2026-12-25):

- **Variants, not a second occupation.** Each sets the Electives to 0 and adds
  its five lines. The percentile range is in the variant's name, and the first
  variant is the Reaper with his six Electives.
- **Scout and Road Captain are four variants each**, because two of their
  either/or lines offer a skill every Reaper holds (Wilderness Survival,
  Radio: Basic, Tailing).
- **Scout, Surveillance (+5%; includes Tailing)** is read as +5% on Tailing too.
- **Gun Hobbyist, W.P. Handguns or Rifles** grants Rifles: Handguns is already
  held and has no bonus to raise.
- **W.P. Hunting** (printed 27) is the Hunting skill.

### What was not imported

- The Road Reaper history, lore, the Code, recruits, chapters, missions and
  strategies (6-19, 27-36): setting.
- The unit size, pack type, rank, background, bike type, favorite weapon and
  special item tables (20-26).
- The Personality table (23-24): F229.
- The six motorcycle types (39-40), knee and shoulder plates, bike armor and
  accessories, the sidecar (41-42) and the random-table supplies (26): no
  stats a row can use.
- Aircraft (44-45): prose.
- Vehicle combat, terrain, engine noise and weapon notes (28-43): play rules.
- Floaters and submerged zombies (44): rules on the core zombies.
- Brad Ashley, Big Gus and Brulyx: named, no stats.

### Figures that differ, for a later ruling

- **Impersonator Zombie, swimming.** Printed 44 here gives it swim Spd 1D4+2 if
  it could swim in life; its own block in Dark Places lists it as unable to
  swim. The row's note names both readings and no stat was changed.
- **Spare-Parts Thinker, swimming.** Printed 44 gives Thinkers swim Spd 1D4+2; this
  Endless Dead variant's own row says it cannot swim. Its row was not touched.
- **Terror Zombie, necks and heads.** Printed 48 gives 2-4 necks and 2-6 heads.
  Both are stored as printed.

### What remains

`node scripts/source-coverage.mjs --remote` (run 2026-12-20) has no per-book
line for `dead-reign-fear-the-reaper`: the book is registered and cached, but
no row cites it, so it is `0 / 0`. On 2026-12-21 extraction plan items 1 (the
vehicles) and 2 (the helmet, the only gear row, as ruled 2026-12-20) went in,
and on 2026-12-22 item 3 (the Terror Zombie) and one of item 5's five swim
speeds. Item 4 (the specializations) went in on 2026-12-25. Only the other four
swim speeds remain.

That run's BACKLOG block, none of it this book's:

```
  BACKLOG       rows an importer created and nobody finished
    gear stubs            13
    skill stubs            6
    spell stubs           58
    psionic stubs          3
    spell text missing     1
    psionic text missing   0
```
