# Rifts Sourcebook 4: Coalition Navy — survey

**Status:** `imported` — the plan is done: 8 classes, 18 gear rows, 26 vehicles, 8 creatures and the 11 stat-blocked notable NPCs of pp.24-26 and 118-123. What was left out on purpose, and the rulings taken, are under *Extraction plan* → *Close-out*. (2026-12-11)

**Rows citing this book:** classes 8, gear 18, vehicles 26, notable_npcs 11, creatures 8

**MOS:** cs-navy-sailor 7 choose 1, cs-naval-infantryman 3 choose 1

Slug `coalition-navy`. Cached 2026-12-07 from
`Rifts- Sourcebook 4- Coalition Navy.pdf`, 130 PDF pages, **text layer**
(no scan, no OCR). Published 1997 by Palladium Books; the copyright page
(cache p003) gives the first printing as August 1997. Author credit on the
cover render: Patrick Nowak.

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

## Page offset

**Read from `scripts/books.json`**: `page_offset: 1`, cache file page = printed
folio + 1, so printed folio F is `p<F+1>.txt` and `read-columns.py <F+1>`.
Checked by folio at eight points: the Contents is cache p005 and prints 4,
the Introduction p008 prints 7, the four full-art pages p007, p014, p037 and
p081 print 6, 13, 36 and 80, and the Experience Tables p128 print 127. One
region, no exception. `printed_pages` is 128: folio 128 (cache p129) is a
Palladium house-ad page with no rows, so the content ends at folio 127. Cache
p001 is the cover, p002-p004 are front matter (roman numeral page, copyright,
credits) and p130 is blank.

Cache health, from the manifest:

- **Welded columns**: p056 only (the folio 55 page, the Robot Shark Sled). Read
  it off a render.
- **Corrupt glyphs**: p009 and p012, one hit each (both in the history
  chapter, no rows).
- **Letters in digit slots**: 49 pages. Worst are p047 (13), p088 (7), p048,
  p095 and p106 (6 each), p022, p085, p102 and p108 (5 each), p071 (4). The
  ciphers seen are `!D6xlO` for 1D6x10, `xlOO` for x100, `104x10` and
  `106x10` for 1D4x10 and 1D6x10, and `MklOS` for Mk108. Read each as the only
  dice expression it can be.
- **The text layer drops the folios for pp.7-57 into a separate column**, so
  the Contents (p.4) was read off a render, not the cache. The Quick Find
  Table (p.5) extracts clean.
- **The Experience Tables page (cache p128) is clean in the text layer; the
  odd numbers are in the ink.** See *Experience tables*.

## The book's authority tables

| page | table | states |
|---|---|---|
| 4 | Contents | chapter roster with folios, read from a render |
| 5 | Quick Find Table | where each O.C.C., key NPC, map, vessel group and skill block sits |
| 27 | Ranks of the CSN | the rank ladder, enlisted through admiral; no rows |
| 127 | Experience Tables | six ladders, levels 1-15 (see below) |

Two readings differ, and the pages decide:

- **Key NPCs.** The Contents lists Fisher and Copeland only. Quick Find also
  places the Brown Water Navy Commander (Capt Fletcher Saunders) at 26 and
  lists LeBlanc 24, Fisher 24, Copeland 25, Moreau 26, Halliday 15, Remington
  119, Seabreeze 121 and the Nuhr dwarves 122. The pages carry five stat
  blocks on 24-26 (Fisher, LeBlanc, Copeland, Saunders, Moreau); Quick Find
  wins on the roster, the pages win on who has a stat block.
- **Armor.** Quick Find lists the Navy Commando at 37, while the Contents
  does not list the CA-7 Skull Armor or the CSNA-1 Lightning Strike as
  entries; they sit in the body-armor section on 41-44. Use the pages.

