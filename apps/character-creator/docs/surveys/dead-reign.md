# Dead Reign — survey

**Status:** `surveyed` — whole book inventoried and diffed against production; nothing imported. A core rulebook of its own game, proposed as a fifth `system`. (2026-12-20)

**Rows citing this book:** none

Slug `dead-reign`. Cached 2026-12-20 from `Dead Reign - Core.pdf`, 226 PDF pages,
**text layer**. Copyright 2008; the copyright page prints PDF Edition - September
2015.

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

Printed 1 calls it a complete role-playing game. It is not a sourcebook for
Rifts, Nightbane or Heroes Unlimited: it is a modern-day zombie apocalypse on the
Palladium engine, and the character creator would present it as its own game
beside the four in `GAME_SYSTEMS` (`apps/character-creator/js/class-keys.js`).
Its sourcebooks are surveyed beside it: `dead-reign-dark-places.md`,
`dead-reign-endless-dead.md`, `dead-reign-fear-the-reaper.md` (Sourcebooks 2-4)
and, in a sibling session, Sourcebooks 5-7.

## Page offset

From `scripts/books.json`:

`page_offset: 1` — cache file page = printed folio + 1, so printed folio F is
`p<F+1>.txt` and `read-columns.py <F+1>`.

Verified off the cache text at printed 1, 2, 3, 49, 119, 199, 222 and 223: one
region, no exceptions. `printed_pages` is 223, the last folio (cache p224).
Cache p001 is the cover; p225-p226 are unnumbered back matter.

Text layer quality: `welded_pages` 1 (p226, back matter), `corrupt_pages` 0,
`substituted_digits` 1 page (p038, the zombie attributes section). The layer
splits words across lines with a kept hyphen, and a few narrow columns arrive
one word per line (printed 147 and 188); read those off a render if a value is
needed from them. Curly quotes and en-dashes throughout: strip before SQL.

## Game system

How Dead Reign differs from the engine the creator already models. The nearest
existing system is **Heroes Unlimited / Nightbane** (a modern Earth, S.D.C.
only, dollars-era gear), with **Rifts Ultimate Edition's** Hand to Hand tables
(four attacks at level one). Page numbers are printed folios.

