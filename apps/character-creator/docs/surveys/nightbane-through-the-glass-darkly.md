# Nightbane World Book Three: Through the Glass Darkly — survey

**Status:** `imported` — the extraction plan is done: 5 classes, 80 spells, 3 skills, 31 gear rows, 21 creatures and 12 named NPCs. What was left out on purpose is under *What was not imported*. A sourcebook for the existing `nightbane` system: the magic book. (2026-12-25)

**Rows citing this book:** classes 5, gear 31, skills 3, spells 80, notable_npcs 12, creatures 21

Slug `nightbane-through-the-glass-darkly`. Cached 2026-12-20 from
`Nightbane - World Book 3 - Through the Glass Darkly.pdf`, 154 PDF pages,
**text layer**. Copyright 1997; the copyright page prints a second printing of
June 2000. Written by Kevin Hassall, game system and additional text by Kevin
Siembieda.

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

## Page offset

`page_offset: 1` (from `scripts/books.json`) — cache file page = printed folio
+ 1, so printed folio F is `p<F+1>.txt` and `read-columns.py <F+1>`. Verified by
folio off the cache text at cache p050 (49), p140 (139) and p152 (151); one
region. Cache p153-p154 are an ad and the back cover.

Cache health: welded_pages 0; corrupt_pages one glyph each on cache p004, p007,
p048, p069, p101, p138 (printed 3, 6, 47, 68, 100, 137). Printed 68 garbles one
spell name (Remove Tumor); printed 100 is a full-page illustration whose text
layer is noise. Substituted digits on 21 pages (`!D6xlO` is 1D6x10). The
Paralysis spell (66) has its P.P.E. line over the page; the level-5 index entry
gives 12.

## The book's authority tables

| page | table | states |
|---|---|---|
| **152** | *Experience Tables* | 8 ladders: Acolyte, Channeller, Cybermage, Fleshsculptor, Mystic, Mirrormage, Nemesis R.C.C., Sorcerer |
| 56 | Sorcery spell index | the 22 Sorcery spells by level |
| 64 | Fleshsculptor spell index | the 37 Fleshsculptor spells by level |
| 71 | Mirror magic index | the 19 Mirror spells by level (none at 11 or 13) |
| 5 | *Quick Find* | Denizens of the Nightlands and their pages |

**Spell levels and costs are printed twice** (index and description), so they
are reconciled, not transcribed. **The Sorcerer and Mystic get ladders of their
own on 152** although the core book (printed 233) puts the Sorcerer on a shared
Ashmedai, Psychic & Sorcerer ladder and the Mystic on Snakebird & Mystic: compare
the numbers before deciding whether the held classes change.

## Inventory

Counted by structure over all 154 cached pages.

| section | printed | what is there |
|---|---|---|
| Magic After Dark Day | 7-9 | setting; nothing importable |
| New skills | 9-10 | 3 new descriptions + Principles of Magic restated with per-class bases |
| Magic O.C.C.s | 10-24 | **8 class entries**: Sorcerer and Mystic reprinted from core; Acolyte, Channeller, Cybermage, Fleshsculptor, Mirrormage O.C.C.s new; Nemesis R.C.C. new |
| Optional tables | 14-36 | Channeller Source (11 rows), Sorcerous Proficiencies (10), Sorcerous Limitations (11), Multiple Personalities (4 sub-tables), Random Manifestations of Magic (21), Failed Spell Invention (14, on 38) |
| Cybermagic rules | 17-21 | construction rules, 4 sample devices, Bionic-Grotesque implants (1 example) |
| Familiars | 45-53 | 20 familiar powers with P.P.E. costs; 14 Earth-animal stat blocks; 5 Nightlands familiars |
| Divination | 53-55 | method list; Random Divinations (10 rows) |
| **New spells** | 56-75 | **78**: 22 Sorcery, 37 Fleshsculptor, 19 Mirror |
| Shadowleague | 76-87 | organisation; rumour table (18 rows); 2 NPC blocks |
| Brotherhoods | 87-100 | 7 organisations; 1 restricted spell (93) |
| Magical sites | 101-108 | about 10 places; 1 NPC quick block |
| Arcane Echoes | 108-120 | 8 intelligent artifacts, 4 voodoo charms, rings and talismans, 6 sample historical rituals (one with mechanics) |
| Story plots, adventures | 121-150 | 10 NPC blocks, 4 creature blocks, 1 ritual spell (144) |
| The Mirrorwall | 150-151 | cosmology |
| **Experience Tables** | **152** | 8 ladders |