One internal inconsistency: the Nautical Commando's equipment list (p.39)
names the **CA-7 Mk1**, while the gear entry (p.42) is the **CA-7 Mk2**. The
gear page is the entry to import; note the discrepancy in the class row.
The Sailor's equipment list calls a skill "Submersible Vehicle Repair" where
the skills section names it Submersible Vehicle Mechanics; use the skills
section's name.

### Experience tables (p.127)

Six ladders, levels 1-15, read off a render. The printed ink has typos that
the text layer faithfully copies; the repair is "each level's low is the
previous high plus 1" (`book-survey` §0e).

| ladder | classes | level 15 | ink faults |
|---|---|---|---|
| Pirate | Pirate | 290,801-340,000 | none; L6 starts 22,801 |
| River Pirate | River Pirate, Merchant Marine, Privateer (one shared ladder) | 329,401-389,500 | none |
| CS Navy Sailor / CS Sea Dog | Sailor, Sea Dog | 325,601-375,000 | none |
| CS Naval Infantryman | Naval Infantryman | 340,501-400,600 | L5 prints 18,501; L4 ends 16,500, so 16,501 |
| CS Navy Commando | Nautical Commando | 385,001-450,000 | none |
| Pirate Slaver | Pirate Slaver | 329,881-389,880 | L2 prints 2,111 (2,121); L3 prints 4,221 (4,241); L4 prints 8,441 (8,481); L5 begins 16,880 (16,881) |

The cache p128 numbers the previous agent flagged as glitched are the ink,
not the extraction. Import the repaired values and cite the printed faults in
the class note. Two cross-book facts:

- The **Pirate** ladder reaches L6 at 22,801; the held `pirate` class (South
  America) reaches L6 at 21,001. Same name, different ladder: see *Classes*.
- The **Sailor / Sea Dog** ladder (1,951 ... 325,601) is the one the held
  `sea-dog` (Lone Star) already carries.

## Inventory

Counted by structure over all 130 cached pages, not by reading prose.
`Attribute Requirement` sits on 4 pages (cache p032, p034, p036, p039),
`O.C.C. Skills` on 7, `R.C.C. Skills` on 3 (p040, p099, p107), `Standard
Equipment` on 10, `Alignment:` on 18 and `Level of Experience` on 12.

| section | printed pages | what is there |
|---|---|---|
| front matter, Contents, Quick Find | 1-5 | no rows; maps listed on 8-12 |
| Introduction, history, Six Powers, Order of Battle, three fleets, bases | 7-26 | lore: Prosek speech and Mandate (14-16), forts (Chi-Town HQ 19, Pinnacle 20, Isle of Orleans 21, Halifax 22, smaller forts 20-23); no stat blocks |
| Key NPCs | 24-26 | 5 stat blocks (Fisher, LeBlanc, Copeland, Saunders, Moreau); Halliday (15-16) is lore only |
| Ranks, Underseas Skills | 27-29 | rank table; 19 skills and 3 notes (Navigation, Power Armor, Swimming and Fatigue) |
| O.C.C.s | 30-40 | CS Merchant Marine (30-32), CS Navy Sailor (32-34), CS Naval Infantryman (34-37), CS Nautical Commando Specialist (37-39), Sea Dog R.C.C. (39-40) |
| CSN Equipment | 40-48 | body armor (41-44), accessories (45), weapons (45), mines (46), nuclear torpedoes and missiles (48), 12 gear entries |
| Naval mechanized | 49-63 | Sea SAMAS PA-10A, Trident PA-20B, Sea-Spider, Robot Shark Sled, Death's Head Sea Sled, Water Ski Sled, Wave Demon, Barracuda Mk I, Hurricane Mk IV |
| Guided missile and escort ships | 64-70 | Sea King (a delta on Rifts Mercenaries pp.120-121, no full block), James Bay, Revenge, Wasp refits (AWS-1, AWS-2), Supply-class |
| Submarines | 72-79 | Defiance (refitted Ohio), Shark SSN-01 to 06, Orca, Stingray mini-sub; p.80 is full art |
| Carriers | 81-84 | Prosek series (CVN-73, 82, 85), Chi-Town class CVN-1 |
| Aircraft | 85-96 | Sea Striker, Shrike, Dagger, Eagle (unmanned), Super-Tomcat, Sea Storm, Sea Wasp, Standard Sky Cycle (an Army reprint note, no block) |
| Monsters of the Deep | 97-111 | 10 creatures |
| Pirates | 112-117 | Pirate, Pirate Slaver, River Pirate, Privateer O.C.C.s |
| Black Bay Raiders, Queenston Harbor, Nuhr dwarves | 118-123 | Remington (119), Seabreeze (121-122), Rhees, Duncan of Argyle, the Drakes (122-123) |
| Techno-Wizard gear, Windjammer | 123-126 | Talisman of Armor, Firebolt Musket and Pistol, Kisentite weapons, Windjammer Frigate (125-126), Dome of the Elements (126) |
| Manitoulin Kingdom Privateers, Iron Heart Avengers | 126-127 | groups only; pirate equipment note on 127 |
| Experience Tables | 127 | six ladders |
| Palladium catalog | 128 | house ad |

