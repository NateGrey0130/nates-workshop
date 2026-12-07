# Rifts World Book 1: Vampire Kingdoms — survey

**Status:** `imported` — 21 gear rows (the TW devices and water vehicles were already held from Rifts Book of Magic); four classes, the two Rifts vampire R.C.C.s, the Krpt and the Ti-Xibalban (the Dragon Slayer and the Jaguar People are other books' reprints already held, and Mutant Cats has no class block); 12 creatures; and 52 notable NPCs, from Reid's Rangers, the two traveling shows, the lords of Xibalba and the people of El Paso and Ciudad Juarez. The rulings taken and what was left out (the Sheriff of Ixzotz, the El Paso gang leaders, the unrun comparison of the five held classes, the unverified `published: 1991`) are under *Rulings* and *Not imported*. (2026-12-07)

**Rows citing this book:** classes 4, gear 21, notable_npcs 52, creatures 12

Slug `vampire-kingdoms`. Cached 2026-12-06 from
`Rifts - World Book 1 - Vampire Kingdoms.pdf`, 177 PDF pages, **text layer**
(`--probe` median 6,216 characters a page, 35.3% stop words). No scan, no OCR.

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

## Page offset

**Read from `scripts/books.json`**: `page_offset: 0`, printed folio F is cache
`p<F>`. It was checked by folio at five points: the contents page is cache p004
and prints 4, and p103, p171 and p176 print their own numbers. The contents'
page numbers (Doc Reid 103, Cihuacoalt/Vernulian 171) land on those pages. One
region, no exception. Printed pages run to 176; cache p177 is the back cover.

Cache health, from the manifest:

- **Welded columns** (read these from a render): p002, p003, p005, p029, p050,
  p056, p078, p117, p118, p153, p159. p029 is the gear page just before the
  squirt guns; p117-118 open the Traveling Shows chapter; p153 and p159 open
  the Yucatan chapter.
- **Corrupt glyphs**: twelve pages. Worst are p159 (8), p168 (6), p170 (4),
  p134 (3), p164 (3). p134 is the Shaper R.C.C. skills page and p170 holds
  Camazotz, so those two are read off a render.
- **Letters in digit slots**: p027 and p115, one each.
- **The contents pages p004-p005 extract as a scrambled column mess.** The
  table below was read off a render of them, not from the cache.
- The cache carries no copyright line, so `published: 1991` in the registry is
  recorded as not read from the book. A render of the real copyright page
  settles it.

## The book's authority tables

| page | table | states |
|---|---|---|
| 4-5 | Contents | the chapter and subchapter roster with printed pages |
| 5 | Quick Find Table | which entries are optional R.C.C.s, which are monsters, which are Reid's Rangers, where each gang and vampire stat block sits |
| 18 | Experience Table for Vampire R.C.C.s | the one ladder for both vampire R.C.C.s, with its bonus list |

The Quick Find Table is the authority, and it is clean: every entry resolved to
a real page on the five folios checked. Two readings differ and are recorded
under *Classes*: Quick Find lists **Mutant Cats (p.61)** and **Mii-Tar (p.112)**
as optional R.C.C.s, but the text on those pages is a gang write-up and an
NPC's stat block, not a class. Quick Find wins for the roster; the pages win
for whether a class block exists.

The contents prints "Vampire Societies" at p.24 where its neighbours run
40-47. The Quick Find Table puts the societies material at 45. It is a typo in
the contents; use 45.

## Inventory

Counted by structure over all 177 cached pages. `Alignment:` stat lines sit on
40 pages, `P.P.E.:` on 32, `I.S.P.:` on 30, `R.C.C. Skills` on 5 (p134, 146,
147, 150, 152), `Level of Experience` on 4 (p076, 077, 174, 176).

| section | printed pages | what is there |
|---|---|---|
| front matter, contents, Quick Find | 1-5 | no rows |
| Vampires | 8-26 | Vampire Intelligence (8-12), Demon Familiar (11), Master Vampire (14), Secondary Vampire (14-15), Wild Vampire (15-16), vampire powers and psionics (18-26) |
| To Kill a Vampire / Combat Notes | 26-37 | weaknesses, silver bullet, garlic, cross, water, sunlight; damage table; **gear 29-33**: silver plating and bow prices (30), anti-vampire rail-gun rounds (30), cross spotlight (30), conventional and Techno-Wizard squirt guns (30-31), TW flares, TW wood rail gun and TW water field (31-32), and **TW water vehicles on 32-33** (underwater scooter, water sled, sailboat, hover yacht, ley line flyer); no creatures |
| Vampires & Technology | 34-36 | Knock-Down Impact Table, Victim Insanity Table, Blood Loss Table; rules, no rows |
| Vampire Kingdoms, Civilization, Societies | 40-57 | the Kingdoms of Ixzotz, Mexico Empire, Muluc, Milta; the Sheriff (48) and Kryntoc (49) |
| Beyond the Threshold of Humankind | 58-98 | El Paso (58-65): police, four gangs, King Wyatt Halloway. Ciudad Juarez (66-98): police, five gangs, Guild of the Gifted, Old North Town shops and NPCs (80-91) |
| Vampire Hunters of Mexico: Reid's Rangers | 99-116 | Fort Reid and ten ranger NPCs (103-116) |
| Traveling Shows | 117-152 | show-design rules (118-127); Mr. Drak's Travelling Circus (128-138); Night Arcade & Freak Show (139-149); Bonecruncher (150) |
| The Mysterious Yucatan | 153-170 | Palenque, Yaxchilan, Xibalba (160-165) with its lords, the Demon Cities Tikal, Uaxactun, Xultun, minor sites |
| Other Monsters | 171-176 | Children of Cihuacoatl (171), Jaguar People (172), Spider Demon (173), Dybbuk (174), Incubus and Succubus (175), Agenor River Serpent (176), Camazotz (170) |

**Zero in this book:** no new spells and no new skills. No page has a `Level:`
line; `Range:` opens a line on two pages only (p032, a Techno-Wizard device, and
p145, a monster's power), and `Duration:` on p024 and p138. Spells named in
the text are printed in the Rifts RPG. No new psionic power list either: the vampire psionics (22-24) is a
class-bound list, not a catalog table. **The book ships no O.C.C.** It ships
R.C.C.s, monsters, NPCs and a handful of anti-vampire gear.

## Classes

### Playable R.C.C.s named by Quick Find (12 + 1) — pages by Quick Find

| class | page | in production today |
|---|---|---|
| Secondary Vampire | 14-15 | **a different class**: Nightbane's (id 349). This is the Rifts version. |
| Wild Vampire | 15-16 | **a different class**: Nightbane's (id 351). This is the Rifts version. |
| Ti-Xibalban (People of Wood) | 162 | missing; imported 2026-12-06 as `ti-xibalban` |
| Jaguar People (werebeast) | 172 | `Werejaguar / Werepanther` (id 394) is another book's. **Corrected 2026-12-06:** it is the same werejaguar, its notes pointing back here; a reprint already held |
| Krpt (D-Bee monster) | 150 | missing; imported 2026-12-06 as `krpt` |
| Dragon Slayer (D-Bee) | 150 | `Pogtalian Dragon Slayer` (id 385). **Corrected 2026-12-06:** the page names the species Pogtal, so it is the same race, its notes naming this book's Bonecruncher; a reprint already held |
| Mutant Cats | 61 | no class block on the page; the page is the Wild Cats gang |
| Flooper | 132 | in (id 714), from another book |
| Shaper | 133 | in (id 738), from another book |
| Lyvorrk Lizard Man | 145 | in (id 725), from another book |
| Bruutasaur | 147 | in (id 702), from another book |
| Cihuacoalt / Vernulian | 171 | in as `Vernulian` (id 744), from another book |

The five that are in were first printed here. The D-Bee books reprinted them
as their own classes. **An import that rewrites them is a correction, not an
addition**, and production wins on a value difference (`repo-vs-live.mjs`).

**The vampire pair collides by name with Nightbane's.** The rows `Secondary
Vampire` and `Wild Vampire` already belong to Nightbane
(`db/add-nb-secondary-vampire-class.sql`, `add-nb-wild-vampire-class.sql`).
The Rifts versions have different attributes, damage and skill rules (Rifts
secondary: I.Q. 2+3D6, ten skills; Rifts wild: I.Q. 1+2D6, three languages and
three weapon proficiencies). They need ids of their own, and the picker has to
tell the two apart by game. This is the one real design question in the book
and goes to Nate as a ruling before the row is written (see *Rulings needed*).

The vampire R.C.C.s take the book's one experience table (p.18), not a
per-class ladder. Their skills do not advance; the book adds a few bonuses
per level instead.

### Named but not playable

- **Master Vampire (p.14)** — the book says masters are always evil and not
  recommended; it prints no player rules. Creature row only.
- **Mii-Tar (p.112)** — a seventh-level Headhunter in Reid's Rangers. Quick Find
  lists him with the R.C.C.s but the page is an NPC. NPC row only.
- **Vampire Intelligence (8-12) and Demon Familiar (11)** — monsters, creature
  rows.

## Catalog diff

Run against **production** on 2026-12-06 with `catalog-diff.mjs --remote`.

### creatures: 5 matched, 25 missing

Matched: Bruutasaur, Flooper, Lyvorrk, Shaper, and Wild Vampire (the catalog
holds `Wild Vampires`, an alias match). Hand-checked:

| book prints | nearest in catalog | verdict |
|---|---|---|
| Master Vampire, Secondary Vampire | `The Master Vampire` (301), `The Secondary Vampire` (302) | **Nightbane's rows**, from `db/add-creatures-nightbane.sql` (so is `Wild Vampires`, 303). Same names, other game and other numbers: **not false gaps**, new rows under ids of their own. |
| Mutant Cat | `Mutant Rat` | different animal, new row if the book has a block |
| Krpt | `Krak` | different creature, new |
| Mindolar | none | Mindolar the mind slug exists in other books' classes, so check whether the creature row is under another name |
| Dragon Slayer | `Dragon Ray` | different, new |
| the rest | no plausible near-match | new |

The unmatched names are Agenor River Serpent, Camazotz, Children of Cihuacoatl,
Speedy and Grunt (small theropods), Panoplosaurus, Dr. Grey Matter, Dybbuk,
Incubus, Succubus, Jaguar People, Kryntoc, Mii-Tar, Psionic Mutant, Spider
Demon, Vampire Intelligence, Demon Familiar, Ti-Xibalban, Xibalban Demon. Some
of these (Incubus, Succubus, Dybbuk, Spider Demon, Camazotz) have a row or a
mention under a different name in other books, so each gets a subject grep
before it is written.

### notable_npcs: 0 matched, 21 missing, no false gaps

Every one of the 21 names probed is absent and no near-match is the same
person. The probe list is the Quick Find roster plus the circus and Xibalba
principals; it is not the full cast. The full cast needs the page-by-page
stat-block count in the extraction step.

### gear: 3 missing of 3 probed

Conventional squirt gun, Techno-Wizard squirt gun, wood flechette rail-gun
rounds. The probe list was short: the gear pages (29-33) hold more than these
three (flares, TW rail gun, water field, the vehicles above), and the book's
shops (81-84) add more. The full list is a step-1 job, with its own diff
right before the data script. Silver plating and the bow price list (p.30)
are price notes on existing weapons, not new items; they are left out.

## Extraction plan

Phase 4 costs money; everything above was free. In this order:

1. **Gear, pp.29-33 and 81-84** — the squirt guns, the anti-vampire rail-gun
   rounds, the cross spotlight, the TW devices, and the Steve's Gags & Gifts
   shop items. Roughly two dozen rows, to be counted by the extraction. p.29 is
   welded: read it off a render. The TW water vehicles (32-33) go through
   `vessel-sql.mjs` if the catalog treats them as vehicles; settle that by
   reading what `Techno-Wizard` boats already are in `gear`. Two batches.
2. **The two Rifts vampire R.C.C.s, pp.14-19** — with their psionic and power
   lists as class prose, the p.18 ladder, and the Master Vampire as a creature.
   Blocked on the id ruling.
3. **The five other new R.C.C.s** — Ti-Xibalban (162), Jaguar People (172),
   Krpt and Dragon Slayer (150), and a render of p.61 to settle Mutant Cats.
   One PR per two or three classes.
4. **Creatures** — the monsters of 171-176, the vampire family (8-12), Kryntoc
   (49), Camazotz (170), the small theropods, Xibalban demons. Batches of 10 or
   fewer.
5. **Notable NPCs** — Reid's Rangers (ten, pp.103-116), the circus cast
   (128-150), the Xibalba lords (160-165), the El Paso and Ciudad Juarez
   leaders. Batches of 8 to 10, in book order.
6. **Corrections to the five classes already in** — a read-only comparison of
   each against its page here; a PR only if a value differs.

Left out on purpose:

- **Gangs, shops and city lists** (pp.58-98) as places: no table holds them.
  The people inside them are NPCs and are taken in step 5.
- **Show-design rules and the Vampire Kingdoms society pages** (pp.40-57,
  118-127) — rules prose with no row shape.
- **Combat tables** (p.35-36) — the Impact, Insanity and Blood Loss tables have
  no table to land in.
- **Per-level vampire bonuses** — carried as class prose on the two vampire
  classes, not as separate rows.

## Rulings

Nate, 2026-12-06:

1. **The Rifts vampires coexist with Nightbane's under ids of their own**,
   `rifts-secondary-vampire` and `rifts-wild-vampire`, names kept as printed.
   Not taken: a suffix in the name; skipping the playable classes.
2. **Scope is everything with a stat block.** Not taken: skipping the NPCs;
   classes and gear only.
3. **The five held classes** (Flooper 714, Shaper 738, Lyvorrk 725, Bruutasaur
   702, Vernulian 744) are corrected only on a real difference, and production
   wins otherwise.

Taken on the recommendation, 2026-12-06:

4. Mutant Cats (p.61) is imported only if a render shows a class block. Not
   taken: import it unseen. The render showed none.
5. The TW water vehicles (32-33) stay in `gear` if the existing Techno-Wizard
   boats are there. Not taken: `vessel-sql`. They were already held.
6. Mii-Tar is an NPC only. Not taken: a class.
7. Each gear batch redoes the full catalog diff before its script.
8. `published: 1991` stays unverified until a copyright page is rendered.

## Not imported

- **Prevv, the Sheriff of Ixzotz (p.48)**, a 5th level Brodkil warrior with
  partial bionics, prints a stat block and is not imported; nor are his
  deputies, a typed group. Held for a later NPC row.
- **The El Paso gang leaders (p.60)**, among them Zeus and his second Eric of
  the Dog Pack gang, carry partial stat lines inside the gang write-ups and are
  not imported. Held for a later NPC row.
- **Step 6, the comparison of the five held classes against their pages here,
  is not recorded as run.** No correction shipped, so production's rows stand
  (ruling 3).
- `published: 1991` in `scripts/books.json` is still not read from the book
  (ruling 8).
- Gangs, shops, city lists, show-design and society rules, and the combat
  tables, as planned under *Extraction plan*.

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-06 | `pal/data/vampire-kingdoms-survey` | cache built, survey written, `vampire-kingdoms` registered; no rows |
| 2026-12-06 | `pal/data/vampire-kingdoms-gear` | 21 gear rows (`~484`), written through `scripts/rows-sql.mjs`: the anti-vampire rail-gun rounds, cross spotlights, conventional water weapons and tanks (30-31), the TW Vampire Cross (31), the Mayan luck stone (81) and the Mega-Damage coffin (83). The TW water blasters, flares, wood rail gun, water field and the five TW water vehicles are Rifts Book of Magic rows already held and are not duplicated. Applied `--remote` first. Status to `importing`. |
| 2026-12-06 | `pal/data/vampire-kingdoms-vampire-classes` | 2 classes, `rifts-secondary-vampire` and `rifts-wild-vampire` (`add-*-class.sql`, printed 14-19, ids by Nate's ruling), and 1 creature, `rifts-master-vampire` (`~485`, printed 14, through `scripts/bestiary-sql.mjs`). The Wild Vampire's three languages rise with level where the book freezes them: `BOOK-INGEST-AUDIT.md` F157. Applied `--remote` first. |
| 2026-12-06 | `pal/data/vampire-kingdoms-new-classes` | 2 classes, `krpt` (printed 150, from Oltec's stat block, on the dragon-hatchling ladder the page names) and `ti-xibalban` (printed 162, no ladder). The Ti-Xibalban's four languages, held at 70% by the book, rise with level: the second instance under `BOOK-INGEST-AUDIT.md` F157. Not imported: the Dragon Slayer (150) is production's `pogtalian-dragon-slayer` and the Jaguar People (172-173) its `werejaguar`, both reprints already held; Mutant Cats (61) renders as a gang and a modifier table, no class block. Applied `--remote` first. |
| 2026-12-06 | `pal/data/vampire-kingdoms-creatures-1` | 4 creatures and 1 notable NPC (`~486`, through `scripts/bestiary-sql.mjs`), with 17 attacks: the vampire intelligence (printed 10) and its demon familiar (11), the Kryntoc (49), the Xibalban demon (161), and Camazotz, Lord of Bats (170). The Kryntoc's unexplained natural body armor of 4D6x10 beside its 210 M.D.C. is kept as a pools note, not a column. No app gap found. Applied `--remote` first. |
| 2026-12-06 | `pal/data/vampire-kingdoms-creatures-2` | 7 creatures and 3 notable NPCs (`~487`, through `scripts/bestiary-sql.mjs`), with 36 attacks: the small predatory dinosaurs Speedy and Grunt as one row (printed 147-148), the Panoplosaurus (148), the Spider Demon (173-174), the Dybbuk (174-175), the Incubus and Succubus (175; production's Hades `succubus-and-incubus` is another book's row and stays), Mindolar (175-176) and the Agenor River Serpent (176); Doctor Gray Matter (135) and the Psi-Fi twins Sylvia and Fiona as two rows (144). No app gap found. Applied `--remote` first. |
| 2026-12-06 | `pal/data/vampire-kingdoms-npcs-rangers` | 12 notable NPCs (`~488`, through `scripts/bestiary-sql.mjs`), with 35 attacks: Reid's Rangers, printed 103-116 - Doc Reid, Planktal-Nakton, Sir Raoul Lazarious, Carlotta the White, Pequita the Faceless One, Vyurr Kly, Mii-Tar the Destroyer, Meetal the Butcher, Grizzly Carter and Colonel William Wilding, with two of Wilding's officers who carry a stat block, Rem Fields and Mad Martin. Printing slips are kept as the book has them and noted in the row (Vyurr Kly's armor at 70 and 60, Rem Fields' 10% computer skills). No app gap found. Applied `--remote` first. |
| 2026-12-07 | `pal/data/vampire-kingdoms-npcs-drak` | 4 notable NPCs (`~489`, through `scripts/bestiary-sql.mjs`), with 11 attacks: the cast of Mr. Drak's Travelling Circus, printed 128-139 - Mr. Drak himself (131-132, with his robot dog Jack carried in his equipment), Captain Daring the escape artist (137-138), and the juicer strongmen Hans and Franz as two rows (138-139), whose shared stat block pairs its values in that order. Doctor Gray Matter shipped with `~487`. No app gap found. Applied `--remote` first. |
| 2026-12-07 | `pal/data/vampire-kingdoms-npcs-arcade` | 10 notable NPCs (`~490`, through `scripts/bestiary-sql.mjs`), with 47 attacks: the Night Arcade & Freak Show, printed 139-152 - Mr. Esteban Morricco (140-142), the vampire clowns, carnival thieves and vampire henchmen as one row each for their types (142-143), the living D-Bee and human henchmen as one row (144), Mr. Lizzaro (145-147), Benito the Bruutasaur (147), Mad Melody (148-150), her familiar Oltec (150), and Bonecruncher (150-152). The Psi-Fi twins shipped with `~487`. Printing slips are kept as the book has them and noted in the row (the secondary vampires' I.S.P. printed twice with different values, Oltec's nightvision in feet and meters). No app gap found. Applied `--remote` first. |
| 2026-12-07 | `pal/data/vampire-kingdoms-npcs-xibalba` | 3 notable NPCs (`~491`, through `scripts/bestiary-sql.mjs`), with 18 attacks: the lords of Xibalba, printed 160-167 - Cuchumaquiq, Lord of Darkness and ruler of Tikal (163-164), Vukub-Came, Lord of Uaxactun (164-165), and Hun-Came, ruler of Xultun (165, 167). Cuchumaquiq's printed block gives no attacks per melee and no combat skill, which the row notes rather than supplies. No app gap found. Applied `--remote` first. |
| 2026-12-07 | `pal/data/vampire-kingdoms-npcs-elpaso-juarez` | 8 notable NPCs (`~492`, through `scripts/bestiary-sql.mjs`), with 11 attacks: the leaders of El Paso and Ciudad Juarez, printed 63-78 - King Wyatt Halloway (63-64), Zalfeel of the El Paso Magic Shop (64), Vlad the Invincible of the Subs (69-70), The Eye of the Psykes (70-71), Julia the Night Mother of the Night Masters (75), and the Guild for the Gifted's Fineous Clydesworth, Devon Drilfraun and Rasputin the Grey (76-78). Attributes the book leaves unprinted are left out, not supplied, and Vlad's extra attack beside his six is noted as printed. Mutant Cats (61) prints a breed-modifier table, not a stat block, and is not imported. No app gap found. Applied `--remote` first. |
| 2026-12-07 | `pal/data/vampire-kingdoms-npcs-north-town` | 11 notable NPCs (`~493`, through `scripts/bestiary-sql.mjs`), with 1 attack: the people of Old North Town and the East Side, printed 78-97 - Maliki of Maliki's Curio Shop (78-79; slug `maliki-of-juarez`, because Hades' demon holds `maliki`), Tomas (82), Lydia (82), Josh Remmington and Victorio Truman of the Remmington Detective Agency (84), The Night Hawk of The Fighting Cock (85), Madame Dolores of The Third Eye (86), Big Gus (94), Cyril Lombardi and Anna Le Broch of Mind Games (94), and Mama Lopez of the Lopez Flophouse (95-97). Attributes the book leaves unprinted are left out, not supplied. No app gap found. Applied `--remote` first. Status to `imported`. |