Totals: 8 classes (6 new), 81 spells (78 in the spell chapter + 3 elsewhere:
The Masters' Syrem 93, The Puppet-Slaves Ritual 144, Making Clear the Unseen
Spirits 118), 4 skills, 23 creatures, 14 named NPC entries, 22 gear items.

### Zero of these, and how that was checked

- **Talents:** `talent` on 15 pages, every one a mention.
- **Morphus tables:** 5 mentions on 4 pages, no table.
- **Psionic powers:** 4 `I.S.P.:` lines, all class or NPC blocks.
- **Vehicles and priced equipment:** none; the 17 `$` lines are Cybermagic build
  costs and flavour.

## Rules it adds or changes

- **Three magic traditions** (56-75). Fleshsculptor magic (63) is cast only by
  Fleshsculptors, is physical and permanent so dispels do not undo it, and is
  usually by touch. Mirror magic (71) costs the printed P.P.E. for a Mirrormage,
  who draws half from the Mirrorwall (21); **any other class pays double**.
  Heavy casting in one place weakens the Wall.
- **Mystic change** (12): from 4th level a Mystic may take spells from any list,
  including Fleshsculptor and Mirror.
- **Principles of Magic bases per class** (9-10): non-mages, mages, the Acolyte
  and the Sorcerer's class ability each start at a different base.
- **Optional Sorcerous Proficiencies and Limitations** (24-28), taken in place
  of secondary skills; a **Multiple Personalities** generator (28-30).
- **Living Magic** (33-34): a long-lived spell of level 8+ can become a being,
  with H.P., S.D.C. and P.P.E. scaled from the spell.
- **Spell invention, variants and conversion** (36-39): percentage rolls built
  from I.Q. plus M.E., with a failure table.
- **Familiars** (45-49): permanent P.P.E. buys powers from a list of 20; one
  familiar at a time; Nightlands familiars cost a fifth more and cannot be made
  loyal.
- **Cybermagic** (17-21): one spell per part-living device, running
  indefinitely, P.P.E. locked until the device is destroyed, build cost scaling
  tenfold per spell level; Bionic-Grotesque implants are smaller, slower and
  dearer, up to ten per body with a P.B. penalty.
- **Channeller** (15-16): intuitive spells from level 2, Sorcery levels 1-6
  only; under stress any spell level 1-15 can fire at half cost.
- **Nemesis R.C.C.** (23-24): a Nightlands double built on a core race
  (Ba'al-Zebul, Night Prince, Hound Master, Great Hound, Ashmedai, Snake Bird,
  Doppleganger, Night Gnome, Beautiful People); it has no skills and no stat
  block of its own, but a ladder on 152. Nightbane have no Nemesis (24).

## Classes

| class | printed | status | ladder (152) |
|---|---|---|---|
| Sorcerer O.C.C. | 10-11 | reprint of core; held as `nb-sorcerer` | own Sorcerer table |
| Mystic O.C.C. | 12-13 | reprint with the 4th-level rule change; held as `nb-mystic`, which carries the change | own Mystic table |
| Acolyte O.C.C. | 13-14 | held as `nb-acolyte` | yes |
| Channeller O.C.C. | 14-16 | held as `nb-channeller` | yes |
| Cybermage O.C.C. | 17-18 | held as `nb-cybermage`; the book prints a balance warning | yes |
| Fleshsculptor O.C.C. | 20-21 | held as `nb-fleshsculptor`; must be at least a minor psionic | yes |
| Mirrormage O.C.C. | 21-23 | held as `nb-mirrormage` | yes |
| Nemesis R.C.C. | 23-24 | new template; offered for players and NPCs (9) | yes |

The contents list a "Cybermagic O.C.C." on 19: it is the Cybermagic rules
section, not a ninth class.

## Catalog diff

