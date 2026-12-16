# Rifts Coalition Wars: Siege on Tolkeen 2 - Coalition Overkill — survey

**Status:** `imported` — all six batches in: the five Daemonix creatures, the six CS commanders, the four Dirty Thirty officers and four bounty hunters, the three dragons of the adventure, the nine typical-soldier blocks and the CAF-1 Flying Leviathan. What was left is under *Extraction plan*. (2026-12-16)

**Rows citing this book:** vehicles 1, notable_npcs 26, creatures 5

Slug `siege-on-tolkeen-2`. Cached 2026-12-14 from
`Rifts - Siege on Tolkeen 2 - Coalition Wars - Coalition Overkill.pdf`,
114 PDF pages, **text layer**. First printing August 2000, copyright 2000
(copyright page, cache p003). The copyright page calls the book Coalition Wars
Two: CS Overkill; the title page (cache p004) calls it Siege on Tolkeen:
Chapter Two; the chapter heading (printed 7) is Coalition Overkill.

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

## Page offset

The slug is not in `scripts/books.json` yet (it is registered after this
survey); the manifest measured `page_offset: 1`, `printed_pages: 112`, and
that is the value to register. Printed folio F is cache `p<F+1>.txt` and
`read-columns.py <F+1>`; pass `--offset 1` until the registry carries it.

Checked by reading the printed folio at nine points: printed 5 (render of
cache p006), 20, 39, 57, 74, 90, 101, 108 and 112 (folio line in the cache
text of p021, p040, p058, p075, p091, p102, p109 and p113). One constant
offset; no exception region seen.

- Cache p001 is the cover and p114 the back; both carry no text.
- Art-only pages with no text and no folio: cache p007, p009, p077, p087,
  p098, p107 and p110 (printed 6, 8, 76, 86, 97, 106, 109).
- No welded pages. Glyph-corrupt: cache p005 (Contents, printed 4) and p040
  (printed 39, where the Cyborg Strike Trooper block starts): read both off a
  render, numbers included.
- Letters in digit slots on 22 cache pages: 25, 41-45, 54, 57, 60, 74, 91,
  93, 95, 96, 99, 102-106, 111, 113. Every stat page from the typical-soldier
  blocks on is among them. Read the token as the dice expression it can only
  be; a render does not help.

## The book's authority tables

| page | table | states |
|---|---|---|
| 4 | Contents | about 98 section titles and their start pages, printed 7-107 (99 page-number lines in the cache, not counted on a render); the cache has titles and numbers as separate runs, in order |
| 5 | Quick Find | topic index (left column), and two NPC lists: NPC Villains & Monsters (28 lines) and NPC Good Guys (5 lines), each with a start page |

Quick Find is the more useful one: it is the book's own list of who has a
stat block or a roster, and it is clean on a render (read at 100 dpi; every
page number below agrees with it). It prints each start page once, so page
numbers are transcribed, not reconciled; the second reading is the stat
block's own page.

There is no experience table in the book (no page carries one; the phrase
scan over all 114 pages has zero hits), and no class is defined, so none is
needed.

Quick Find names the Basal Daemonix as Overmaster and starts it at 96; its
stat block starts on printed 98 after an art page.

## Inventory

Counted by structure over all 114 cached pages, not by reading prose.