| subject | verdict |
|---|---|
| **Attributes** | **Same as every system here.** Eight attributes, 3D6 each, a 16-18 rolls a bonus 1D6 and a second 6 one more 1D6, at creation only (p.146). I.Q. 16+ gives a one-time bonus to every skill percentage (p.146-147). P.S. past 30 continues the damage table +1 per point (p.147). **Differs:** p.147 says Augmented, Robotic and Supernatural P.S. do not apply to this game — there is only one strength category. |
| **Attribute bonus chart** | Same as the Palladium standard (p.147; the chart is listed in the Contents but sits in the art, read it off a render if a value is needed). |
| **S.D.C.** | **Differs:** every O.C.C. starts with **1D10+12** Physical S.D.C., plus O.C.C./occupation and Physical-skill bonuses (p.149). Neither the 3D6/1D6 `men_of_arms` split that `compose.js` rolls for a class with no formula nor a per-class formula: one flat base for every class. Expressible today as each class's `sdc_base`. |
| **Hit Points** | **Same:** P.E. + 1D6 at level one, +1D6 per level from level 2 (p.149, 157). Coma and death below zero to −P.E., two-of-three recovery rolls on a treatment ladder (p.150) — the standard rule. Blood Loss is an optional rule (p.150). |
| **M.D.C.** | **Absent.** No Mega-Damage in the player rules; the term appears only in the trademark list and in *Using these Zombies in Other Game Settings* (p.55), which converts zombies for M.D.C. settings. `mdc_base` stays NULL for every class. |
| **Armor Rating** | Same rule as HU/Nightbane: a strike at or under A.R. hits the armor's S.D.C., above it the body (p.148). **New subsystem: zombie Natural A.R. 14** — a strike of 14 or less does no damage at all; 15+ does full damage (p.148, 181). That is a creature rule, not a character rule. |
| **Skill system** | **Differs in naming, same in shape.** Each O.C.C. has **O.C.C. Skills**, **Elective Skills** (the book's word for O.C.C. Related Skills) and **Secondary Skills** (p.151). Percent-based with per-level increases. The skill list, categories and percentages are in *Skill Rules* and *Skill Descriptions* (p.189-218); see *Skills* below for what is new and what matches the catalog. |
| **O.C.C.s** | **Differs: two O.C.C. shapes beside the ordinary one.** Six adventurer O.C.C.s (Half-Living, Hound Master, Reaper, Scrounger, Shepherd of the Damned, Soldier) and one catch-all, the **Survivor O.C.C./Ordinary People** (p.85-96), whose character picks a pre-apocalypse **occupation** that supplies the skill package — the same shape as a Heroes Unlimited education or the Nightbane occupations. The **Soldier** picks **M.O.S.** options (p.83) — skill packages by military specialty. Dual O.C.C.s are not allowed (p.151). See *Classes* below. |
| **Hand to Hand** | **Same as Rifts Ultimate Edition**, not as HU/Nightbane: each style states its starting attacks, typically **four** (p.175). Styles: Basic, Expert, Martial Arts, Assassin, Commando (p.176-177). **Differs:** a character with **no** Hand to Hand skill gets one attack and two *non-combat melee actions* at level one, growing to three attacks and six actions at level 9 (p.176) — no existing system models non-combat actions. |
| **Modern W.P.s** | **Same shape as Rifts/HU:** Handguns, Rifles, Shotgun, Submachine-Gun, Heavy Military Weapons, Military Flamethrowers, each +1 to strike at listed levels (p.179). P.P. and Hand to Hand bonuses do not apply to guns (p.179). Without a W.P.: no bonuses, no aimed or called shots, −3 burst, −5 heavy weapon, −6 shooting wild (p.179). |
| **Zombie combat** | **New subsystem:** Called Shots by body location with per-location S.D.C., the head/neck rule (only destroying the brain or head ends a zombie; depleting H.P. drops it for an hour) (p.36-38, 181-182), and the **Point-Blank / Close-Range firearm rules** (p.182-183). GM-side and creature-side; nothing on the character sheet changes. |
| **Saving throws** | **Same table as HU/Nightbane** (p.188): curses 15, disease 14, lethal poison 14, non-lethal poison 16, harmful drugs 15, insanity 12, magic 12-16 (ritual 16), psionics 15 for ordinary people. **Horror Factor** saves exist (p.177) and **disease** saves carry weight because of zombie bites (p.30-32). |
| **P.P.E.** | **Differs: present but inert for the player.** Every living being has P.P.E. and doubles it at death (p.188); it is what zombies eat and see (p.23-25), and cults sacrifice for it. Each O.C.C. states a P.P.E. figure (p.151), but nothing a character does spends it. `ppe_base` can carry it as a number with no spell picker. |
| **Magic** | **Absent:** p.187 says magic is not part of the game. No spells. |
| **Psionics / I.S.P.** | **Absent:** p.188 says psionics is not part of the game; class entries print I.S.P. as not applicable. `psionics_allowed` false for every class — the Random Psionics Table must not be offered. |
| **Insanity** | **Same mechanism, own tables:** trauma triggers and Random Insanity, Affective Disorder, Neurosis, Phobia, Obsession and Psychosis tables (p.163-171), with a zombie-apocalypse phobia list; addiction rules (p.171-172). Rolled during play, not at creation. |
| **Money** | **Differs: there is none.** Every O.C.C. prints its pay as barter and trade (p.72-96); occupations print an old-world and a new-world pay line. `starting_money` stays empty; `currencyLabel()` in `js/rules.js` would need a value for the new system (Barter, or none). |
| **Background tables** | **New, optional:** *Quick Character Creation* — eight archetypes with fixed attribute dice and a suggested O.C.C. (p.159-161) — and *Ways to Round Out Your Character* (p.161-163): alignment (good and selfish only), sex, age, build, height, birth order, upbringing, family loss, relationship to teammates, **Special Aptitude Bonuses** (ten real bonuses: +2 strike with projectiles, +1 attack and +1 dodge, +1D6+3 P.S., +1D4+2 M.A., extra M.O.S. or 1D4+2 Elective skills, and so on), outlook and disposition. `js/rules.js` has a background-table mechanism already (the Palladium Fantasy tables) that this could reuse. |
| **Experience** | **Differs: seven tables of its own** (p.158-159) for Survivor/Ordinary People, Scrounger & Retro-Savage, Hound Master, Reaper & Death Priest, Soldier, Shepherd of the Damned and Half-Living, levels 1-15, max level 15. `level_progression` (or `xp_table`) per class can carry them. XP award guide p.157-158 is the standard one. |
| **Alignment** | **Same seven:** Principled, Scrupulous, Unprincipled, Anarchist, Miscreant, Aberrant, Diabolic (p.152-155). |

### What the creator would need to present Dead Reign as its own game

- **A new `system` value, `dead-reign`.** It is a CHECK-constrained column, so a
  migration rewrites the constraint on every table that carries one — today
  `classes`, `campaigns`, `gear`, `vehicles`, `skill_system_bases` and at least
  two more in `db/schema.sql` (the `schema-change` skill lists them) — plus
  `GAME_SYSTEMS`, the campaign *Create* list in `js/campaign-list.js`,
  `currencyLabel()` in `js/rules.js`, and the smoke pin on four games. **Gap to
  file** (schema + code).
- **Works unchanged:** attribute rolling, the attribute bonus chart, H.P.,
  saving throws, alignment, the skill picker (O.C.C./Elective/Secondary map to
  occ/related/secondary), the Hand to Hand styles if their tables are carried
  as Dead Reign rows of `skill_system_bases` (`level_bonuses`), modern W.P.s,
  gear and vehicle pickers, per-class XP tables, `psionics_allowed` false, no
  magic or psionic step.
- **Needs code — gaps to file:**
  1. The **Survivor O.C.C.'s occupation pick** and the **Soldier's M.O.S.
     pick**: a class whose skill package comes from a second choice. Check first
     whether the Heroes Unlimited education/skill-program mechanism (`program`
     skill rows, `pending_skill_picks`) already expresses it — it may be data
     only.
  2. **Non-combat melee actions** for a character with no Hand to Hand skill
     (p.176): no field and no sheet line exists for them.
  3. **Barter instead of money**: a currency label, and a sheet that says so
     rather than printing $0.
  4. The **flat 1D10+12 S.D.C.** is data (`sdc_base`), but the `men_of_arms`
     fallback must never be used for this system — a class missing the field
     would roll 3D6/1D6 silently.
  5. **Special Aptitude Bonuses** and the Quick Creation archetypes (p.159-163)
     are optional tables with real bonuses; offering them is new code beside the
     Palladium Fantasy background tables.
  6. **The no-psionics rule is system-wide**, not per class: today it is per
     class (`psionics_allowed`). A system-level switch would stop a future
     Dead Reign class from offering the Random Psionics Table by omission.
- **Creatures:** zombies need per-location S.D.C. (hands, arms, legs, neck,
  head, main body) and a Natural A.R. The `creatures` table's fit is the diff's
  question; see *Catalog diff*.