Run against **production** (`--remote`) on 2026-12-20.

| table | book | matched | disagree | missing | verdict |
|---|---|---|---|---|---|
| imported_classes (nightbane, 19 published) | 8 | 2 | — | 6 | Sorcerer and Mystic held; six new |
| spells (1,574 rows), `--compare level,ppe` | 81 | 0 | 2 | 79 | all new; the 2 disagreements are name collisions |
| skills (528 rows) | 4 | 0 | 0 | 4 | 3 real gaps, 1 near-reuse |
| creatures (1,175 rows) | 23 | 0 | 0 | 23 | all new |
| gear (6,182 rows) | 22 | 0 | 0 | 22 | all new |

**Spells: the two "disagreements" are other books' spells.** Create Zombie in
the catalog is *Rifts Book of Magic* (level 12, 250); Age is the *Palladium
Fantasy* main book (level 9). This book's are different spells. Three names
also repeat **inside** this book across traditions (Reanimate Flesh, Destroy
Dead Flesh, Destroy Undead Flesh, at different levels or costs). The catalog
already namespaces traditions as `Tradition: Name` (a `Nightbane:` prefix
exists), so the import should name these `Fleshsculptor: …` and `Mirror: …`,
and the colliding Sorcery ones `Nightbane: …`, linked with `same_spell_as` where
a pair is the same spell. No near-miss under distance 4 is a real match
(Life Plant ~ Lifeblast, Replace Limb ~ Restore Limb are different spells).

**Skills.** Divination and Principles of Magic are absent from the catalog. The
core book's magic classes name Principles of Magic (core printed 115, 118) but
its skill list never describes it; this book does, so it fills a core gap.
Sculpting & Whittling is the catalog's **Whittling & Sculpting** (*Rifts
Ultimate Edition*) by another name: reuse with an alias, not a new row.
Imitate Voices & Impersonation combines two held skills (Imitate Voices &
Sounds, Impersonation); it is a new Nightbane row unless Nate wants it folded.

**Creatures.** The 14 Earth animals are excerpted from *Monsters & Animals*;
none are catalog rows under these names (Brown Bat ~ Brown Bear is not a
match). Three of them are held for other systems only: Common Gray Wolf (rifts)
and Wolf (dead-reign), Leopard (rifts), and Cougar/Mountain Lion (dead-reign). A
nightbane character does not see those, so each has a `nightbane` row here. The
5 Nightlands familiars and 4 adventure creatures are new. The typical Hunter (143) restates a core creature and should be skipped.

## Extraction plan

1. 78 chapter spells in three batches by tradition (indexes 56, 64, 71), each
   with its tradition prefix; plus The Masters' Syrem and The Puppet-Slaves
   Ritual. Mirror spells carry the Mirrormage price, with the double cost for
   others in the note.
2. Divination, Principles of Magic, Imitate Voices & Impersonation (3 skills);
   an alias for Sculpting & Whittling.
3. Acolyte, Channeller, Cybermage, Fleshsculptor, Mirrormage as `nightbane`
   O.C.C.s with the 152 ladders; the Mystic rule change onto `nb-mystic`.
4. 22 creatures (skip the restated Hunter).
5. 22 gear rows (artifacts, charms, Cybermagic samples; no prices).
6. 14 named NPCs.

Left: the optional tables (Proficiencies, Limitations, Personalities,
Manifestations, Divinations) — G.M. tools with no carrier; the five folklore
rituals with no mechanics; organisations and sites (lore).

## Gaps to file

- Mirror magic's price depends on the caster's class (double for non-Mirrormages):
  `spells.ppe` holds one number. Filed 2026-12-24 as `BOOK-INGEST-AUDIT` `F214`.
- A tradition restricted to one class (Fleshsculptor magic): **no gap**, read
  2026-12-23. A level-gated pick reaches a tradition's spells only where the class
  names it in `magic.spell_traditions_allowed` (`BOOK-INGEST-AUDIT` `F57`), so
  the Fleshsculptor, and the Mystic from 4th level, must name `fleshsculptor`.
- Nemesis R.C.C. is a template laid over another race: no class shape for it.
- Familiars bought with permanent P.P.E. have no table.

## Questions for Nate