Full-art pages with no text: folios 6, 13, 36 and 80.

### Zero in this book, and how it was checked

**No new spells, no new psionic power list, no new skills.** Run over all 130
cached pages with `grep -Ei`: `Spell Strength` 0 files, a `Level:` line 0, a
`P.P.E. Cost:` line 0. `I.S.P.` as a cost or stat line appears on four pages
(p102, p108, p109, p110), all monster stat blocks. `Duration:` appears on three
pages (p100, p109, p125: monster powers and the Dome of the Elements) and
`Range:` on 49 pages, all vehicle weapon lines. The Maelstrom-Maker's mention
of Water Elemental and Ocean Magic spells points to Underseas and the Book of
Magic. The 19 underseas skills are all held (see the diff), and **no O.C.C.
exists outside the nine below plus the Sea Dog R.C.C.** The book states that
the skills are printed in Underseas (p.210) too.

The list on p.30 also names other CS Army classes that sail with the Navy
(EOD Specialist, Juicer, the old Army Nautical Specialist, RPA Elite and
SAMAS Pilot, RPA Fly Boy Ace, Special Forces); they are described in CWC and
the Rifts Ultimate Edition, not here. Leave them out.

## Classes

### Playable and optional O.C.C.s and R.C.C.s (9) — pages 30-40 and 112-117

| class | pages | XP ladder (p.127) |
|---|---|---|
| CS Merchant Marine ("Merchant Man" in the Contents) | 30-32 | River Pirate / Merchant Marine / Privateer |
| CS Navy Sailor, 7 MOS packages (Communications Tech, Sensors Operator, Mechanic, Medic, Gunner, Aviator, Officer) | 32-34 | Sailor / Sea Dog |
| CS Naval Infantryman ("Navy Infantry Soldier"), 2 special trainings (Naval Infantry RPA, Reconnaissance Landing Team Commando) | 34-37 | Naval Infantryman |
| CS Nautical Commando Specialist (Navy SEAL) | 37-39 | Navy Commando |
| Navy Sea Dog R.C.C. | 39-40 | Sailor / Sea Dog |
| Pirate | 113 | Pirate |
| Pirate Slaver | 115 | Pirate Slaver (book recommends against it as an optional class) |
| River Pirate | 116 | River Pirate / Merchant Marine / Privateer |
| Privateer | 117 | River Pirate / Merchant Marine / Privateer (an NPC and a player O.C.C.) |

Production on 2026-12-07 holds 940 classes. Ten names were tried:

| book prints | production holds | verdict |
|---|---|---|
| Pirate | `pirate` (South America, pp.47-48) | **a different class with the same name**: L6 at 21,001 against this book's 22,801. Needs an id of its own. |
| Sea Dog | `sea-dog` (Lone Star, pp.40-41) | a reprint, same Newfoundland ladder: a correction at most, not an addition |
| Swamp-Sludger | `swamp-sludger` (D-Bees of North America, pp.200-201) | a reprint; the book makes it an NPC, villain and optional R.C.C. |
| CS Navy Sailor | `sailor` is South America's; `navy-seaman` and `marine` are Underseas's | different classes, new row |
| CS Nautical Commando Specialist | `cs-nautical-specialist` (CWC pp.79-80) | the old Army class, a different class, new row |
| CS Merchant Marine | `merchant` is Palladium Fantasy, and Australia holds a Merchant Trader | different, new row |
| CS Naval Infantryman, Pirate Slaver, River Pirate, Privateer | none | new rows |

That is **7 new class rows plus 3 collisions or reprints** (Pirate, Sea Dog,
Swamp-Sludger). The Underseas survey shows that its MOS packages are a class
field (`MOS: navy-seaman`); the Sailor's seven packages and the Infantryman's
two special trainings should use it.

### NPC-only or optional, excluded as player classes

- The Aqua-Hydra, Crab Warriors, Dragonfish, Horned Whale, Maelstrom-Maker and
  the water creatures on pp.98-111 are NPC monsters. Only the **Swamp-Sludger**
  is playable. The book advises against Crab Warriors as player characters.
- Pirate Slaver (115) is not recommended as an optional class. The row is
  still worth importing because the book defines a full block.

## Catalog diff

Run against **production** (`--remote`) on 2026-12-07, with entry files built
from the cache. The totals before any import: skills 524, classes 940,
vehicles 894, gear 5,460, creatures 937, notable_npcs 975.

### skills: 0 new, 19 held

`node scripts/catalog-diff.mjs --remote --table skills --entries <parsed>.json`
returns 16 matched and 3 reported missing; all three missing are **false
gaps**. Five more matched by alias.

| book prints | catalog holds | verdict |
|---|---|---|
| Undersea Demolitions | `Demolitions: Underwater` (id 189, RUE pp.302-303) | held |
| Pilot: Submersibles | `Boat: Submersibles` (id 294, Underseas p.212) | held |
| Underwater Navigation | `Navigation: Underwater` (id 305, Underseas p.212) | held |
| Pilot: Advanced Deep Sea Diving | `Advanced Deep Sea Diving` | alias, held |
| Pilot: Warships & Patrol Boats | `Military: Warships & Patrol Boats` | alias, held |
| W.P. Harpoon or Spear Gun | `W.P. Harpoon & Spear Gun` | alias, held |
| Pilot: Water Skiing & Surfing, Pilot: Water Scooters | same names under another prefix | held |

### classes: 7 new, 3 held (above)

### vehicles: about 26 new, 2 held

Held: the Windjammer TW Frigate (id 573, Book of Magic pp.339-340) and the
Standard Sky Cycle, which is the Army AFC-023 (id 540, RUE pp.253-254). Three
held rows have similar names and are **different vessels**: Underseas's USS
Stingray & Seadragon Attack Submarines (id 72), CWC's PA-06A Death's Head SAMAS
(id 303) and CWC's CS Wind Jammer Sky Cycle (id 329). Everything else is new;
hull classes count once each, so Prosek CVN-73/82/85 and Shark SSN-01 to 06 are
class entries. The Sea King (p.64) is a delta on the Rifts Mercenaries block
with exceptions and has no full stat block.

### gear: 12-13 new

Matched: Talisman of Armor (id 13342, Book of Magic p.316) and the TW Firebolt
Pistol (id 13407, Heroes of the Megaverse p.113, plus the `TW Nuhr Firebolt
Pistol` id 14354, Book of Magic p.323).