| section | printed pages | what is there |
|---|---|---|
| front matter | 1-5 | warning, title, copyright, Contents (4), Quick Find (5) |
| war narrative, CS mistakes and revenge | 7-18 | prose, no stat blocks |
| CS leaders | 19-27 | 5 named NPC stat blocks |
| The Dirty Thirty | 27-36 | 4 named NPC stat blocks (captain and three squad leaders); 26 other members as one-paragraph entries with no stat block |
| Dirty Thirty adventure hooks | 36-39 | 6 hooks, prose |
| NPC stats for typical combat O.C.C.s | 39-48 | 9 typical-soldier stat blocks |
| bounty hunters and mercenaries | 48-50 | four merc types and a bounties list, prose and pay rates, no stat blocks |
| notable mercs and bounty hunters | 51-58 | 4 named NPC stat blocks; The Boys (54-55) and the Crimson Wing members (58) as one-paragraph entries |
| narrative letters, dispatches, Operation Hardball | 58-73 | prose; 3 camp building blocks (70-73) with M.D.C., size, crew and one mounted weapon |
| Lt. General Galva | 73-75 | 1 named NPC stat block |
| Tolkeen strategies and tactics, other dangers | 77-85 | prose, zero M.D.C. figures |
| The Daemonix | 84-98 | 5 creature stat blocks, each with its Techno-Wizard augmentation list inside the block |
| adventure: Asher's Revenge | 99-104 | 3 named NPC stat blocks (three dragons) |
| Air Station Alpha and the CAF-1 | 105-112 | 1 aircraft block: M.D.C. by location (108), speed and size (110), five weapon systems (110-112) |

Marker counts behind the table: 31 `Alignment:` lines (17 named NPCs, 9
typical blocks, 5 Daemonix), 2 `M.D.C. by Location` (Ike Flint's bionics and
the CAF-1), 27 `P.P.E.:` lines (all are a character's or creature's pool).

### Zero of these, and how that was checked

- **Classes: 0.** `Attribute Requirement` and `Standard Equipment` have zero
  hits. The 5 `R.C.C. Skills` lines are the Daemonix blocks, each headed NPC
  Villain with its O.C.C. line reading not applicable.
- **Spells: 0.** Every P.P.E. hit is a pool, none is a cost, and there is no
  `Duration:` line in the book.
- **Skills, psionic powers: 0.** No new-skill or new-power section; names
  appear only inside stat blocks.
- **Random tables: 0.** The six percentile-looking hits are prose ranges.
- **New hand weapons and armour: 0.** Every weapon and suit in an NPC's kit
  is another book's, and the text says which (see *Catalog diff*, gear).

### Named NPCs (printed page of the stat block)

General Micander Drogue 20, General Jericho Holmes 22, Lt. General Kira Moss
23, Lt. General Ian Shrike 25 (the text layer reads the forename as lan),
Major Ghillie Cordoba 26, Captain Murray "Carnage" Carruthers 29, Lt. Maxwell
Selig 30, Sgt. Mark Thresher 32, Lt. Raul Auerbach 34, Little Bobby (Robert
Lewis Sinclair) 52, Big Drew (Andrew G. Andrews) 53-54, Ike Flint 55-56, Red
Falcone (Nick Thomason) 57-58, Lt. General Nikoto Galva 74-75, Asher Grey /
Aurelor the Magnificent 101, Nikiden Shodai 102, Corrigal of the Nine
102-104.

Asher Grey and Aurelor are one character (a 14th level Great Horned Dragon)
under two names: one row. Nikiden Shodai is a 12th level Kumo-Mi and Corrigal
a 12th level Hydra.

### Typical-soldier stat blocks (39-48)

CS Cyborg Strike Trooper 39-40, CS Commando 40-41, CS Dog Boy 41-42, CS EOD
Specialist 42-43, CS Juicer 43-44, CS Psi-Stalker 45, CS Ranger/Wilderness
Scout 45-46, CS RPA Elite/SAMAS Pilot 46-47, CS Special Forces Member 47-48.
Each is a full block (attributes, level, skills of note, attacks, bonuses,
weapons, armour, bionics) for an average member of that O.C.C., not a class.

### Creatures (84-98)

