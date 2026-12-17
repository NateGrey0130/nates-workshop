# Rifts Merc Ops — survey

**Status:** `imported` — all 16 notable NPCs are in: Most Wanted 1-9 (Gunther Black, Carl Dansinger, Frederic Hollingsworth, Daniel Simmons, Martin Cotswoller, Kindra and Catrina Maxwell, Quinn 'Qualja, Quick Draw Jeremiah, Krane T'zaka; True Stats printed 21-59) and the six Blue Dragoons of Most Wanted 10 (printed 63-70). Nineteen vehicles are in: Old Glory, the Chipwell CAI-V50 and the CAI-77 Sky Power Armor (printed 61-63, 70-73), the TR-004 Titan Heavy Combat Robot and TPA-101 Titan Footman (82-87), MageFire's Atlas and Flying Dragon power armour (155-156), the four GAW Improved ground vehicles, the M1A3 Abrams, M113 APC, 998 Hummer and Fast-Attack Vehicle (127-131), and the three GAW Improved fixed-wing aircraft, the A-10 Thunderbolt II, F-16C Falcon and C-130 Hercules (131-134), and the five GAW Improved helicopters, the Black Hawk, Apache, Super-Cobra, Kiowa Warrior and Chinook (134-137). One hundred and seventy-eight gear rows are in: the two Northern Gun leftovers, the Blue-Green Laser Underwater Conversion Kit and the NG-T6 Taser Neural Disruptor (90-92), the nine Wellington Industries weapons (98-102), the eight Wilk's Laser Industries weapons and sixteen Wilk's optics, communications and sensor devices (102-107), 33 miscellaneous weapons, clothing, communications, surveillance, drug and construction items (107-113), 24 explosives, detonators, EOD and diving items (113-115), four field rations and nineteen field equipment items (115-118), five fortification, five medical and four optics items (118-119), and the two GAW armours and ten GAW M.D. weapons, howitzers and mortars (120, 124-127), the eleven Armstrong TW Armaments items (139-145), the ten MageFire Weaponry guns and launchers (145-149), and the eighteen MageFire grenades, specialty weapons and TW armours (149-155). Nothing in the extraction plan remains; what was deliberately left is listed under *What was not imported*. No class or creature is new: the one R.C.C. (Auto-G) is held from D-Bees of North America. (2026-12-17)

**Rows citing this book:** gear 178, vehicles 19, notable_npcs 16

Slug `merc-ops`. Cached 2026-12-16 from `Rifts- Sourcebook Merc Ops.pdf`,
161 PDF pages, **scan (no text layer)**, OCR at 300 dpi, psm 3. The title
page (cache p004) prints Rifts Merc Ops, a Rifts sourcebook; first printing
May 2005, copyright 2005 (copyright page, cache p003). Written by Patrick
Nowak, Carmen Bellaire and Kevin Siembieda. Cache p001 is the cover; cache
p159 and p160 are Palladium advertisements (printed 159 and 160) and p161 the
back cover.

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

## Page offset

The slug is registered in `scripts/books.json` with the map below
(`page_offset: 0` and an exception through printed 72). **The manifest's `page_offset: 0` is right for only the back half of
the book.** The majority vote found 0 because printed 74-160 outnumber
printed 1-71. The real map:

| printed | cache page | offset |
|---|---|---|
| 1-71 | p002-p072 | +1 |
| 72 and 73 | p073, one double-page spread (PDF width 1224 pt against 612) | 72 is +1, 73 is 0 |
| 74-160 | p074-p160 | 0 |