| book prints | catalog holds | verdict |
|---|---|---|
| TW Firebolt Musket | `TW Nuhr Firebolt Musket` (id 14353) | held, false gap |
| Kisentite Bayonets, Kisentite Swords | `Nuhr TW Kisentite Bayonet` / `Sword` (ids 14345, 14346) | held, false gap |
| Nuhr Rune Mail | appears only inside an NPC block (100 M.D.C.); the Nuhr rune armors are held from D-Bees p.151 | not a gear entry here |
| CA-4 Mk2 Shark | `CA-4 Standard Dead Boy Armor` (id 13174) | different, new |
| CA-7 Mk2 Skull Armor | `CA-7 Special Forces Heavy Dead Boy Armor` (id 13179, CWC) | different, new |
| torpedoes | `Torpedo Mini` to `Heavy` (Underseas p.117) | held |

Genuinely missing: CA-4 Mk2 Shark, CA-7 Mk2 Skull Armor, CSNA-1 Lightning
Strike, CNA-2 Barracuda, CS-500 Sky Pack, CSN-600 Deep-Six Sea Pack, CSN-20
Speargun, CSN-T30 Torpedo-Grenade Launcher, Limpet Mines (three models, to
check), Naval Mines (HE, plasma, fusion), Mk108 Firefly, BGM-109 Tomahawk CSN
version, and the Dome of the Elements (decide whether it is gear or a vessel
system).

### creatures: 8 new, 2 held

Held: Crab Warrior (id 649, D-Bees pp.48-51; the book prints it plural) and
Swamp-Sludger (id 683, D-Bees pp.200-201), both reprints in the other
direction. Compare values at import; production wins on a difference. Missing:
Aqua-Hydra, Dragonfish, Giant Leech, Horned Demon-Fish, Horned Whale,
Maelstrom-Maker, Water Serpents, Giant Waterstriders. Nearest names are
different animals (Hydra Dragon 82, Giant Squid, Ukt Water Serpents 164 from
Spirit West, Power Leech 383, Killer Whale). The Water Serpents here are
freshwater snake-like predators, so verify against Spirit West before
treating them as new. Hand-check the Horned Whale against Underseas's whales,
which the book points to.

### notable_npcs: 11 stat-blocked, all new

Production matched none of 12 names tried. The only near-hit, a nameless
Drake (id 829, Hades), is false. New: Fisher, LeBlanc, Copeland, Saunders,
Moreau (pp.24-26), Remington (119), Seabreeze (121-122), Bronn Drake and Odan
Drake (123), Sampson Rhees and Duncan of Argyle (122-123). Halliday (15-16) is
lore with no stats, and the third mate Ardgraz is one line.

## Extraction plan

Phase 4 costs money; everything above was free. Proposed, pending Nate's
agreement. The data would ship as the repo's pipeline allows, with
`rows-sql.mjs`, `vessel-sql.mjs` and `bestiary-sql.mjs`.

1. **7 classes** from pp.30-40 and 113-117: attributes, skills, equipment,
   the six ladders from p.127 with the ink repairs above, the MOS packages
   as the class field Underseas established. Pirate needs a new id. Take the
   class-import skill's batching; one batch per section.
2. **About 26 vessels** from pp.49-96 via `vessel-sql.mjs`, with locations and
   weapons; the Prosek and Chi-Town carriers and the Shark and Revenge groups
   as class entries. Skip the Windjammer and Sky Cycle (held).
3. **12-13 gear rows** from pp.41-48.
4. **8 creatures** from pp.97-111 via `bestiary-sql.mjs`, with the Crab
   Warrior and Swamp-Sludger comparison against the held rows.
5. **11 notable NPCs** from pp.24-26 and 119-123.

Left out, with the reason:

- The 19 skills: all held from Underseas and RUE.
- Spells and psionic powers: the book prints none.
- Halliday, Ardgraz, the Sea King's full block and the Sky Cycle: lore, or
  held elsewhere.
- The CS Army classes the O.C.C. list names (EOD, Juicer, SAMAS and the
  rest): other books.
- Maps (pp.8-12) and Black Bay, Queenston and Manitoulin lore: no rows.