General Daemonix material 84-89, then Feculence 90-91, Manslayer 91-93,
Immolator 93-95, Hangdog 95-96, Basal (Overmaster) 96-98. All five are
Archaic Sub-Demons headed NPC Villain; attributes and M.D.C. are dice and
multiples of P.E., not fixed figures. Feculence, Manslayer, Immolator and
Basal carry a Techno-Wizard augmentation list (weapon arms, spell-like
attacks, the optional Crown of Defense on 93, the Rods of Power on 95, the
Basal's legs); the Hangdog is barred from augmentation.

### Vehicles and structures

- CAF-1 Flying Leviathan, a prototype bomber, 107-112: crew 61, passenger
  complements by unit type, M.D.C. by location (108), speed, ceiling and
  dimensions (110), and five numbered systems: 10 C-20R rail guns, 10
  mini-missile pods, cruise missiles, internal bombing modules, sensors
  (110-112). The book states one exists.
- Camp buildings in Operation Hardball: Detainee Dormitory 71-72 (M.D.C. 250,
  no weapons), Camp Command Post 72-73 (M.D.C. 750, one turret), Camp Guard
  Post 73 (M.D.C. 100, one gun). The mounted weapon is the C-104 Tri-Barrel
  Rail Gun (73), described as a modified version of the Scout Spider-Skull
  Walker's gun, with its own damage, range, rate and payload.

## Classes

None. The book defines no O.C.C. or R.C.C., prints no experience table, and
makes no playability statement for the Daemonix beyond heading each block NPC
Villain.

## Catalog diff

Run against **production** (`--remote`), 2026-12-14. No row in
`notable_npcs`, `creatures` or `gear` has a `source_book` containing Tolkeen
or Coalition Wars (`q.mjs --remote`, three counts, all 0).

### notable_npcs (1024 rows): 26 missing, 0 false gaps

`node scripts/catalog-diff.mjs --remote --table notable_npcs --entries npcs.json`
returns **matched 0, missing 27** for 27 entered names (Asher Grey and Aurelor
entered separately; they are one row, so 26). Hand-checked by a LIKE query on
each surname:

- No row for Drogue, Holmes, Moss, Shrike, Cordoba, Carruthers, Selig,
  Thresher, Auerbach, Bobby, Big Drew, Flint, Galva, Asher, Aurelor, Nikiden
  or Corrigal.
- Falcone (Dinosaur Swamp p.124-125) is a different character from Red
  Falcone: not a match.
- The nearest typical rows are Typical Dead Boy Commando and Typical CS Elite
  RPA Pilot, both marked Strike Force Durango (Xiticix Invasion p.137-138):
  different blocks, and the precedent for holding a typical-soldier block as
  a `notable_npcs` row with the unit in the name.

### creatures (981 rows): 5 missing, 0 false gaps

`--table creatures` returns **matched 0, missing 5**. No row contains
Daemonix, Feculence, Manslayer, Immolator, Hangdog or Basal. The three
adventure dragons are NPCs of races the catalog holds: Great Horned Dragon
and Hydra Dragon (Dragons and Gods, Palladium Fantasy rows) and Kumo-Mi
(Japan p.213-214). This book reprints no racial block for them.

### vehicles (964 rows): 1 missing, plus 3 buildings

`--table vehicles` returns **matched 0, missing 4** (the CAF-1 and the three
camp buildings). No row contains Leviathan as an aircraft (the hit is Free
Quebec's FX-370C cyborg), Stratocarrier, or a CS bomber other than the Navy's
CSN-118. No static building is held as a vehicle row (a LIKE scan for bunker,
tower, fortress, barracks, outpost and pillbox returns three mobile craft).

### gear (5736 rows): 14 entered, 12 held, 2-3 not

`--table gear` returns **matched 6, missing 8**; five of the eight are false
gaps:

| the book prints | the catalog holds | verdict |
|---|---|---|
| BigBore Revolver | Bandit BigBore Revolver (New West p.174) | held |
| Wilk's 237 Backup Laser Pistol | Wilk's 237 "Backup" (New West p.205) | held |
| NG-P7 Particle Beam Rifle | NG-P7 Northern Gun Particle Beam Rifle (Rifts Ultimate Edition p.270) | held |
| Triax Pump Pistol | TX-5 Triax Pump Pistol (Triax p.143) | held |
| CP-50 Dragonfire | CP-50 "Dragonfire" Assault Rifle (Coalition War Campaign p.92-93) | held |
| C-104 Tri-Barrel Rail Gun | nothing; the CR-004 Scout Spider-Skull Walker row is the vehicle it is modified from | missing |
| Crown of Defense (93), Rods of Power (95) | nothing | Daemonix augmentations, not sold items |

Matched outright: TW Snare Gun, TW Super-Six Carbine, Bandit 6000 Grenade
Launcher, Wilk's 210 "Pocket Pistol", T-11 Enhanced Body Armor, CA-7 Special
Forces Heavy Dead Boy Armor. The NPC kits cite New West, Triax, Juicer
Uprising, Lone Star, Japan and Coalition War Campaign by name for their
details; this book adds no purchasable item.

classes, spells, skills and psionic_powers were not diffed: the book defines
none.

## Extraction plan

Phase 4 costs money; everything above was free. One batch is one PR.

1. **Creatures, 5** (Feculence, Manslayer, Immolator, Hangdog, Basal
   Daemonix), pp.84-98, via `bestiary-sql.mjs`. None `playable`. Attributes,
   M.D.C. and P.P.E. are formulas; the augmentation lists go in the block's
   prose and attacks. General Daemonix rules on 84-89 are read for shared
   traits only.
2. **Notable NPCs, 6: the CS command** (Drogue, Holmes, Moss, Shrike,
   Cordoba, Galva), pp.19-27 and 74-75, via `bestiary-sql.mjs`.
3. **Notable NPCs, 8: the Dirty Thirty officers and the bounty hunters**
   (Carruthers, Selig, Thresher, Auerbach, pp.28-35; Little Bobby, Big Drew,
   Ike Flint, Red Falcone, pp.51-58), via `bestiary-sql.mjs`.
4. **Notable NPCs, 3: the adventure's dragons** (Asher Grey/Aurelor, Nikiden
   Shodai, Corrigal of the Nine), pp.101-104, via `bestiary-sql.mjs`.
5. **Typical CS soldiers, 9**, pp.39-48, via `bestiary-sql.mjs` as
   `notable_npcs` rows named with the book (the Xiticix Invasion precedent),
   if wanted; see *Open questions*. Cache p040 is glyph-corrupt and p041-p045
   carry substituted digits: every figure from a render or the dice reading.
6. **Vehicle, 1: the CAF-1 Flying Leviathan**, pp.107-112, via
   `vessel-sql.mjs`, with its locations and weapon systems. The C-104
   Tri-Barrel Rail Gun (73) rides in the same PR as one gear row via
   `rows-sql.mjs` only if the camp buildings are wanted.

No `class-import` batch: there is no class.

What is deliberately left, with the reason for each:

- War narrative, letters, dispatches and strategy chapters (7-18, 58-69,
  77-85) - lore.
- Dirty Thirty hooks (36-39), the Asher's Revenge adventure text (99-100,
  104) and Air Station Alpha (105-107) - adventures.