- **Nemesis R.C.C.:** import as a playable class? Recommend **no** for now: it
  has no skills or stats of its own, so leave it as lore and revisit with a
  template mechanism. **Ruled 2026-12-20: as recommended, see *Rulings*.**
- **Sorcerer and Mystic ladders:** if 152 differs from the core ladders,
  recommend keeping the core ladder on the held classes and recording this
  book's in `extraction_notes` (the core is the system's rulebook). **Ruled 2026-12-20: as recommended, see *Rulings*.**

## Rulings

Nate, 2026-12-20, each taken as this survey recommended:

- **The Nemesis R.C.C. is not imported as a playable class** (Q1, the first question). It stays lore until a template mechanism exists.
- **The held Sorcerer and Mystic keep the core ladders** (Q2, the second question). Where p.152 differs, this book's ladder goes in `extraction_notes`.

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-20 | `pal/docs/nightbane-nightlands-survey` | registered in `books.json`; survey written; offset +1 verified; nothing extracted |
| 2026-12-22 | `pal/data/nightbane-through-the-glass-darkly-skill` | `~740`: Divination, Imitate Voices & Impersonation, Principles of Magic as new `nightbane` skills; `~741`: Sculpting & Whittling redirects (`rename`) to the held Whittling & Sculpting (*Rifts Ultimate Edition*, 30% +5%, the same figures; untouched), which gains the `nightbane` tag. No `skill_system_bases` row: its base does not differ |
| 2026-12-23 | `pal/data/nightbane-through-the-glass-darkly-sp-a` | `~781`: the 22 Sorcery spells (56-63), levels 1-15. 21 bare names, `tradition` empty as on the core book's own spells; Create Zombie is `Nightbane: Create Zombie`. Every level and cost in the index (56) agrees with its stat block |
| 2026-12-23 | `pal/data/nightbane-through-the-glass-darkly-sp-b` | `~803`: 19 of the 37 Fleshsculptor spells, levels 1-5 in index order (64-67), as `Fleshsculptor: <name>` in a new tradition, `fleshsculptor`; spells 22 to 41. Applied `--remote` before the merge. Left for the next batch: levels 6-15 (67-71). Every level and cost in the index (64) agrees with its stat block |
| 2026-12-24 | `pal/data/nightbane-through-the-glass-darkly-sp-c` | `~818`: the last 18 Fleshsculptor spells, levels 6-15 in index order (67-71), as `Fleshsculptor: <name>`; spells 41 to 59. Applied `--remote` before the merge. The tradition is complete at 37. Every level and cost in the index (64) agrees with its stat block |
| 2026-12-24 | `pal/data/nightbane-through-the-glass-darkly-sp-d` | `~819`: the 19 Mirror spells (71-75) as `Mirror: <name>` in a new tradition, `mirror`, at the Mirrormage's price with the double in `ppe_note`; The Masters' Syrem (93) and The Puppet-Slaves Ritual (144) under bare names; spells 59 to 80. Applied `--remote` before the merge. Every level and cost in the index (71) agrees with its stat block. Filed `F214` |
| 2026-12-24 | `pal/data/nightbane-through-the-glass-darkly-cls-a` | `add-nb-acolyte-class`, `add-nb-channeller-class` and `add-nb-cybermage-class`: three O.C.C.s with the 152 ladders, and six gear stubs (television, stereo/CD player, pocket calculator, wristwatch, workshop tools, electrical and mechanical components). Applied `--remote` before the merge. Filed `F220` |
| 2026-12-24 | `pal/data/nightbane-through-the-glass-darkly-cls-b` | `add-nb-fleshsculptor-class` and `add-nb-mirrormage-class`: two O.C.C.s with the 152 ladders, and three gear stubs (sculpting tools, books, collection of mirrors, lenses and crystals); classes 3 to 5, gear 6 to 9. `fix-nb-mystic-sorcerer-glass-darkly`: the Mystic's picks from 4th level reach this book's 78 chapter spells, and `nb-mystic` and `nb-sorcerer` record the 152 ladders. Applied `--remote` before the merge |
| 2026-12-25 | `pal/data/nightbane-through-the-glass-darkly-fam-a` | `~861`: the 14 Earth-animal familiars (46-49) as `nightbane` creatures of category `animal`, with 23 attacks; creatures 0 to 14. Applied `--remote` before the merge. Left for the next batch: the 5 Nightlands familiars (49-53) |
| 2026-12-25 | `pal/data/nightbane-through-the-glass-darkly-fam-b` | `~865`: the 5 Nightlands familiars (50-53): Scuttlers, Nightlands Scorpions Diabolic, The Beautiful People, Night-Gnomes and Vfrawk, as `nightbane` creatures with 4 attacks; creatures 14 to 19. Applied `--remote` before the merge. The familiars are complete |
| 2026-12-25 | `pal/data/nightbane-through-the-glass-darkly-gr-a` | `~887`: ten `nightbane` gear rows. The four sample Cybermage devices (19), the Bionic-Grotesque camera eye (20) and five artifacts (109-113): the Grey Tarot, the Dull Jar of Al'Adin, Mad Michele's Sculpting Hammers, the Haussman Memorial Slaughterhouse and the Hand of Simon de Barre; gear 9 to 19. Applied `--remote` before the merge. Left for the next batch: the artifacts from The Perfect Heart (113) on, the charms, rings and talismans |
| 2026-12-25 | `pal/data/nightbane-through-the-glass-darkly-gr-b` | `~892`: the last twelve `nightbane` gear rows (113-120): the Perfect Heart, the four voodoo talismans, the Salus Ring, the Talismans of Teta, three treasures of the Shahs (the Merzoum, the Amber Talisman and the Enchanted Scimitar), the Lee Amulet and the Babylonian Devil-Trap; gear 19 to 31. Applied `--remote` before the merge. The gear is complete |
| 2026-12-25 | `pal/data/nightbane-through-the-glass-darkly-npc-a` | `~898`: six named NPCs as `nightbane` notable NPCs: Angelica Lawrence and John Blake (84), Countess Erzebet Bathory (102-104), Elisa's Revenant (129), Mike Brown (129-130) and Gregg Brown (130-131); notable NPCs 0 to 6, no attacks. Applied `--remote` before the merge. Left for the next batch: the remaining NPCs and the 4 adventure creatures |
| 2026-12-25 | `pal/data/nightbane-through-the-glass-darkly-npc-b` | `~906`: two creatures, the Guard of the Astral Palace (144) and the Puppet-Slave (144-146), with 4 attacks, and six notable NPCs: Floretta (131-132), Christian Schaller (132), Devika Kenkali (141-146), Madame Li (148-149), Devika the Second (149-150) and her four servants in one row (149-150); creatures 19 to 21, notable NPCs 6 to 12. Applied `--remote` before the merge. The extraction plan is done |

