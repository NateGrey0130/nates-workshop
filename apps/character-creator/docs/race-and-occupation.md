# Race and occupation

The R.C.C.-first wizard, how a race and an occupation compose, and the MOS packages
that sit on top of an O.C.C.

Part of the [character creator](../README.md) documentation.

---

## The race is chosen first

The wizard's order follows how a character is actually made: you are a dragon,
you roll to find out what kind of dragon, and then you decide what the dragon
studied.

```
System → Race → Attributes → Occupation → (Morphus) → Skills → (Martial Arts) → (Bio-E) → Equipment → Powers → (Advancement) → (Purchases) → Details → Review
```

Advancement appears only when the starting level is above 1 — see
[Starting above level 1](starting-above-level-1.md#starting-above-level-1); at level 1 the stepper
walks past it. Purchases appears only for a class that sells for P.P.E.
(`ppe_purchases`): what is bought is sent as names and counts, and what is not spent stays
in the permanent base. Morphus appears only for a class whose `second_form` draws its
traits from the Morphus tables — see [A second body](#a-second-body).

The **Race** step is a briefing rather than a row in a list. Before committing,
the player reads what the R.C.C. grants: the attribute dice it will roll per
attribute, the pool formulas as formulas, the bonuses, the psionic tier (or
`psionics_allowed: false`, which is a statement and looks like an absence), the
skills it already knows, and whether an occupation is normally taken alongside
it. All of that used to be first visible a step later, after the choice had been
made and the dice were already rolling.

**The bonuses line names all four groups**, `pools` included. It listed
attributes, combat and saves only, and a **pool bonus does not appear in the
`Pools` line either** — that line prints the pool's own FORMULA, and a class
that adds to another's roll rather than replacing it states no formula at all.
So the Troll's +40 S.D.C., the single most distinctive number on its page, was
shown nowhere on the step that exists to show it. Fifteen of the sixty-one
classes published before the races grant a pool bonus, so this was never only a
race problem. A smoke check now fails if the briefing stops reading one of the
four groups.

**The list still holds every class for the system.** An O.C.C. taken as the
primary class is a human character and always was. When that happens the
Occupation step does not apply and is greyed in the stepper rather than removed,
so the numbering stays the same between two characters side by side.

`stepApplies(i)` decides, and `seekStep` walks past a step that does not apply
from either direction. A predicate rather than a hard-coded skip, because
`render()` also consults it — a resumed draft, or an ability dropped after the
fact, can otherwise land on a step that stopped making sense.

### A roll can now miss a minimum

Attribute minimums come from **both** classes, the stricter of each. Rolling
before the occupation is chosen therefore admits a state the old order could not
reach: a stat block that fails the O.C.C. the player then wants.

The Occupation step names the attribute and the number missed by, and offers to
**re-roll that attribute alone**, with the race's dice for it. Whatever it comes
up as, it stands — including a second failure, which may be re-rolled again only
if the player chooses to.

Three alternatives were rejected on purpose:

- **Re-rolling the whole stat block** throws away good rolls to fix one bad one.
- **Auto-raising to the minimum**, which several books instruct, would leave a
  number on the sheet that no dice produced. The app's posture is that every
  number came from somewhere.
- **Offering a choice between re-rolling and raising** is two mechanisms where
  one will do.

**This step refuses, and so does the save.** `_lib/validate-character.js`
returns `attribute_minimum` as a **blocking violation**, the create endpoint
answers **422**, and the admin audit lists the character under *Would be refused
on save* rather than *Worth a look* — so the wizard stops here rather than
letting a player build something it already knows the server will reject
(UI-AUDIT F54). Re-roll the attribute, or choose an occupation this character
meets.

**It warned rather than blocked until 2026-09-12**, which meant a race-first
player was told they could continue and an O.C.C.-first player was not, for the
same character.

[A blocked step says why](wizard-and-sheet.md#a-blocked-step-says-why) carries the full
account, including why the Attributes step deliberately is not gated on this and
how the two class-order paths differ. It is not restated here.

Each re-roll is recorded and posted as a `roll` play event once the character
exists — the events API already defines that kind as a pure record with no state
change. A number that came from a second attempt should not sit on the sheet
looking like what the dice said first.

### Two class fields, not one

`S.rcc` is what the player **picked**: raw, unresolved, still carrying its
variants and choose-groups, which is what the Race step's pickers read. `S.cls`
is what the character **is**: variant applied, occupation composed in, abilities
folded in.

It used to be one field that `confirmClass` overwrote in place. That was fine
while both halves were chosen on the same step and is not any more — adding an
occupation two steps later has to re-compose from the original, and a composed
class has already lost the halves.

`S.raceCls` is the third: the race alone, composed. It exists because **its dice
bonuses were rolled and read on the Attributes step**, and choosing an occupation
afterwards must not re-roll a number the player has already seen. So the two
sets of rolls are held apart — `S.attrBonuses` for the race, `S.occAttrBonuses`
for the occupation — and `rolledAll()` is the only thing that sees them summed.
Changing occupation re-rolls its half and leaves the race's alone.

### A draft stores its step as an index

Which means changing `STEPS` silently re-points every draft in flight. Drafts
carry `steps_version`; version 1 is the eight-step list with one combined Class
step, version 2 split Class into Race and Occupation (nine steps), version 3
inserted Advancement after Powers, version 4 inserted Morphus after Occupation,
and versions 5, 6 and 7 inserted Martial Arts, Bio-E and Purchases.

`migrateDraft()` maps an old index forward, one insertion per version, so the
migrations **chain**: a version-1 draft runs through all six. Only the steps
**after** an inserted step move — for 1→2, System (0), Class→Race (1) and
Attributes (2) keep their index and Skills onward shift by one; for 2→3,
everything up to Powers keeps its index and Details and Review shift by one;
for 3→4, everything up to Occupation keeps its index and Skills onward shift.
A draft stopped on the old Class step resumes on Race, which is right — it had
not committed to an occupation in any way the new step could trust. The resume
*offer* reads the migrated index too, or it would name the wrong step in the
sentence asking you to resume.

The smoke test pins the list, the version and the mapping together, because each
is only correct with respect to the others.

---

## A race and an occupation together

Palladium characters routinely have both. A Chiang-Ku Dragon who studies wizardry
is a dragon **and** a wizard, and the two contribute different halves: the race
sets the body, the occupation sets what was learned. This is also why a racial
class legitimately grants **no** related or secondary skills — those come
entirely from the O.C.C., so an R.C.C.-only character correctly has none.

A character carries `class_id` (+ `class_variant`) for the race and
`occ_class_id` (+ `occ_class_variant`) for the occupation. Both optional halves;
every character created before this has `occ_class_id` NULL and behaves exactly
as it did.

**The pairing is the normal structure, not an extra.** A player picks a race and
then an occupation, and the wizard says so: the picker is labelled *normally
required* for a race that needs one and *optional for this race* otherwise,
rather than a flat "optional" for all. Both exceptions are real and both still
work - an O.C.C. alone is a human character and shows no race picker at all, and
a race that grants its own skills stands on its own.

**Which races need one is inferred, not declared**, except that a race stating
`takes_occ: false` never needs one. Otherwise `needsOccupation(cls)` is true for an R.C.C. granting no related and no secondary skills: it offers the
player nothing to *choose*. Fixed skills deliberately do not count - a Chiang-Ku
has twenty-four of them and still nothing chosen, which is exactly the gap an
O.C.C. fills. Measured against the published classes, that marks the Demigod
(nothing at all) and the Chiang-Ku (body skills only), and leaves the Godling
(8 related, 5 secondary) and the Dragon Hatchling (6 related) alone.

Inferred rather than declared because the skill counts already say it and no
stored class needs editing - and it is only safe because **the answer is always
a warning and never a refusal.** A wrong guess costs a dismissible note. The
warning appears in the wizard beside the picker, and `validate-character.js`
raises `no_occupation` so it also reaches the save path and the
[character audit](wizard-and-sheet.md#server-side-rule-enforcement), where it lands under *worth a
look* rather than *would be refused on save*.

`combineClasses(rcc, occ)` composes them into **one class-shaped object**, the
same trick `applyVariant` uses a layer down. Callers do not reach for it
directly: [`js/compose.js`](../js/compose.js) is the single place that knows the
whole order — variant, then race + occupation, then any rolled psionics — and
every site goes through it. See
[One place composes a class](../README.md#one-place-composes-a-class). The validator, the level-up diff,
`derive`'s bonuses and the sheet all read `cls.skills`, `cls.bonuses` and the
pool bases as before — none of them knows a character can have two classes.

| | comes from |
|---|---|
| attribute dice, pool formulas | the **race** |
| `ppe_base`, `starting_money` listed in the occupation's `overrides_race` | the **occupation's** when it states one (see below) |
| `ppe_base`, `starting_money` the race's `yields_to_occupation` gives to the occupation's `occ_group` | the **occupation's** when it states one (see below) |
| attribute minimums | **both** — the stricter of each |
| fixed skills | **both**, a shared skill held once at the higher base |
| the race's fixed skills, when it declares `pairing_skills` | only the ones it lists (see below) |
| related & secondary allowances | the **occupation** |
| those two counts, when the race declares `pairing_counts` | the occupation's, cut by the race's factor or cap (see below) |
| the Hand to Hand price list (`skills.hand_to_hand`) | the **occupation's** alone, and **none** when it states none (see below) |
| experience ladder (`xp_table`) | the **occupation's** when it states one; otherwise the race's, and the race's always where it states `keeps_xp_table` (see below) |
| bonuses | **both** — flat numbers summed, dice collected (see below) |
| psionics | **both** - merged, the stronger tier winning the tier (see below) |
| magic | **both** - merged, the occupation setting the KIND (see below) |
| equipment, abilities, level progression | **both** |
| tracked resources | **both**, joined by `key`, the race's row winning a shared one |
| side effects | **both** - one side keeps its own shape, two become a list |

**The rule for every key is stated once**, in `CLASS_MERGE` in
[`js/class-keys.js`](../js/class-keys.js): `race`, `race-first`,
`occupation-first`, `concat`, `flag` or `custom`. `combineClasses` loops over the
`race-first` and `concat` keys from it, and the smoke suite fails on a class key
with no rule and runs each plain rule against the merge. The table above is the
readable half. It exists because the merge starts from a copy of the race, so a
key nobody decided was silently the race's: tracked resources and side effects
were dropped from every paired occupation until 2026-10-10.

Four rules earned by getting them wrong first:

- **A pool the race does not mention falls through to the occupation** — but an
  M.D.C. race keeps no hit points. Silence means "not applicable" for a creature
  that tracks M.D.C. and "no opinion" for one that simply omits the line.
- **The experience ladder runs the other way: the occupation's wins.** Palladium
  names its charts by O.C.C. — *Knight & Noble*, *Thief & Merchant* — because
  experience comes from what you do. A race carries one only when its book
  prints a ladder for the race played without an occupation (Nightbane printed
  233 prints nine), and that ladder applies when the race is played alone or
  beside an occupation that states none. Nate's decision, 2026-09-17
  ([survey](surveys/nightbane-core.md), *Follow-up decisions after the import*).
  Until then `xp_table` sat with the pools, the race won, and a regression
  invariant that no R.C.C. carried one was all that kept a Knight's chart alive.

  **A race whose own book says otherwise states `keeps_xp_table: true`**
  (`BOOK-INGEST-AUDIT` F122). Phase World's Draconid takes a Ley Line Walker's
  or a Mind Melter's powers and *"in either case"* uses the Draconid's table. The
  flag goes on an R.C.C. that states an `xp_table`, and that ladder then
  survives a pairing; a superseding occupation still wins. Regression pins the
  carriers by name.
- **A skill both classes grant is held once**, at the higher base. Concatenating
  blindly produced a character holding Wilderness Survival twice, which the
  validator correctly refused to save. Choice-groups are *not* collapsed — they
  have no identity to match on, so "pick 3 Science" from each class is six picks.
- **The audit and the stage-change endpoint compose too.** Judging a Chiang-Ku
  Wizard against the dragon alone reports every skill its occupation grants as a
  violation.

### An occupation may take its P.P.E. or money over the race's

`overrides_race: [ppe_base, starting_money]` on an O.C.C. names which of those
two keys the occupation takes over from a race that states its own
(BOOK-INGEST-AUDIT.md F111). Nothing else changes: every other key stays
race-first, and an occupation without the list composes as the table says. The
parser refuses any other key, warns when it is set on a race, and warns when the
occupation is not limited by `race_restrictions.only` - because then it
replaces the figure of every race it can be taken with.

It is **opt-in per occupation, not a rule**, on Nate's word (2026-09-27). F111
proposed that an occupation's money always win and a magic occupation's P.P.E.
win; a census of every legal published pairing found that would move about
9,390 pairings' P.P.E. - 2,451 of them downward, a Phoenixi mage losing its
3D4x100 - and about 6,048 pairings' money, including races whose book prints
none. It would also break the races whose P.P.E. ADDS to a mage's
(`rifts-cyclops`, `rifts-elf`) or prints its own mage figure (`godling`,
`true-inca`, `draconid`). The Arkhon Spectral Hunter and ESP Specialist carry
`[starting_money]`: both are Arkhon-only, and the book prints their own money.

### A race may yield its P.P.E. or money to an occupation

The same two keys, declared from the other side. A race whose own book prints
its P.P.E. as the figure for a character who does NOT take a magic occupation
says so, and names the occupation groups that take it over:

```yaml
yields_to_occupation: { ppe_base: [magic, clergy] }
```

In a pairing, an occupation whose `occ_group` is listed for a key takes that key
when it states one; every other occupation, and every race without the map,
composes as the table says. The parser refuses a key other than `ppe_base` or
`starting_money`, a group outside the five, an empty list or a repeat, and
refuses the map outright on an O.C.C., where it would read as the occupation
declaring what it gives up (BOOK-INGEST-AUDIT.md F111, the Larhold part).

It exists because `overrides_race` could not reach the Larhold Shaman. That
O.C.C. is open to every race, so the list on it would have replaced the P.P.E.
of every race it pairs with, including the ones whose book adds theirs to a
mage's. The race knows which kind it is; the occupation does not. Nate's
decision, 2026-09-27. These six carried it on 2026-10-04 (production,
`--remote`), each on its own book's wording; more have joined since, and the
list regression pins is the current one:

| race | yields | the book |
|---|---|---|
| `larhold-barbarian` | `ppe_base` to magic; `starting_money` to all five groups | South America 2 printed 186: P.P.E. 3D6 beside *Magic Powers: None unless a magical O.C.C. is selected*. Its 1D6x1000 is the R.C.C.'s own equipment line, and the same page has a Larhold take an O.C.C. in place of the basic R.C.C. |
| `amphib` | `ppe_base` to magic | Underseas printed 99: *P.P.E.: 3D6 unless a magic O.C.C.* |
| `human`, `elf` | `ppe_base` to magic and clergy | Palladium Fantasy printed 289 and 291: *for most adults, unless a mage or clergy O.C.C.* |
| `aardan-tek` | `ppe_base` to magic | Canada printed 131: *5D6 or per magic O.C.C.* |
| `arac` | `ppe_base` to magic | D-Bees of North America printed 26: *2D6 or per magic O.C.C.* |

A census of every legal same-system pairing against production, 2026-09-27,
found the first four move 298 pairings and no others, none of them to a P.P.E.
below the race's own. The races whose P.P.E. adds (`rifts-cyclops`, `rifts-elf`,
`true-atlantean`) or that print their own mage figure (`godling`, `true-inca`)
do not carry it, and regression pins the carriers by name.

**`draconid` was on that second list until 2026-10-04, and its mage figure is
why it came off** (`BOOK-INGEST-AUDIT` F121, Nate's word). Phase World printed
36 gives a magician Draconid a Ley Line Walker's powers *"plus a bonus of
1D6x10 P.P.E."*, and 1D6x10 otherwise. A yield alone would lose the bonus,
which is what the exclusion guarded against; the yield **and** a pool bonus on
the chosen ability give the book's figure:

```yaml
ppe_base: "1d6x10"
yields_to_occupation: { ppe_base: [magic] }
special_abilities:
  - { name: "Magician", description: "...", occ_options: [ley-line-walker], bonuses: { pools: { ppe: "1d6x10" } } }
  - { name: "Psychic", description: "...", occ_options: [mind-melter], bonuses: { pools: { isp: "1d4x10" } } }
  - { choose: 1, from: ["Magician", "Psychic"] }
```

Measured through the parser against production's three classes that day: the
magician composes to the Ley Line Walker's base plus 1D6x10, the psychic keeps
the race's 1D6x10 (the Mind Melter's group is `psychic`, which the yield does
not name), and a Draconid holding neither option and no occupation keeps
1D6x10. The class has carried these keys, and `keeps_xp_table`, since
2026-10-05 (`~160`), and is among the pinned carriers of both.

Three things that shape does not settle, each measured the same day:

- **The yield names a group, not an occupation.** A Draconid may legally pair
  with 69 magic occupations in production (71 with their variants), and the
  yield moves every one. Thirteen can roll below 1D6x10 at a low P.E.; three
  (`inuit-shaman`, `corrupt`, `african-priest`) are below it at any P.E. the
  race can roll. What keeps a Draconid off them is `occ_options` on a pick the
  wizard requires, which narrows the occupation picker to the two named. The
  server only warns there.
- **A paired race levels on the occupation's experience table**, and the
  Draconid's page says it uses its own either way (2,241 against 2,201 at
  level two). `keeps_xp_table: true` on the race is the answer, since
  `BOOK-INGEST-AUDIT` F122.
- **The pairing also takes the occupation's O.C.C. skills, related-skill count,
  equipment and money.** The page (printed 36, read off a render) grants the
  occupation's *powers* and prints the Draconid's own R.C.C. skills, so the
  pairing gives more than the book does. A powers-only shape cannot carry the
  Ley Line Walker's P.P.E. formula or that class's own abilities, so the
  pairing stands (Nate's decision, 2026-10-05) and the class's
  `extraction_notes` say what it over-grants, as does the note on the pick
  itself, which the wizard shows (`~172`).

So this is the shape for a race whose mage figure is *the occupation's, plus
something*, and it is not a reason to key a race that merely prints a figure.

### A race may name the few skills a pairing keeps

Fixed skills from both classes is the default, and it stays the default: most
races' books say their skills are *in addition to* an O.C.C.'s. One prints the
opposite. South America 2 printed 186 gives the Larhold R.C.C. list as the kit
of a Larhold who takes no O.C.C., and says what carries over when one is taken:
*"In addition to the specific O.C.C. skills, all Larhold will have Riding: War
Bison (same basic level as Horsemanship at +10%), and W.P.: Archery and
Targeting."* A race like that lists what it keeps:

```yaml
pairing_skills: [{ name: "Riding: War Bison", base: 50 }, { name: "W.P. Archery" }, { name: "Language: Larhold" }]
```

In a pairing, only those of the race's named `occ_skills` carry over, each with
the key's `base` or `note` where it gives one; the race's choice groups do not.
A skill the occupation also grants is still held once at the higher base, and a
superseding occupation still keeps none. The parser refuses the key on an
O.C.C., a name the race's own `occ_skills` does not hold, a repeat, and any
entry field but `name`, `base` and `note` (BOOK-INGEST-AUDIT.md F114, taken
2026-09-27).

`larhold-barbarian` is the only race that carries it. A wrap-aware search of
every cached book on 2026-09-27 found every other *in addition to O.C.C.
skills* race adding its list. The Larhold keeps its native `Language: Larhold`
as well, which the sentence does not name, on Nate's word: without it 188 of
the 189 legal Larhold pairings lost the language. Regression pins the carrier
by name.

### The Hand to Hand price is the occupation's, or none

A class's `skills.hand_to_hand` says what it charges, in related-skill picks,
to change or buy a fighting style (`js/hand-to-hand.js`). Related picks are the
occupation's, so in a pairing the occupation's list is the only one. **An
occupation that states none leaves the composed class with none**, which means
any style at one pick, exactly as for that occupation played by a human. The
race's list is dropped, not kept as a fallback: it prices the race's own Hand
to Hand skill, which is an R.C.C. skill a pairing may not even carry (Nate,
2026-10-12, for every race). A racial class played with no occupation keeps
its own list. Until 2026-10-19 the race's list was the fallback, and a Larhold
Cyber-Knight was priced off the Barbarian's (Martial Arts or Assassin, one pick
each) beside the Martial Arts the Cyber-Knight grants (BOOK-INGEST-AUDIT.md
F114's aside). Regression pins all three cases.

### A race may take fewer of the occupation's picks

The related and secondary allowances are the occupation's, whole, and that
stays the default. A race whose book cuts them says so
(`BOOK-INGEST-AUDIT` F129), with a factor or a cap on either list:

```yaml
pairing_counts: [{ related: { factor: 0.5 }, secondary: { factor: 0.5 } }]
pairing_counts: [{ related: { cap: 3 }, secondary: { cap: 3 }, occupations: ["<occupation id>", "<occupation id>"] }]
```

Each entry names `related`, `secondary` or both. Each list carries `factor`
or `cap`, never both. An entry with `occupations` reaches only the occupations
it names by id; one without it reaches every occupation the race pairs with.
Every entry that reaches the occupation applies, in the order written.

Four things the shape decides (Nate's rulings, 2026-10-12):

- **A factor rounds down.** Half of five is two.
- **A cap only lowers.** A cap of three leaves a count of two at two, and a
  list the occupation does not state is not created.
- **Creation counts only.** The picks an occupation gains at later levels, by
  `schedule` or `level_progression`, are not trimmed.
- **A superseding occupation is not trimmed.** That character is no longer its
  race.

The trim happens in `combineClasses`, so it comes before the halving a major
psychic's rolled psionics apply (the order in *One place composes a class*):
both cuts apply. The server needs nothing of its own, because
`relatedAllowance` and `secondaryAllowance` read the composed class; the smoke
suite runs the same picks against the occupation alone and against the trimmed
pair to hold that.

**A trimmed count can fall below the occupation's own floors**, and the floors
then yield (Nate's ruling, 2026-10-13). An occupation that takes six related
skills, at least two Espionage and two Military, has three picks once a race
halves it, and three picks cannot hold four. The count stays what the book
prints, and every pick goes to a required category until the picks run out:
two of one and one of the other. Neither the minimums nor the count is scaled.
`relatedFloorStatus` in `js/parser.js` owns this. Below the floors' total it
refuses a build with a *wasted* pick, which is one outside every floor or one
more in a floor already full while another stands short. At or above the total
it applies the test it always did. The wizard's running totals, the server's
`related_minimum` refusal and the NPC generator all come through it. The picks
gained at later levels are counted with the rest, so a character built at a
level whose allowance reaches the total owes the floors whole again.

The parser refuses the key on an O.C.C., a list name other than `related` or
`secondary`, a list with both `factor` and `cap` or with neither, a `factor`
outside 0 to 1, a `cap` that is not a whole number of zero or more, and an
empty or repeating `occupations`. It cannot see the catalog, so regression
checks that every occupation id a race names is a published O.C.C., and pins
the carriers by name.

Two races carry it (`~186`, 2026-10-13), each because its page prints the cut:
`nmbyr-gorilla-man` halves both lists for any occupation, and `noli-bushman`
caps both at three for `wilderness-scout` and `vagabond` (D-Bees of North
America printed 144 and 145). Regression pins those two by name.

### A class may supersede its race

Everything above is the DEFAULT, and one flag inverts it. `supersedes_race: true`
on an O.C.C. says the book describes a transformation rather than a trade
(BOOK-INGEST-AUDIT.md F11):

| | superseding |
|---|---|
| attribute dice | compared **per attribute**, the higher kept |
| pool formulas, `starting_money`, `xp_table` | the **occupation's** |
| fixed skills | the occupation's **alone** - the race's are dropped, not unioned |
| `magic`, `super_abilities`, `talents` | the occupation's block **alone** when it states one, never merged; otherwise the race's stands |
| `horror_factor`, `second_form`, `strength`, `ppe_purchases` | the **occupation's** when it states one; otherwise the race's |
| the race's `keeps_xp_table` and `pairing_counts` | not applied |
| everything else | unchanged |

**A SUPERSEDING CLASS THAT STATES NO MAGIC OR PSIONICS STRIPS NEITHER, and that
is a decision rather than an oversight.** A psychic race that becomes a
Cosmo-Knight keeps what it was born with. One that does state `magic`, as the
`demon-knight` does, replaces the race's block with its own, also on purpose
(Nate, 2026-12-28); stated `psionics` still merge with the race's. Settled 2026-09-15 (`BOOK-INGEST-AUDIT.md` F81) on the book's own
wording: Phase World printed 102 names exactly one loss - *"the skills of his
past life are lost"* - while printed 100 explicitly keeps the higher of the
race's attributes, so the book says when something survives as well as when it
does not. 47 published races state a magic or psionics block and carry no
`occ_restrictions`, so this reaches real pairings rather than a hypothetical
one; measured `--remote` 2026-09-15.

The Cosmo-Knight is the class it was built for; `ojahee-borg` and
`demon-knight` carry it too (`--remote`, 2026-12-30). Phase World printed 100 says
*"use these die rolls, or the attributes of the character's original race,
whichever are HIGHER"*, and printed 102 says *"when the character is
transformed, the skills of his past life are lost and the character is
reborn"*. Composed race-first it arrived wrong in **56 of its 57 possible
pairings** - a kreeghor cosmo-knight rolled P.S. 3d6+10 where the book prints
3d6+32, with a seventh of the M.D.C. and a fiftieth of the P.P.E.

**The comparison is the MEAN of the dice, not the ceiling.** `attributeCeiling`
was the obvious reuse and is wrong for it: the exceptional-dice chain only
applies to a plain 2d6 or 3d6, so a bare `3d6` scored 18+12 against `4d6+4`'s 28
and the weaker dice won for 41 of the 57 races.

**Opt-in, and nothing infers it.** Almost every O.C.C. prints its own dice and
the race is meant to win; the test is whether the book says the character ceases
to be its race.

**One gap remains, and it is about step order rather than composition.** The
wizard rolls attributes at step 3 and asks for the occupation at step 4, so a
character built straight through rolls the RACE's dice and only sees the merged
ones on going back. The Attributes step labels them *"transformed dice"* once an
occupation is chosen. The precedent for closing this is
`trimRelatedToAllowance`, which handles the same out-of-order problem for a
rolled major psionic.

### Psionics is merged, not chosen

A race says what a member of that race is **born with**; an occupation says what
**training adds**. They are two sentences, not rival answers to one question -
so the two blocks fold together (BOOK-INGEST-AUDIT.md F10):

| | |
|---|---|
| `type` | the stronger of the two |
| `isp_base`, `isp_from_ppe` | one pool, so one of the two: it travels with the tier; a TIE goes to the occupation |
| `save_target` | from the block that sets the tier, or none; on a TIE the occupation's, falling back to the race's |
| `powers`, `categories_allowed` | **unioned**, deduplicated by name |
| `powers_starting`, `powers_per_level` | the **higher** of the two |
| `powers_schedule`, `powers_starting_groups` | the occupation's, falling back to the race's |
| anything else | the occupation's where it states it, the race's otherwise |

This used to CHOOSE, and the comparison was strictly greater, so a **tie handed
the whole thing to the race**. Two shipped classes had never composed correctly
in the only pairing their own books sanction: `noro` + `noro-psychic` and
`noro` + `noro-mystic-warrior` are both `major`, so the occupation's granted
powers, its picks, its fifteen schedule entries and its I.S.P. formula were all
thrown away.

**A count takes the higher rather than the occupation's.** Preferring the
occupation's figure was the obvious reading and it is LOWER in the majority of
live pairs - a psychic dragon hatchling would have dropped from eight starting
powers to one for studying as a Dog Boy, which is the loss this rule exists to
prevent. A ladder cannot be maxed and is not concatenated either, because
running both would fire both sets of grants at every threshold.

**Magic merges too** (BOOK-INGEST-AUDIT.md F14), on the same rules with one
difference: `psionics.type` is a LADDER - minor, major, master - and there is a
stronger to compute, while the magic types in this catalog are `spell`,
`elemental`, `druid`, `intuitive` and two named after their class. Those are
KINDS, not degrees, so the occupation's wins where it states one: a race's
generic `spell` must not overwrite a Warlock's `elemental`, which says how the
character casts.

| | |
|---|---|
| `type` | the occupation's where it states one |
| `spells` | **unioned**, deduplicated by name |
| `spell_levels_allowed` | **unioned** and sorted |
| `spells_starting`, `spells_per_level` | the **higher** of the two |
| `spells_starting_dice` | the occupation's where it states it, the race's otherwise; the dice **replace** a counted start from either side, never add to it |
| anything else | the occupation's where it states it, the race's otherwise |

Before the merge the occupation won all 234 pairs **outright, with no comparison
at all** - worse than the psionics bug beside it, which at least gave the race
the tie. An entrancer who became a Warlock lost its eleven granted spells, six
of its ten starting picks and three of its four allowed spell levels.
- **A dice bonus cannot be summed, so it is collected.** A race granting
  `+1d4 P.S.` and an occupation granting `+2d6` means both are rolled; there is
  no single expression that says so, so the merged value is `["1d4", "2d6"]` and
  each rolls. Flat numbers still add, and a mixed list keeps both halves.

  This is the shape of a bug that was live: the merge copied the second class's
  values **only when they were numbers**, so every dice bonus arriving from the
  *occupation* was silently dropped. Any R.C.C. composed with the Cyber-Knight
  lost all five of its `+1D4`s, and nothing reported it. The same collect rule
  now applies within one class, where a level-1 dice bonus and an `at_level` one
  for the same attribute used to overwrite each other.
- **A dice bonus may be a reduction** (`BOOK-INGEST-AUDIT` F119). *"Reduce M.E.
  by 1D6"* is `ME: "-1d6"`, in `attributes`, `combat`, `saves` and `pools`, on a
  class, a variant, a second form or a chosen ability. It is rolled once and
  stored as the negative number, and a pool's legal range is read the right way
  round (`-1d6` runs from -6 to -1). A leading plus is still refused, and the
  sign is the bonus's alone: `attribute_dice`, a pool base, an equipment
  quantity and a catalog `dice` field stay unsigned. `saves.other` keeps its
  old grammar, because nothing rolls a dice entry there.

---

### The fourteen Palladium player races

Until this import the catalog held **one** Palladium R.C.C. — the Chiang-Ku
Dragon — and four R.C.C.s in total. Every Palladium occupation that had been
imported was therefore an occupation with nothing underneath it: the wizard
picks a race first, and the only race a Palladium character could be was a
dragon. The fourteen races on printed 288-312 are what the rest of that book
assumes.

| race | printed | racial S.D.C. | psionics | O.C.C.s the page allows |
|---|---|---|---|---|
| Human | 288 | — | standard | any |
| Elf | 290 | +10 | standard | any |
| Dwarf | 292 | +15 | standard | any **except magic** |
| Gnome | 294 | — | **none** | magic, clergy or optional, plus ranger, mercenary, soldier, thief, assassin |
| Troglodyte | 295 | +10 | **none** | mercenary, soldier, thief, assassin, monk, vagabond |
| Kobold | 297 | +5 | standard | any except long bowman, knight, palladin |
| Goblin | 299 | +5 | standard | assassin, thief, mercenary, soldier, black priest, witch, vagabond, occasional psychic |
| Hob-Goblin | 300 | — | **none** | assassin, thief, mercenary, soldier, black priest, witch, vagabond |
| Orc | 302 | +10 | **none** | mercenary, soldier, assassin, thief, black priest, witch, vagabond |
| Ogre | 304 | +20 | **none** | any |
| Troll | 306 | +40 | **none** | any except psychic P.C.C.s and illusionist |
| Changeling | 308 | — | standard | any |
| Wolfen | 310 | +20 | standard | any |
| Coyle | 312 | +10 | standard | any |

**A race's S.D.C. is a pool BONUS, not `sdc_base`.** This is the one decision
the whole batch turns on. Ten of the fourteen pages state a number, and every
one of them states it the same way — *"10 plus those gained from O.C.C.s and
physical skills"* — and printed 18 says so outright: *"Some non-human races and
O.C.C.s also get special S.D.C. bonuses. All S.D.C. points/bonuses are
cumulative."*

Written as `sdc_base` it would have been silently wrong, because
`combineClasses` gives the **race's** pool precedence over the occupation's: a
Troll Knight would carry 40 S.D.C. instead of 40 + 3D6. Written as
`bonuses.pools.sdc` it is summed across both halves by `sumBonusGroups`, exactly
as the Stone Master's flat P.P.E. term is. The same reading covers the four
races whose page says *"only those gained from O.C.C.s and physical skills"* —
they state no bonus at all, and the occupation's roll stands alone.

Because no race states `sdc_base`, all fourteen need a `men_of_arms` line, and
all fourteen are `false` (1D6). **A race is never a man of
arms** — the job decides that, and `withCorePools` reads the occupation's line
first — so those lines matter only for a race played with no occupation at all,
where printed 18's third bucket, *"practitioners of magic, scholars and all
others"*, is the one that applies.

**Every one of the fourteen needs an occupation, and `needsOccupation()` says so
without being told.** It is true for an R.C.C. granting no related and no
secondary skills, and a Palladium race grants neither — those come from the
O.C.C. That was already the rule; the races are the first classes where it is
the normal case rather than the exception.

**Hit points are transcribed rather than defaulted.** Every race page prints
*"P.E. +1D6 per level of experience"*, which is identical to the core rule
`compose.js` would have supplied. It is written into the class anyway, because
the page states it and the class file records what the page says.

**Six races state `psionics_allowed: false`** — gnome, troglodyte, hob-goblin,
orc, ogre and troll — which is the first use of that key by any published class.
It skips the Random Psionics Table entirely. The hob-goblin is the case worth
reading twice: it can never *have* psychic powers **and** is +1 to save against
them, which is not a contradiction and is the clearest demonstration that the
two are different fields.

**The flag also marks a race that rolls psionics on its own table**
(`BOOK-INGEST-AUDIT` F118): a pick-one ability group whose options carry the
psionics, with `psionics_allowed: false` on the class so the standard table is
not offered as well. `docs/house-rules.md` has the rule. An occupation's flag is
carried into a pairing like the race's; before F118 it was dropped.

#### What a race states that the app cannot yet hold

Three things were recorded as prose and listed in the affected classes'
`extraction_notes`. The second has a field now:

- **A race-level per-skill percentage bonus.** *"Add a bonus of +5% to the
  following skills (this is in addition to O.C.C. bonuses): general repair,
  masonry, carpentry, …"* modifies skills the **occupation** grants. `occ_skills`
  *grants* a skill; `skill_overrides` only restates one the class already grants;
  `skills.bonuses` is a catalog-row property shared by every class. None of the
  three expresses "+5% to it if you have it". Four races are affected — dwarf
  (eleven skills plus any Military skill), gnome (nine), kobold (three) and
  changeling (Disguise). **The ogre's is different and IS modelled**: its page
  *grants* Recognize Weapon Quality, Falconry and Animal Husbandry outright, so
  those are `occ_skills` at the catalog base plus the printed bonus.
- **A horror factor the creature projects.** Six races have one — ogre 10,
  changeling 10, Coyle 11, troll 12, Wolfen 12, troglodyte 13 when enraged.
  `saves.horror_factor` is the bonus for *resisting* one; the class key
  `horror_factor` is for *having* one (`BOOK-INGEST-AUDIT` F75). These six
  predate it and still record theirs in `natural_abilities`.
- **Racial percentile abilities.** Underground Tunneling, Underground
  Architecture, Underground Sense of Direction, Track Blood Scent and Recognize
  Scent of Others all behave exactly like skills — a base percentage rising per
  level — but they belong to no catalog category and are granted rather than
  chosen, so filing them as catalog skills would make them pickable by anyone as
  a secondary skill. They are `natural_abilities` with their numbers stated,
  which is the Chiang-Ku's precedent.

Two saves the races needed did **not** stay prose. `faerie_magic` and `disease`
became real keys, because a bonus written for a key `derive.js` does not expose
reaches nothing at all — see
[House rules and derived values](house-rules.md#house-rules-and-derived-values).

#### Deliberately not imported

**The Goblin Cobbler** (printed 302), an "Optional R.C.C." — a goblin is one on
a percentile roll of 1-15. It has metamorphosis at will, six faerie spells cast
twice per 24 hours at third-level strength, +1 to save vs all magic, +1 vs
possession, +3 vs horror factor, and +10% to three crafts. It is **not** a
`variants` entry: `VARIANT_OVERRIDES` admits `attribute_dice`,
`attribute_requirements`, the pool bases, `bonuses` and `skill_overrides`, and
the Cobbler's whole substance is a `magic` block and an abilities block. It
needs either a widened variant or a second class, and that is a decision rather
than a transcription. Recorded in the goblin's `extraction_notes` and GM notes.

**AND THE GENERAL RULE THE COBBLER ILLUSTRATES: `variants` IS NOT A SECOND
BODY.** A class states one attribute block, one `sdc_base` and one
`hit_points_base`, and a character with two physical forms - a Nightbane's
Facade and Morphus, a were-creature, anything the book gives two stat blocks -
**must not be modelled as two `variants` entries.** It is mechanically close
enough to look right and it is semantically wrong: a variant is a *kind* of the
class chosen once at creation, not a state the character changes between, so
two variants would offer a player a one-time pick between two bodies and then
show only one of them forever.

`VARIANT_OVERRIDES` (`js/parser.js:64`, read 2026-09-15) admits
`attribute_dice`, `attribute_requirements`, `attribute_maximums`, the four pool
bases, `starting_money`, `bonuses`, `skill_overrides`, and skills a variant adds.
It does **not** admit `magic`, `psionics`, `natural_abilities`,
`special_abilities` or `equipment_starting` - so a second form that differs in
any of those cannot be expressed this way even if the semantics were right.

**The app can say it now** - a `second_form` block, below in
[A second body](#a-second-body). This paragraph used to prescribe the interim
shape (the everyday form as the class's block, the other form's deltas as prose
in `natural_abilities`, F74 cited in `extraction_notes`); that shape is for a
book whose second form differs in something `second_form` cannot hold - magic,
psionics, abilities or equipment.

**Demons, deevils and the other creatures of magic** (printed 313 onward) are
out of scope for this pass — they are monsters the GM runs, not races a player
picks, and they are a much larger body of stat blocks.

---

## A second body

A Nightbane has a **Facade** and a **Morphus** (Nightbane RPG printed 87), and
changes between them in a melee round. `BOOK-INGEST-AUDIT.md` F74 recorded that
a class could not say so; Nightbane survey D5 built it, on Nate's three answers:
the sheet **toggles** between the forms, **damage is tracked separately per
form**, and the wizard rolls or picks the Morphus tables.

### The class says how the second form differs

```yaml
second_form:
  name: "Morphus"
  first_name: "Facade"
  bonuses:
    attributes: { PS: 10, PE: 10, Spd: 10, PP: 6 }
    pools: { sdc: "2d6x10" }
    combat: { initiative: 1, strike: 2, parry: 2, dodge: 2, roll: 3, pull_punch: 3, attacks: 1 }
    saves: { spell_magic: 4, ritual_magic: 4, psionics: 3, disease: 3, horror_factor: 3 }
  hit_points_base: "P.E. x2 + 2d6 per level"
  horror_factor: 6
  horror_factor_max: 18
  traits_from: morphus
```

The class's own block is the **first** form, unchanged. `bonuses` is a class
bonuses block through the same `validateBonuses`, applying only in the second
form and **on top of** the first form's numbers; its `pools` take `sdc` and `hp`
only, since the book's Morphus keeps the Facade's P.P.E., and `at_level` is
refused. `hit_points_base` **replaces** the class's hit points for the second
form and is read against the second form's P.E.; without one, the second form
tracks its own damage against the first form's maximum. `horror_factor` is the
second form's base, `horror_factor_max` its cap, and `traits_from` names the
catalog its generated results are rows of (`morphus`, migration 068). Every
malformed key is a parse **error**, as `bonuses` is.

**Composition** carries it like `horror_factor`: the race's wins, an
occupation's falls through when the race states none, and a superseding
occupation replaces it. **Not in `VARIANT_OVERRIDES`**: a variant naming it is
warned about and ignored.

### The character stores what was rolled

`characters.second_form` (migration 069), `{}` for a one-body character:

```json
{ "active": "second",
  "form_rolls": { "pools": { "sdc": 70 } },
  "hp_rolls": [7, 9],
  "results": [ { "key": "Stigmata: Bleeding Eyes", "sub_choice": null,
                 "rolls": { "horror_factor": 3, "pools": { "sdc": 12 } } } ],
  "sdc_current": 84, "hp_current": null }
```

**Rolls, never totals.** `form_rolls` and each result's `rolls` mirror a bonuses
block group by group, plus `horror_factor`. A result may also carry `omit`, the
bonus paths (`"attributes.PS"`) its entry prints and this character does not
get because a combination rule gave them to another result — see the Animal
Form rule under *The wizard generates the Morphus*. The dice behind an omitted
bonus are still rolled and stored, and simply not counted. `hp_rolls` holds one roll per
level: index 0 is the formula's first dice, and each later one a level's
per-level dice. A null current value means full. `js/second-form.js` folds these
with the class and the catalog rows on every read:

| number | how |
|---|---|
| attributes | the first form's (rolled + class + skills) + the form's bonus + every result's |
| hit points | the formula's attribute term against the SECOND form's attributes + every `hp_rolls` + any `pools.hp` |
| S.D.C. | the first form's `sdc_max` + the form's rolled `pools.sdc` + every result's |
| Horror Factor | the base, or the highest a result SETS; + what results add (flat or rolled); capped at the maximum |
| combat, saves, speed | the first form's number **as shown, typed overrides included**, + the difference the form makes (`derive.inForm`) |

### Who enforces what

- **Create** rolls the form's own dice and hit point dice when a class states a
  form and the request sends none — a form the request DOES send, which is what
  the wizard sends, is taken instead — and refuses a form on a class with none, a
  result key that is no catalog entry (or an intro row), a sub-choice the entry
  does not offer, an `omit` naming a bonus the entry does not print, a roll
  missing, outside its dice or with no dice behind it,
  the wrong number of hit point rolls for the level, and a current value above
  the form's maximum.
- **PATCH** takes `second_form: { active, sdc_current, hp_current }` and nothing
  else, clamps each current value to 0 through the folded maximum, and writes
  field by field with `json_set`, so a typed value cannot erase a stored result.
  That clamp is the first form's too: a value typed into either body's card is
  floored at 0 by the PATCH, and only play presses go below it.
- **Play events** take `changes.second_form: { sdc_current, hp_current }`, each
  `{from, to}`, beside `changes.character` — the **active form's** pools, applied
  by the first form's rules: as given, unclamped, guarded per field on a queued
  replay (a clash comes back as `form_fields`), and undone field by field. The
  class is loaded to refuse a second body its class does not state, and the note
  is stamped with the form's name — `took 12 (Morphus)` — with `form` beside it
  in the payload.
- **Level-up** proposes one roll of the per-level dice for each level gained;
  level-confirm checks them against the dice (or rolls them for a client that
  sends none), appends them, and raises the form's current hit points by the
  same amount.
- **The sheet** draws a Facade/Morphus toggle for such a class only. The second
  form redraws attributes, S.D.C., hit points, Horror Factor, run speed, combat
  and saves; its combat and saves are read-only, and its pool cards show the
  second form's own values.

### Damage, healing and rest land on the active form

Nate's follow-up call (Nightbane survey, *Follow-up decisions after the import*,
2026-09-17): **damage, healing and rest apply to whichever form is active**, and
a Morphus pool goes below zero into hit points like the Facade's. Damage is
still tracked separately — a hit on one body never touches the other's pools,
and **changing form moves nothing**; a press lands on the form active when it
was made, and a queued one replays onto that form.

The routing is three pure functions in `js/derive.js`, read by the sheet and the
G.M. dashboard alike: `activePools` (the character, with the active second
form's S.D.C. and hit points standing in), `playChanges` (a patch of new values
split into `character` and `second_form`, each with its `from`) and
`applyPlayChanges`. `damageCascade` is unchanged and runs over `activePools`, so
the Morphus takes S.D.C. first, then hit points, with **no floor** — the rule
the Facade has always had (*Nothing clamps: negative H.P. is a real Palladium
state*). `restGain` caps a rest at the active form's own folded maximum and
climbs back through zero. M.D.C., P.P.E. and I.S.P. are one pool both forms share
and stay under `character`.

| path | on the second form, active |
|---|---|
| sheet steppers, Damage, rest | the events route with `second_form` changes — so they undo, queue and reach the log |
| the offline queue | the entry carries `second_form` beside `fields`; replay, conflicts and resolution treat each body apart |
| undo | restores `restored.second_form` into the form |
| G.M. dashboard | the roster (`characters?campaign_id=`) carries each such character's `second_form` — names, `active`, and that form's pools, folded by `secondFormView` — and shows the active form's name and pools; its −/+, Damage and ↶ route through the same helpers |
| a typed value in a pool card | the PATCH, clamped 0..max, as a typed first-form value is |

A character with no second form, or with the first form active, sends exactly
the changes it sent before.

### The wizard generates the Morphus

The **Morphus** step (after Occupation, so a form an occupation brings counts,
and after Attributes, which its preview reads) walks "Creating the Nightbane"
(Nightbane RPG printed 91-106) over the `morphus_characteristics` rows, fetched
from `catalogs/traits?catalog=morphus` the first time the step renders rather
than on every boot. The procedure is `js/morphus.js`, pure and driven by the
smoke suite with injected dice.

- **Every step is a roll or a pick**, the book's three modes (printed 85, 91): a
  Roll button, a "Roll the rest", and a picker of every entry the rules allow.
  Start at Appearance; an entry's `routes` go to the front of the queue in the
  order it prints them (depth first), and a combination rolls its own table
  again `count` times. Undo drops the last decision; Start over drops them all.
- **What is stored is the list of decisions** (`S.morphus` in the draft):
  the entry, roll or pick, the d100 and any rolls it ignored, the sub-choice, and
  every die the entry carries rolled once through `rollTraitResult`. What is
  resolved and pending is replayed from that list, never stored.
- **What the character gets** is `second_form.results`: every resolved entry,
  routes and combinations included — the path is part of the Morphus (four Elite
  Talents gate on the table a result came from), and a route row can carry its
  own Horror Factor. The step shows each result's page, effects, rolls and
  Horror Factor, and a preview folded through `secondFormView`, the sheet
  endpoint's fold, so the numbers match the sheet's toggle.
- **A sub-choice blocks the next step** until answered. Two of them decide
  whether more rolls follow, and one rule is simpler than two.
- The step cannot be left, and the character cannot be saved, until every table
  is resolved.

**The rules are a map, `MORPHUS_RULES`, keyed by the entry whose rule it is** —
never parsed from `route_rule`, which stays the book's sentence for people. An
excluded entry is **rerolled** when the dice land on it and **not offered** when
picking:

| rule | printed |
|---|---|
| Almost human: a Characteristics result asking for more than one characteristic | 92 |
| Two/Three/Four characteristics: any result of 81% or higher. **The book prints 61%**, which would shut out Unnatural Limbs too; Nate (2026-09-17) reads it as an erratum for 81%. The "1D6x10%" alternative is not offered | 92 |
| Unearthly Beauty Combination of Two and Other: 91% or higher; Other's "GM/player-invented form of beauty" sub-choice rolls nothing more | 93 |
| Animal Form Combination of Two/Three: 96% or higher | 93, 94 |
| Stigmata Combination of Two: 97% or higher (Horror Factors add) | 102 |
| Stigmata's Biomechanical route: +1 Horror Factor — carried by the route row's own `horror_factor`, so it counts because the row is stored | 102 |
| Unusual Facial Features Two/Three: 96% or higher; Skull Face's 91-00% look queues an **optional** extra roll on the table | 103 |
| Alien Shape Combination of Two: 96% or higher | 104 |
| A route to a table the book never prints — Bear, Amphibian (Nate, D5) | 93 |
| The same **effect** entry twice in one Morphus. Not printed: the app's reading of the G.M.'s reroll for a ridiculous result. Routes are exempt ("roll twice on that table") | 91-92 |

`rulesDisagreeWithRows` holds the map to the rows — a band a rule starts at, a
sub-choice it matches, the +1 the route row carries, a page — and the smoke suite
fails when they drift.

**Animal Form combinations are honoured, with one addition to the stored
shape.** The book rolls 1D6 **per attribute** to choose which animal's bonus
applies — of two, 1-3 the first and 4-6 the second; of three, 1-2, 3-4, 5-6 —
and the bonuses are not added together (printed 93-94). The fold sums every
result, so as #1139 shipped it the stored results could not say that. A result
now carries `omit`: once every animal under a combination is resolved, 1D6 is
rolled for each bonus path any of them prints (`attributes`, `combat`,
`saves`, `pools`), kept on the decision that finished it, and each animal the
die did not name has that path in `omit`. Read literally: a die naming an animal
that prints no such bonus gives the character none. Horror Factor is not an
attribute bonus and still adds, as every other combination's does.

**Not yet:** Talents' Morphus prerequisites are still shown and not checked.

---

## A Military Occupational Specialty adds a skill package

RUE gives several classes an MOS: *"Select one of the following areas of
specialty. Gains all skills under that MOS."* The Coalition Technical Officer
offers seven, the Merc Soldier seven and the Robot Pilot two.

The last two were prose for a long time. Both shipped carrying a note saying an
MOS was *"a package choice the schema cannot express"* and that the skills
should be added *"by hand on the sheet"* — true when they were written, and
untrue from the moment `skills.mos` landed for the Technical Officer. The cost
of leaving it was not documentation: a Merc Soldier was **seven** skills short
of what the book gives every one of them and a Robot Pilot **eight**, including
Robot Combat: Basic and Robot Combat Elite, which are the entire point of that
class.

```yaml
skills:
  mos:
    choose: 1
    note: "Every skill under it is granted in addition to the O.C.C. skills."
    options:
      - id: "robotics"
        name: "Robotics MOS"
        skills:
          - { name: "Robot Electronics", base: 50, per_level: 5 }
          - { choose: 2, categories: ["Mechanical", "Electrical"], bonus: 10 }
```

**It is not a variant, and that distinction is the whole reason it exists.** A
variant **replaces** what the class says, and `VARIANT_OVERRIDES` excludes the
skills block on purpose — `skill_overrides` restating a percentage on a skill
the class already grants is a much smaller power than swapping a skill list. An
MOS **adds**: the Technical Officer's own page says the character gets its O.C.C.
skills *"plus the MOS skills chosen previously"*.

So `applyMos()` appends the chosen option's entries to `occ_skills` rather than
replacing them, and it runs on the **composed** class rather than on the
occupation slot — a character with no racial class carries their O.C.C. in the
`rcc` slot, so attaching it to `occ` worked for a D-Bee Technical Officer and
not for a human one. `combineClasses` carries `skills.mos` across the merge for
the same reason: it rebuilds `skills` wholesale, and without that a Technical
Officer taken alongside a racial class silently lost every specialty.

**An option's entries are the same shape as `occ_skills`** — fixed skills and
choice groups — so both go through `validateSkillEntries()`. Two validators for
one shape is the pair that drifts.

`characters.mos` stores which ones, by id, parallel to `class_variant`. The
granted skills are already in `skills`, but which package produced them is not
recoverable from that, so the sheet could not show it and a re-derive could not
reproduce it.

**Unchosen is a warning, not a violation.** A class offering an MOS with none
picked is missing a whole skill package and nothing else would mention it; an id
no option carries means the class was edited under a saved character. Both are
reported where a human sees them, and neither blocks a save — the same reasoning
`no_occupation` uses. A class asking for several and holding fewer is the same
warning with a count on it.

### `choose` may be more than one, and for two years it could not be

`skills.mos.choose` was validated from the day the key landed and **read by
nothing** until `BOOK-INGEST-AUDIT.md` F82. `applyMos` took one id and found one
option, `S.mos` was a single value, the picker was a replace-toggle, and
`characters.mos` held one id. A class stating `choose: 3` parsed clean, reported
`ready` from `class-check`, stored fine and granted **one** - silent storage in
the one key whose entire job is the count.

It never bit because all six classes that carry an MOS state `choose: 1`. It
surfaced when Heroes Unlimited's Educational Levels needed 2, 3 and 4.

**Three shapes reach a reader, and all three are current:**

| what | where from |
|---|---|
| `["recon", "comms"]` | the wizard, and `composeClass` |
| `'["recon","comms"]'` | `characters.mos`, which is TEXT and stores the list as JSON |
| `"recon"` | every row and draft written before F82 |

`mosList()` in `js/parser.js` reads all three, and it is the only way any of
them is read. **`mos` is deliberately NOT in `CHARACTER_JSON_COLUMNS`**: that
list decodes a parse failure to an empty value, and a bare id is not JSON, so
declaring it there would turn a pre-F82 character's specialty into no specialty
at all - silently, which is the one failure this was worth designing against.

The create endpoint writes a list as JSON and a lone id as itself, so a request
that was already right writes the bytes it always did. Nothing needs a backfill:
production holds three characters and **none of them has an MOS**, measured when
F82 was taken.

### `label` names the choice

The same shape - pick N named skill packages granted on top of the O.C.C.
skills - is not always military. Splicers calls its packages O.C.C. Skill
Programs, so a class may say `label: "O.C.C. Skill Programs"` beside `choose`.
`mosHeading()` in `js/parser.js` prints it, as written, as the wizard's picker
heading; the sheet uses it in place of `M.O.S.` and the validator's
`mos_unchosen` warning names the choice by it. Singular or plural is the
label's own. Without the key every class reads exactly as before. A label that
is not a non-empty string is refused at parse.

`mos_chosen` on the composed class is **always an array**, including for the
one-pick classes that are all this key had until F82. A reader that has to test
the shape before using it is how the single-value assumption would grow back.

### Two things that cost time here

**The parser wants list items indented deeper than their key.** Standard YAML
accepts either, and the minimal `parseYaml` in this repo returns `null` for the
same-indent form:

```yaml
skills:          # this parses to null
- { name: "X" }

skills:          # this parses
  - { name: "X" }
```

Every MOS option reported "grants no skills", which was true of what the parser
had produced.

**The Technical Officer's page had to be re-read in column order.** Tesseract's
own page segmentation spliced the two columns together and produced
`Medic MOS: computer, tool kit if applicable` — the left column's heading
running straight into the right column's equipment list. Read that way the class
has five specialties; read in column order it has **seven**. See
`scripts/read-columns.py` — this line pointed at a copy of that script under
`.claude/skills/book-survey/reference/` until the copy was deleted for being a
diverged fork of the real one.

---

## A totem animal is a shared table

Spirit West printed 96-105 describes forty totem animals, and nine of the book's
O.C.C.s pick one - printed 37 says every Native American on Rifts Earth has one.
A totem grants **skills**, **bonuses** kept for life, and, for the Totem Warrior
alone, **powers** in giant animal form (printed 96). `BOOK-INGEST-AUDIT.md` F56.

```yaml
totem: { from: "animal" }                 # the eight that take skills and bonuses
totem: { from: "animal", powers: true }   # the Totem Warrior
```

**It is not an MOS and not an ability choice**, and each near miss is the reason.
An MOS is written inside the class that offers it; the same forty animals written
into nine classes would be 360 definitions that must stay identical, which is the
drift `F25` declined to model. A chosen ability grants the blocks in
`ABILITY_GRANTS` - `bonuses`, `psionics`, `magic`, `super_abilities` and
`talents` - and a few values folded on their own, F24's `related_skills_count`
and F64's `mdc_from_hp_sdc` among them; never skills, and a totem's first grant
is skills.
So the animals are rows in `totems`, and the class carries only the key.

`applyTotem()` runs in `composeClass`, straight after the MOS and on the composed
class for the same reason. The chosen row's skills are appended to `occ_skills`;
where the O.C.C. already has one **by name**, printed 96's *"special bonus of
+10%"* is added to that entry instead, and replaces the totem's own bonus for it.
The row's `bonuses` are summed through `sumBonusGroups`. `combineClasses` carries
the key across the merge, because it rebuilds from the race spread and a D-Bee
Tribal Warrior would otherwise lose the pick.

**The row is handed in by the caller**, because `compose.js` does no I/O:
`loadTotem()` in `_lib/class-loader.js`, `loadTotems()` for the audit page, and
the boot catalog in the wizard. It applies only when its slug is the one
`characters.totem` holds, and only on a class with the key.

**Its dice roll on their own.** The Bear's +1D4 P.S. is rolled from the row
alone into `S.totemAttrBonuses`, beside the race's and the occupation's rolls,
so a different animal re-rolls only its own - and `S.raceCls` never carries the
totem, so the race roll cannot count them twice.

**Unchosen is a warning**, `totem_unchosen`, and a stored slug the catalog no
longer has is `totem_unknown` - the MOS's two, for the MOS's reasons. The
Elemental Shaman has one of four *elements* instead (printed 65) - one class per
element since `BOOK-INGEST-AUDIT` F63 - and does not take the key; `from` must
say `"animal"` so it cannot borrow it.