Questions for Nate before extraction:

1. Is the Dome of the Elements a gear item or a vessel system?
2. Should Pirate Slaver be imported as a class given the book's advice?

### Close-out (2026-12-11)

Rulings taken, on Nate's standing instruction of 2026-12-09 to take this
survey's recommendations:

- Question 1: the Dome of the Elements shipped as a gear row.
- Question 2: the Pirate Slaver shipped as a class, because the book prints a
  full block.
- Notable NPCs: every stat-blocked NPC, including the five Quick Stats blocks
  on pp.24-26 (the option not taken was classes only). An NPC with only a
  one-line mention is skipped.
- Two-class NPCs (Copeland, Saunders, Moreau) carry both classes in `occ` and
  the naval level in `level`; armor-only M.D.C. sits in `bonuses_note`. Both
  are the catalog's existing shape for notable NPCs, so no new app gap was
  recorded in `BOOK-INGEST-AUDIT.md`.

Not imported, with the reason:

- The Sea King (p.64): a delta on Rifts Mercenaries with no stat block.
- The Windjammer TW Frigate (pp.125-126) and the Standard Sky Cycle (p.96):
  held from Book of Magic and RUE.
- The held reprints: the Sea Dog R.C.C. (Lone Star), the Crab Warrior and the
  Swamp-Sludger (D-Bees of North America); compared, production stands.
- Halliday (pp.15-16, lore with no stats), the third mate Ardgraz (one line),
  Nhazur and Tides (no stats), and the Aqua-Hydra Trash (p.120, a creature
  named inside the Queenston Harbor prose).