### Figures the skills batch recorded, for a later ruling

- **Principles of Magic** prints three starting figures by who takes it (9-10):
  36% +2% for non-mages (the Mystic starts as one), 60% +2% for practitioners
  of magic, 50% +2% for the Acolyte. The row holds 36% +2%; the other two are
  in its note, and a class grant states its own base.
- **Imitate Voices & Impersonation** (9) prints 36%/16% for voice and a
  specific person's voice, and, with disguise and intelligence, 16% regional,
  10% a specific known person, and "+12% +4%" for a specific occupation, a
  bonus where its siblings print a base. The row holds the first figure (36%
  +4%), as every split skill in the catalog does; the "+12%" is in its note as
  printed.

### Figures the Sorcery spells batch recorded, for a later ruling

- **Create Zombie** (59-60) is level 9, 80 P.P.E., where the held row of that
  name (*Rifts Book of Magic*) is level 12, 250: a different spell, so it is
  not linked by `same_spell_as`. The book also disagrees with itself on how long
  the zombie acts: 10 hours a day in the stat block, up to 10 hours per level of
  the caster in the Limitations paragraph. The duration holds the first and the
  description names the second.
- **Draught of Life & Death** (58) prints no Saving Throw line; the column is
  empty and the description says so.
- **Bloodward** (57), **Destroy Dead Flesh** (57) and **Create Zombie** cost by
  the hour, the 100 lbs and the zombie: `ppe` holds the smallest cost and
  `ppe_note` the schedule.
