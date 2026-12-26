# Revised Ninjas & Superspies — survey

**Status:** `importing` — this game's own skill bases are in: 77 `skill_system_bases` rows for every held skill whose printed figures differ from `skills.base` (76 still cite this book: Mystic China's Begging figure replaced one), Prowl read on renders (2026-12-22); its 33 new skills are in and 61 held skills carry its tag (2026-12-23); the four AGENT hand to hand tables and the forms Aikido, Bok Pai and Ch'a Ch'uan are in (2026-12-23); the seven forms Chi Hsuan Men to Hwarang-Do are in (2026-12-23); the seven forms Isshin-Ryu Karate to Mien-Ch'uan are in (2026-12-23); the seven forms Monkey Style Kung Fu to Snake Style Kung Fu are in (2026-12-23); the seven forms Sumo to Thai Kick Boxing are in (2026-12-23); the last six forms, Tien-Hsueh to Zanji Shinjinken-Ryu, are in, so all 37 named forms are (2026-12-23); all 49 martial art powers are in (2026-12-24); the 35 missing gear rows and the large twin-engine airplane are in (2026-12-24); the first 23 of the cybernetics, every eye attachment and the first seven hands, are in (2026-12-24); the next 33, the last hands, the hand options and the arms, feet and legs of p.68-69, are in (2026-12-25); the last 41, the leg and foot options, the disguises and the implants of p.70-73, are in, so all the cybernetics are (2026-12-25); the 38 skill programs and the first 3 of the 16 O.C.C.s, the Dedicated and Worldly Martial Artists and the Cyber Agent, are in (2026-12-25); the next 3, the Wired, Gadgeteer and Operative Agents, are in, so 6 of the 16 are (2026-12-25); the next 3, the Private Eye, the Professional Free Agent and the Wandering Free Agent, are in, so 9 of the 16 are (2026-12-25); the next 3, the Thief, the Dreamer Gizmoteer and the Gizoid Gizmoteer, are in, so 12 are (2026-12-26); the last 4 of the extraction plan, the Tinker Gizmoteer, the Academy Officer, the Commando Mercenary and the Cyborg Soldier, are in, so 16 of the book's 17 are (2026-12-26). **Still owed: the Veteran Grunt (p.56)**, which this survey had wrongly recorded as having no stat block; the book is `imported` once it is in. A new game system, `ninjas-and-superspies`. (surveyed 2026-12-20)

**Rows citing this book:** classes 16, gear 132, vehicles 1, skills 40, skill_system_bases 88, martial_art_powers 49, martial_art_forms 37, named_skill_programs 38

Slug `ninjas-and-superspies`. Cached 2026-12-20 from `NinjasSuperspies Revised.pdf`,
184 PDF pages, **text layer** (median 5,435 chars/page; no OCR). Revised Edition
1990, PDF edition 2017.

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

**This book is its own game**, a fifth Palladium system beside Rifts, Palladium
Fantasy, Nightbane and Heroes Unlimited. The cover declares it compatible with
Heroes Unlimited, and most of its chassis is HU's, but its character is built
from an O.C.C., skill programs counted by kind, one or two martial art forms
and a pool of Chi, none of which HU has. *Game system* below is the section to
read first. Nothing can be imported until the creator has a system value for
it (G1).

## Page offset

**Read from `scripts/books.json`, not re-derived.**

`page_offset: 1` — cache file page = printed folio + 1, so printed folio F is
`p<F+1>.txt` and `read-columns.py <F+1>`. No `page_offset_exceptions`.

The registry note records the verification: the folio was read at the start,
middle and tail (cache p010 reads 9, p100 reads 99, p150 reads 149, p170 reads
169, p176 reads 175, p177 reads 176), and no region disagrees.

`printed_pages: 176` is the last **numbered** folio, not where the book stops.
Content ends at **printed 172** (the glossary); printed 173 (cache p174) is the
character sheet and printed 174-176 are house ads the book numbers. Cache
p178-p184 are unnumbered 2012-2017 Palladium ads, an order form and the back
cover. The manifest's 175 is one short.

| key | value |
|---|---|
| `text_layer` | true |
| `welded_pages` | 11 |
| `corrupt_pages` | 9, mostly the weapons chapter (printed 143-158) |
| `substituted_digits` | 16 pages |

The weapons chapter carries both faults, so its prices and damage were read off
200-dpi renders (printed 146-160) and the first two tables off renders too. The
text layer also drops the digit 1 in four forms' attacks per melee (Lee Kwan
Choo, Mien-Ch'uan, Snake Style, Tien-Hsueh) and in Basic (Agent)'s years; those
were read off renders. Cybernetics (p65-72) were parsed from the column reader
and **not** checked against renders for this survey; the imported rows were read
off renders of p65-73 (2026-12-24 and 2026-12-25).

## The book's authority tables

| printed | table | states |
|---|---|---|
| **81** | Listing of 41 Martial Art Forms | the roster of forms: 4 AGENT hand to hands plus 37 named arts. p8 and p81 also say 37, meaning the named ones. The canonical spelling of every form |
| **114** | the Martial Art Powers list | 49 powers in seven categories (Invisibility 7, Atemi 7, Body Hardening 7, Chi Mastery 12 counting its 3 automatic abilities, Techniques 6, Special Katas 6, Zenjoriki 4). The back cover says 48 |
| **26** | the Skill Program list | 37 programs in five kinds: Gizmoteer 10, Medical 1, Espionage 7, Military 8, Basic 11. The bodies (p26-35) hold a 38th, a medical Cybernetic program on p32, that the list omits |
| **36** | skills by category | 153 skills in 17 categories, W.P. split Ancient 13 / Modern 6, and a Temple Philosophies & Skills category of 4 |
| **9** | quick-roll tables | percentile tables picking a form: Primary 26 bands, Secondary 20 bands. The same page prices the AGENT styles at 1, 2, 3 and 3 skills and lets any form power be traded for one skill program |
| **21-22** | experience tables | five ladders: Espionage Agent and Gizmoteer (p21); Dedicated Martial Artist, Worldly Martial Artist & Free Agent (shared), Mercenary (p22). Read on a render |
| **5** | Quick Find Reference Table | a second index, 25 entries, clean |

**p81 and p114 are the two that matter**: they settle which forms and which
powers exist and how each is spelled. Where the p114 count (49) and the back
cover (48) disagree, p114 wins; it is the chapter's own index and its entries
each have a description. Mystic China's master list of N&S powers (its printed
149) also names 48: these 49 less Evasion.

**The book disagrees with itself in six places**, all to be read as printed and
noted on import: the AGENT style prices (p9 in skills; p48-55 in secondary
skills); 37 vs 41 forms (two counts of different things); M.A. 18 repeats 17's
50% (p17); the Dedicated Martial Artist ladder starts level 5 below level 4's
top and the Gizmoteer level 7 band looks misprinted (p21-22); the psychosis
Chi table skips 96-98 (p22); Gadgeteer starting money $250,000 as printed
(p50).

## Inventory

Counted by structure over all 184 cached pages. Printed folios throughout.

| section | printed pages | what is there |
|---|---|---|
| character creation | 8-25 | attributes (p8), quick-roll tables (p9), background, origin, height/weight and family tables (p10-13), H.P., S.D.C. and coma (p13-15), Chi (p16), attribute bonus table (p17), alignment and Discipline of Honor (p17-20), experience (p21-22), insanity and its Chi effects (p22-25) |
| skill programs | 26-35 | 38 program bodies (37 listed); gizmo building and explosives (p26-29); the Microchip program lists 27 chips (p30-31) |
| skills | 36-46 | category list (p36), secondary skill list (p37), descriptions (p37-46). Archery and Fencing are listed on p36 but no description was found |
| O.C.C.s | 47-56 | 17 names, 17 stat blocks (see *Classes*) |
| cover identities | 56-59 | 30 numbered covers, each with acceptance, contact, discovery and years-of-employment lines |
| spy agencies | 60-65 | 14 agency features A-N, each at 6 levels (84 options) with a point cost; 5 budgets (50, 100, 200, 300, 400); a worked police example of 73 points (p65) |
| cybernetics | 65-72 | 86 numbered items in three families (attachments, disguises, implants) plus an 8-row missing-body-part table (p65) |
| building the super vehicle | 73-80 | a five-step construction system: 51 base frames (+6 comparison rows), 70 speed-class rows, about 90 priced armor, weapon and option components. No finished vehicle |
| martial art forms | 81-113 | the p81 list; 4 AGENT styles (p82-84); 37 named forms (p84-113), 9 EXCLUSIVE, each with a 15-level table |
| martial art powers | 114-124 | 49 powers in seven categories |
| combat | 125-142 | hand to hand (p125-132) with a damage table (p129: basic 7 rows; martial arts 10 hand, 12 foot, 3 other strikes) and an S.D.C. object table (p132, 39 rows; the text layer yields 38 values, read the render); saving throws (p132, 8 rows); modern weapons and W.P. (p133-135); vehicle combat (p135-142) |
| weapons and equipment | 143-160 | 356 items: ancient 64, oriental 27, ninja 17, cartridges 34, firearms and heavy weapons 38, gases and explosives 13, spy weapons 17, energy weapons 4, body armor 17, clothing gimmicks 8, optics 27, communications 6, surveillance 31, sensory 8, detection 9, lock picking 9, miscellaneous 7, conventional vehicles 20 (p160) |
| GM section | 161-162 | Dim Mak and its cure as a quest (p162) |
| conversion | 163-166 | Palladium Fantasy, Heroes Unlimited, TMNT and Rifts notes; Chi vs magic vs psionics Q&A |
| adventure | 167-171 | Shining Dragon Terrorism; 7 NPC stat blocks, 2 typical-member write-ups, 3 villain organizations built on the agency features, a villain O.C.C. quick-roll table (p169) |
| glossary | 171-172 | terms |

### The zero categories

**No spells, no psionic powers, no P.P.E., no I.S.P., no super abilities, no
M.D.C.** Checked by grep over all 184 cache pages: `P.P.E` 1 hit (the p3
trademark line); `I.S.P` 0; `spell` 10 hits, none a spell (dispelling, the
glossary, one spell named in a Q&A, ads); `psionic` 28 hits, all interaction or
conversion notes and the psionics save. Chi takes their place.

## Classes

### Playable O.C.C.s (17) — pages 47-56