- The 26 other Dirty Thirty members (31, 33, 35-36), The Boys (54-55) and
  the Crimson Wing members (58) - a name, alignment, level and O.C.C. each,
  no stat block.
- Merc pay rates and the bounties list (48-50) - world information.
- Every weapon and suit in an NPC's kit - held from its own book.
- Swing-man's paired magic swords (54-55) - one unnamed item described in a
  member's paragraph, no price.

## What the schema may not express

Candidates for `BOOK-INGEST-AUDIT.md`; none filed. The import lost no
figure to any of them: the buildings were ruled out (below), and the other
three are held as prose in columns that are prose by design (`crew` and
`passengers` are TEXT that nothing computes from; the creature and NPC notes
columns likewise).

- A static building with M.D.C., size, crew and a mounted weapon (the three
  camp structures, 71-73) has no table; `vehicles` holds no stationary
  structure today.
- A creature whose attributes and M.D.C. are all formulas of a rolled
  attribute, and change with a condition (the Daemonix figures rise by a
  percentage at night or underwater), fits only as prose in a notes column.
- Creature augmentation chosen from a list (Daemonix TW limbs and devices)
  has no structured home; it is prose in `natural_abilities` or attacks.
- A passenger complement expressed as alternative unit loads (the CAF-1's
  squads and platoons by robot type, 108) is prose only.