- **Rituals**: 7 of the 9 print no casting time of their own; they
  hold the chapter's typical 1D4+4 minutes (56). Fatal Growth and
  Mictlantecutli's Command print one.

### Figures the first Fleshsculptor batch recorded, for a later ruling

- **Destroy Dead Flesh** and **Reanimate Flesh** (64) say they are the Sorcery
  spells of those names (57, 56) at another level, cost and duration, so
  `same_spell_as` links them; the Sorcery rows are untouched.
- **Seven costs vary**: Destroy Dead Flesh by the 100 lbs, Sense Life Essence by
  whether the caster also sees, Alter Flesh/Skin by the skin chosen (12-20),
  Elongated Appendage by duration (15 or 30), and Disfigure Flesh/Skin, Sculpt
  Flesh and Summon Tattoo by whether the change is permanent (50, 60, 30).
  `ppe` holds the smallest and `ppe_note` the schedule.
- **Sculpt Flesh** (65): the 60 P.P.E. of a permanent change recovers as usual,
  so `ppe_permanent` is empty.
- **Paralysis** (66) has its Saving Throw and P.P.E. lines on 67; they were read
  there and agree with the index (12).

### Figures the second Fleshsculptor batch recorded, for a later ruling

- **Meld Living Flesh & Bone** (68) costs 60 in the index and the stat block,
  but its recharge paragraph gives the full amount invested as 50. The row holds
  60 and `variant_note` records the 50.
- **An optional permanent sacrifice**: Replace Limb (30), Meld Living Flesh &
  Bone (60) and Total Replacement (190) let the caster give up base P.P.E. to
  make the result last. It is a choice, not a cost of casting, so
  `ppe_permanent` is empty and `ppe_note` states it.
- **Destroy Undead Flesh** (70) is this book's Sorcery spell (61) at twice the
  range, and **Age** (69) has the effect of the *Palladium Fantasy* spell Age at
  another level and range. Neither is linked by `same_spell_as`, which holds
  only for a pair whose ranges agree.
- **Reconstructive Restoration** (71) does not name who loses the point of
  P.P.E.; the row reads it as the patient.
- **Rituals**: 5 of the 6 print no casting time of their own; they hold the
  chapter's typical 1D4+4 minutes (56). Reconstructive Restoration prints twelve
  hours.

### Figures the Mirror spells batch recorded, for a later ruling

- **Making Clear the Unseen Spirits** (118) is not a row. It is a sample ritual
  with no level, range, duration, saving throw or P.P.E. line, so the book's 81
  spells of the inventory are 80 rows.
- **The Puppet-Slaves Ritual** (144, ending on 146) is called a 7th or 8th level
  spell. The row holds 7, `variant_note` says so, and the saving throw is empty
  because none is printed.
- **Hidden Reflection** (74) prints the second band of its aftereffects table as
  76-30; the row reads 16-30, the only band that fits, and `variant_note` says
  so.
- **Castle of Oblivion** (75) loses 15 of its 300 P.P.E. for good
  (`ppe_permanent`). The book does not say whether the 15 doubles for another
  caster.
- **Draw Upon the Mirrorwall** (73) costs 10, plus 1D6 for each later use within
  12 hours: `ppe` holds 10 and `ppe_note` the schedule. The index (71) spells it
  Mirror Wall; the heading's spelling is kept.
- **Rituals**: Amend Reflection, Man in the Mirror and Castle of Oblivion print
  no casting time and hold the chapter's typical 1D4+4 minutes (56).

### Figures the first class batch recorded, for a later ruling

- **Channeller saves** (16): one line gives +1 initiative, +2 vs magic, +6 vs
  possession, +2 vs horror factor and +1 vs mind control at levels 1, 3, 6, 9, 12
  and 15. The levels are read as mind control's alone; across the whole line
  possession would reach +36.
- **Channeller spells** (15): read as one discovered spell at each level from
  the second, not one ever. The optional Source table (14-15) is in the class's
  GM Notes.
- **Acolyte** (14): the trade of Secondary Skills for psychic powers is a
  pick-one group, and the matching cut in Secondary Skills is stated, not
  enforced (`BOOK-INGEST-AUDIT` `F220`).