- The 19 underseas skills (held), and the CS Army classes the O.C.C. list
  names (other books).

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-07 | — | cache built (130 pp, text layer), registry entry added, offset +1 verified by folio, catalog diff run against production |
| 2026-12-07 | `pal/data/coalition-navy-survey` | `coalition-navy` registered in `scripts/books.json`; this survey written, status `surveyed`. No rows added. |
| 2026-12-10 | `pal/data/coalition-navy-merchant-sailor-classes` | 2 class rows from pp.30-34, one per `add-<id>-class.sql`: the CS Merchant Marine, `cs-merchant-marine` (the River Pirate / Merchant Marine / Privateer ladder), and the CS Navy Sailor, `cs-navy-sailor` (the Sailor / Sea Dog ladder), its seven MOS packages as an M.O.S. of 7, choose 1, pinned on the `**MOS:**` line above. Navigation and Weapon Systems ride inside each package so the Officer's and Gunner's higher bonuses replace them. The Sea Dog R.C.C. (pp.39-40) matches the held Lone Star `sea-dog` line for line: no correction. Status `importing` |
| 2026-12-10 | `pal/data/coalition-navy-infantry-commando-classes` | 2 class rows from pp.34-39, one per `add-<id>-class.sql`, applied `--remote` before the merge: the CS Naval Infantryman, `cs-naval-infantryman` (its own ladder, level 5 repaired to 16,501), its two special trainings plus No Special Training as an M.O.S. of 3, choose 1, pinned on the `**MOS:**` line above; and the CS Nautical Commando Specialist, `cs-nautical-commando-specialist` (the Navy Commando ladder), a new row beside CWC's `cs-nautical-specialist`. The p.39 CA-7 Mk1 is stored as the held CA-7 Special Forces armor with the Mk1/Mk2 mismatch noted in the class; the Mk2 gear row stays for the gear batch. An MOS option has no home for its own attribute requirements, issue or pay: `BOOK-INGEST-AUDIT.md` F158. Classes citing this book 2 to 4. Status `importing` |
| 2026-12-10 | `pal/data/coalition-navy-pirate-classes` | 4 class rows from pp.113-118, one per `add-<id>-class.sql`, applied `--remote` before the merge: the Pirate as `pirate-cs-navy` (the Pirate ladder; the held South America `pirate` is a different class and is untouched), the Pirate Slaver, `pirate-slaver` (its own ladder with the p.127 ink faults repaired; imported as a class although the book advises against it, because it prints a full block), the River Pirate, `river-pirate`, and the Privateer, `privateer` (both on the River Pirate / Merchant Marine / Privateer ladder). The Privateer runs to p.118. No new app gap: the scoped Technical bonus follows F138. Classes citing this book 4 to 8. Status `importing` |
| 2026-12-10 | `pal/data/coalition-navy-gear` | 18 gear rows in `~521-coalition-navy-gear.sql`, applied `--remote` before the merge: the CA-4 Mk2 Shark, CA-7 Mk2 Skull, CSNA-1 Lightning Strike and CNA-2 Barracuda armors (main body in `mdc`, the other locations in the description), the CS-500 Sky Pack and CSN-600 Deep-Six Sea Pack (lowest of the three power-source prices stored, all three in `cost_note`), the CSN-20 Speargun, the CSN-T30 Torpedo-Grenade Launcher, three fusion limpet mines and one plastique limpet mine (p.46 prices three plastique types and prints four damage lines, so it is one row with all four), three naval mines, the Mk108 Firefly and the BGM-109 Tomahawk (no price printed), pp.41-48; and the Dome of the Elements (pp.125-126) as a gear row, on the survey's question 1. The plan counted 12-13; the book prints 18 once the mine models are split. No new app gap: armor locations, several prices and a device's spells as prose follow the catalog's existing shape. Gear citing this book 0 to 18. Status `importing` |
| 2026-12-10 | `pal/data/coalition-navy-vessels-mechanized` | 9 vehicle rows in `~522-coalition-navy-vessels-mechanized.sql`, with 64 locations and 35 weapon entries, applied `--remote` before the merge: the PA-10A Sea SAMAS and PA-20B Trident (power armor), the CSN-006 Sea-Spider (robot), the Robot Shark Sled, the Death's Head Underwater Sea Sled, the Navy Jet Ski and the AWC-012 Wave Demon (vehicles), and the CPB-001 Mark I Barracuda and CPB-004 Mark IV Hurricane (ships), pp.49-63. The Trident's interchangeable forearm units and the Barracuda's turret options are one weapon entry each, with the book's system and option in the note; the Barracuda's five standard configurations are prose. Printed slips are kept and named in the rows. Underseas's Trident carrier and VX-20,000 Barracuda and CWC's PA-06A SAMAS are different vessels and untouched. No new app gap. Vehicles citing this book 0 to 9. Status `importing` |
| 2026-12-10 | `pal/data/coalition-navy-vessels-ships-subs` | 8 vehicle rows in `~523-coalition-navy-vessels-ships-subs.sql`, with 45 locations and 24 weapon entries, applied `--remote` before the merge, all `ship`: the CSS James Bay-class and Revenge-class guided missile destroyers, the refitted Wasp-class amphibious warfare ship (AWS-1 and AWS-2 as one entry), the CT-008 Supply-class transport, the Defiance-class (refitted Ohio) ballistic missile submarine, the Shark-class attack submarines (SSN-01 to 06 as one class entry), the Orca-class attack submarine and the SSN-10 Stingray mini-sub, pp.64-79. The Sea King (p.64) is a delta on Rifts Mercenaries with no stat block of its own and is skipped, on the survey's recommendation. Helicopters, aircraft, robot loaders, commandos and sensors are prose; the Supply's two robot lifters are stored as a location. Printed slips are kept and named in the rows. Underseas's USS Stingray and Seadragon are different vessels and untouched. No new app gap. Vehicles citing this book 9 to 17. Status `importing` |
| 2026-12-11 | `pal/data/coalition-navy-vessels-carriers-aircraft` | 9 vehicle rows in `~524-coalition-navy-vessels-carriers-aircraft.sql`, with 63 locations and 33 weapon entries, applied `--remote` before the merge: the Joseph Prosek-series carrier (CVN-73, 82 and 85 as one class entry) and the CSS Chi-Town (CVN-1) as `ship`, the CSN-115 Sea Striker, CSN-117 Shrike, CSN-118 Dagger, GAW-F14 Super-Tomcat and the CH-10N Sea Storm and CH-12N Sea Wasp helicopters as `vehicle`, and the CSN-120 Eagle as `drone`, pp.81-96. The Sky Cycle (p.96) is the held Army AFC-023 with naval changes and no stat block of its own, and is skipped, on the survey's recommendation. The Super-Tomcat prints S.D.C. and M.D.C. together for every location; the M.D.C. figure is stored and the S.D.C. kept in each `mdc_note`. Printed slips are kept and named in the rows. No new app gap: the Super-Tomcat's paired figures are one armor value in two units at the book's 100 to 1, so one stored unit loses nothing. Vehicles citing this book 17 to 26. Status `importing` |
| 2026-12-11 | `pal/data/coalition-navy-creatures` | 8 creature rows in `~525-coalition-navy-creatures.sql`, with 39 attacks in `stat_attacks`, applied `--remote` before the merge: the Aqua-Hydra, Dragonfish, Giant Leech, Horned Demon-Fish, Horned Whale, Maelstrom-Maker, Water Serpent and Giant Waterstrider, pp.97-112 (the Waterstrider's block runs onto 112), none playable. The Crab Warrior (pp.100-101) and Swamp-Sludger (pp.109-110) are reprints of the held D-Bees of North America rows and are compared, not re-imported: attributes, Horror Factor, P.P.E., I.S.P., size and weight agree, and where the two books differ production stands, on the survey's recommendation. The Water Serpent is new (Spirit West's Ukt Water Serpents are a far larger animal) and so is the Horned Whale (no Underseas whale is horned). Location M.D.C. sits in `pools_note`, as every earlier bestiary batch stores it, and printed slips are kept and named in the rows. No new app gap. Creatures citing this book 0 to 8. Status `importing` |
| 2026-12-11 | `pal/data/coalition-navy-npcs` | 11 notable NPC rows in `~526-coalition-navy-npcs.sql`, with 6 attacks in `stat_attacks`, applied `--remote` before the merge: Fleet Admiral Travis Fisher, Admiral Rene LeBlanc, Vice Admiral Nathan R. Copeland, Captain Fletcher Saunders and Major General Jean-Pierre Moreau (pp.24-26, Quick Stats only), Gus Remington (pp.118-119), Lilia Seabreeze (pp.121-122), Sampson Rhees, Duncan of Argyle, Bronn Drake and Odan Drake (pp.122-123). Every figure read off a page render; printed slips are kept and named in the rows (Fisher's age). No new app gap: two-class levels and armor-only M.D.C. follow the existing notable NPC shape. Notable NPCs citing this book 0 to 11. Status `imported`: the plan is done, see *Close-out* |

### What remains

Output of `node scripts/source-coverage.mjs --remote` on 2026-12-07 with the
registry entry present. There is **no `coalition-navy` line** in the per-book
list: that list names only books that have rows citing them, and none do. The
run's header reads 64 of 66 registered books present, with `coalition-navy
(130)` in the cached list. The per-book lines nearest to it are:

```
  cb1                114 / 0
  cwc                 87 / 0
```

```
BACKLOG       rows an importer created and nobody finished
  gear stubs            13   description still says STUB — created by class import
  skill stubs            6   created by an import and never given a base %, a bonus or a note
  spell stubs           58   level 0 and 0 P.P.E.
  psionic stubs          3   0 I.S.P.
  spell text missing     1   nothing for the codex to show
  psionic text missing   0   nothing for the codex to show
```

None of these lines is this book's, since nothing from it has been imported.
Also unchanged: 310 gear rows and 24 vessels print no price, which is the
finished state for a book that printed none.