## Rulings and what was not imported

Nate approved the import plan without changes on 2026-12-15. The survey's
three open questions were taken on the recommendation the same day:

1. The 9 typical CS soldier blocks are `notable_npcs` rows (batch 5), named
   with the Dirty Thirty after the Xiticix Invasion precedent. Not taken:
   leaving them.
2. No rows for the three camp buildings (71-73), and no gear row for the
   C-104 Tri-Barrel Rail Gun (73) without them. Not taken: building rows with
   the C-104 in the CAF-1's pull request.
3. The Crown of Defense (93) and the Rods of Power (95) stay inside the
   Daemonix rows as prose in `magic` (batch 1). Not taken: gear rows with no
   price.

Also taken on the recommendation: only genuine gaps are imported, and on a
value difference production wins. Not taken: a reconcile pass against held
rows.

Not imported, and why:

- The three camp buildings and the C-104: ruling 2.
- The 26 other Dirty Thirty members, The Boys and the Crimson Wing members:
  a one-paragraph entry each, no stat block.
- Swing-man's paired swords (54-55): one unnamed, unpriced item in a
  member's paragraph.
- Merc pay rates and the bounties list (48-50): world information.
- The war narrative, letters, dispatches and strategy chapters, the Dirty
  Thirty hooks, the Asher's Revenge adventure text and Air Station Alpha:
  lore and adventures.
- Every weapon and suit in an NPC's kit: held from its own book, named in
  prose.

## Not verified

- No stat figure was read: the survey located blocks and counted them.
  Printed start pages come from Quick Find (render) and the cache; end pages
  come from where the next block's heading falls in the cache.
- The Contents page (cache p005, glyph-corrupt) was read from the cache
  only; Quick Find was the page rendered.