- **Cybermage tier** (17): the page names no psychic tier; stored as minor.
- **Cybermage Principles of Magic**: 70% +2%, "same as the Sorcerer" (11), not
  the 60% that the skill description (10) gives practitioners of magic.
- **Cybermage and Fleshsculptor spells** (17): double cost is printed for the
  three automatic spells and not said of those learned later. The spell rows
  hold the Fleshsculptor's price, the shape of `F214`.
- **The Masters' Syrem** (93) and **The Puppet-Slaves Ritual** (144) are on
  neither class's spell lists, being restricted to their owners.

### Figures the second class batch recorded, for a later ruling

- **Sorcerer and Mystic ladders** (152): both equal the stored core ladders band
  for band, so `xp_table` is unchanged and the ruling on Q2 had nothing to decide.
- **Fleshsculptor magic for a Mystic**: printed 63 limits it to Fleshsculptors,
  while printed 12 lets a Mystic choose it from 4th level. The class follows 12.
- **Fleshsculptor standard spells** (21, 63): the page allows those that affect
  only flesh or the human body and names examples. The class holds a curated list
  from those examples and other body-affecting spells, not all sorcery.
- **Fleshsculptor saves** (21): one line gives +1 vs mind control, +5 vs
  possession, +5 vs horror factor and +1 vs disease at levels 1, 2, 4, 6, 9, 12
  and 15. The levels are read as disease's alone; across the line possession
  would reach +35.
- **Fleshsculptor psionics** (21): "at least a minor psionic" is a restriction in
  words. Nothing enforces it and the class grants no psionics.
- **Mirrormage spells** (22): the general note allows most summoning and
  dimensional magic without naming it. Astral Projection and seven summoning or
  control spells are read into it; without them level 4 has two spells for three
  picks. Astral Portal, Dream Window, Dream Senses and Observe Dream (*Between
  the Shadows*) were not in the catalog on 2026-12-24 and are left off.
- **Mirrormage price** (21): half P.P.E. on spells that are not Mirror magic is
  ability text the player applies, the shape of `F214`.
- **The Nightbane Mystic**: `nb-nightbane-mystic` was not checked for the
  4th-level rule.

### Figures the Earth-animal batch recorded, for a later ruling

- **Eagle** (46) and **Gray Wolf** (47) print a "4" where a plus sign belongs
  ("44 to strike", "44 to dodge"); both are read as +4.
- **Black Rat** (48) prints its weight as 2 pounds (9 kg). Two pounds is 0.9 kg;
  the row holds that and names the printed figure.
- **Crow/Raven** (46) prints one figure for hit points and S.D.C. together, 2D6;
  it is stored as hit points.
- **Wolf, leopard and mountain lion** keep their rows for other systems
  untouched. The Dog (dead-reign) is one figure for every breed, so it is
  neither the Guard Dog nor the Terrier of this book.

### Figures the Nightlands-familiar batch recorded, for a later ruling

- **Night-Gnomes** (52) print "44 to save vs possession"; it is read as +4, the
  same misprint as the Eagle's and the Gray Wolf's.
- **Vfrawk** (53) hit points are P.E. plus 1D4 per level at the fixed 12th
  level, which averages 33 or 34; the page calls 42 typical. The row holds the
  dice and its pools note names the 42.
- **"Nemtar"** (50, 51), the experience table named for the Scuttlers and the
  Beautiful People, is read as the core book's Namtar.
- **The Beautiful People and Night-Gnomes** (51, 52) print a Hand to Hand skill
  and no number of attacks, so none is stored.

### Figures the first gear batch recorded, for a later ruling

- **No price is printed** for any of the ten. The Cybermagic rule (19) gives a
  minimum build cost by spell level, which is not a price, so `cost` is empty.
- **Level twelve weight** (19): the text gives 1,000,000,000,000 lbs, where a
  factor of ten per level from one pound at level one gives 100,000,000,000.
  No row uses it.
- **Bionic-Grotesque costs** (20): "costive times more money" is read as "cost
  five times"; the two worked costs ($5 at level one, $500 at level three) agree.
  The build times do not: the text says three times as long, the examples give
  two hours and 200 hours, which is twice.