To register: `page_offset: 0`, `page_offset_exceptions: [ { "printed_through":
72, "offset": 1 } ]`, `printed_pages: 160` (the last folio, printed on the
advertisement at cache p160; the manifest's 159 stops one short). The
sovietski entry is the precedent for
a spread inside an exception.

Checked by reading the printed folio on a render of the page foot at sixteen
points: cache p003 reads 2, p005 reads 4, p006 reads 5, p008 reads 7, p012
reads 11, p030 reads 29, p051 reads 50, p062 reads 61, p069 reads 68, p071
reads 70, p072 reads 71, p073 reads 72 on its left half and 73 on its right,
p074 reads 74, p100 reads 100, p128 reads 128, p157 reads 157, p159 reads
159, p160 reads 160. The folio line in the cache text agrees at every other
page that has one. Only cache p073 is a spread (all other pages are 604-613
pt wide).

- Art-only or near-empty: cache p007 (printed 6, 17 chars), p083 (printed 83,
  folio only), p157 (printed 157, no text; the folio is on the render).
  Cache p062 (printed 61, Old Glory's opening, 2,200 chars), p155 (printed
  155, 1,138 chars) and p154 (2,248) are mostly art.
- OCR quality: median 5,264 characters per cached page. Stat-block labels
  survived throughout (`Model Type:`, `Class:`, `M.D.C. by Location`,
  `Race:`, `Alignment:`, `Experience Level:`, `Cost:`, `Rate of Fire`). Dice
  tokens are misread on about ten pages: `SD6` for 5D6 (cache p090, p098,
  p124, p128, p129, p137), `ID4`/`ID8`/`I1D4` for 1D4/1D8 (p073, p100, p150),
  `Sth` for 5th (p028, p057, p068), `1 D6x10` split. Read them as the dice
  expression they can only be.
- Layout: the Contents dot leaders come out as noise and a few of its page
  numbers are misread in the cache (41 as `4]`, 54 as `34`, 72 as `iP.` and
  `an`, 73 as `B`, 115 as `] 15`); read it off a render (100 dpi is clean).
  The missile chart (printed 158) loses its columns in the cache: names and
  figures come out as separate runs. No page showed a dropped list beside
  art, but the spread (cache p073) holds two pages' columns in one OCR pass:
  read printed 72-73 off a render.
- The manifest of a scan carries no `welded_pages`, `corrupt_pages` or
  `substituted_digits` keys; the dice list above is from a grep of the cache.
- Curly quotes and em-dashes run through the cache (model nicknames are in
  curly double quotes, location lists use em-dashes); strip them before any
  SQL.

## The book's authority tables

| page | table | states |
|---|---|---|
| 4-5 | Contents | about 175 section and item titles with start pages, printed 7-159, two columns per page; it names every NPC and its True Stats page, every vehicle, every branded weapon and the misc-equipment groups |
| 5 | Quick Find | 30 topic lines; maps each Most Wanted villain to its type (Night Stalker dragon, Dragon Juicer, Cyber-Doc, Devilman, Quick-Flex alien, Auto-G, super-soldier) |
| 158 | Missile Chart | four tables (short range 9 warheads, medium 8, long 10, mini-missiles 5) with damage, speed, range, blast radius and M.D.C.; read off a render |

The Contents is the list the inventory follows. It names the misc-equipment
groups but not the items inside them (printed 107-119 and 122-124), which
are run-in entries counted from the cache. Probed against four headings read
in the cache: Old Glory 61 (cache p062), Auto-G R.C.C. 48 (p049), TR-004 82
(p082), Flying Dragon 156 (p156); all agree under the offset map above.

There is no experience table (no page carries one). The Auto-G R.C.C. takes
an O.C.C.'s table, and each NPC block states its level in another book's
class. Costs are printed once, in each item's own entry: transcribed, not
reconciled.

## Inventory

Counted by structure over all 161 cached pages, not by reading prose.

| section | printed pages | what is there |
|---|---|---|
| front matter | 1-5 | warning (1), dedication and copyright (2), credits (3), Contents (4-5), Quick Find (5); 6 is art |
| Merc Ops, bounties, mercenary operations, Tolkeen operations | 7-18 | the bounty-broker organisation, bounty types and fees, mission types; prose, no stat blocks |
| Merc Ops Top Ten Most Wanted | 19-59 | 9 villain entries (10 people), each a public wanted notice, a story, Hook Line and Sinker adventure seeds and a True Stats block; the Auto-G R.C.C. (48-49) inside the Maxwell entry |
| The Blue Dragoons | 60-69 | the tenth Most Wanted: a 6-man merc squad (6 NPC blocks) and their tank Old Glory (61-62, Model Type block) |
| Power armor and vehicles | 70-86 | Chipwell Armaments (70-72): 2 armour blocks plus a body-armour list paragraph; Northern Gun (73-82): 5 blocks; Titan Robotics (82-86): 2 blocks |
| Tech weapons and gear: Northern Gun | 87-98 | 5 body armours (87-90), 13 weapons (90-95), 6 mines (96-98) |
| Wellington Industries | 98-101 | 9 weapons |
| Wilk's Laser Industries | 102-107 | 8 weapons, 6 optic systems, 10 communication and sensor devices |
| Miscellaneous equipment | 107-119 | about 115 run-in items: weapons 7 (107-108), clothing 4, communications 6, surveillance 5, drugs 3, construction 7, explosives and detonators 16, EOD 5, diving 7, rations 4, field equipment 20, fortification 5, medical 6, optics 4 |
| Golden Age Weaponsmiths | 119-137 | 2 body armours (120), about 20 S.D.C. firearms (120-122), about 25 ammunition and accessory items (122-123), incendiaries (123), S.D.C. knives and modern weapons (124), 3 light M.D. weapons (124-125), 3 howitzers (125-126), 2 mortars (126-127), 12 vehicle blocks (127-137) |
| Techno-Wizard devices: Armstrong TW Armaments | 138-144 | 11 items |
| MageFire Weaponry | 145-157 | 10 guns (145-148), 11 grenades (149-151), 3 specialty weapons (152-153), 3 TW armours (153-155), 2 TW power armours (155-157) |
| Missile chart | 158 | the four warhead tables |
| advertisements | 159-160 | Rifts Ultimate Edition (159), Beyond the Supernatural 2 (160) |

Marker counts behind the table: `Model Type:` on 21 cache pages (Old Glory,
9 pages in 70-86, and 12 GAW vehicles on 11 pages); `M.D.C. by Location` on
29; `Race:` with `Alignment:` and `Experience Level:` on 16 (the NPC blocks),
plus one `Alignment:` in the Auto-G R.C.C.; `Cost:` on 76 pages; `Rate of
Fire` on 67.

### The Most Wanted and the Blue Dragoons (printed page of the True Stats block)

| entry | race and level as printed | True Stats |
|---|---|---|
| Gunther Black (true form Gungraal) | adult Night Stalker dragon, 12th level | 21-23 |
| Carl Dansinger | human super-soldier (Commando) | 27-29 |
| Frederic Hollingsworth | human, Dragon Juicer | 32-33 |
| Doctor Daniel Simmons | human, Cyber-Doc | 36-37 |
| Martin Cotswoller | human, Operator; an innocent man framed | 41-42 |
| Kindra Maxwell | Auto-G, Assassin | 44 |
| Catrina Maxwell | Auto-G, Super-Spy | 45-46 |
| Quinn 'Qualja | D'norr Devil Man, Lord Magus | 52-53 |
| Quick Draw Jeremiah | Quick-Flex alien, Wired Gunslinger | 56-57 |
| Krane T'zaka | human, Vagabond; the TW item thief | 59-60 |
| Sgt. Chris Schultz | human, CS Naval Commando turned merc | 63-65 |
| Christoff Wosik (Wrench) | human, Operator and tank driver | 65-66 |
| Kevin Thibert | human, Bounty Hunter | 65-67 |
| Oskar Horyd | human, Safecracker/Thief | 66-68 |
| Stanley Burk | human, Techno-Hound Headhunter | 67-69 |
| Steve Turner | human, Smuggler | 69-70 |

The page ranges in the Dragoons rows are where each man's heading and his
`Experience Level:` line fall in the cache; each block runs into the next.
Several NPCs cite their O.C.C. in other books (the Bounty Hunter, Safecracker,
Smuggler, Assassin and Super-Spy are the 1994 Rifts Mercenaries classes).

### Vehicles and power armour (printed pages)

Old Glory, a modified NE-J2 Juggernaut heavy hover tank (61-62); Chipwell
CAI-V50 Vampire Combat Armor Mark II (70-71); Chipwell CAI-77 Sky Power Armor
(72-73, with the Land Roamer, the same suit without wings, as a one-line
variant in the Chipwell Body Armor paragraph, 73); NG-11F Red Hawk (73-75);
NG-NX12 Beach-Stormer (76-77); NG-X13 Samson Missileman (78-79); NG-HC1000
Dragonfly hover-chopper (79-81); NG-HC2000 Skybunker (81-82); TR-004 Titan
Heavy Combat Robot (82-85); TPA-101 Titan Footman power armour (85-86).

GAW Improved vehicles: M1A3 Abrams (127), M113 APC (128), 998 Hummer (129),
Fast Attack Vehicle dune buggy (130), A-10 Thunderbolt II (131-132), F-16C
Falcon (132-133), C-130 Hercules (133-134), UH-60 Black Hawk (134), AH-64
Apache (134-135), AH-1W Super Cobra (135-136), OH-58D Kiowa Warrior
(136-137), CH-47 Chinook (137).

MageFire: MA-2 TW Combat Mage Armor (153), MA-W1 TW Wraith Suit (154), MA-75
Shining Swordsman (154-155; its heading says TW power armour, its Class line
says close-combat body armour), Atlas Enhanced Strength Power Armor
(155-156), Flying Dragon Power Armor (156-157).

### Weapons and gear by maker (printed page)

- Northern Gun: Stalker Suit, NG-A8 Scout, NG-A10, NG-A12 Anti-Ballistic,
  NG-A15 Peacekeeper (87-90); Blue-Green Laser Underwater Conversion Kit,
  NG-LP25, NG-SSL20, NG-SR3 Marksman (90-91), NG-MC1 Mega-Crossbow, NG-T6
  Taser Neural Disruptor (91-92), NG-GL10 grenade launcher (92), NG-303,
  NG-RS50 (the cache's reading; NG One holds an NG-R50) (93), NG-404, NG-ML6
  (94), NG-1001, NG-101ARG (95-96); mines NM-3, NM-4, NM-9, NMBS-11, NM-12C,
  NMX-18 (96-98).
- Wellington Industries: WI-LP24 (98), WI-SL13, WI-AL18, WI-R12, WI-SR15
  (99), WI-MG15 Viper, WI-GL8 (100), WI-GL80 Predator, WI-23A1 SAWS (101).
- Wilk's: 101 Pocket Laser, 300 Hideaway (102), 325 Mariner, 459 Marine, 577
  Double-Threat, 587 (103), 1000 Pulse Laser Cannon, Laser Sword (104);
  Integrated Optics Gun-Sight, Aimer, Infrared Binoculars (104), FLIR
  binoculars, LRD-10, Portable Thermal-Imager (105), PRC-5, PRC-60, LASCOM
  PLC-150 and PPLC-500, Portable Ultra-Mini-Radar (106), Ultra-Pocket Laser
  Distancer, Laser Flashlight, High-Powered Laser Floodlight, Holographic
  Mini-Camera, LRF-3 Laser Designator (107).
- GAW light M.D. weapons: GAW-21 Laser Assault Rifle, GAW-AT6 LAW (124), GAW
  RPG-70 (125); howitzers GAW-102, GAW-198, GAW-155 Electromagnetic
  (125-126); mortars Commando 60mm, Sledgehammer 81mm (126-127); armour GAW
  Mark I Flight Suit, Mark II Battlefield (120).
- Armstrong TW: Bug Zapper rifle, Thunderbolt shotgun (139), Bolter sniper
  rifle (140), D-Pocket Pistol, Para-Stunner (141), Windscream cannon, Swarm
  Bow (142), TW Lightning Dagger, Demonbane Halberd (143), Medusa Goggles,
  Mind Shatter Helmet (144).
- MageFire: MP-1 (145), MP-3, MPR-4, MP-6 Firebolt, MR-10 (146), MR-12,
  MR-15, MSR-1 Vampire (147), ML-20 TK Grenade Launcher, TW EMP Cannon (148);
  grenades Acid, Beehive, Darkness, Door Buster, Flashfire, Flare (150),
  Flying Explosive Disk, Nexus, Seeker-Bat, Sleep, Void (151); Skorblades,
  Mystic Assault Glove (152), Death Ray Blaster (153).

### Zero of these, and how that was checked

- **O.C.C.s: 0.** `Attribute Requirement`, `O.C.C. Skills`, `R.C.C. Skills`
  and `Standard Equipment` have zero hits in the cache. This is not the
  mercenary-O.C.C. book: those classes are in the 1994 Rifts Mercenaries
  (slug `mercenaries`), which this book's NPCs cite.
- **R.C.C.s: 1, held.** The Auto-G R.C.C. (48-49, cache p049-p050) is the only
  racial block; see *Classes*.
- **Creatures: 0 new.** Every `Race:` line is either human or a race held as
  a creature (Auto-G, D'norr Devilman, Quick-Flex Alien); Gungraal is an
  individual Night Stalker dragon with an NPC block, not a species block.
- **Spells: 0.** No spell section; the `Duration:` hits are NPC abilities,
  drugs, items and TW weapons, and the TW items name spells held elsewhere.
- **Psionic powers: 0.** `I.S.P.` hits are NPC pools and TW activation costs.
- **Skills: 0.** No new-skill section (`new skill` and `skill description`
  have zero hits).
- **Bionics and cybernetics: 0 catalog rows.** Implants appear only in NPC
  blocks (Simmons, Burk, Jeremiah).

## Classes

None to import. The Auto-G R.C.C. (48-49) is held as class 698 `auto-g`
(published), citing Rifts World Book 30: D-Bees of North America p.27-31, the
later reprint; production also holds creature 642 Auto-G from the same pages.
No class row cites this book. The Dragon Juicer (Hollingsworth's class) is
held as class 110.

## Catalog diff

Run against **production** (`--remote`), 2026-12-16. No row in `gear`,
`vehicles`, `notable_npcs`, `creatures`, `spells` or `skills` has a
`source_book` containing Merc Op, and no `imported_classes` markdown names it
(`q.mjs --remote`, seven counts, all 0). Entries files are in the session
scratchpad, not the repo.

### vehicles (975 rows): about 19 new, 5 held, 1 held as gear

`node scripts/catalog-diff.mjs --remote --table vehicles --entries vehicles.json`
returns **matched 0, missing 32** for 32 entered names (several entered
twice under alternative names). Hand-checked by LIKE queries:

| the book prints | the catalog holds | verdict |
|---|---|---|
| NG-11F Red Hawk (73-75) | Red Hawk Flying Power Armor 661 (Northern Gun Two p.136-138) | held |
| NG-NX12 Beach-Stormer (76-77) | Beach-Stormer Power Armor 640 (Northern Gun Two p.65-67) | held |
| NG-X13 Samson Missileman (78-79) | Samson Missileman Power Armor 663 (Northern Gun Two p.144-146) | held |
| NG-HC1000 Dragonfly (79-81) | NG-HC1000 Dragonfly Hover-Chopper 685 (Northern Gun Two p.194-196) | held |
| NG-HC2000 Skybunker (81-82) | NG-HC2000 Skybunker Hover Carrier 686 (Northern Gun Two p.196-197) | held |
| NG-101ARG Automated Rail Gun (95-96) | NG-101-ARG Automated Rail Gun, gear (Northern Gun One p.212) | held as gear |
| TR-004 Titan Heavy Combat Robot, TPA-101 Titan Footman | TR-001 (RUE), TR-002 and TR-003 (Sourcebook One), FT-005 (RUE); no TR-004 or TPA-101 | 2 new |
| Old Glory, modified NE-J2 Juggernaut (61-62) | no Juggernaut hover tank (only Book of Magic Iron Juggernauts and a Naruni Javelin) | new (ruling 1) |
| CAI-V50 Vampire Combat Armor Mk II, CAI-77 Sky Power Armor, Land Roamer | no Chipwell row | 2 or 3 new (rulings 2, 3) |
| the 12 GAW Improved vehicles | only GAW-F14 Improved Super-Tomcat 964 (Coalition Navy); Neo-Abrams and Neo-Apache (South America 2) and AH-1G Huey Cobra (Revised Heroes Unlimited) are different machines | 12 new |
| Atlas, Flying Dragon power armour; MA-75 | Atlas Mark I Assault Robot 544 (Pantheons) is unrelated; Sea Dragon Power Armor is unrelated | 2 new, 3 if MA-75 is a vehicle (ruling 4) |

### notable_npcs (1146 rows): 16 new

`--table notable_npcs` returns **matched 0, missing 17** (16 NPCs plus Gungraal
entered as Gunther Black's second name). Every nearest is an unrelated name;
LIKE queries for Maxwell, Qualja, Jeremiah, Gungraal, Dansinger and Dragoon
find only William James Maxwell (Dimensional Outbreak) and Maxwell Selig
(Siege on Tolkeen 2), different people.

### creatures (991 rows): 0 new

`--table creatures` returns **matched 2** (Auto-G 642 and Quick-Flex Alien
366, both D-Bees of North America) and **missing 3**: D'norr Devil Man is held
as D'norr Devilman 653 (D-Bees p.71-72; a spacing difference), Night Stalker
is held as Night Stalker Dragon 86 (Palladium Fantasy Dragons and Gods; the
book's Gungraal is an individual, an NPC row), and Dragon Juicer is a class
(110), not a creature.

### gear (5755 rows): about 190 new, about 45 held

`--table gear --entries gear.json` returns **matched 42, missing 178** for 220
entered names. A LIKE pass over the misses found 7 more held under longer
names. Held, with the citing book:

| the book's items | held from | verdict |
|---|---|---|
| Stalker Suit, NG-A8, NG-A12, NG-A15 (as NG Peacekeeper Body Armor), NG-A10 (as NG-A10 Soldier Body Armor) | Northern Gun Two p.51-59 | held |
| NG-LP25, NG-SSL20, NG-SR3 Marksman, NG-MC1, NG-GL10, NG-303, NG-RS50 (as NG-R50), NG-404, NG-ML6, NG-1001, NG-101ARG, the 6 NG mines | Northern Gun One p.192-218 | held |
| knives, nightsticks, brass knuckles, slap glove, cattle prod, black jack, grappling hook, S.W.A.T. entry tool, battle harness and pack, gun-cleaning and repair kits, flash suppressor, silencer, holsters, magazine clips and pouches, bandoleers, nylon cord, distress signal kit, rocket flare, Molotov cocktail, portable flamethrower (as M-2A1-7), dynamite, liquid nitroglycerin, compass, flare gun, S.C.U.B.A. package, diver's watch, amplified sound detector, ear mic radio, infrared binoculars | Revised Heroes Unlimited p.193-219 and Nightbane p.205-231 (both) | held; this book reprints the same modern list |
| Blasting Cap | Northern Gun One p.213 | held |
| Parachute Flare | Triax and the NGR p.150 | held |
| Protein Healing Salve | Rifts Ultimate Edition p.261-270 | held |
| about 20 S.D.C. firearms (120-122): 9mm, 10mm, .45, .357, .41 and .44 pistols, Uzi, Mini-Uzi, Ingram, M16A2, AK-47, sniping rifles, machine-guns, shotguns | Uzi, Mini-Uzi, Ingram, Berettas, AK-47, M16 held from Heroes Unlimited and Nightbane; generic calibres not checked one by one | left (ruling 5) |

False matches and near-names to rule on, not to merge:

| the book prints | the catalog holds | verdict |
|---|---|---|
| Mace (108), a pepper spray | Mace, a club (Nightbane, Heroes Unlimited, Palladium RPG) | new row, named as a spray (ruling 6) |
| Synthetic Adrenaline, called Rush (112) | Rush (Juicer Uprising p.61-71) | not checked for being the same drug (ruling 6) |
| Mystic Bandages (118) | Magic Bandages (Palladium Fantasy) | different item; new |
| Pilot's Survival Kit (110) | Pilot's Survival Pack (Fleets of the Three Galaxies p.102) | different item; new |
| Ultra-Pocket Laser Distancer (107) | Pocket Laser Distancer, no source (estimate row) | Wilk's-branded; new |
| TW Firebolt Pistol (Federation of Magic p.113) | MP-6 Firebolt Pistol (146) | different maker; new |
| WI-23A1 SAWS (101) | no row; the 1994 Mercenaries prints a WI-23 multi-missile launcher (its cache p147) | new here; the Mercenaries import must not treat the two as one without reading both |

Not held at all: the 2 NG leftovers (T6 Taser, Blue-Green Conversion Kit),
all 9 Wellington, all 24 Wilk's, about 85 of the misc-equipment run-ins, the
2 GAW armours and 10 GAW M.D. weapons and artillery, all 11 Armstrong and all
27 MageFire items.

### What is in this book and in the 1994 Mercenaries (`mercenaries`, not imported)

Checked by grepping that book's cache for every Merc Ops model number and
name: none of the vehicles, Wellington, Wilk's, GAW, Armstrong or MageFire
models above appears there. The one overlap is the **NE-J2 Juggernaut heavy
hover tank**: Mercenaries defines the Naruni Juggernaut (its Contents gives
printed 132, cache p134), and Old Glory here is a modified one. Chipwell
appears in both, with different models (Mercenaries: CAI-50 Challenger,
CAI-100 Warmonger; this book: CAI-V50 Mk II, CAI-77). The merc O.C.C.s are
Mercenaries' alone.

## Extraction plan

Phase 4 costs money; everything above was free. One batch is one PR. Cache
pages follow the offset map (+1 through printed 72, 0 after).

1. **Most Wanted 1-5, 5 notable NPCs** (Gunther Black/Gungraal, Carl
   Dansinger, Frederic Hollingsworth, Daniel Simmons, Martin Cotswoller),
   printed 19-42, cache p020-p043, via `bestiary-sql.mjs`. From True Stats,
   not the wanted notices. Dice misreads on p028.
2. **Most Wanted 6-9, 5 notable NPCs** (Kindra and Catrina Maxwell, Quinn
   'Qualja, Quick Draw Jeremiah, Krane T'zaka), printed 42-60 less 48-49,
   cache p043-p061, via `bestiary-sql.mjs`. Dice misreads on p057.
3. **The Blue Dragoons, 6 notable NPCs** (Schultz, Wosik, Thibert, Horyd,
   Burk, Turner), printed 60-70, cache p061-p071, via `bestiary-sql.mjs`.
   Dice misreads on p068.
4. **Power armour and robots, 7 vehicles** (Old Glory 61-62, CAI-V50 70-71,
   CAI-77 Sky Power Armor 72-73, TR-004 82-85, TPA-101 85-86, Atlas 155-156,
   Flying Dragon 156-157), cache p062-p063, p071-p073, p082-p086, p155-p157,
   via `vessel-sql.mjs` with locations and weapon systems. Read the spread
   (cache p073, printed 72-73) and the art-heavy p062, p155 off a render.
   Dice misreads on p073.
5. **GAW ground vehicles and jets, 6 vehicles** (M1A3, M113, 998, FAV, A-10,
   F-16C), printed 127-133, cache p127-p133, via `vessel-sql.mjs`. Dice
   misreads on p128, p129.
6. **GAW transports and helicopters, 6 vehicles** (C-130, UH-60, AH-64,
   AH-1W, OH-58D, CH-47), printed 133-137, cache p133-p137, via
   `vessel-sql.mjs`. Dice misread on p137.
7. **Northern Gun leftovers, Wellington and Wilk's weapons, 19 gear rows**
   (NG-T6, Blue-Green Conversion Kit, 9 WI, 8 Wilk's), printed 90-104, cache
   p090-p104, via `rows-sql.mjs`. Dice misreads on p090, p098, p100.
8. **Wilk's optics and communications, and misc weapons, 23 gear rows** (16
   Wilk's devices, 104-107; ballistic knives, garrottes, Neural Dusters, Mace
   spray, Olterak Mace Spray, 107-108), cache p104-p108, via `rows-sql.mjs`.
9. **Clothing, communications, surveillance, drugs, construction, about 23
   gear rows**, printed 109-113, cache p109-p113, via `rows-sql.mjs`.
10. **Explosives, detonators, EOD and diving, about 23 gear rows**, printed
    113-115, cache p113-p115, via `rows-sql.mjs`. Several detonator entries
    are rules text with no price: null cost with a `cost_note`, or no row.
11. **Rations and field equipment, about 20 gear rows**, printed 115-118,
    cache p115-p118, via `rows-sql.mjs`.
12. **Fortification, medical, optics, GAW armour and GAW M.D. weapons and
    artillery, about 24 gear rows** (14 run-ins 118-119; Mark I, Mark II
    120; GAW-21, AT6, RPG-70 124-125; 3 howitzers, 2 mortars 125-127),
    cache p118-p127, via `rows-sql.mjs`. Megacrete may sit better as a
    fortification note than a row. Dice misread on p124.
13. **Armstrong TW and MageFire guns, 21 gear rows**, printed 138-148, cache
    p138-p148, via `rows-sql.mjs`.
14. **MageFire grenades, specialty weapons and TW armour, 17 gear rows** (11
    grenades 149-151, Skorblades, Mystic Assault Glove, Death Ray Blaster
    152-153, MA-2, MA-W1, MA-75 153-155), cache p149-p155, via
    `rows-sql.mjs`. Read p154-p155 off a render. Dice misread on p150.

No `class-import` batch and no creature batch. Re-run the diff for each
batch right before its data script: Northern Gun and Naruni imports have
landed rows from this book's reprints before.

What is deliberately left, with the reason for each:

- Merc Ops organisation, bounty rules, mission types, Tolkeen operations
  (7-18) - rules and lore, no stat blocks.
- The wanted notices' Known Statistics paragraphs and the Hook Line and
  Sinker adventure seeds in every Most Wanted entry - the True Stats block is
  the row; the rest is adventure text.
- The Auto-G R.C.C. (48-49) - held from D-Bees of North America.
- The five Northern Gun vehicles and all the Northern Gun gear except two -
  held from Northern Gun One and Two (ruling 7).
- Chipwell's resold standard body armours (Crusader, Gladiator, Huntsman,
  Juicer Armor, Plastic Man, Urban Warrior, Bushman; 73) - one paragraph of
  existing armours at list rates.
- The GAW S.D.C. firearms, ammunition, accessories, incendiaries, knives and
  modern weapons (120-124) - the Heroes Unlimited / Nightbane list, held there
  (ruling 5).
- The missile chart (158) - the standard Rifts warhead table, a rules
  reference; no missile rows are kept per book.
- Built-in weapon systems of every vehicle and power armour - they ride in
  their vehicle's row.

## Rulings this import needs from Nate

1. **Old Glory.** Recommended: one vehicle row named Old Glory (modified NE-J2
   Juggernaut), citing this book's block at 61-62, and the `mercenaries`
   import carries the base Juggernaut. Not taken: no row here, with Old Glory
   left as prose in the Dragoons' NPC equipment.
2. **CAI-V50 Vampire Combat Armor Mk II.** Recommended: a vehicle row, as
   production holds other combat armours with weapon systems (War Beast,
   Solar Combat Armor), because it carries M.D.C. by location and built-in
   weapons. Not taken: a gear armour row.
3. **Land Roamer Power Armor.** Recommended: a sentence in the Sky Power
   Armor row's description (73 gives only its main body and price). Not
   taken: a row of its own.
4. **MageFire TW armours.** Recommended: MA-2, MA-W1 and MA-75 as gear armour
   (each Class line says body armour), Atlas and Flying Dragon as vehicles.
   Not taken: all five as vehicles because the section is headed Mystic Power
   Armor.
5. **GAW S.D.C. firearms and accessories (120-124).** Recommended: leave
   them; Heroes Unlimited and Nightbane hold the list. Not taken: about 45
   rows citing this book beside them.
6. **Generic names that collide.** Recommended: Mace Spray for the pepper
   spray; check the Juicer Uprising Rush against Synthetic Adrenaline before
   batch 9 and reuse it if the same drug. Not taken: the book's bare names.
7. **Northern Gun reprints.** Recommended: keep the Northern Gun One and Two
   rows (the later books), add nothing citing this one. Not taken: second
   rows or a citation change.
8. **Gunther Black.** Recommended: one NPC row named Gunther Black with
   Gungraal as real name. Not taken: a second row for the dragon form.
9. **The Maxwell twins.** Recommended: two rows, one per True Stats block (44,
   45). Not taken: one row for the pair.

## What the schema may not express

Candidates for `BOOK-INGEST-AUDIT.md`; one filed.

- A bounty (the Most Wanted's reward, conditions and broker) has no column on
  `notable_npcs`; it goes in the description.
- A modified unit of a catalog vehicle (Old Glory on the Juggernaut) has no
  link to its base row. Filed with the Old Glory batch, 2026-12-17.
- A resale list of other makers' armours at list price (Chipwell, 73) has no
  home.

## Not verified

- No stat figure was read: the survey located blocks and counted them.
- Misc-equipment counts (107-119, 122-124) are of run-in names in the cache,
  not a render; some run-ins are rules text, not items.
- NG-RS50 against NG One's NG-R50 is a reading of the cache, not the image.
- Whether the Juicer Uprising Rush is this book's Synthetic Adrenaline: read
  as a different drug on 2026-12-17 and stored as Synthetic Adrenaline (Rush).
- Whether the WI-23A1 SAWS is a version of Mercenaries' WI-23.
- The generic S.D.C. firearm calibres were not matched one by one.
- Whether the Merc Ops Auto-G figures differ from the held D-Bees class.

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-16 | `pal/docs/mercenaries-and-three-more-surveys` | cache built (161 pp, scan), survey written, offset verified |
| 2026-12-17 | `pal/data/merc-ops-most-wanted-a` | Most Wanted 1-3, 3 notable NPCs (`~580-merc-ops-most-wanted-a.sql`): Gunther Black with Gungraal as real name (notice 19, True Stats 21-22), Carl Dansinger (notice 24-25, True Stats 27-28), Frederic Hollingsworth (notice 30, True Stats 32); every figure read off renders, the render correcting the cache on Dansinger's Zapper and Burster level (5th) and Hollingsworth's level (1st). None was held by any book in production (`catalog-diff --remote`, notable_npcs, 1185 rows). The bounty rides in each description, since `notable_npcs` has no bounty column. Applied `--remote` before the merge. |
| 2026-12-17 | `pal/data/merc-ops-most-wanted-b` | Most Wanted 4-6, 4 notable NPCs (`~581-merc-ops-most-wanted-b.sql`): Daniel Simmons (notice 34-35, True Stats 36-37), Martin Cotswoller with Martin Louis Cotswoller as real name (notice 38-39, True Stats 41), Kindra Maxwell (True Stats 44-45) and Catrina Maxwell (True Stats 45-46; notice 42-43), the twins as two rows (ruling 9); every figure read off renders, the render correcting the cache on Catrina's initiative and laser targeting bonus (+1). None was held by any book in production (`catalog-diff --remote`, notable_npcs, 1188 rows). Applied `--remote` before the merge. |
| 2026-12-17 | `pal/data/merc-ops-most-wanted-c` | Most Wanted 7-9, 3 notable NPCs (`~582-merc-ops-most-wanted-c.sql`): Quinn 'Qualja with Quinn Xoja 'Qualja as real name (notice 50-51, True Stats 52-53), Quick Draw Jeremiah, who calls himself Butch Cassidy (notice 54-55, True Stats 56-57), and Krane T'zaka (notice 57-58, True Stats 59); every figure read off renders, the render correcting the cache on Jeremiah's level (5th), his BigBore revolver's damage (1D6) and his Horror Factor (11). None was held by any book in production, nor Butch Cassidy (`catalog-diff --remote`, notable_npcs, 1192 rows). Krane's two coyotes ride in his equipment. Applied `--remote` before the merge. |
| 2026-12-17 | `pal/data/merc-ops-blue-dragoons` | Most Wanted 10, the Blue Dragoons, 6 notable NPCs (`~583-merc-ops-blue-dragoons.sql`): Sgt. Chris Schultz (Sarge) with Christopher Schultz as real name (63-65), Christoff Wosik (Wrench, 64-65), Kevin Thibert (65-66), Oskar Horyd (Mr. Horrid, 66-67), Stanley Burk (67-69) and Steve Turner (69-70), with the crew's alive-only bounty from the wanted notice (printed 60); every figure read off renders, the render correcting the cache on Horyd's level (5th). Horyd's Horror Factor 10 applies only while he tortures a prisoner, so it is prose, not `horror_factor`. None was held by any book in production (`catalog-diff --remote`, notable_npcs, 1195 rows). Old Glory, the crew's hover tank, is named in equipment prose only. Applied `--remote` before the merge. |
| 2026-12-17 | `pal/data/merc-ops-old-glory-chipwell` | 3 vehicles with 28 locations and 13 weapon entries (`~584-merc-ops-old-glory-chipwell.sql`): Old Glory, the Blue Dragoons' modified NE-J2 Juggernaut (61-63, ruling 1; the stock tank stays the Mercenaries row), the Chipwell CAI-V50 Vampire Combat Armor Mark II as a vehicle (70-72, ruling 2) and the CAI-77 Sky Power Armor (72-73), with the Land Roamer as a sentence in its description (ruling 3). Old Glory and the CAI-V50 cite wider pages than the plan's 61-62 and 70-71 because their blocks run on. Every figure read off renders. None was held by any book in production (`catalog-diff --remote`). Chipwell's resold body armours (73) are left, as planned. The missing base-vehicle link is filed in `BOOK-INGEST-AUDIT.md`. Applied `--remote` before the merge. |
| 2026-12-17 | `pal/data/merc-ops-titan-magefire-armor` | 4 vehicles with 34 locations and 12 weapon entries (`~585-merc-ops-titan-magefire-armor.sql`): the TR-004 Titan Heavy Combat Robot (82-85) and TPA-101 Titan Footman Power Armor (85-87; its weapons run onto 87), and MageFire's Atlas Enhanced Strength Power Armor (155-156) and Flying Dragon Power Armor (156), both as vehicles (ruling 4). The Atlas's Giant-feature M.D.C. rides in each location's `mdc_note`. Every figure read off renders. None was held by any book in production (`catalog-diff --remote`; TR-001, the Atlas Mark I Assault Robot and the Sea Dragon are different machines). Applied `--remote` before the merge. |
| 2026-12-17 | `pal/data/merc-ops-gaw-ground` | 4 vehicles with 26 locations and 9 weapon entries (`~586-merc-ops-gaw-ground.sql`): Golden Age Weaponsmiths' GAW-M1A3 Improved Abrams (127-128), GAW-M113 Improved APC (128-129), GAW-998 Improved Hummer (129-130) and Fast-Attack Vehicle dune buggy (130-131; its weapons run onto 131). Every figure read off renders, the render correcting the cache's `SD6` to 5D6 on 128 and 129. None was held by any book in production (`catalog-diff --remote`; the Neo-Abrams M10A1 of South America 2 and the Heroes Unlimited M-113 Personnel Carrier are different machines). The Hummer prints no weapon of its own, so its one weapon row describes the roof mount. Applied `--remote` before the merge. |
| 2026-12-17 | `pal/data/merc-ops-gaw-fixed-wing` | 3 vehicles with 19 locations and 6 weapon entries (`~587-merc-ops-gaw-fixed-wing.sql`): Golden Age Weaponsmiths' GAW-A-10 Improved Thunderbolt II (131-132), GAW-F16C Improved Falcon (132-133) and GAW-130 Improved Hercules (133-134). Every figure read off renders, folio 131 confirmed on the render. None was held by any book in production (`catalog-diff --remote`; Coalition Navy's GAW-F14 Improved Super-Tomcat is a different aircraft). The Hercules prints no weapons, so it has no weapon rows. Applied `--remote` before the merge. |
| 2026-12-17 | `pal/data/merc-ops-gaw-helicopters` | 5 vehicles with 29 locations and 9 weapon entries (`~588-merc-ops-gaw-helicopters.sql`): Golden Age Weaponsmiths' GAW-60 Improved Black Hawk (134), GAW-64 Improved Apache (134-135), GAW-1W Improved Super-Cobra (135-136), GAW-58D Improved Kiowa Warrior (136-137) and GAW-47 Improved Chinook (137). Every figure read off renders, folio 134 confirmed on the render, the render correcting the cache's `SD6` to 5D6 on 137. None was held by any book in production (`catalog-diff --remote`; the Heroes Unlimited AH-1G Huey Cobra and the South America 2 Neo-Apache AH-50 are different machines). The Kiowa's mini-missile range prints one mile as 1.6 m and is kept as printed with a note; the Black Hawk prints no main body crash rule and the Chinook no weapons, so neither has one. Applied `--remote` before the merge. |
| 2026-12-17 | `pal/data/merc-ops-ng-wellington` | 11 gear rows (`~589-merc-ops-ng-wellington.sql`): the NG Blue-Green Laser Underwater Conversion Kit (90) and NG-T6 Taser Neural Disruptor (91-92), with the NG-T8 taser rifle as a sentence in its description, and Wellington Industries' WI-LP24, WI-SL13, WI-AL18, WI-R12, WI-SR15, WI-MG15 Viper, WI-GL8, WI-GL80 Predator and WI-23A1 SAWS Remote Missile Launcher (98-102; the SAWS block runs onto 102). Every figure read off renders, folio 90 confirmed on the render, the render correcting the cache's `ID8` to 1D8 on the Viper (100). None was held by any book in production (`catalog-diff --remote`; the Mercenaries WI-23 and Light, Medium and Heavy SAWS, the Underseas BG-15/BG-20 and the NG-T9/T12 tranquilizer guns are different items). No other Northern Gun item on 87-98 was added (held from Northern Gun One and Two). Applied `--remote` before the merge. |
| 2026-12-17 | `pal/data/merc-ops-wilks` | 24 gear rows (`~590-merc-ops-wilks.sql`): Wilk's Laser Industries' 101 Pocket Laser, 300 Hideaway, 325 Mariner, 459 Marine, 577 Double-Threat, 587 Sniper, 1000 Pulse Laser Cannon and Laser Sword (102-104), and the Integrated Optics and Aimer gun-sights, Infrared and FLIR binoculars, LRD-10, Portable Thermal-Imager, PRC-5, PRC-60, LASCOM PLC-150 and PPLC-500, Portable Ultra-Mini-Radar, Ultra-Pocket Laser Distancer, Laser Flashlight, High-Powered Laser Floodlight, Holographic Mini-Camera and LRF-3 Laser Designator (104-107). Every figure read off renders. None was held by any book in production (`catalog-diff --remote`; the sourceless Pocket Laser Distancer, the RUE Thermal-Imager goggles and the HU/Nightbane Mini-Radar/Sonar are different items). The misc weapons from 107 on are left for the next batch. Applied `--remote` before the merge. |
| 2026-12-17 | `pal/data/merc-ops-misc-weapons-field-gear` | 33 gear rows (`~591-merc-ops-misc-weapons-field-gear.sql`): six miscellaneous weapons (Ballistic Knife, Ballistic Vibro-Knife, Garrotte, Vibro-Garrotte, Neural Dusters, Olterak Mace Spray; 107-108), Light Tactical Armor, M.D.C. Flight Suit, TacVest, Black Covert Jumpsuit, Stealth Ghillie Suit, Camouflage Netting and Pilot's Survival Kit (109-110), Field Telephone, Cellular Phone, Secure Cellular Phone and Field Expedient Antenna (110-111), the Cellular Telephone Transmission Interceptor, Laser Eavesdropping Device, Weapon Scanner and White Noise Generator (111), five drugs, Dragon Hormone (DH), Synthetic Adrenaline (Rush), Qwik-Heal (Q), No Doze Stimulant (Sleep Away) and Block-Out (111-112), and seven construction tools, the Diamondback Chainsaw, Handheld M.D. Power Drill, Vibro-Cutters, Plasma Torch, Electromagnetic Nail Gun, Miniature Fusion Power Plant and Vehicle Diagnostic Computer (112-113). Every figure read off renders. None was held by any book in production (`q.mjs --remote` by name and slug, 2026-12-17); held and skipped: Ghillie Suit, Ear Mike Radio Receiver and Transmitter and Amplified Sound Detector. The book prints one spray, which keeps its printed name Olterak Mace Spray (the held Mace is a different item), and this book's Rush is a different drug from Juicer Uprising's, so it is Synthetic Adrenaline (Rush). About 40 modern items here are held from Heroes Unlimited and Nightbane and skipped. Explosives from 113 on are left for the next batch. Applied `--remote` before the merge. |
| 2026-12-17 | `pal/data/merc-ops-explosives-diving` | 24 gear rows (`~592-merc-ops-explosives-diving.sql`): the Cutting Charge as two rows, S.D.C. (200 credits) and M.D. (1,200 credits) (113-114); eleven detonators and firing devices, the Electric Blasting Cap, Detcord, Time Pencils, Pressure Fuse, Pressure Release Fuse, Pull Firing Device, Electronic Time Delay, Mini-Motion Detector Detonator, Molecular Decaying Detonator, Plunger Detonator and Improvised Detonator, the last with no price and its materials (15-100 credits) in `cost_note` (114); seven EOD items, the Anti-Mine Mortar, Demolitions Multi-Tool, Dual Purpose Bomb Detector, EOD Helmet, EOD Armor, Mine Detector and Protective Tinted Goggles (114-115); and four diving items, the Snorkel Kit, Self-Contained Rebreather, Dive Beacon and Waterproof Bag (115). None was held by any book in production by slug or name (`q.mjs --remote`, 2026-12-17); the held Blasting Cap (Northern Gun One), Tinted Goggles, CC-26 and Letter Bomb Detectors, Vehicle Mine Detector and Rebreather Lung are different items. The Snorkel Kit is imported though Heroes Unlimited's Mask, Snorkel and Fin Package is held (110 credits; this book prints 100 and fits it over body armour). The Diver's Watch is held from Heroes Unlimited and skipped. Applied `--remote` before the merge. |
| 2026-12-17 | `pal/data/merc-ops-rations-field-equipment` | 23 gear rows (`~593-merc-ops-rations-field-equipment.sql`): four field rations, the Basic MRE (115-116), Freeze-Dried Ration, Instant Heat MRE and Meal Bars (116); and nineteen field equipment items, Black Ball Spray Paint, the Electric Heater/Stove, the Hard Dome Shelter as one row per printed size (Two-, Four- and Eight-Man), the IDF Commando Wristwatch and the Inflatable Patrol Boat with its Portable Electric Motor as its own row (116-117), the Laser Gyro Navigating (LGN) Aid, Topographical Map Sheet, Mega-Rope, Metal-Spray, Moisture Condenser, Pencil Flare Rocket, Basic Parachute and Free Fall Parachute (117-118), and the Universal E-Clip Recharger, Weapon Cleaning Kit and Weapon Repair Kit (118). Every figure read off renders. None was held by any book in production by slug or name (`q.mjs --remote`, 2026-12-17); held and skipped: Compass, Flare Gun and Parachute Flare. The Weapon Cleaning Kit and Weapon Repair Kit are imported though Heroes Unlimited's and Nightbane's Field Gun Cleaning Kit and Gun Repair Kit are held, as the Snorkel Kit was. The Pilot's Survival Kit shipped in `~591`, and Mystic Bandages is a medical item left for the next batch. Applied `--remote` before the merge. |
| 2026-12-17 | `pal/data/merc-ops-fortification-gaw-weapons` | 24 gear rows (`~594-merc-ops-fortification-gaw-weapons.sql`): five fortification items, Barbed Wire, Concertina Wire, Vibro-Wire, Megacrete and M.D. Armor Plating (118); five medical items, the Field Medic Kit, Hypo-Spray Injector and Mystic Bandages (118), Qwik-Clot and Universal Anti-Toxin (UAT) (119); four optics, Optic Glasses, the Basic Telescopic Sight, Laser Aimer Sight and Laser Designator (119); Golden Age Weaponsmiths' Mark I Flight Suit and Mark II Battlefield armour (120); and the GAW-21 Laser Assault Rifle, GAW-AT6 LAW Missile Launcher (124-125), GAW RPG-70 (125), the GAW-102 105mm, GAW-198 155mm and GAW-155 Electromagnetic howitzers (125-126) and the Commando 60mm and Sledgehammer 81mm mortars (126-127). Every figure read off renders, the render correcting the cache's `SD6` to 5D6 on 124. Megacrete prints a per-bag cost, so it is a row (the plan's ruling). None was held by any book in production by slug or name (`q.mjs --remote`, 2026-12-17); held and skipped: Protein Healing Salve (Rifts Ultimate Edition); the RUE Telescopic Scope and Hypodermic Gun, the New West Extra Armor Plating, the South America 2 H-11A Howitzer and BM-2 Backpack Mortar are different items. The GAW S.D.C. firearms, ammunition, accessories, incendiaries and knives (120-124) are left (ruling 5), and the GAW vehicles shipped in `~586`-`~588`. Applied `--remote` before the merge. |
| 2026-12-17 | `pal/data/merc-ops-armstrong-tw` | 11 gear rows (`~595-merc-ops-armstrong-tw.sql`): Armstrong TW Armaments' Bug Zapper TW Rifle (139), Thunderbolt TW Shotgun (139-140), Bolter TW Sniper Rifle (140-141, with Stormspire's Sure-Shot knock-off as a sentence in its description), D-Pocket Pistol, Para-Stunner Pistol (141), Windscream TW Cannon (142), Swarm Bow TW Crossbow (142-143), TW Lightning Dagger (143), Demonbane Halberd (143-144), Medusa Goggles (144) and Mind Shatter Helmet (144-145); the citations run one page past the inventory's 138-144 because each block runs on. No differing figures and no app gap were found. None was held by any book in production by slug or name (`q.mjs --remote`, 2026-12-17; Wilk's 210 Pocket Pistol from New West is a different item). Applied `--remote` before the merge. |
| 2026-12-17 | `pal/data/merc-ops-magefire-guns` | 10 gear rows (`~596-merc-ops-magefire-guns.sql`): MageFire Weaponry's MP-1 TW Laser Pistol (145), MP-3 MageFire Bolt Pistol, MPR-4 E-Mag Splinter Pistol, MP-6 "Firebolt" Pistol, MR-10 MageFire Bolt Rifle (146), MR-12 E-Mag Splinter Rifle, MR-15 TW Particle Beam Rifle, MSR-1 "Vampire" Sniper Rifle (147), ML-20 TK Grenade Launcher (148) and TW EMP Cannon (148-149, its block running onto 149). Every figure read off renders, the render correcting the cache, which splits the MR-12 and MR-15 stat blocks across each other's columns and misreads the MR-15's 1D6x10+10. Slugs carry a `magefire-` prefix because the printed names do not name the maker. No differing figures and no app gap were found. None was held by any book in production (`catalog-diff --remote` and a search for MageFire, E-Mag and each model number, 2026-12-17); the held TW Firebolt Pistol (Federation of Magic) is a different maker's gun. The grenades from 149 on are left for the next batch. Applied `--remote` before the merge. |
| 2026-12-17 | `pal/data/merc-ops-magefire-grenades-armor` | 18 gear rows (`~597-merc-ops-magefire-grenades-armor.sql`), the book's last batch: twelve MageFire TW grenades, Acid, Beehive, Darkness, Door Buster, Flashfire, Flare (150), Flying Explosive Disk, Nexus, Seeker-Bat, Sleep, TK Explosive (151) and Void (151-152), each carrying the section's shared throw range, rate and activation cost from 149; Skorblades (152), the Mystic Assault Glove (152-153) and the Death Ray Blaster (153); and the MA-2 TW Combat Mage Armor (153), MA-W1 TW Wraith Suit (154) and MA-7S Shining Swordsman TW Power Armor (154-155) as gear armour rows, as each Class line says (ruling 4). Eighteen, not the plan's 17: the TK Explosive is a twelfth grenade whose heading the cache lost. The cache reads MA-7S as MA-75; the render settles it. Every figure read off renders. None was held by any book in production (`catalog-diff --remote` and a keyword search, 2026-12-17; Wilk's Beehive Laser Grenade is a different item). The armours' M.D.C. by location is filed as `BOOK-INGEST-AUDIT.md` `F171`; the price bands, mobility penalties and granted spells are `F160`, `F161` and `F168`, already filed. Applied `--remote` before the merge. |

### Figures the book prints twice and differently

Recorded as facts for a later ruling; in each case the row stores the True
Stats value and names the wanted notice's beside it.

| entry | wanted notice | True Stats |
|---|---|---|
| Daniel Simmons, height | 5 ft 6 in (1.68 m), notice 34-35 | 5 ft 10 in (1.66 m), True Stats 36-37; its metric figure is nearer the notice's 5 ft 6 in than its own 5 ft 10 in (1.78 m) |
| Martin Cotswoller, age | 65, notice 38-39 | 69 (looks about 59), True Stats 41 |
| Kindra and Catrina Maxwell, age | 23, notice 42-43 | 21, True Stats 44-46 |
| Krane T'zaka, age | 33, notice 57-58 | 23, True Stats 59 |
| Krane T'zaka, height | 6 ft 2 in (1.9 m), notice 57-58 | 6 ft 4 in (1.92 m), True Stats 59 |
| Krane T'zaka, weight | 240 lbs (108 kg), notice 57-58 | 220 lbs (99 kg), True Stats 59 |

Nine vehicle figures, recorded the same way:

| entry | one printing | the other |
|---|---|---|
| Old Glory, Mobile Mine Deployment System | 55 M.D.C. in the `M.D.C. by Location` list, 62 | 50 M.D.C. in weapon system 6, 63; the row keeps 55 and names 50 in `mdc_note` |
| CAI-77 Sky Power Armor, jet pack | Jet Pack (back) 32 M.D.C., 72-73 | Built-in Jet Pack (rear) 23 M.D.C. in the same list; both are kept as printed, as two locations |
| TPA-101 Titan Footman, forearm Vibro-Blades | 2D4 M.D., weapon system 3, 87 | 1D6 M.D. per blade in the hand to hand list, 87; both are kept as printed, the weapon entry naming the other |
| Flying Dragon Power Armor, cost | printed "900,000 million" credits, 156 | no second printing; `cost` is NULL and the printed figure is kept in `cost_note` (probably 900,000 credits) |
| GAW Fast-Attack Vehicle, speed | 120 mph (192 mph) maximum in the speed line, 130 | 90 mph top road speed in the introduction, 130; `speed_ground` keeps the printed line and names the other |
| GAW Fast-Attack Vehicle, box launchers | one Box Style Missile Launcher (10 M.D.C. each) in the `M.D.C. by Location` list, 130 | two launchers in weapon system 2, 131; both are kept as printed, the location's note naming the other |
| GAW-M113 APC, mini-missile launcher | payload six mini-missiles, weapon system 2, 129 | sold with six High Explosive and six Fragmentation (twelve), 129; both are kept as printed in the weapon entry |
| GAW-F16C Improved Falcon, wing missiles | six Wing Pylon Mounted Missiles (2 M.D.C. each) in the `M.D.C. by Location` list, 132 | four medium-range missiles and 16 mini-missiles on the wings in the weapon systems, 133; both are kept as printed, the location's note naming the other |
| GAW-F16C Improved Falcon, air-to-ground missiles | payload four medium-range missiles, two per wing, 133 | rate of fire one at a time or volleys of up to nine in the same entry, 133; both are kept as printed in the weapon entry |

Three gear figures, recorded the same way:

| entry | as printed | as stored |
|---|---|---|
| Wilk's Holographic Mini-Camera, range | "1000 feet (305 km)", 107 | 1000 feet (305 m), since 1000 feet is 305 m |
| MageFire Death Ray Blaster, P.P.E. per blast | 40 P.P.E. or 80 I.S.P. in the description, 30 P.P.E. on the Payload line, 153 | both kept: `payload` stores 40 and names the 30 |
| GAW RPG-70, rounds | the cost line gives High Explosive 1D4 M.D. and M.D. Plasma 4D6 M.D.; the damage line gives Armor-Piercing/HEAT the equivalent of 1D4 M.D. and High Explosive 4D6 M.D., 125 | both kept as printed, the cost note naming the disagreement |

One figure this book prints against a row production holds from another book,
skipped because production wins on a value difference:

| entry | this book | production |
|---|---|---|
| Diver's Watch, cost | 900 credits, 115 | 300, cited to Heroes Unlimited p.216 |

### What was not imported

Nothing in the extraction plan remains (2026-12-17). Left on purpose, each
with its reason under *Extraction plan*:

- the Merc Ops organisation, bounty rules, mission types and Tolkeen
  operations (7-18);
- the wanted notices' Known Statistics and the Hook Line and Sinker
  adventure seeds;
- the Auto-G R.C.C. (48-49), held from D-Bees of North America;
- the five Northern Gun vehicles and the held Northern Gun gear (ruling 7);
- Chipwell's resold body armours (73);
- the GAW S.D.C. firearms, ammunition, accessories, incendiaries and knives
  (120-124, ruling 5);
- the missile chart (158).

Megacrete was imported as a row (`~594`), since it prints a per-bag cost; no
detonator entry was found to be rules text alone: the Improvised Detonator
prints no price and is a row with its materials cost in `cost_note`.

### Choices taken during the import

The nine rulings above, each taken as recommended (Nate, 2026-12-16: take the
recommended option on every ruling), with the ledger's own choices: the
Rush of this book stored as Synthetic Adrenaline (Rush), a different drug
from Juicer Uprising's; the one pepper spray keeping its printed name, Olterak
Mace Spray; the Snorkel Kit and the Weapon Cleaning and Repair Kits imported
beside held Heroes Unlimited items that print other figures; the Cutting
Charge and the Hard Dome Shelter as one row per printed version; MageFire
slugs carrying a `magefire-` prefix; and the Death Ray Blaster's two P.P.E.
figures both stored. The slug is registered in `scripts/books.json`.