- Whether the Daemonix or any NPC here is also statted in another Coalition
  Wars book was not checked; no other book of the series is in the catalog.

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-14 | `pal/docs/siege-on-tolkeen-surveys` | cache built (114 pp), survey written, offset +1 verified |
| 2026-12-15 | `pal/data/siege-on-tolkeen-2-daemonix` | batch 1: 5 creatures, the Feculence, Manslayer, Immolator, Hangdog and Basal Daemonix (87-98), none playable, with 28 attacks; attributes and pools as printed formulas, the night and underwater rises and S.D.C.-world figures in `pools_note`; each Techno-Wizard augmentation (the Crown of Defense, 93, and the Rods of Power, 95, included) as prose in `magic`, not gear. The Basal's M.D.C. multiplier is read off the text layer's `xSO` as x50. No new app gap: the formula pools and the augmentation lists are the two already named under *What the schema may not express*. `~536` applied `--remote` before the merge |
| 2026-12-15 | `pal/data/siege-on-tolkeen-2-cs-command` | batch 2: 6 notable NPCs, the CS command (Generals Drogue and Holmes, Lt. Generals Moss, Shrike and Galva, Mercenary Major Cordoba; 19-27 and 74-75), with 25 attacks; every weapon and suit named in prose and attacks, not imported as gear; armor-only M.D.C. in `bonuses_note`, `mdc` NULL; Cordoba's twelve-member RCSG team (27, no stat blocks) left. Production matched none of the six (catalog-diff `--remote`, 1026 rows). No new app gap. Catalog moved by notable_npcs +6 (1026 to 1032). `~537` applied `--remote` before the merge |
| 2026-12-15 | `pal/data/siege-on-tolkeen-2-officers-hunters` | batch 3: 8 notable NPCs, the Dirty Thirty officers (Capt. Carruthers, Lts. Selig and Auerbach, Sgt. Thresher; 28-35) and the bounty hunters (Little Bobby, Big Drew, Ike Flint, Red Falcone; 51-58), with 66 attacks; every weapon and suit named in prose and attacks, not imported as gear; armor-only M.D.C. and Ike Flint's bionic M.D.C. by location in `bonuses_note`, `mdc` NULL; no race printed for Little Bobby or Big Drew, so `race` NULL. The 26 other Dirty Thirty members, The Boys, the Crimson Wing members and Swing-man's swords left. Production matched none of the eight (catalog-diff `--remote`, 1032 rows). No new app gap. Catalog moved by notable_npcs +8 (1032 to 1040). `~538` applied `--remote` before the merge |
| 2026-12-15 | `pal/data/siege-on-tolkeen-2-dragons` | batch 4: 3 notable NPCs, the adventure's dragons: Asher Grey, who is Aurelor the Magnificent (101-102; one row for both names, the second in `real_name`, a 14th level Great Horned Dragon), Nikiden Shodai (102; 12th level Kumo-Mi) and Corrigal of the Nine (102-104; 12th level Hydra), with 20 attacks, Corrigal's per-head breath weapons among them; `race` names the creature row, `occ` NULL, no creatures row written. The text layer's `!D4xlO`-style dice read as the dice they can only be. The adventure text (99-100, 104) and the player hooks left. Production matched none of the six names tried (catalog-diff `--remote`, 1040 rows). No new app gap. Catalog moved by notable_npcs +3 (1040 to 1043). `~539` applied `--remote` before the merge |
| 2026-12-15 | `pal/data/siege-on-tolkeen-2-typical-soldiers` | batch 5: 9 notable NPCs, the typical-soldier blocks (CS Cyborg Strike Trooper, Commando, Dog Boy, EOD Specialist, Juicer, Psi-Stalker, Ranger/Wilderness Scout, RPA Elite/SAMAS Pilot and Special Forces Member; 39-48), each an average 4th level member named with the Dirty Thirty after the Xiticix Invasion precedent (open question 1 taken as recommended), with 71 attacks; every weapon and suit named in prose and attacks, not imported as gear; a printed Hit Point, S.D.C. or I.S.P. range held as its average with the range in `bonuses_note`; armor M.D.C. in `bonuses_note`, `mdc` only the cyborg's body (280). Cache p040 and the RPA pilot's P.E. (p047) read off a render; the text layer's `!D4xlO`-style dice read as the dice they can only be. The O.C.C.s themselves, the hooks (36-39) and the merc types and pay (48-50) left. Production matched none of the nine (catalog-diff `--remote`, 1043 rows). No new app gap. Catalog moved by notable_npcs +9 (1043 to 1052). `~540` applied `--remote` before the merge |
| 2026-12-16 | `pal/data/siege-on-tolkeen-2-caf-1` | batch 6, the last: 1 vehicle, the CAF-1 Flying Leviathan (107-112), with 6 M.D.C. locations (108) and 4 weapon entries (the C-20R rail guns, the mini-missile pods, the cruise-missile pylons and the internal bombing modules; 110-112); the sensors (system 5) in the description, the crew of 61 in `crew`, the alternative troop loads as prose in `passengers`. Read off the cache and `read-columns.py`, and a render of printed 108 and 110. The three camp buildings and the C-104 left (ruling 2). Production matched none (catalog-diff `--remote`, 965 vehicle rows). No new app gap. Catalog moved by vehicles +1 (965 to 966). Status set `imported`. `~541` applied `--remote` before the merge |

### What remains

Nothing: batch 6 was the last. What was left is under *Rulings and what was
not imported*.