- **Hunter's Wings** (19) has A.R. 13 against magic weapons and none against
  normal ones. One `ar` cannot say that, so it is empty and the description
  states it.
- **The Dull Jar** (110) has 240 hit points as well as 400 S.D.C. and A.R. 17.
  Gear has no hit point column, so the 240 is in the description.
- **The Haussman Memorial Slaughterhouse** (111) is a building, held as gear
  because the book lists it among its artifacts. The description says it is a
  site.
- **An artifact's P.P.E., alignment and I.Q.** are in its description.

### Figures the second gear batch recorded, for a later ruling

- **No price is printed** for any of the twelve, so `cost` is empty.
- **The Talismans of Teta** (119-120), **the Curse/Warning of Doom** (114) and
  **the Enchanted Scimitar** (120) print no game figure. The rows say so and
  carry none.
- **The Magic Attack Bag** (114) prints no saving throw; its 5D6 goes direct to
  hit points.
- **The Perfect Heart** (113-114) and **the Lee Amulet** (120) keep their P.P.E.,
  alignment and I.Q. in the description, as the first batch does.

### Figures the first NPC batch recorded, for a later ruling

- **Countess Bathory** (103-104) prints P.B. 18/3. The row holds 18, how she
  appears; 3 is read as the crone seen in the mirror, and `bonuses_note` says so.
  Her languages print no percentage.
- **Mike and Gregg Brown** (129-131) are 23 and 22 in their stat blocks, 27 and 24
  in the timeline (127). The rows hold the blocks and name the timeline's figures.
- **Mike Brown's Spd** (8) is missing from the text layer; it was read off a render.
- **Elisa's Revenant** (129) prints its height as 5 ft 6 in and 1.56 m, which do not
  agree (5 ft 6 in is 1.68 m). The row holds the feet and inches.
- **None of the six** prints a number of attacks, so none is stored.
- **Judas Bleak** (84), **Dorko** (103) and **Father O'Malley** (129) have no stat
  block and no row.

### Figures the second NPC batch recorded, for a later ruling

- **Puppet-Slave** (145): the text layer reads its hit points as "IS"; the render
  shows 15.
- **Devika's Servants** (150) share one printed block and so one row. Their level,
  4, is an average.
- **Devika the Second** (150) prints the same eight attributes as the first
  Devika (146). They are stored as printed.
- **Devika Kenkali's "reanimate dead flesh"** (146) is read as the Sorcery spell
  Reanimate Flesh; the row names the printed form.
- **The Guard** (144) is one individual with fixed figures, held as a creature.
- **None of the six NPCs** prints a number of attacks, so none is stored.
- **Faith, Hope and Mercy** (142) have hit points and S.D.C. in the text and no
  stat block, so no row.
- **Christian Schaller's death** (139) gives his victims their minds back and does
  Floretta no harm; both rows say so.

### What was not imported

- **The Nemesis R.C.C.** (23-24): not playable, by the ruling above. Its ladder on
  152 is not held.
- **The typical Hunter** (143): it restates the core book's creature, which is held
  as `hunters`.
- **This book's Sorcerer and Mystic ladders** (152): in the `extraction_notes` of
  `nb-sorcerer` and `nb-mystic`. The core ladders stay.
- **Making Clear the Unseen Spirits** (118) and the other folklore rituals: no spell
  figures.
- **Named people without a stat block**, such as Judas Bleak, Dorko and Father
  O'Malley.
- **The optional tables and rules** (24-39, 53-55), and familiar powers bought with
  permanent P.P.E. (45): no carrier. The Channeller's Source table (14-15) is in
  that class's GM Notes.
- **Lore and adventure text**: the organisations, the sites, the story plots and the
  Mirrorwall's cosmology.

The last batch found no new app gap.

### What remains

Nothing from the extraction plan. The run below is the one taken before the import.

`node scripts/source-coverage.mjs --remote` (2026-12-20) lists no line for this
book: no row cites it. Its BACKLOG block on that run:

```
  gear stubs            13
  skill stubs            6
  spell stubs           58
  psionic stubs          3
  spell text missing     1
  psionic text missing   0
```