The count disagrees with itself three ways: the cover says **14** character
classes, the p47 heading says a list of **16**, and the list names **17**. The
text holds **17** stat blocks. The 17th, the **Veteran Grunt**, is on p56, after
the Cyborg Soldier's Man-Machine Option. *Corrected 2026-12-26: this survey said
16 and that the Grunt had none.* The p47 list also spells the Operative
Agent as Operator Agent; the stat block's spelling wins.

| class | family | pages | XP ladder (p21-22) | skills | hand to hand | base S.D.C. |
|---|---|---|---|---|---|---|
| Dedicated Martial Artist | Martial Artist | 47 | Dedicated Martial Artist | no programs, 2 secondary | two forms (Primary + Secondary) or one EXCLUSIVE; the only class allowed any exclusive form (the Commando's list names three) | 25 |
| Worldly Martial Artist | Martial Artist | 47-48 | Worldly MA & Free Agent | Basic Military + 2 Basic + 1 more, 8 secondary | one Primary form; extra power at L1 and L6, Zenjoriki at L10 | 35 |
| Cyber Agent | Espionage Agent | 49 | Espionage Agent | 3 Espionage + 1 other, 6 secondary | AGENT only | 15 |
| Wired Agent | Espionage Agent | 49 | Espionage Agent | 1 Espionage + 1 Military + 1 Basic + 1 any, 6 secondary | one non-exclusive form | 20 |
| Gadgeteer Agent | Espionage Agent | 50 | Espionage Agent | 4 Espionage/Military + 1 Gizmoteer, 6 secondary | one non-exclusive form | 10 |
| Operative Agent | Espionage Agent | 50 | Espionage Agent | 6 programs by kind, 6 secondary | one non-exclusive form | 15 |
| Private Eye | Free Agent | 51-52 | Worldly MA & Free Agent | 2 Basic + 2 Espionage + 2 Military/Gizmoteer, 8 secondary | AGENT only | 15 |
| Professional Free Agent | Free Agent | 52 | Worldly MA & Free Agent | 3 Espionage + 3 others, 6 secondary | Expert (Agent) free, or Martial Arts (Agent) | 15 |
| Wandering Free Agent | Free Agent | 52 | Worldly MA & Free Agent | Oriental Studies or a Language program + 5, 8 secondary | one non-exclusive form | 20 |
| Thief | Free Agent | 52-53 | Worldly MA & Free Agent | Professional Thief + 3 from a named list, 8 secondary | AGENT, priced in secondary skills | 10 |
| Dreamer Gizmoteer | Gizmoteer | 53 | Gizmoteer | 3 Gizmoteer + 2, 8 secondary | one non-exclusive form | 10 |
| Gizoid Gizmoteer | Gizmoteer | 53 | Gizmoteer | 4 Gizmoteer + 1, 4 secondary | AGENT only | — |
| Tinker Gizmoteer | Gizmoteer | 54 | Gizmoteer | 5 Gizmoteer + 1, 6 secondary | AGENT only | 15 |
| Academy Officer | Mercenary | 54 | Mercenary | Basic Military + 4 Military + 2 Basic, 5 secondary | Martial Arts or Assassin (Agent) | 15 |
| Commando Mercenary | Mercenary | 54-55 | Mercenary | Basic Military + 2 Military + 1 Basic + 1 Espionage, 6 secondary | one of 11 listed (Assassin (Agent) and ten named forms) | 25 |
| Cyborg Soldier | Mercenary | 55-56 | Mercenary | Basic Military + 2 Military + 1 Basic, 6 secondary | Expert or Martial Arts (Agent), or a listed form for 2 secondary | 40 |
| *Veteran Grunt* (owed) | Mercenary | 56 | Mercenary | Basic Military + 3 Military + 1 Basic or Espionage, 10 secondary | one non-exclusive form | 25 |

A dash in base S.D.C. means the survey's extraction did not record it; read the
stat block at import. **No id collides by name** with a live class: the near
names in production (`gizmoteer`, `super-spy`, `ninja-*`, `thief`,
`*-cyborg-soldier`) are Rifts and Palladium Fantasy classes, not these.

Cybernetics allowances and accounts, per the stat blocks: Cyber Agent unlimited
within $1,250,000; Wired Agent 4 modifications, at most one attachment,
$1,000,000; Gizoid 2 implants or disguises, $500,000, and the only class that
swaps cybernetics as it levels; Cyborg Soldier attachments, $450,000;
Gadgeteer 1 implant or 1 disguise, $150,000; Professional Free Agent any 2
disguises, $50,000; every other class none. In a mixed HU campaign the Cyber
Agent and Cyborg Soldier get extra millions and may buy HU bionics (p49, p55).

## Martial art forms

41 forms (p81). Years are the training time, which ages the character; the
figure in brackets is the shorter time as a Secondary form. Attacks are per
melee at level 1, and are the total (no automatic two, p164-165). Every form
has a 15-level advancement table. Ninjitsu counts as two forms (p9).

| form | pages | EXCL | years | attacks L1 | power categories |
|---|---|---|---|---|---|
| Basic Hand to Hand (Agent) | 83 | | 1 | 2 | none |
| Expert Hand to Hand (Agent) | 83-84 | | 2 | 2 | none |
| Assassin Hand to Hand (Agent) | 84 | | 2 | 2 | none |
| Martial Arts Hand to Hand (Agent) | 84 | | 3 | 2 | none |
| Aikido | 84-85 | yes | 15 | 1 | Atemi, Chi Mastery, Zenjoriki |
| Bok Pai | 85-86 | | 15 (6) | 2 | Body Hardening, Special Kata |
| Ch'a Ch'uan | 86-87 | | 10 (6) | 3 | Body Hardening, Techniques |
| Chi Hsuan Men (White Jade Fan) | 87 | yes | 15 | 2 | Atemi, Body Hardening |
| Ch'in-Na (Art of Seizing) | 87-88 | | 13 (6) | 2 | Invisibility, Atemi |
| Choy-Li-Fut | 88-89 | | 10 (5) | 2 | Body Hardening, Special Kata |
| Drunken Style Kung Fu | 89-90 | | 16 (8) | 2 | Invisibility, Body Hardening |
| Fong Ngan (Phoenix Eye) | 90 | | 10 (5) | 4 | Body Hardening, Techniques |
| Fu-Chiao Pai (Tiger Claw) | 90-91 | | 8 (4) | 2 | Body Hardening, Special Kata, Zenjoriki |
| Hwarang-Do | 91-92 | yes | 6 | 3 | Body Hardening, Techniques, Special Kata |
| Isshin-Ryu Karate | 92-93 | | 10 (6) | 3 | Techniques, Special Kata |
| Jujutsu | 93-94 | | 9 (5) | 2 | Atemi, Techniques, Special Kata |
| Kuo-Ch'uan (Dog Boxing) | 94 | | 14 (7) | 2 | Invisibility, Body Hardening, Techniques |
| Kyokushinkai Karate | 94-95 | | 8 (6) | 3 | Techniques, Special Kata |
| Lee Kwan Choo | 95-96 | | 17 (7) | 1 | Body Hardening, Techniques, Zenjoriki |
| Li-Chia (Short-Hand) | 96 | | 10 (5) | 3 | Body Hardening, Special Kata |
| Mien-Ch'uan (Cotton Fist) | 96-97 | | 17 (10) | 1 | Body Hardening, Chi Mastery, Special Kata |
| Monkey Style Kung Fu | 97-98 | | 12 (6) | 2 | Invisibility, Body Hardening |
| Moo Gi Gong | 98-99 | | 10 (6) | 2 | Body Hardening, Techniques |
| Ninjitsu | 99-100 | yes | 14 | 2 | Invisibility, Body Hardening, Techniques, Special Kata |
| Pao Pat Mei (Leopard) | 100-101 | | 8 (4) | 3 | Invisibility, Body Hardening, Special Kata |
| Sankukai Karate | 101 | | 13 (7) | 2 | Invisibility, Techniques, Special Kata |
| Shao-Lin Kung Fu | 101-102 | | 12 (8) | 3 | Body Hardening, Special Kata |
| Snake Style Kung Fu | 102-103 | | 18 (9) | 1 | Invisibility, Chi Mastery, Zenjoriki |
| Sumo | 103-104 | yes | 6 | 2 | Body Hardening, Techniques |
| Tae Kwon Do Karate | 104 | | 8 (5) | 4 | Body Hardening, Techniques, Special Kata |
| Tai-Chi Ch'uan | 104-105 | | 15 (6) | 2 | Chi Mastery, Special Kata, Zenjoriki |
| Taido | 105-106 | | 10 (8) | 2 | Chi Mastery, Techniques, Zenjoriki |
| T'ang-Su Karate | 106 | | 8 (5) | 3 | Body Hardening, Techniques |
| Te | 106-107 | | 8 (5) | 3 | Body Hardening, Techniques, Special Kata |
| Thai Kick Boxing | 107-108 | yes | 6 | 3 | Body Hardening, Techniques, Special Kata |
| Tien-Hsueh (Touch Mastery) | 108-109 | yes | 20 | 1 | Invisibility, Atemi, Chi Mastery, Zenjoriki |
| Wui Wing Chun | 109-110 | yes | 15 | 3 | Invisibility, Techniques, Special Kata |
| Wu Shu T'sung | 110-111 | yes | 12 | 3 | Invisibility, Body Hardening, Special Kata |
| Xing Chiao (Eagle Claw) | 111-112 | | 10 (4) | 3 | Techniques, Special Kata |
| Yu-Sool | 112-113 | | 12 (8) | 2 | Body Hardening, Chi Mastery, Special Kata |
| Zanji Shinjinken-Ryu | 113 | | 10 (6) | 4 | Body Hardening, Techniques |

Nine EXCLUSIVE forms, for the Dedicated Martial Artist, except that the
Commando Mercenary's list (p54) also names three of them. Six forms
print their own special katas inside the entry (Bok Pai, Choy-Li-Fut,
Shao-Lin, Thai Kick Boxing, Wu Shu T'sung one each; Monkey Style five); these
are not on the p114 list. A form entry carries entrance requirements read
against unmodified attributes, costume and stance, one-time bonuses
(attributes, Chi, a Chi multiplier for Aikido, Snake Style and Tien-Hsueh,
S.D.C.), move lists, weapon katas, usually three power picks at level 1, a
skills-included block, and the 15-level table.

## Martial Art Powers

49 powers, p114-124, by the p114 categories. Atemi works only in the form that
granted it (p116); Body Hardening works in any form (p117); Chi Mastery is the
only way to spend Chi (p118); Zenjoriki needs at least one Chi point but spends
none (p123).

| category | n | powers (printed page) |
|---|---|---|
| Arts of Invisibility | 7 | Stealth, Hiding, Evasion (114); Vanishing, Disguise, Escape, Mystic Invisibility (115; spends Chi) |
| Atemi | 7 | Healing, Neural, Blood Flow, Grasping Hand, Open Hand, Withering Flesh, Dim Mak (116). Dim Mak is barred to good alignments (117) and permanently stops Chi healing; its cure is a quest (p162) |
| Body Hardening | 7 | Stone Ox, Winter Training, Iron Hand, Chi Gung (spends Chi), Dam Sum Sing, Wrist Hardening, Kick Practice (117) |
| Chi Mastery, automatic | 3 | Chi Awareness, Chi Relaxation, Chi Combat (118) |
| Chi Mastery, positive | 3 | Chi Healing, Dragon Chi, Body Chi (119) |
| Chi Mastery, positive or negative | 3 | Hardened Chi, Soft Chi, Find Weakness (120) |
| Chi Mastery, negative (evil only) | 3 | One Finger Chi, Fist Gesture (120), Dark Chi (121) |
| Martial Art Techniques | 6 | Falling, Kaijutsu (121); One Life One Shot One Hit One Kill, Breaking, Awareness, Sword Drawing (122) |
| Special Katas | 6 | Fortress Penetration, One Mind, Warrior Spirit, Five Principles, Windmill, Weapon Kata (122-123) |
| Zenjoriki | 4 | Calm Minds (123); Karumi-Jutsu, Mind Walk, Vibrating Palm (124) |

## Game system

How this game differs from **Revised Heroes Unlimited**, the system it is
closest to and declares itself compatible with. Built from a side-by-side read
of both cores; N&S pages are printed folios, HU pages are HU's printed folios.

| topic | verdict |
|---|---|
| **Attributes** | **Same as Heroes Unlimited.** Eight attributes, 3D6, an extra D6 on 16-18 (p8; HU same). New wrinkle: forms and some skills add attribute points before bonuses are looked up (e.g. Aikido, p84), and O.C.C. and form requirements read the **unmodified** rolls (p8, p81-82). |
| **Attribute bonus chart** | **Differs:** starts at **16**, not HU's 17; I.Q., M.A., P.E. coma/death and P.B. ladders differ; P.S., P.P., M.E. and the P.E. save agree from 17 up (p17 vs HU 9). |
| **H.P. / S.D.C. / M.D.C.** | **Same as Heroes Unlimited** for H.P. (P.E. + 1D6, +1D6 per level), coma and death, the optional damage tables and S.D.C.-before-H.P. (p13-15; HU 10-11). **Differs:** S.D.C. comes back at 5 per hour of rest (p15; HU per day), a primitive-facilities recovery tier (p14), and no healing at all at zero Chi (p16). S.D.C. = O.C.C. base + form and skill bonuses, not raised by level. **M.D.C. absent.** |
| **Skills and skill programs** | **Differs:** no Educational Level roll (HU 27). Each O.C.C. fixes how many programs of each of five kinds, from **37 programs** (p26) that are not HU's 16; duplicates keep the best bonus, never the sum. **Same as Heroes Unlimited:** skill base + % per level, secondary skills with no education bonus, the I.Q. bonus. **56 of the 57 HU `skill_system_bases` figures in production equal this book's printed bases exactly**; the exception is Prowl (*Catalog diff*). Gizmo building runs on its own skill (B.G.C.S., p26). |
| **O.C.C.s** | **New subsystem relative to HU**, which has none (Power Category x Educational Level). An N&S O.C.C. is one class row like a Rifts O.C.C.: attribute requirements, starting age, base S.D.C., a form or AGENT slot, programs by kind, secondary skills, money, a cybernetics allowance and account, weekly income, extra secondary skills at set levels (p47-55). No multiple O.C.C.s (p8). Age = starting age + years of study for forms and programs (p10). |
| **Forms and hand to hand** | **Differs, and new subsystem.** 41 forms replace HU's three hand to hand skills (HU 33, 40). Even Basic (Agent) has its own ladder: **2 attacks** at level 1, +1 at level 3, kick from level 1 (p83), against HU Basic's +1 at 4 and kick from 3. A form's attacks are the total; HU's automatic two are dropped (p164-165). Bonuses never combine across forms; each applies only while fighting in it (p81-83). A form costs years, not skill slots, except the AGENT styles, which cost skills (p9) or secondary skills (p48-55). |
| **Martial Art Powers, Chi, Atemi, Zenjoriki** | **New subsystem.** Chi is a pool seeded from adjusted P.E. plus form bonuses, with at most one multiplier; full recovery on 8 hours' sleep, half on broken sleep, an hour's meditation for forms with Chi bonuses; zero Chi brings a weekly save against a wasting illness (p16). Positive and negative Chi, and Chi combat between them (p118). 49 Martial Art Powers gated by form, level and alignment (p114-124). It is not I.S.P. or P.P.E. and does not convert (p166). Nothing like it in HU. |
| **Combat** | **Same chassis as Heroes Unlimited**: D20 strike/parry/dodge, defender wins ties, natural 20 crits, roll with punch, damage to S.D.C. then H.P. (p125-126). **Differs:** a martial arts damage table (p129), optional combat ranges, combination moves, joint locks and about 17 more moves (p127-133); vehicle combat (p135-142). **W.P. rules are identical to HU's, word for word** (p133-135; HU 41). |
| **Saving throws** | **Differs slightly:** HU's list (HU 39) without **Magic 12** and with **Pain 14** (p132). Zero-Chi illness 15 on D20 (p16). |
| **P.P.E., I.S.P., magic, psionics** | **Absent.** No pools, no spells, no psionic powers; the psionics save is kept for cross-game play (p132). Chi takes their place. |
| **Money** | **Differs:** cash belongs to each O.C.C. and must be spent before play; a separate **Implant/Cyber Expense Account** buys only cybernetics and cannot be saved; weekly income is not spendable at creation (p17, p47-55). Dollars, as HU. |
| **Cybernetics** | **New subsystem**, a weaker near-future form of HU's Bionics (HU 60-67) and explicitly combinable with them (p49, p55, p164): attachments (need a missing part; table p65), disguises (p70) and implants (p71-72), each with a dollar cost paid from the O.C.C.'s account, capped per O.C.C. by number and kind. Caps inside items: P.S. 30, added S.D.C. 250 (p69). |
| **Unique subsystems** | **New:** spy agency point-build, 14 features A-N at 6 levels and five budgets (p60-65); super vehicle construction, vehicles as powered armor (p73-80); gizmo building and explosives (p26-29); cover identities and spy background tables (p10-12, p56-59); the Discipline of Honor overlay (p17-20); insanity tables plus Chi effects (p22-25); Dim Mak's cure (p162). |
| **Experience** | **Differs:** the XP award table is **identical** to HU's (p21; HU 17), but there are five ladders keyed to O.C.C. families instead of Power Categories (p21-22). Espionage matches HU Experiment to level 2 and parts at 3. |
| **Alignment** | **Same as Heroes Unlimited** (HU 13): the seven, same behaviours (p17-20). Added: an optional Discipline of Honor sorting the seven into honorable, non-honorable and dishonorable (p17-18). Several forms, the negative Chi powers and Dim Mak restrict alignment. |
| **Conversion (p163-166)** | **Palladium Fantasy** (p163): N&S characters are too strong; a new Ancient Martial Artist O.C.C. takes one form from a short list, Ninjitsu barred. **Heroes Unlimited and TMNT** (p164-166): interchangeable without conversion; each HU Power Category gets a stated route to one form or to the AGENT styles at a stated skill price, HU bionics mix with N&S implants, and the HU Ancient Master becomes a Dedicated Martial Artist. **Rifts**: only the AGENT styles, Aikido, Jujutsu, Tai-Chi and Tae Kwon Do. Chi, magic and psionics never cross-save. |

**How much is shared with HU:** the attribute roll, H.P., coma, S.D.C. order,
the combat chassis, the W.P. rules (identical), the XP award table, alignment,
the skill base/per-level form and 56 of 57 shared skill percentages. What
differs is the class shape, the skill programs, the bonus chart, two saves,
S.D.C. recovery and the XP ladders. What is new is Chi, the forms, the powers,
the cybernetics account, the agency build and vehicle construction.

### What the creator needs to present this as its own system

- **A new `system` value: `ninjas-and-superspies`** (Q1).
- **Pickers that work unchanged:** the skill picker for every skill whose
  `systems` is NULL or admits `heroes-unlimited` (once it admits this system
  too); the gear and vehicle pickers; alignment; the W.P. rules and rows;
  attribute rolling; H.P.; per-class XP tables; no magic or psionic step
  (`psionics_allowed` false on every class).
- **Needs code, each a gap to file:**
  1. **The `system` CHECK** in `db/schema.sql` on ten tables — `campaigns`,
     `npc_library`, `cities`, `city_themes`, `gear`, `vehicles`,
     `skill_system_bases`, `psionic_system_costs`, `notable_npcs`, `creatures`
     — none admitting a fifth value; a migration per `schema-change`, which
     rebuilds each table because SQLite cannot widen a CHECK. This is the
     `BOOK-INGEST-AUDIT` F73 blocker for a fifth game (F73 was taken in
     PR #996 for the third). `skills.systems` carries the same four games.
  2. `GAME_SYSTEMS` in `apps/character-creator/js/class-keys.js:29`.
  3. `SYSTEM_LABEL` in `apps/character-creator/app.js:664` and the system
     picker buttons (around `app.js:1200-1210`).
  4. The campaign *Create* list in `apps/character-creator/js/campaign-list.js:56`.
  5. `currencyLabel()` in `apps/character-creator/js/rules.js:69`
     (dollars), and the Codex's own `SYSTEM_LABEL` and currency line in
     `apps/codex/codex.js:383`, `:405`.
  6. The `games` lists in `shared/js/namegen-themes.js`.
  7. **Per-system Hand to Hand tables** through
     `skill_system_bases.level_bonuses` (migration 075): N&S Basic (Agent)
     gives 2 attacks at level 1, against the generic RUE row's `attacks_base`
     4. The slot exists but its CHECK admits four systems.
  8. **Skill programs chosen inside the O.C.C.**: the `skills.mos` mechanism
     (`validateMos`, `characters.mos`) is the nearest; programs counted by
     kind, named skills across categories and best-bonus-wins are the HU
     survey's gaps G2-G4 again.
  9. **Chi as a pool and in combat**: a derived pool from adjusted P.E., form
     bonuses and one multiplier, with polarity.
  10. **Forms as a choice granting powers at levels**: a form is picked like a
      hand to hand skill but grants attribute, Chi and S.D.C. bonuses, power
      picks at level 1 and more at set levels, and ages the character.
      `BOOK-INGEST-AUDIT` F116's `at_levels` mechanism already lets a choice
      group pick at set levels.
  11. **The cybernetics budget account**: a second, cybernetics-only money
      pool per O.C.C. with a count and kind cap.
  12. **Agency point-build**: 14 features at 6 levels against a point budget;
      the Private Eye builds a 60-point agency, +10 at levels 3, 5, 7, 8, 9
      (p51).
  13. **Super vehicle construction**: frame + speed class + armor + weapons +
      options, priced.

## Catalog diff

Run against **production** (`--remote`) on 2026-12-20. Read-only.

| table | book holds | reuse | true gaps |
|---|---|---|---|
| `imported_classes` | 17 stat blocks (counted as 16 until 2026-12-26) | 0 | 17 |
| `skills` | 153 | 117 (82 exact, 35 hand-checked) | 36 |
| Hand to Hand forms (`skills`) | 41 | 4 AGENT names (tables differ) + 10 named forms held as Rifts rows | 27 named forms + 4 AGENT tables |
| Martial Art Powers | 49 | 17 found as Rifts Japan wordings inside class `special_abilities` | 32; and no table holds powers at all |
| skill programs | 38 | 0 (mechanism exists) | 38 |
| `gear` | 356 | 311 | 45 (36 once the cartridges are set aside; corrected 2026-12-24, see *gear* below) |
| `vehicles` | 20 conventional | 19 | 1 |
| cybernetics (`gear`, category `cybernetics`) | 86 | 5 (raw) | 81 (raw, pending hand-check) |

### imported_classes: 0 of 17

`imported_classes` (977 live: rifts 859, palladium-fantasy 69,
heroes-unlimited 30, nightbane 19) holds none of these. No near name is the
same class (*Classes* above).

### skills: 153 entries — reuse 117, missing 36

`node scripts/catalog-diff.mjs --remote --table skills --entries <parsed>.json --compare base,per_level`
returned matched 34, disagree 54, missing 65. After a hand-check: 82 exact +
35 hand-matched = **117 reuse, 36 true gaps**. 108 of the 153 printed bases
parse; the other 45 print none (W.P. and physical skills) or are compound.

**The 54 disagreements are not disagreements.** `skills.base` holds the Rifts
figure; 57 of the 86 comparable rows carry a `heroes-unlimited` override in
`skill_system_bases`, and 56 of those 57 equal this book exactly.

Of the matched rows, `systems` is NULL on 43, includes HU on 45, and
**excludes HU on 29** (Rifts Japan/China and Palladium Fantasy rows such as
Bonsai, Calligraphy, Go, Ikebana, Haiku, Spelunking, Begging, Fasting, Feng
Shui, SCUBA, Combat Driving, Safe-Cracking, Electronic Countermeasures,
Radar/Sonar Operations and six W.P.s). They need `systems` widened.

Fifteen matched rows differ from `skills.base` and have no HU override, so
they need a `skill_system_bases` row: Electronic Counter-Measures 45+5,
Radar/Sonar Operation 45+5, Bonsai 65+4, Gardening 50+3, Poetry (Haiku) 50+5,
Spelunking 55+5, Concealment 20+5, Imitate Voice 45+5, Offensive Driving 30+5,
Pilot Heavy Machinery 40+3, Submarines 50+4, Chemistry: Analytical 45+5,
Begging 30+2, Fasting 54+4, Philosophies 80+2 (book figures).

**The Prowl conflict, settled on renders 2026-12-22.** Neither reading was
wrong: the two books print different per-level figures. This book, printed
p.44 (cache p045, folio 44 on the render): Base Skill 46% + 4% per level.
Revised Heroes Unlimited, printed p.34 (cache p034, page_offset 0, folio 34
on the render): 46% + 8% per level, which is what production's HU override
holds, so no HU `fix-` script. `skills.base` says 25+5. This system's own row
takes 46/4 (`~705-ninjas-and-superspies-skill-bases.sql`).

**Differing figures the skill-bases batch found (2026-12-22, renders of
printed 37-41 and 44-46, which agree with the text layer):** against
production, 91 held names with a printed percentage: 14 equal `skills.base`
and 77 differ. Of the 77, 59 equal the skill's heroes-unlimited row (not the
56 counted above), Prowl (46/4 against HU 46/8) and Automobile (90/3 against
its HU row) differ from it, and 16 have no HU row: the fifteen above plus
**Safe-Cracking 50+2**, which this survey's parse missed. Three skills print
two percentages and the row carries the first, the second in its note:
Impersonation (40% general, 20% a specific individual, +4%), Medical Doctor
(70/60% +3%: diagnosis, then treatment) and Pilot Automobile (automatic 90%
+3%, standard 82% +4%).

**False gaps** (book name, catalog name, verdict):

| book | catalog | verdict |
|---|---|---|
| Electronic Counter-Measures | Electronic Countermeasures | same |
| Radar/Sonar Operation | Radar/Sonar Operations | same |
| Surveillance Systems | Surveillance | same |
| Detect Ambushes | Detect Ambush | same |
| Imitate Voice | Imitate Voices & Sounds | same |
| Tracking | Tracking (people) | same |
| Pilot Tank | Military: Tanks & APCs | same |
| Body Building | Body Building & Weight Lifting | same |
| Swimming: Advanced (S.C.U.B.A.) | SCUBA | same |
| Pilot Automobile | Automobile | same |
| Motorcycle | Motorcycles & Snowmobiles | same |
| Boats: Sail Type | Boat: Sail Type | same |
| Basic Helicopter | Helicopter | same |
| Combat Helicopter | Military: Combat Helicopter | same |
| Jet | Jet Aircraft | same |
| Fighter Jet | Military: Jet Fighters | same |
| Read Sensory Equipment | Sensory Equipment | same |
| Math: Basic / Advanced | Mathematics: Basic / Advanced | same |
| Language | Language: Other | same mechanism |
| Writing | Creative Writing | same |
| W.P. Crossbow | W.P. Cross Bow | same |
| W.P. Sub-Machinegun | W.P. Submachine-Gun | same |
| Criminal Sciences & Forensics | Forensics | probable; check scope |
| W.P. Flamethrower | W.P. Military Flamethrowers | probable |
| Archery | W.P. Archery | probable (filed under Physical here) |
| Offensive Driving | Combat Driving | probable; check |
| Pilot Heavy Machinery | Tracked & Construction Vehicles | probable |
| Boats: Motor Type | Boat: Motor, Race & Hydrofoil | probable |
| Submarines | Boat: Submersibles | probable |
| Geomancy | Lore: Feng Shui/Geomancy | probable; check base |
| W.P. Thrown Weapons | W.P. Small Thrown Weapons | probable |
| W.P. Pistol | W.P. Handguns | probable |
| W.P. Rifle/Shotgun | W.P. Rifles | probable |
| Philosophies | Philosophy | doubtful: temple philosophies vs Western philosophy |
| Jet Aircraft Mechanics | Aircraft Mechanics | **not** the same: gap |
| Armorer | Field Armorer & Munitions Expert | **not** the same (Rifts M.D.): gap |
| Commercial Vehicles, Freight Hauler | Truck | **not** the same: gaps |
| W.P. Large Sword, W.P. Short Sword | W.P. Sword | catalog has one: gaps (split) |
| W.P. Machinegun | W.P. Heavy Military Weapons | **not** the same: gap |
| W.P. Energy Weapons | W.P. Energy Pistol / Rifle | catalog splits: gap (lumped) |

**True gaps (36):** Microwave Communications; Telephone Networks; Computer
Networks; Supercomputers; Desert Survival; Mountaineering; Sports; Circuit
Board Micro-Electronics; Hojo-Jutsu; Marxism-Leninism-Maoism;
Microfilm/Microfiche/Microdot Technology; Helicopter Mechanics; Jet Aircraft
Mechanics; Plastic Surgery; Aircraft Armor & Weaponry; Armorer; Military
Intelligence; W.P. Artillery; W.P. Assault Rifle; W.P. Grenade; W.P. Infantry
Missiles; W.P. Mortar; W.P. Vehicle Mounted Weapons; Pilot Professional Race
Car; Commercial Vehicles; Freight Hauler; Air-to-Air Combat; Instrument
Rating; Aerial Navigation; Orbital and Interplanetary Navigation; RPG Design;
W.P. Large Sword; W.P. Short Sword; W.P. Black Powder; W.P. Machinegun; W.P.
Energy Weapons.

**Settled 2026-12-23 (`pal/data/ninjas-and-superspies-skills`): 33 written,
not 36.** Every figure was read off a render and agrees with the text layer.
Three of the 36 turned out to be held:

- **W.P. Large Sword and W.P. Short Sword** came in with Mystic China (`~706`,
  its p.13), with the level schedule this book prints on p.46.
- **Military Intelligence** (p.42) is the catalog's **Intelligence**: Heroes
  Unlimited p.31 prints the same description under that name. Its `systems` is
  NULL, so it already reaches this game. Its base does not: see *What remains*.

Of the 117 reused skills, 43 have `systems` NULL and need no tag, 13 were
tagged by Mystic China (`~707`), and the other 61 had an array that shut this
game out; `~772` appends the tag to those. Read as printed and noted on the
row: Helicopter Mechanics and Jet Aircraft Mechanics print two percentages
(diagnosis 30%, repair 20%, both +5%) and store the first; Commercial Vehicles
and Freight Hauler print a percentage and no description; Air-to-Air Combat's
10% +2% is a bonus to the Pilot skill in Aerial Combat Rolls, not a roll of its
own. Fencing and Archery are listed on p.36 and described nowhere; both are
held.

### Hand to Hand forms: 41 — 14 names held, 27 missing

The four AGENT names match `Hand to Hand: Basic`, `Expert`, `Assassin` and
`Martial Arts` (RUE p.316 and seed, `systems` NULL), but **the tables
differ**: the catalog's Basic gives `attacks_base` 4 at level 1, the book's
Basic (Agent) gives 2. No Hand to Hand row had a per-system table on the survey
date; the four have had one for this game since 2026-12-23 (`~795`).

Ten named forms already exist as Rifts-only rows (`systems` `["rifts"]`):
Aikido, Jujutsu (catalog `Jujitsu`), Ninjitsu, **Zanji Shinjinken-Ryu
(catalog spells it `-Ryo`, a false gap)** (Rifts Japan p.47-194); Tai-Chi
Ch'uan, Kuo-Ch'uan (Dog Boxing), Drunken Style, Chi Hsuan Men (Jade Fan),
Monkey Style, Shao-Lin (Rifts China 2 p.19-25). Their stats are the Rifts
books' reprints, not this book's (Q2).

Not N&S forms: the catalog's generic `Hand to Hand: Karate` (Japan) is none of
the four karate styles here, and `Kick Boxing` (RUE, a physical skill) is not
Thai Kick Boxing. China 2 classes carry six N&S form names as *Mystic Martial
Art Power* entries; those are powers, not Hand to Hand rows.

**True gaps (27):** Bok Pai; Ch'a Ch'uan; Ch'in-Na; Choy-Li-Fut; Fong Ngan;
Fu-Chiao Pai; Hwarang-Do; Isshin-Ryu Karate; Kyokushinkai Karate; Lee Kwan
Choo; Li-Chia; Mien-Ch'uan; Moo Gi Gong; Pao Pat Mei; Sankukai Karate; Snake
Style Kung Fu; Sumo; Tae Kwon Do Karate; Taido; T'ang-Su Karate; Te; Thai Kick
Boxing; Tien-Hsueh; Wui Wing Chun; Wu Shu T'sung; Xing Chiao; Yu-Sool.

### Martial Art Powers: 49 — 17 found inside Rifts classes, 32 missing

Powers are not a table. 17 of the 49 appear as Rifts Japan (M.D.) wordings
inside class `special_abilities` (mystic ninja, Bishamon and Sohei monks, and
others): Invisibility 7 of 7, Atemi 1 (Withering Flesh, filed there under
Zenjoriki), Body Hardening 6 of 7 (not Winter Training; Chi Gung as an M.D.
conversion), Zenjoriki 3 of 4 (not Mind Walk, whose China 2 namesake is
unverified). **None** of Chi Mastery, Techniques or Special Katas. None of the
17 is reusable as a standalone row.

### Skill programs: 38 — 0 held

The mechanism exists (`skills.mos`, `validateMos`, `characters.mos`, migration
031; HU's education levels are `hu-edu-*` class rows using it). No row carries
any N&S program. Closed 2026-12-25 by `~882`, as `named_skill_programs` rows.

### gear: 356 entries — reuse 311, missing 45

**Corrected 2026-12-24, when the gaps were extracted.** The hand-check below
counted 318 reuse and 38 gaps. Two things were wrong with it:

- The modern armor Vest (p156) is held: `armor-vest`, Revised Heroes Unlimited
  p.212, with the same A.R. 10, S.D.C. 50 and $800. It is not a gap.
- Eight items counted as reuse are held only under `rifts` (Rifts Japan),
  which this system's characters do not reach: Kusari-Fundo, Shinobi-Zue, Ninja
  Boots, Ninja Hang Glider, Reversible Clothing, Body Armor (concealed),
  Designer Pockets and Fake Wounding. Each has a row of its own now.

So the gaps are 35 gear rows (`~830`), one airplane (`~831`) and the 9
cartridges, which stay out. **The same check has not been made** for the reused
items on p143-144, 148-154 and 158-159: one held only under `rifts` or
`palladium-fantasy` there is out of this system's reach too.

What the hand-check of 2026-12-20 said:

`node scripts/catalog-diff.mjs --remote --table gear --entries <parsed>.json`
returned matched 250, missing 106; the 20 conventional vehicles were re-run
against `vehicles` (16 matched, 4 missing). After the hand-check: **318 reuse,
38 gaps.** Almost every reuse is a Revised Heroes Unlimited (p193-222) or
Nightbane (p204-231) row: both reprint this chapter nearly line for line. The
ninja kit and clothing gimmicks are also in Rifts Japan (p54-55), S.D.C. No
item exists only as a Rifts M.D. version.

The 38: 14 special spy weapons (p155: pocket pistols, derringers, five tube
guns, .44 Magnum Super IV, Back-Fire, Plastic and Throw-Away pistols, Vehicle
Stopper); 4 martial-art outfits (p147); 5 oriental weapons (Butterfly Knives,
Chinese Broadsword, Coins, Lion Head Sword, Steel Whip; p145-146); 4 clothing
gimmicks (p157); the modern armor Vest (p156); the large twin-engine airplane
(p160; HU has one twin); and **9 cartridges** (p148-149) the book prints as a
damage-rating table with no price, which are rules, not gear.

Book inconsistencies: 7.65mm Long printed twice among pistol cartridges; the
Pocket Night Viewer costs $800 in its entry and $1,500 in its table.

### cybernetics: 86 entries — raw diff only

`catalog-diff.mjs --table gear` against the 86 items: matched 5, missing 81.
**The diff is unfinished, pending a hand-check**: `gear` category
`cybernetics` holds 467 rows, mostly Rifts bionics, and its nearest matches
are mostly HU and Rifts bionics with different names. A few near-misses may
be the same item under another name and are the first to check:
Micro-Manipulator Hand, Nightsight, Razor Sharp Nails, Retractable Claws and
Mini-Laser. Do not count the 81 as gaps until that hand-check is done.

**Hand-checked 2026-12-24 for the attachments that start on p.65-67**: all 23
(6 eyes, 10 eye options, 7 hands) are gaps, and `~848` adds them. Three of the
near-misses above are among them and are other things: the held Mini-Laser is a
$300,000 hand tool, the held Night Sight (Passive) a sight, and the held hands
are Rifts bionics.

**Hand-checked 2026-12-25 for the attachments that start on p.68-69**: all 33
are gaps, and `~857` adds them. The held Heat Sensor and Radiation Detector are
hand-held gear with other prices and ranges, and the held finger, nail and claw
bionics are Rifts'.

**Hand-checked 2026-12-25 for p.70-73, which finishes the 86**: the last 32
numbered items (7 leg and foot options, 7 disguises, 18 implants) are gaps, and
`~866` adds them. It also adds nine the 86 leaves out: the five lettered
On-Body Computer options (p.72) and the four implant augmentation options
(p.73). Rifts holds a Clock Calendar, a Gyro-Compass, an Oxygen Storage Cell
and a Toxic Filter, each an implant; those are Rifts rows, and this system has
its own by ruling. In all the chapter is 97 rows: the 86, these nine and the
Base Hand's two optional digits.

## Extraction plan

**Proposed. Nothing ships until the system value exists (G1).** In order:

1. **G1, the system value**, its own `shared`/schema PR per `schema-change`.
2. **Skills**: 36 new rows; widen `systems` on the 29 matched rows that
   exclude HU; 15 `skill_system_bases` rows for this system where the book
   differs and HU has no override; resolve Prowl first.
3. **Hand to Hand**: per-system tables for the four AGENT styles (G2); 27 new
   form rows, and own rows for the ten Rifts-held forms (Q2). Each with its
   15-level table, bonuses, years and power categories.
4. **Martial Art Powers**: 49 rows, once G5 gives them a home.
5. **Skill programs**: done 2026-12-25, 38 rows (`~882`).
6. **Classes**: the 17 stat blocks, after 2-5, since each class names programs
   by kind and forms by list. 16 of 17 in, 2026-12-26 (`add-ns-*-class.sql`);
   the Veteran Grunt (p56) is owed.
7. **Gear**: done 2026-12-24, 35 rows (`~830`); still open, tag the 318 reused rows'
   systems if the picker filters by system.
8. **Cybernetics**: done 2026-12-25, 97 rows (`~848`, `~857`, `~866`).
9. **Vehicles**: the one missing airplane. Done 2026-12-24 (`~831`).

Deliberately left, with the reason:

- **The adventure (p167-171)** — play material; its 7 NPC stat blocks and 3
  villain organizations could come later as `notable_npcs` if Nate asks.
- **The spy agency builder (p60-65)** — a group or GM tool, not character
  data; it stays prose until G8 exists, and the Private Eye's 60-point agency
  is noted in the class.
- **Super vehicle construction (p73-80)** — a priced build system, not stock
  vehicles; it stays prose until G9 exists.
- **Cover identities and background tables (p10-13, p56-59), the Discipline
  of Honor (p17-20), insanity and Chi tables (p22-25)** — rolled in play or
  optional; no creator field reads them today.
- **The cartridge damage-rating table (p148-149)** and the **S.D.C. object
  table (p132)** — rules tables, not gear.
- **The conversion section (p163-166)** — guidance for other games' classes,
  not rows.

## Gaps to file

Numbered for this survey; none is filed in `BOOK-INGEST-AUDIT.md` by it.

1. **G1 — a `ninjas-and-superspies` system value.** The `system` CHECK on ten
   tables in `db/schema.sql` (lines 60, 361, 386, 408, 603, 711, 980, 1111,
   1273, 1339), `skills.systems`, `GAME_SYSTEMS` (`js/class-keys.js:29`),
   `SYSTEM_LABEL` and the picker (`app.js:664`, ~1200), `js/campaign-list.js:56`,
   `currencyLabel()` (`js/rules.js:69`), `apps/codex/codex.js:383`/`:405`,
   `shared/js/namegen-themes.js`. The F73 blocker, for a fifth game. Every row
   waits on it.
2. **G2 — per-system Hand to Hand tables.** Basic (Agent) gives 2 attacks at
   level 1 (p83) against the catalog row's 4; Expert, Assassin and Martial Arts
   (Agent) likewise (p83-84). `skill_system_bases.level_bonuses` is the slot;
   its CHECK admits four systems. Done 2026-12-23 (`~795`).
3. **G3 — skill programs inside the O.C.C.** Programs counted by kind (p47-55),
   named skills across categories with per-program bonuses, best bonus wins on
   duplicates (p26). `skills.mos` is the nearest mechanism; the HU survey's
   G2-G4 apply again. 38 programs. Closed 2026-12-25: the programs are in
   (`~882`), and a class counts them by kind in `skills.program_picks`.
4. **G4 — Chi.** A pool from adjusted P.E. + form bonus x at most one
   multiplier, sleep and meditation recovery, positive/negative polarity and
   Chi combat (p16, p118). No field holds it.
5. **G5 — forms as a choice granting powers at levels.** One or two forms per
   O.C.C. (p47-55), each granting attribute/Chi/S.D.C. bonuses, power picks
   from named categories at level 1 and more at set levels (p82-85), years
   that age the character (p10), and bonuses that never combine across forms
   (p81-83). F116's `at_levels` exists for the later picks; 49 powers have no
   table to live in.
6. **G6 — no automatic two attacks.** A form's attacks are the total
   (p164-165); a sheet that adds HU's two would be wrong for every N&S
   character.
7. **G7 — the cybernetics account.** A second money pool spendable only on
   cybernetics, not savable, with a count/kind cap per O.C.C. (p17, p49-55).
8. **G8 — agency point-build.** 14 features x 6 levels against five budgets
   (p60-65); the Private Eye's 60 points + 10 at levels 3, 5, 7, 8, 9 (p51).
9. **G9 — super vehicle construction.** 51 frames, 70 speed-class rows, about
   90 components (p73-80).
10. **G10 — the attribute bonus chart.** Starts at 16 and has different I.Q.,
    M.A., P.E. coma/death and P.B. ladders (p17). Its one M.E. column also
    stops at +7 rather than +8. Done 2026-12-21: `js/derive.js` holds it as
    this game's entry in `CHARTS`.
11. **G11 — saves and recovery text.** Pain 14 in, Magic 12 out (p132); S.D.C.
    at 5 per hour of rest (p15).
12. **G12 — skills.** Done 2026-12-23 except Intelligence's base (*What
    remains*). As surveyed: 36 missing; 29 matched rows exclude HU in `systems`;
    15 need a per-system base. Evidence: *Catalog diff*.
13. **G13 — Prowl.** Book 46+4, HU override 46/8, base row 25+5. Settled on
    renders 2026-12-22: this book prints 46% +4% (p.44) and Revised Heroes
    Unlimited prints 46% +8% (p.34), so both reads were right and the HU
    override stands; this system's row holds 46/4.
14. **G14 — gear.** 35 missing items (p145-157) and one airplane (p160).
    Closed 2026-12-24 by `~830` and `~831`.
15. **G15 — cybernetics diff.** Closed 2026-12-25: all 86 checked and 97 rows in
    (`~848`, `~857` and `~866`). As surveyed: 5 of 86 matched; 81 raw misses
    against a category of 467 mostly-Rifts rows, pending a hand-check before
    it means anything. Check the near-misses first (Micro-Manipulator Hand,
    Nightsight, Razor Sharp Nails, Retractable Claws, Mini-Laser).
16. **G16 — the Veteran Grunt.** Open, and owed. As surveyed: named on p47 and
    p54 with no stat block. Corrected 2026-12-26: the stat block is on p56
    (cache p057), and the class is the one of this book's 17 not yet in.

## Questions for Nate

1. **Should the system value be `ninjas-and-superspies`, with Mystic China
   under it?** Mystic China is registered beside this book and is its
   sourcebook. **Recommend yes**: one value for the game, the slug already
   names it, and its sourcebooks hang off it the way Nightbane's do. **Ruled 2026-12-20: as recommended, see *Rulings*.**
2. **For the ten forms Rifts China 2 and Japan already hold, widen those rows
   or give this system its own?** **Recommend own S.D.C. rows tagged
   `ninjas-and-superspies`**: the stats differ (attacks, tables, Rifts M.D.
   wordings), and widening would give one game the other's numbers. **Ruled 2026-12-20: as recommended, see *Rulings*.**
3. **Should Prowl's base be checked on a render before any skill row moves?**
   **Recommend yes**: this book and production's HU override disagree on the
   per-level figure, and the same render settles both. **Ruled 2026-12-20: as recommended, see *Rulings*.** Checked 2026-12-22: N&S p.44 renders 46% +4%, Revised HU p.34 renders 46% +8%; both readings stand.

## Rulings

Nate, 2026-12-20, each taken as this survey recommended:

- **System value `ninjas-and-superspies`, with Mystic China under it** (Q1). The import adds the value to `GAME_SYSTEMS` and the system CHECKs; Mystic China needs no value of its own.
- **Own martial-art rows tagged `ninjas-and-superspies`** (Q2). The Rifts China 2 and Japan rows are not widened; this system gets its own S.D.C. rows with its own stats.
- **Prowl's base is checked on a render before any skill row moves** (Q3). The same render settles this book's figure and production's HU override.

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-20 | `pal/docs/ninjas-and-superspies-survey` | cache built (184 pp, text layer); `ninjas-and-superspies` registered in `books.json`; survey written; offset +1 verified; nothing imported |
| 2026-12-22 | `pal/data/ninjas-and-superspies-prowl-skill-bases` | `~705-ninjas-and-superspies-skill-bases.sql`: 77 `skill_system_bases` rows (`ninjas-and-superspies`, p.37-46) for every held skill whose printed figures differ from `skills.base`, 59 of them equal to the HU row; Prowl 46/4 and the HU row's 46/8 both confirmed on renders, so no HU `fix-`; `skill_system_bases` 0 to 77 for this system; applied `--remote` before the merge |
| 2026-12-23 | `pal/data/ninjas-and-superspies-skills` | `~771`: the 33 new skills (p.38-46), tagged `["ninjas-and-superspies"]` alone, `skills` 576 to 609; `~772`: the tag appended to 61 held skills, no figure changed; both applied `--remote` before the merge |
| 2026-12-23 | `pal/data/ninjas-and-superspies-forms-agent-aikido` | `~795-ninjas-and-superspies-forms-agent-aikido.sql`: 4 `skill_system_bases` rows, this game's own 15-level tables for `Hand to Hand: Basic`, `Expert`, `Assassin` and `Martial Arts` (p.83-84), and 3 `martial_art_forms` rows, Aikido, Bok Pai and Ch'a Ch'uan (p.84-87); held Hand to Hand rows not touched; applied `--remote` before the merge |
| 2026-12-23 | `pal/data/ninjas-and-superspies-forms-chi-hsuan` | `~796-ninjas-and-superspies-forms-chi-hsuan.sql`: 7 `martial_art_forms` rows, Chi Hsuan Men, Ch'in-Na, Choy-Li-Fut, Drunken Style Kung Fu, Fong Ngan, Fu-Chiao Pai and Hwarang-Do (p.87-92), this book's forms 3 to 10; the Rifts Jade Fan and Drunken Style skills rows not touched; applied `--remote` before the merge |
| 2026-12-23 | `pal/data/ninjas-and-superspies-forms-isshin` | `~797-ninjas-and-superspies-forms-isshin.sql`: 7 `martial_art_forms` rows, Isshin-Ryu Karate, Jujutsu, Kuo-Ch'uan, Kyokushinkai Karate, Lee Kwan Choo, Li-Chia and Mien-Ch'uan (p.92-97), this book's forms 11 to 17; the Rifts Jujitsu and Dog Boxing skills rows not touched; applied `--remote` before the merge |
| 2026-12-23 | `pal/data/ninjas-and-superspies-forms-monkey` | `~798-ninjas-and-superspies-forms-monkey.sql`: 7 `martial_art_forms` rows, Monkey Style Kung Fu, Moo Gi Gong, Ninjitsu, Pao Pat Mei, Sankukai Karate, Shao-Lin Kung Fu and Snake Style Kung Fu (p.97-103), this book's forms 18 to 24; the Rifts Monkey Style, Ninjitsu and Shao-Lin skills rows not touched; applied `--remote` before the merge |
| 2026-12-23 | `pal/data/ninjas-and-superspies-forms-sumo-to-thai` | `~799-ninjas-and-superspies-forms-sumo.sql`: 7 `martial_art_forms` rows, Sumo, Tae Kwon Do Karate, Tai-Chi Ch'uan, Taido, T'ang-Su Karate, Te and Thai Kick Boxing (p.103-108), this book's forms 25 to 31; the Rifts Tai-Chi skills row and the skill Kick Boxing not touched; applied `--remote` before the merge |
| 2026-12-23 | `pal/data/ninjas-and-superspies-forms-tien` | `~801-ninjas-and-superspies-forms-tien.sql`: 6 `martial_art_forms` rows, Tien-Hsueh, Wui Wing Chun, Wu Shu T'sung, Xing Chiao, Yu-Sool and Zanji Shinjinken-Ryu (p.108-113), this book's forms 32 to 37, the last; the Rifts Zanji skills row not touched; applied `--remote` before the merge |
| 2026-12-24 | `pal/data/ninjas-and-superspies-powers-a` | `~813-ninjas-and-superspies-powers-a.sql`: 21 `martial_art_powers` rows, the seven Arts of Invisibility, seven Atemi Abilities and seven Body Hardening Exercises (p.114-117, 162), this book's powers 1 to 21 of 49 and the table's first rows; the Rifts Japan wordings in class `special_abilities` not touched; F210 to F212 filed; applied `--remote` before the merge |
| 2026-12-24 | `pal/data/ninjas-and-superspies-powers-b` | `~820-ninjas-and-superspies-powers-b.sql`: 28 `martial_art_powers` rows, Chi Mastery 12, Martial Art Techniques 6, Special Katas 6 and Zenjoriki 4 (p.114, 118-124), this book's powers 22 to 49, the last; F215 and F216 filed; applied `--remote` before the merge |
| 2026-12-24 | `pal/data/ninjas-and-superspies-gear` | `~830-ninjas-and-superspies-gear.sql`: 35 `gear` rows (p.145-147, 155-157), this book's first, eight of them names Rifts Japan also holds; `~831-ninjas-and-superspies-airplane.sql`: 1 `vehicles` row, Twin Engine (large) (p.160); no reused row touched; applied `--remote` before the merge |
| 2026-12-24 | `pal/data/ninjas-and-superspies-cyber-a` | `~848-ninjas-and-superspies-cyber-a.sql`: 23 `gear` rows, category `cybernetics` (p.65-68): 6 basic eye replacements, 10 eye augmentation options and 7 basic hand replacements, this book's first cybernetics, `gear` 35 to 58 for this book; no held bionic row touched; applied `--remote` before the merge |
| 2026-12-25 | `pal/data/ninjas-and-superspies-cyber-b` | `~857-ninjas-and-superspies-cyber-b.sql`: 33 `gear` rows, category `cybernetics` (p.68-69): basic hands 8 and 9 with the Base Hand's 2 optional digits, 17 hand augmentation options, 3 basic arms, 5 arm augmentation options and 4 basic feet and legs, `gear` 58 to 91 for this book; no held bionic row touched; F227 filed; applied `--remote` before the merge |
| 2026-12-25 | `pal/data/ninjas-and-superspies-cyber-c` | `~866-ninjas-and-superspies-cyber-c.sql`: 41 `gear` rows, category `cybernetics` (p.70-73): 7 leg and foot augmentation options, 7 disguises, 18 implants, 5 On-Body Computer options and 4 implant augmentation options, the last of the cybernetics, `gear` 91 to 132 for this book; no held bionic row touched; F227 widened; applied `--remote` before the merge |
| 2026-12-25 | `pal/data/ninjas-and-superspies-classes-a` | `~882-ninjas-and-superspies-skill-programs.sql`: 38 `named_skill_programs` rows (p.26-35), gizmoteer 10, medical 2, espionage 7, military 8, basic 11, with 7 new `skills` languages and 8 `skill_system_bases` rows for held ones (p.45); `add-ns-dedicated-martial-artist-class.sql`, `add-ns-worldly-martial-artist-class.sql` and `add-ns-cyber-agent-class.sql`: this book's first 3 classes (p.47-49), 0 to 3 of 16; F235 and F236 filed; applied `--remote` before the merge |
| 2026-12-25 | `pal/data/ninjas-and-superspies-classes-b` | `add-ns-wired-agent-class.sql`, `add-ns-gadgeteer-agent-class.sql` and `add-ns-operative-agent-class.sql`: the last three Espionage Agents (p.49-50), classes 3 to 6 of 16 for this book; no new app gap; applied `--remote` before the merge |
| 2026-12-25 | `pal/data/ninjas-and-superspies-classes-c` | `add-ns-private-eye-class.sql`, `add-ns-professional-free-agent-class.sql` and `add-ns-wandering-free-agent-class.sql`: the first three Free Agents (p.51-52), classes 6 to 9 of 16 for this book; F219 widened; applied `--remote` before the merge |
| 2026-12-26 | `pal/data/ninjas-and-superspies-classes-d` | `add-ns-thief-class.sql`, `add-ns-dreamer-gizmoteer-class.sql` and `add-ns-gizoid-gizmoteer-class.sql`: the last Free Agent and the first two Gizmoteers (p.52-53), classes 9 to 12 of 16 for this book; F219 widened; applied `--remote` before the merge |
| 2026-12-26 | `pal/data/ninjas-and-superspies-classes-e` | `add-ns-tinker-gizmoteer-class.sql`, `add-ns-academy-officer-class.sql`, `add-ns-commando-mercenary-class.sql` and `add-ns-cyborg-soldier-class.sql`: the last Gizmoteer and three of the four Mercenaries (p.54-56), classes 12 to 16 of 17 for this book, the Veteran Grunt (p.56) owed; F219 widened; applied `--remote` before the merge |

### What remains

**The Veteran Grunt (p.56, cache p057) is owed**, the last of the 17 classes.
It was left out because this survey said it had no stat block. Unlike the other
Mercenaries it gains a new W.P. at levels 3, 8 and 12 beside its new Secondary
Skills, and its W.P. from Basic Military is at +1 to strike.

**Where the four classes of `pal/data/ninjas-and-superspies-classes-e`
disagree with the book or stay unclear**, stored as printed unless a line says
otherwise, for a later ruling:

- The three Mercenaries choose from "General Skill Programs" (p.54-55) and the
  book has no such kind. They are read as the Basic Skill Programs of p.35.
- The Tinker's +6 is on the five gizmoteer programs only; the sixth program
  carries none (p.54). The Tinker's base S.D.C. is 15.
- The Academy Officer's +10% is on military skills (p.54). It is stored on Basic
  Military and the four Military programs, and the two Basic ones carry none.
- The Academy Officer's starting age is 18, beside at least 10 years of service
  (p.54).
- The Commando's list of forms holds three exclusive ones, Tien-Hsueh, Wui Wing
  Chun and Wu Shu T'sung (p.54). The class allows them.
- The Commando may fight in the Assassin (AGENT) style in place of a form (p.54),
  and the Cyborg Soldier may give two Secondary Skills for one of four forms
  (p.55). Both swaps are text: `BOOK-INGEST-AUDIT.md` `F219`.
- The Cyborg Soldier's page prints Kypkushinkai Karate (p.55). It is read as
  Kyokushinkai Karate.
- The Man-Machine Option replaces the Cyborg Soldier's expense account by a
  percentile roll (p.55-56). It is text, because a variant cannot carry
  `cybernetics`. The account held is the standard $450,000.
- The two native-language skills hold 98%, as in the twelve classes before them.

**Where the three classes of `pal/data/ninjas-and-superspies-classes-d`
disagree with the book or stay unclear**, stored as printed unless a line says
otherwise, for a later ruling:

- The Gizmoteer experience table's level 7 band is 3,000 points wide, 33,601 to
  36,600 (p.21), against 10,000 for the level before it. It looks misprinted.
- The Thief may give four Secondary Skills for Jujutsu, Aikido, Tae Kwon Do
  Karate or Moo Gi Gong in place of an Agent style (p.52). The swap is text:
  `BOOK-INGEST-AUDIT.md` `F219`.
- The Thief and the Gizoid pay for an AGENT style in Secondary Skills. Each
  style is a variant with that many fewer: `F219`.
- The Thief's page names Electronic Communications, Locksmith & Security and
  Helicopter: Aviation (p.52). They are read as the programs Electronic
  Communication, Locksmith & Security Systems and Helicopter Aviation.
- The Thief prints General and Special Training and no bonus, so only the Thief
  program's +12% is stored (p.52).
- The Gizoid's later cybernetics, one more at levels 3, 6 and 10 and a swap at
  levels 4, 8 and 12 (p.53), are text: the cybernetics block covers creation.
- The Gizoid's base S.D.C. is 10 (p.53), where the *Classes* table above has a
  dash. No new Secondary Skills by level are printed for the class.
- The two native-language skills hold 98%, as in the nine classes before them.

**Where the three classes of `pal/data/ninjas-and-superspies-classes-c`
disagree with the book or stay unclear**, stored as printed unless a line says
otherwise, for a later ruling:

- The Private Eye chooses two "General Skill Programs" (p.51) and the book has
  no such kind. They are read as the Basic Skill Programs of p.35.
- The Private Eye's +15% is on the skills of all six programs. The page does
  not say whether it reaches the three basic minimum skills, and they carry none.
- The Private Eye and the Professional Free Agent pay for an AGENT style in
  Secondary Skills. Each style is a variant with that many fewer:
  `BOOK-INGEST-AUDIT.md` `F219`.
- The Private Eye's pick at levels 2, 4, 6, 9 and 13 is a language or a secondary
  skill (p.52). It is stored as one secondary pick, whose list holds
  `Language: Other`. No figure is printed for the scholastic language.
- The Professional Free Agent may have any two disguises on $50,000 (p.52). The
  cheapest costs $45,000 and the next $60,000, so the account pays for one.
- The Professional and Wandering Free Agents print Special Training and no bonus
  (p.52). Their programs carry none.
- The Wandering Free Agent takes the "Oriental Culture Program or another
  Language Program" (p.52). No program has the first name; it is read as Oriental
  Studies (p.35), and the language programs as Language and Romance Languages.
- The Private Eye's agency is text, because its point-buy rules are not in (G8).
- The two native-language skills hold 98%, as in the six classes before them.

**Where the three classes of `pal/data/ninjas-and-superspies-classes-b`
disagree with the book or stay unclear**, stored as printed unless a line says
otherwise, for a later ruling:

- The Gadgeteer Agent's starting money is $250,000 (p.50), where the other
  Espionage Agents get $8,500 to $25,000. It is stored as printed.
- All three print Special Training as the educational level and no bonus
  (p.49-50), where the Cyber Agent prints +10%. Their programs carry none.
- The Wired Agent's fourth program is from any category; the page then names
  only gizmoteer, military and espionage as examples (p.49). It is stored as
  any, so medical and basic are open too.
- The three pages offer any of "the 41 martial arts" but the exclusive ones.
  41 counts the four AGENT styles with the 37 named forms.
- The list on p.47 says Operator Agent and the stat block Operative (p.50). The
  stat block's name is used.
- The two native-language skills hold 98%, as in the three classes before them.

**Where the skill programs of `~882` and the three classes of
`pal/data/ninjas-and-superspies-classes-a` disagree with the book or stay
unclear**, stored as printed unless a line says otherwise, for a later ruling:

- The Language program gives five languages (p.35); the skill's own entry says
  three to a program (p.45). The row holds five.
- The program list on p.26 leaves out the medical Cybernetic program that p.32
  describes. It is in, so there are 38 programs and not 37.
- Oriental Studies gives three "Oriental cultural skills" (p.35) and the book
  lists none as such. The six offered were chosen from the descriptions on
  p.38-39.
- The Dedicated Martial Artist's experience table ends level 4 at 16,800 and
  starts level 5 at 16,001 (p.21-22). The class starts level 5 at 16,001.
- The Cyber Agent's starting age is 20+2D4 with a printed range of 22 to 28
  (p.49); the text keeps the dice.
- No percentage is printed for speaking or reading the native language. The
  three classes hold 98%, as the Beyond the Supernatural educations do.
- What a program gives besides skills is in its row's note:
  `BOOK-INGEST-AUDIT.md` `F235` and `F236`.

**Where the 41 cybernetics of `~866` disagree with the book or stay
unclear**, stored as printed unless a line says otherwise, for a later ruling:

- The On-Body Computer's price is printed "$80.000" (p.72). The row holds
  80,000 dollars.
- Extra Strength, Extra Speed, Extra Armor and Extra S.D.C., for legs and feet,
  are priced by the point. Each row holds the price of one point.
- The implant options say each implant is paid for separately; Electronic
  Shielding, one of them, says its price covers every implant in the body
  (p.73). The row follows the entry.
- The implant options are for any implant, "including" jawbone, body and
  extremity (p.73). Lung implants are not named, and the rows do not bar them.
- The On-Body Computer options and the implant options are named `(Implant)`,
  so each counts as one against a class's implant cap. The book does not say how
  they count: `BOOK-INGEST-AUDIT.md` `F227`.
- Names the book prints under more than one heading carry Leg or Foot, or
  Implant, in front (Extra Strength, Extra Armor, Extra S.D.C., Plastic
  Replacement Parts).

**Where the 33 attachments of `~857` disagree with the book or stay
unclear**, stored as printed, for a later ruling:

- Extra Strength, Extra Armor and Extra S.D.C., for hands and for arms, are
  priced by the point. Each row holds the price of one point, so the quantity
  is the number of points. What that does to a capped class is
  `BOOK-INGEST-AUDIT.md` `F227`.
- The hand's Extra Strength names a "Neutral Interface Hand" (p.68). The row
  reads it as the Neural Interface Hand of p.67.
- The Container Hand, the Base Hand, the Realistic and Extension Arms and the
  Realistic Foot and Leg print no A.R. Their rows hold 4, the base the book
  gives artificial hands (p.68), arms (p.69) and legs and feet (p.70).
- Names the book prints under more than one heading carry Hand or Arm in
  front (Extra Strength, Extra Armor, Extra S.D.C., Plastic Replacement Parts,
  Needle Projector, Mini-Laser).
- The Base Hand's two optional digits are not numbered in the book, so the 33
  rows are 31 of its numbered items.

**Where the 23 attachments of `~848` disagree with the book or stay
unclear**, stored as printed, for a later ruling:

- The Spike Thrower's damage is printed "1D8" with a damaged glyph after it, a
  1 struck over an a (p.66, read again on a 400 dpi render). The row holds 1D8.
- Nightsight's range is printed 600 ft and 189 m (p.66). 600 ft is 183 m, so
  the row keeps the feet alone.
- The p.66 cost example prices a Video-Nerve, a Camera and three Glass Eyes at
  $32,500; their own entries add up to $40,900. The rows follow the entries.
- Four hands print no A.R. (Realistic, Micro-Manipulator, Neural Interface and
  External Attachment). Their rows hold 4, the base p.68 gives such hands. The
  External Attachment Hand prints no S.D.C. either, and its row has none.
- Each eye augmentation option is named `(Attachment)`, so it counts as one
  against a class's attachment cap. The book prints the options under
  Cyber-Attachments and does not say how they count.

**Where the gear of `~830` and `~831` stays unclear**, stored as printed, for
a later ruling:

- The large twin-engine airplane's range is printed "1500 (2413km)" with no
  unit on the first figure (p.160). 2413 km is 1500 miles, and the row says so.
- The cotton karate outfit is called "Guras" (p.147). The row keeps the word.
- Three weights are floors, "just over" 1 lb for the .22 Advantage and the .357
  derringer and "over" 4 lb for the .44 Super IV (p.155). `weight_lbs` holds the
  floor and the description says which.
- The Plastic Automatic Pistol has no damage of its own (p.155); the row's
  `damage` is empty.
- Extra S.D.C. is sold per 5 points up to 100 (p.157), so its row has no `sdc`
  figure and the price is per 5 points.

**Where the 28 powers of `~820` disagree with themselves or stay unclear**,
stored as printed, for a later ruling:

- Negative Chi skills are for evil alignments only in the p.114 list. Page 120
  does not repeat it, and p.118 says negative Chi is not necessarily evil. The
  rows follow the list.
- Falling (p.121) states no damage for 50-60 ft, 360-400 ft or over 1,200 ft.
- Dragon Chi's natural places add "3 or 6" points (p.119), and the example calls
  one a six Chi place, so 3 there may be a total or an addition.
- One Mind must be the first and only attack of the melee, and the next
  paragraph lets the remaining attacks go on without bonuses (p.123). The row
  takes the second.
- Kaijutsu's range is 40 ft for every yell, and the Death Yell needs a victim
  under 20 ft away (p.121-122). The row gives both.
- Awareness (+6 initiative, +2 parry, +4 dodge) and Sword Drawing (+1 initiative
  at levels 1, 3, 6, 9, 12 and 15) print permanent bonuses (p.122), so
  `BOOK-INGEST-AUDIT.md` F212 reaches them as well as Body Hardening.

**Where the 21 powers of `~813` disagree with themselves or stay unclear**,
stored as printed, for a later ruling:

- The p.114 list has Neutral Atemi and the p.116 heading Neural Atemi. The row
  takes the heading, and its note says so.
- Dim Mak is barred to good alignments and nothing is said of the selfish ones
  (p.117). The app refuses those too (`BOOK-INGEST-AUDIT.md` F211). This
  survey called it evil-only until 2026-12-24.
- Dim Mak comes with Tien-Hsueh automatically (p.116), and that form's own table
  gives it at level 2 (p.108). The power row names no level for Tien-Hsueh; the
  form row does.
- Grasping Hand's +1 to damage at seven levels (p.116) does not say whether it
  is added per melee round. It is stored in the words of the page.
- Vanishing's example gives a first level character 20% with both penalties
  (p.115), so its +1% per level is read as starting at level 2.

**Where the six forms of `~801` disagree with themselves or stay unclear**,
stored as printed, for a later ruling:

- Tien-Hsueh, Wui Wing Chun and Wu Shu T'sung are exclusive, yet each prints
  the forms whose study it shortens (p.109-111), as Ninjitsu does. The lists
  are in the descriptions.
- Wui Wing Chun's level 4 adds four levels to W.P. Naginata (p.110), which is
  not one of the two weapon katas the form teaches.
- Yu-Sool is limited to "Service" types and the entry does not say what those
  are (p.112). The words are stored as a requirement that nothing judges.
- Zanji marks a combination grab/slash as special to the form and prints no
  rules for it (p.113).
- Wu Shu T'sung calls Pao Pat Mei Pao Kung Fu (p.111), as Shao-Lin, Snake Style
  and Fu-Chiao Pai do.

This survey credited Zanji with two special katas of its own until 2026-12-23.
p.113 prints none.

**Where the seven forms of `~799` disagree with themselves or stay
unclear**, stored as printed, for a later ruling:

- Thai Kick Boxing is exclusive and fills both form slots (p.107), yet it
  prints the forms whose study it shortens (p.108), as Ninjitsu does. The list
  is in the description.
- Thai Kick Boxing's weight example does not follow its own rule (p.108): a roll
  of 10, times ten, plus 80 pounds is 180, and the example says 90. The rule is
  stored and the example is in the row's note.
- Tai-Chi Ch'uan's level 12 prints a bonus to "parry or Dodge" where every other
  line has Parry/Dodge (p.105). It is stored as both.
- Taido asks for an Honorable alignment (p.105). It is read by p.18's own group:
  Principled, Unprincipled or Aberrant.

This survey's form table gave Taido 5 years as a Secondary form until
2026-12-23. The text layer prints the digit as S; a 300 dpi render of p.105
shows 8, which the row holds.

**Where the seven forms of `~798` disagree with themselves or stay
unclear**, stored as printed, for a later ruling:

- Ninjitsu is exclusive and fills both form slots (p.9, 99), yet it prints the
  forms whose study it shortens (p.100), as Chi Hsuan Men and Hwarang-Do do.
  The list is in the description.
- Ninjitsu's level 5 grants a "Martial Art Skill" and names no category
  (p.100). It is counted as a power pick.
- Moo Gi Gong's level 5 prints one "with any object" after a parry bonus and an
  entangle bonus (p.99). It is read as belonging to the entangle alone, so the
  parry bonus is stored as unconditional.
- Snake Style admits dishonorable and evil alignments (p.102), and p.18 calls
  Aberrant, an evil alignment, honorable. Aberrant is read as shut out.
- Shao-Lin and Snake Style call Pao Pat Mei Pao Kung Fu (p.102-103), as
  Fu-Chiao Pai does.

**Where the seven forms of `~797` disagree with themselves or stay
unclear**, stored as printed, for a later ruling:

- Kyokushinkai's level 11 critical strike on a natural 18, 19 or 20 repeats
  what level 6 already gave (p.95).
- Kuo-Ch'uan's level 13 grants a "Martial Art Skill" and names no category
  (p.94), as Ch'in-Na's level 8 does. It is counted as a power pick.

**Where the seven forms of `~796` disagree with themselves**, stored as
printed, for a later ruling:

- Fu-Chiao Pai says it has no attribute restrictions, and the next sentence
  prints minimums of M.A. 8, P.S. 10 and P.E. 8 (p.90-91). The minimums are
  stored.
- Chi Hsuan Men and Hwarang-Do are exclusive, yet each prints the forms whose
  study it shortens (p.87, 91-92). The list is in the description.
- Ch'in-Na's level 8 grants a "Martial Art Skill" and names no category
  (p.88). It is counted as a power pick.
- p.81 lists Drunk Style where the entry is headed Drunken Style of Kung Fu
  (p.89), and Fu-Chiao Pai calls Pao Pat Mei Pao Kung Fu (p.91). The rows take
  the entry's heading and the p.81 name.

**The AGENT style prices disagree, and nothing prices them yet.** Stored as
printed, in each `~795` row's note, for a later ruling:

| style | p.9, in skills | class pages (p.49-55), in secondary skills |
|---|---|---|
| Basic | 1 | free where offered |
| Expert | 2 | 1 (p.49-54), or free (p.52, 55) |
| Assassin | 3 | free where offered (p.54-55) |
| Martial Arts | 3 | 1 (Professional Free Agent, p.52) or 2 (p.49-54), or free (p.54-55) |

Assassin's level 9 kick damage is printed as 1D6, what the style already does
at level 1; stored as printed.

**Intelligence has no `ninjas-and-superspies` row in `skill_system_bases`.**
This book prints it as Military Intelligence at 42% +4% (p.42); `skills.base`
is 32 +4 and the heroes-unlimited row is 42 +4, so a character of this game is
offered 32%. The skills batch wrote no bases, so the row is still to be added.

`WORKSHOP_OCR_CACHE=C:/Users/natha/Projects/nates-apps/.cache/books node scripts/source-coverage.mjs --remote`,
run 2026-12-20, before anything was imported. **This book had no line under
`BY BOOK`**: no production row cited it, so there was nothing to trace. The caches line lists it as present:

```
caches:       84 of 86 registered books present; ... ninjas-and-superspies (184) ...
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

None of these was this book's: nothing had been imported from it on that date.
