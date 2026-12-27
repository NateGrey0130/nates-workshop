# Book-ingestion batch — deferred code changes, 2026-08-28

> **Status lives under each finding, not in this header.** Every finding here
> carries its own dated outcome note beneath its heading; read to the next
> `###`. **`F3`'s schema half closed 2026-09-03 in PR #616** — the keep-dropping
> option, with the standing limitation written into `docs/known-limitations.md`
> where a reader of `gear` will meet it. It was the only finding on this menu
> ever taken in halves.
>
> **The closed findings are in git history, at
> `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md`.**
> They were moved to that file verbatim on 2026-09-16, with their headings,
> numbering and notes, and the file was deleted on 2026-10-22. This file keeps a
> one-line pointer per closed finding where its heading was, and each pointer
> names that command; it holds in full every finding whose own section records
> no outcome. A line number this menu cites in the closed file reads against
> that commit.
>
> **This header still states no overall verdict, and that is deliberate.**
> Several findings here close with a residue rather than a full stop: `F3` names
> the trigger that would reopen it, and `F11` records a `class-check` warning it
> decided against building and still thinks worth having. A one-word status
> would flatten those into *closed* or reopen them wrongly. Read the notes.
>
> **`F12`'s outcome note still says `F3`'s schema half is open, and it is not
> wrong.** It is a measurement dated 2026-08-31 and it stays as one, per this
> repo's rule that an audit file is a record. The same goes for the four class
> notes citing `F3`: *"`gear` has no shape for a vessel"* survived the closure,
> because what closed was a decision to keep dropping vessels rather than a
> change to the schema.
>
> **The one that misreads:** `F14`'s `Taken, 2026-08-31 (PR #434)` note sits
> below an inline `**F10 excluded this on a premise that is false.**` — a bold
> lead that a block-splitting scan mistakes for the start of a new finding,
> hiding the note behind it. It has produced a false "open" once. Read to the
> next `###`, not to the next bold line.
>
> **`F18` here is not `F18` anywhere else.** Six other menus in this repo carry
> one — `CLASS-AUDIT`, `INGESTION-AUDIT`, `REBUILD-AUDIT`, `HEALTH-AUDIT`,
> `SKILL-AUDIT` and `UI-AUDIT` — so cite a finding in this file by filename, and
> expect a tree-wide grep for a bare number to return mostly other menus'
> history. `F18`'s own note records how that was found.
>
> **This header no longer enumerates, and should not again.** Corrected
> 2026-09-03: the closed range it used to carry was wrong twice over — never
> extended when `F18` landed on 2026-09-02, and sweeping up `F3`, which had not
> then been fully taken. It also carried a re-verification date more recent
> than both errors, which is the part worth noticing: a count in a header is
> re-checked by hand or not at all, and the hand is what keeps missing.

Findings menu for the seven-book ingestion batch registered in
`BOOK-INGEST-QUEUE.md`. **This file holds code changes only.** Data — classes,
skills, spells, psionics, gear, `scripts/books.json` entries, class markdown —
ships with its own book, as it always has; nothing waits here for that.

A finding lands here when a book needs a mechanic the app cannot express, or
when the ingestion loop turns up a defect in the tooling rather than in the
data. The rule for the batch is: **import what the schema supports, record what
was dropped in the row's `extraction_notes`, file the gap here, keep going.**
Do not stop to implement.

Protocol is the usual one — see the `audit-menu` skill. Numbered `F1..Fn`,
`###` headings, one PR per finding, taken only when Nate names one, dated
outcome note appended under the finding in the same PR, merged on a separate
word. A finding is **audited when it is taken**: verify its premises against
current code before scoping, and lead with the corrections.

**One menu for the whole batch, not one per book.** The same missing mechanic
will turn up in more than one of these seven; add the new book's rows to the
existing finding rather than opening a second number for it.

## Findings

- **F1** — A numeric column is never checked against the page it cites — Taken, 2026-08-31 (PR #420). Posture held: advisory, log-only, exit code — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F1` heading.

### F2 — `skills.base` cannot hold a percentage derived from an attribute

`phase-world` printed 150 defines **Zero Gravity Movement & Combat** with a base
of *P.P. number x5%*, plus 4% per level. The per-level half fits; the base does
not. `skills.base` is `INTEGER NOT NULL DEFAULT 0` and every consumer treats it
as a fixed starting percentage, so there is nowhere to put a formula and no
runtime that would evaluate one.

This is the FIRST skill in the catalog whose base is attribute-derived, so
nothing here is a regression — the shape has simply never come up. Worth stating
because a `0` in that column already means something else: the schema comment
says *0 = non-percentile (W.P.s, hand to hand)*, and 336 rows rely on that
reading. Storing this skill at 0 makes it indistinguishable from a W.P.

**What the import did instead:** the row is imported with `base` 0 and the
formula written into `note`, and the class entries that grant it carry the same
sentence in `extraction_notes`. That is visible on the skill's own detail and
invisible everywhere a number is expected — the character sheet will show a
starting 0% for a skill the book starts at 40-50% for a typical P.P.

**Proposal, and it is deliberately the smaller of the two available.** Add a
`base_formula TEXT` column beside `base`, holding an attribute token and a
multiplier (`PP*5`), read by whatever derives a skill percentage. `base` keeps
its meaning for every existing row and stays the fallback when `base_formula`
is NULL. The alternative — making `base` a TEXT expression — touches every
consumer of a column 336 rows use and is not worth it for one row.

Two things to settle when this is taken, not before:

- **Where the evaluation lives.** `derive.js` turns class bonuses into numbers
  and already has the character's attributes; a skill's base is currently
  resolved in the catalog layer, which does not. Those are different places and
  the cheaper one may be the wrong one.
- **Whether one row justifies a column.** It is one row today. Palladium prints
  attribute-derived skills elsewhere (`Mutants in Orbit` is named on printed 151
  as the source of more space skills), so the honest answer is *probably more
  later*, not *definitely*. A second occurrence is a better trigger than this
  finding is.

**Taken, 2026-08-31 (PR #427), as proposed.** `skills.base_formula` holds an
attribute token and a multiplier - `PP*5` - consulted only when set, so `base`
keeps its meaning and stays the fallback for all 344 rows without one.

**The two questions this finding left open, settled.**

*Where the evaluation lives:* in the wizard, and it turns out there is only one
place it COULD live. The server never validates a skill percentage and
`leveling.js` advances from the STORED `pct`, so a skill's base is resolved
exactly once - at character creation, in `app.js`, where the attributes already
are. The pure half is `js/skill-base.js` so the smoke test can drive it off a
fixture; nothing server-side needed changing at all.

*Whether one row justifies a column:* on the evidence, yes, and for a reason
sharper than under-storage. Storing it at 0 was not merely lossy, it was
AMBIGUOUS - the schema comment defines `base` 0 as *non-percentile (W.P.s, hand
to hand)*, so a skill the book starts near 50% was indistinguishable from a
weapon proficiency. That is a wrong statement, not a missing one.

**One premise drifted:** the finding says *336 rows rely on that reading*. The
catalog is 345 skills now and **64** of them sit at base 0; every one of those
was checked and is a genuine non-percentile skill or is marked `Special`. This
is still the only attribute-derived base in the catalog.

**THE PICKER WAS A SECOND DISPLAY SITE AND THE TESTS COULD NOT SEE IT.** With
`resolveSkill` fixed, the class-skills row rendered correctly and the
related/secondary picker still read the raw `base`, so it showed an em dash -
telling a player that a skill they may take, and which the sheet then scores at
60%, has no percentage at all. Found in the browser, not by 1373 checks.

Verified end to end on a Cosmo-Knight, which grants this skill: at P.P. 12 the
class row reads 70% (60 derived, plus the class's printed +10%) and both picker
rows read 60%; at P.P. 18 it is 100%, at P.P. 3 it is 25%.

The grammar is one shape - `ATTR*N` - which is what was proposed and all one row
needs. A formula that does NOT parse falls back to `base` silently, which is
F8's shape, so the smoke test sweeps every `base_formula` any data script writes
and fails if one would not parse.

Five places per the `schema-change` skill: migration 042, the `CREATE`, a
guarded seed line, the `docs/operations.md` row, and the README data model. Plus
the catalogs `SELECT`, without which the column exists and never reaches the
app. Migration applied `--remote` and confirmed by asking
`schema_migrations`, then the data script.

Smoke 1364 -> 1373, regression 212 unchanged.

**Closed.**

**Reopened as a new finding, 2026-09-01. See F18.** The settled answer to *where
the evaluation lives* holds for the two DISPLAY sites this note found and misses
a third site that WRITES the number: `resolvePicks` in
`_lib/skill-picks.js` sets a spent pick's `pct` from the stored `base` alone, so
a skill gained after creation is stored at 0 and stays there. Nothing about the
column, the grammar, the fallback or the five places is affected - F18 is one
`SELECT` and one call, on a path this note did not look at.

**F18 was taken 2026-09-02 and that write path now resolves through
`skillBase()`**, so the paragraph above describes what was true between
2026-09-01 and then. This note's own measurements stand: the column, the grammar,
the fallback and the five places were never affected.

- **F3** — `gear` has no shape for a vessel, and this batch has 25 of them — Reopened and taken, 2026-09-07 (PR #787) - as the FIRST option, which the — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F3` heading.

- **F4** — The language-pick invariant matches on prose, and missed one of three — Taken, 2026-08-31 (PR #421) - as the ALTERNATIVE, because the primary — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F4` heading.

- **F5** — `attribute_dice` cannot say an attribute does not exist, and the app fills one in — Taken, 2026-08-31 (PR #423), as proposed. `attribute_dice` accepts the — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F5` heading.

- **F6** — `occ_related_skills` cannot express a per-category MINIMUM — Taken, 2026-08-31 (PR #428). Implemented as proposed - `occ_related_skills. — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F6` heading.

- **F7** — the save list is sixteen fixed fields, and a book bonus outside them vanishes — Taken, 2026-08-31 (PR #426), as proposed. `bonuses.saves.other` is a list of — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F7` heading.

- **F8** — a FIXED attribute value in `attribute_dice` is silently replaced by 3d6 — Taken, 2026-08-31 (PR #422), both halves. A bare integer in — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F8` heading.

- **F9** — a cross-category `only` pick silently loses the percentage printed beside it — Taken, 2026-08-31 (PR #424), the main proposal - with ONE GUARD THE PROPOSAL — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F9` heading.

- **F10** — an R.C.C. and an O.C.C. that are BOTH psychic keep only one block, and the race wins every tie — Taken, 2026-08-31 (PR #429). `mergePsionics` replaces the choice. Powers and — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F10` heading.

- **F11** — a class whose book says it REPLACES the race cannot say so, and `combineClasses` gives the race precedence in four places at once — Taken, 2026-08-31 (PR #430). Implemented as the finding's PRIMARY proposal: — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F11` heading.

- **F12** — a class note that records the app's limits ages badly, and nothing sweeps the citers — Taken, 2026-08-31 (PR #432), all three parts, postures as written. Part 1 — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F12` heading.

- **F13** — ten published classes carry a doubled apostrophe in their stored markdown — Taken, 2026-08-31 (PR #433), posture as written - diagnosed first, then a — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F13` heading.

- **F14** — a race and an occupation that BOTH state magic keep only one block, and the occupation wins every time — Taken, 2026-08-31 (PR #434). `mergeMagic`, on F10's rules, sharing its union — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F14` heading.

- **F15** — the Crazy allows two psionic categories that do not exist, so its three starting picks have no legal pool — Taken, 2026-08-31 (PR #435), as proposed - one class, one data script, no — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F15` heading.

- **F16** — a psionic grant cannot exclude a power, and one class's book does — Taken, 2026-08-31 (PR #436), the PRIMARY proposal, posture as written - no new — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F16` heading.

- **F17** — the Crazy's I.S.P. formula is short of both its book and its own note — Taken, 2026-08-31 (PR #437), as a sweep first and then a one-class fix. — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F17` heading.

- **F18** — a skill's base percentage is resolved on the SERVER too, and that path never reads `base_formula` — Taken, 2026-09-02 (PR #590). Posture kept: the write path only, no new gate, — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F18` heading.

- **F19** — the citation check searches the catalog's category prefix as part of the name, and 213 of its 216 warnings are its own — Adjusted 2026-09-03 — both were read, and only one of them is a data — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F19` heading.

- **F20** — two name matchers, one of them shared and tested, and `drift-check` uses the other — Taken, 2026-09-03 (PR #614). Posture held: advisory only, exit code untouched, — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F20` heading.

- **F21** — `catalog-diff` cannot match a prefixed catalog row from the name its book prints — Taken, 2026-09-03 (PR #617), as proposed, both halves. The de-prefixed — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F21` heading.

- **F22** — a spell or psionic power with no description is a stub nothing counts, and the codex is the page it shows up on — Taken, 2026-09-06 (PR #774). Leading with the corrections, because the — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F22` heading.

- **F23** — an O.C.C. whose skills are ANOTHER O.C.C.'s, and a skill grant that picks CATEGORIES rather than skills — Taken, 2026-09-07 (PR #794), posture as written - a new grant block and a — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F23` heading.

- **F24** — a book that ROLLS one of four psychic profiles: the powers fit, the RELATED-SKILL COUNT does not — Taken, 2026-09-07 (PR #789). Part (a) only, as written. (b) and (c) stand — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F24` heading.

- **F25** — a class whose book defines it AS another class, and nothing records that the two must stay identical — Taken, 2026-09-07 (PR #785). Posture honoured: assert, do not model. — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F25` heading.

- **F26** — one spell, two traditions, two costs, and one row — Taken, 2026-09-08 (PR #815), as the smaller option - `spells.same_spell_as` — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F26` heading.

- **F27** — `class-check` does not validate skill names inside an MOS option, and they fail silently — Taken, 2026-09-08 (PR #812). Both of the questions this finding left — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F27` heading.

- **F28** — the coverage ledger checks five catalogs and there are six, so no vessel's citation is verified — Taken, 2026-09-08 (PR #813) - filed and taken in one change, on the — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F28` heading.

- **F29** — `Air: Sonic Blast` and `Sonic Blast` look like one spell twice, inside the Book of Magic — Taken, 2026-09-15 (PR #1072). ANSWERED BY READING THE TWO PAGES, AND THE — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F29` heading.

- **F30** — a cached page can be WELDED across the gutter, and nothing detects it — Taken, 2026-09-08 (PR #830). Detect and warn, as proposed. Nothing repairs — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F30` heading.

- **F31** — four chassis of one O.C.C. cannot be `variants`, because a variant may not add a skill — Taken, 2026-09-08 (PR #834). The mechanism only, on Nate's decision. The — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F31` heading.

- **F32** — `attribute_requirements` holds MINIMUMS only, and a book's MAXIMUM inverts silently — Taken, 2026-09-08 (PR #824). `attribute_maximums` exists, and the class that — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F32` heading.

- **F33** — the gear catalog holds the same item twice under two slugs, and no single detector finds them — Taken, 2026-09-08 (PR #825). Posture as proposed - reporting, plus a — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F33` heading.

- **F34** — the literacy placeholder is guarded and the LANGUAGE placeholder is not, so the same mistake fails on one and ships on the other — Taken, 2026-09-08 (PR #832). Both halves in one PR, as the finding insists - — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F34` heading.

- **F35** — `class-import` tells you to strip a prefix the catalog requires, and the advice produces the exact bug it warns about — Taken, 2026-09-08 (PR #823). Documentation only, on one skill file, — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F35` heading.

- **F36** — a text-layer page can be corrupt at the GLYPH level, and the damage is not where the tell is — Taken, 2026-09-08 (PR #833). Both halves - the detector and the rule. It — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F36` heading.

### Premise audit of F30-F36, 2026-09-08 - read this before taking any of them

**All six of F30-F35 went through `audit-premise-auditor` BEFORE any was
implemented**, which is what `book-survey` §8 asks for when the session that
wrote a proposal is the session about to build it. **Seven claims did not
survive**, and the corrections are already made in place above rather than only
recorded here - a wrong sentence should not stand in the file at all. This
section holds what the corrections do not: the scope changes, and the two
proposals that are now different work than they said.

The auditor checked **41 premises and could not settle 2**: F33's claim that
three detectors were written and run this session, whose code is in no commit,
and F35's claim about "the three classes the original sentence says it cost",
which is a historical statement inside `class-import` and unverifiable from the
current tree. Both stand as unverified rather than as facts.

**F30 - the premises hold and the code block does not.** The algorithm claim is
right, both pages are right - re-derived without using the finding's own page
numbers - and the de-welded `Money:` line checks out. But the detector snippet
as written flags **82 of 194 pages**, because it collects lines from every block
inside the clip rather than the block's own. Restricted to a block's own lines
it flags 14; restricted further to blocks **at least 0.75 of the page width**,
which is `read-columns.py`'s own `wide` test, it flags exactly **2 - p043 and
p059**. **The wide filter is not optional**, and without it the finding's own
"an empty list on a clean book is the point" is false on the first book it runs
against. Two smaller corrections: the cache files are **still welded today** -
the de-welding happened in the reading, not in the cache - and they are not
"normal-length files", being 30 and 10 lines against a 96-line median.

**F31 - half of what it asks for already exists, built by this same menu.**
`related_skills_count` is implemented on an **ability grant** in
`js/parser.js`, with a comment naming `BOOK-INGEST-AUDIT.md F24`, and F24's
outcome note records the server change and production composing it. So "change
the related-skill count" is already expressible; what is not expressible is
doing it *in a variant*. **The proposal's `related_skill_count` is one character
from the existing `related_skills_count` and means the same thing** - that
collision is a decision to take deliberately, not to discover afterwards.
Verified by hand rather than taken from the audit report:
`grep -n related_skills_count apps/character-creator/js/parser.js` returns
lines 1619, 1624, 2309, 2310 and 2311 - the ability grant that applies it and
the validator that type-checks it, read 2026-09-08.

Two files the proposal names need no edit at all. **`sheet.js` has nothing to
touch**: its own comment says the class "comes with the character now, already
resolved to this character's variant", and it references neither `applyVariant`
nor the skills blocks. **`compose.js` needs no edit either**, because it already
runs `applyVariant` before `combineClasses`, so a union performed inside
`applyVariant` is upstream of it. And `class-check-lib.mjs`'s `KNOWN_KEYS` is a
set of **top-level class keys**; variant sub-keys are validated in `parser.js`
and adding them there does nothing. Everything else in F31 verifies, including
both `docs/leveling.md` quotes and the book quote.

**F32 - the premises hold.** Only line numbers drift, and one distinction is
worth carrying into the work: the `app.js` code the finding cites is the
**warning** panel, which lets a player carry on; the actual gate is
`validate-character.js`, which the proposal already names. No ceiling mechanism
exists anywhere - `attribute_maximums` and `maximums` return nothing across
`apps/`, `scripts/`, `.claude/` and `db/`.

**F34's data half shrinks from fifteen to nine, and six become a decision.** See
the corrected text above. The check half is unaffected and still goes red the
moment it is added, so the two halves must still ship together.

**F33 gained its sizing for free**, which the finding called step one of taking
it. Published classes citing each slug, `--remote`:

| slug | citers | | slug | citers |
|---|---|---|---|---|
| `huntsman-armor` | 4 | | `huntsman-plate-padded-armor-non-environmental` | **0** |
| `portable-language-translator` | 10 | | `language-translator-portable` | 1 |
| `large-flashlight` | 5 | | `flashlight-large` | 1 |
| `bio-comp-system` | 8 | | `bio-comp-monitor` | 1 |

Three of the four pairs have an obvious loser, and one - the huntsman pair - has
a zero-citer row, which is the cheapest possible merge. **A warning for whoever
runs that sweep**: `new RegExp('\\b' + slug + '\\b')` written through the Bash
tool collapses its double backslash and reports 0 citers for everything. Use
`String.includes`.

**What cites these findings**, because `scripts/audit-citations.mjs` sees class
`extraction_notes` **only** and will under-report: F30 is cited by
`fq-gb-reloader`, F32 by `fq-deep-intel-agent` and `fq-glitter-girl-pilot`. By
hand, the rest are cited in `docs/surveys/free-quebec.md`, in
`BOOK-INGEST-QUEUE.md`, and in six data scripts under
`apps/character-creator/db/`. **`BOOK-INGEST-QUEUE.md` also carries a per-finding
STATE outside this menu** - it says F30 and F31 are pre-authorized for
implementation - which is the shape `audit-menu` warns about, a finding's status
living somewhere the finding does not.

**And a note on citing these by bare number**: a tree-wide grep for F30 through
F35 returns mostly `UI-AUDIT` F30 and `INGESTION-AUDIT` F32, F33 and F34. This
menu's own header already says to cite by filename, at line 31; here is the
case for it. <!-- claim-ok: this file's own header, not another file -->

## Filed while taking F32, 2026-09-08

- **F37** — migration 049 never records itself, so `drift-check --remote` reports a false drift forever — Taken, 2026-09-08 (PR #826). `drift-check --remote` now reports NO — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F37` heading.

- **F38** — one real duplicate scores 0.667 against a 0.7 threshold, and the names cannot settle it — CLOSED WITHOUT BEING TAKEN, 2026-09-08 (PR #829). The measurement this — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F38` heading.

## Filed while reviewing the OCR pipeline, 2026-09-08

- **F39** — §0b's DPI paragraph and §0c's framing together read as "a render only helps a text layer", and the case that disproves it is a SCAN — Taken, 2026-09-08 (PR #836). Posture held: documentation only - two prose — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F39` heading.

- **F40** — a Triax cybernetics row cites printed 153 and the book prints it on 154 — Taken, 2026-09-08 (PR #837). Posture held: a data fix, no schema change and — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F40` heading.

### F41 - the 24 gear rows that are really vessels span FIVE books, so the backfill is a book job and not a data script

**This is `F3`'s deferral, finally given a number.** That finding's 2026-09-07
note (line 430 of this file) says the 24 prose rows are *"the backfill a future
`vehicles` table would start from"* and that *"backfilling them is its own job
with its own decisions, chiefly what happens to the class equipment lists that
reference those gear slugs."* It named work and filed nothing, which is the shape
`audit-menu` now calls out. The decisions are settled below; the work is not
started.

**Filed while building the gear-and-vessels sequence** (PRs #848-#854), which put
readers on both catalogs and made the split visible: the codex now shows some
vessels in its Gear tab and some in its Vessels tab, and
`docs/plans/21-gear-and-vessels.md` says so under *What is NOT verified* rather
than hiding it.

**The measurement that re-scoped this.** All figures `--remote`, 2026-09-09:

| | |
|---|---|
| `gear` rows with `category = 'vehicle'` | **69** |
| of those, carrying `Main Body` in the description | **24** |
| the rest - stubs, mounts, worn kit | **45** |
| the 24 with a mechanically parseable `M.D.C. by location:` list | **7** |
| the 24 with M.D.C. buried in narrative prose | **17** |
| **distinct source books across the 24** | **5** |
| of the 24, carrying `Web reference (not book-verified)` | **1** |

```
node scripts/q.mjs --remote "SELECT source_book, count(*) AS n FROM gear WHERE category = 'vehicle' AND description LIKE '%Main Body%' GROUP BY source_book ORDER BY n DESC"
```

Wormwood 9, Juicer Uprising 7, Rifts Ultimate Edition 6, Phase World 1, and one
row with no book behind it at all.

**Why that changes the shape of the work.** The estimate this started from was
"a data script over 24 rows". It is not one, for two reasons and the second is
the serious one:

- **The prose is not uniform.** `glitter-boy-power-armor` reads *"M.D.C. by
  location: main body 770, head 290, arms 270 each, legs 450 each, hands 100
  each, rail gun 175, reinforced pilot compartment 150"* - transcribable.
  `battle-saint`, `battler-parasite` and `beetle-parasite` bury their numbers in
  narrative. Only 7 of 24 are mechanical.
- **The source would be a paraphrase, not a book.** Those descriptions were
  written by earlier import sessions reading the books. Deriving structured
  combat numbers from them is the thing this repo's ingestion discipline exists
  to prevent, and `book-survey` §8's batch protocol is one session per book.
  Twenty-four rows across five books is **five book sessions**.

**Proposal:** take this as **five book sessions, one per book**, not as one data
script - Wormwood, Juicer Uprising, Rifts Ultimate Edition, Phase World, and a
sixth decision for the web-sourced row. Each session re-reads its own book for
the vessels among these 24, writes `vehicles` + `vehicle_locations` +
`vehicle_weapons` rows the way the Triax and Free Quebec vessel imports already
do, and points the surviving gear row at the new vessel. **Posture: no schema
change from a book session** - see the decided half below, which is the one
schema change and belongs in its own PR ahead of them.

**The 45 are NOT part of this and should not be re-proposed.** They are not thin
vessels, they are **not vessels**: `riding-horse` is *"A trained riding horse."*,
`hovercycle` is *"the unspecified one a class list names"*, and
`wilk-s-jet-pack` and `tw-wing-board` are worn kit. A stub in `gear` reads as a
stub; a stub in `vehicles` reads as a vessel somebody failed to finish. Several
also carry `Estimate - no published price found`, and the README's estimate rule
(under *A third tier, for what nothing publishes*) forbids an estimated row
carrying M.D.C., damage or an A.R. at all - `samas-power-armor` is one of those,
so it could not be given a stat block even if somebody wanted to.

### The citation decision, which Nate settled on 2026-09-09

**Decided, so no book session re-litigates it: the gear row SURVIVES as the
citation target and points at the vessel.** Recorded here so it is not
re-proposed.

The problem it answers: `catalog_redirects` cannot express a cross-catalog move.
`db/schema.sql` comments its `to_id` column as *"row in that catalog's table"*,
and five query sites resolve a gear slug through it - `items.js`,
`characters/[id].js`, `characters/[id]/items/[itemId].js`,
`campaigns/[id]/items.js` and `campaigns/[id]/ask.js` - every one hard-coding
`catalog = 'gear'`:

```
grep -rn "catalog_redirects" functions/api/character-creator/ --include=*.js
```

So a row that simply LEFT `gear` would leave its class equipment citations
resolving to nothing, silently, in the wizard. Of the 13 slugs cited by class
markdown, 5 are among the 24 movers and carry 14 references; the heavy citations
- `hovercycle` at 21 classes, `riding-horse` at 12 - are all on rows that are
not moving.

The alternative, teaching the class format a vessel reference, was weighed and
declined: it touches the format and the wizard's resolution to buy honesty about
a row that the pointer already records.

**That needs one column - `gear.vehicle_slug`, a nullable pointer - and it is a
schema change, so it is NOT part of any book session.** It should land in its own
PR **before** the first of them, or the sessions have nothing to point at.

**Do not build that column before there is a vessel to point at**, either. A
pointer nothing uses is the silent-storage failure `F3`'s own closure declined
when it rejected the JSON option. The order that works is: the column and its
rendering in one PR, immediately followed by the first book session.

**Evidence:** the counts above are `scripts/q.mjs --remote`, run 2026-09-09, and
the command for the book split is quoted in full. The five-query-site claim is
the grep quoted directly above it, run the same day. The `to_id` wording is
quoted from `db/schema.sql`, which was read rather than recalled.
`docs/plans/21-gear-and-vessels.md` was written in PR #854 the same day and
carries the same figures.

**Confidence: high on the numbers, medium on the estimate of five sessions.**
The row counts, the book split and the query sites were all measured. What is not
measured is how much of each book still needs reading: Juicer Uprising, Phase
World and Rifts Ultimate Edition all have OCR caches present (`drift-check
--local`, 2026-09-09, reports 16 of 18 registered books cached), so a session
may find the pages quickly. **What would raise it:** open one book - Juicer
Uprising has the largest single share at 7 - and see how many of its rows have a
printed location block the cache can be read from.

**Ongoing cost: none once done, and that is the argument for doing it.** This is
a one-time correction that ends with 24 fewer rows in the wrong table and the
codex no longer splitting vessels across two tabs. The pointer column is one
nullable column with one reader. **The cost of NOT doing it is also small and
should be stated honestly**: the split is cosmetic, the data is present and
correct where it sits, and every one of those 24 rows renders its full prose in
the codex's Gear tab today. This finding is not urgent and says so.

**Taken for JUICER UPRISING, 2026-09-09 — one of the five book sessions this
finding proposes, not the whole of it.** Four books remain: Wormwood 9 rows,
Rifts Ultimate Edition 6, Phase World 1, and the one row with no book behind it.
Read under this heading rather than anywhere else for where it stands.

**The posture held.** The gear rows stayed, all seven of them, keeping their
slug, price, category and prose; each gained a `vehicle_slug` pointer. No schema
change came out of the book session — `gear.vehicle_slug` is migration 053 and
landed in its own PR ahead of it, which is what this finding asked for and what
`book-survey` section 8 requires of a book session.

**The premise audit did not happen the way `audit-menu` prescribes, and saying
so is the point.** The `audit-premise-auditor` subagent was launched first and
**stalled** — ten minutes in it had loaded its protocol and done nothing else —
so it was stopped and the premises were checked by the same session that then
implemented them. That is precisely the conflict the subagent exists to break,
and it was not broken. The corrections below are therefore worth less than they
would be from a cold reader.

**Two premises did not survive, both in the direction of less work:**

<!-- claim-ok: quoting the premises this note corrects -->

- This finding says **"only 7 of the 24 have a mechanically parseable `M.D.C. by
  location:` list"**. That was measured against the PARAPHRASE in the gear
  descriptions, repo-wide, and it understates this book badly: read from the
  book itself with `scripts/read-columns.py "<pdf>" 78 89` on 2026-09-09, **all
  seven** Juicer Uprising vessels carry a printed `M.D.C. by Location:` block.
  Nothing here had to be inferred. The figure may still hold for the other four
  books; it was not re-measured for them.
- This finding says the citation problem covers **"5 [of the 24] ... carrying 14
  references"**. For this book it is **one row**: `road-boss-motorcycle`, cited
  by two published classes. The other six are cited by nothing
  (`node scripts/q.mjs --remote`, joining `imported_classes.markdown`,
  2026-09-09). The decision to keep the gear row was still the right one — that
  one row would have broken silently — but the risk here was narrower than this
  finding implies.

**Premises that held:** 7 gear rows carrying `category = 'vehicle'` and this
book's `source_book`; `page_offset: 1`, confirmed the free way `book-survey`
section 0d prescribes, by reading the folio printed on the page — cache p84
carries printed 83; and **zero** Juicer Uprising vessels already in `vehicles`,
so this was a clean import rather than a merge.

**What shipped** (`zzzzzzz-ju-vessels-p077-088.sql`): 7 vessels, 43 M.D.C.
locations, 21 weapon systems, and 7 gear rows pointed at them. Seven z's because
`zzzzzz-vehicle-class-vocabulary.sql` asserts a vessel count of 127 and would be
falsified by these rows landing before it.

**The strongest evidence in the import is a coincidence nobody arranged.** Every
price was read off the book before the catalog was consulted, and all seven match
the `gear.cost` an earlier session stored — including `road-boss-motorcycle` at
**90,000**, which is the stripped price rather than the 200,000 armed one, so
that session applied the same low-end-of-a-range convention `gear.cost`
documents. Seven independent confirmations that the transcription is right,
which is what `book-survey` section 0c means by using the rows you already have
as a check on the reading.

**`ju`'s OCR cache was not used, and that is now recorded where a reader will
find it.** `book-survey` section 0b names it by slug as one of the caches built
by throwaway code, and reading it confirms the description: raw
`page.get_text()`, columns welded across the gutter, prose from both columns
interleaved line by line. Its manifest carries no `welded_pages` or
`corrupt_pages` key, which is the tell. `read-columns.py` reads the same pages
cleanly off the PDF. **The cache was left as it is** — rebuilding it is not this
finding's business and would have been a change made from a book session.

**One disagreement found in passing and not acted on:** the `ju` cache manifest
records `printed_pages: 160` where `scripts/books.json` records **159**. Neither
was used for anything here — the offset came from the folio — and it is filed
nowhere yet.

**The NG-JK1 is one row, not two.** The book prints one entry describing two
models with the heavier JK1B's figures in parentheses throughout. Nate settled
the shape on 2026-09-09: one vessel for the JK1A, the B figures in each
location's `mdc_note` and its price in `cost_note`. A second row would have
duplicated nine locations and five weapon systems to change nine numbers.

**Taken for WORMWOOD, 2026-09-09 — the second of the five book sessions, and it
shipped TWO vessels where this finding counts nine.** Three books remain: Rifts
Ultimate Edition 6 rows, Phase World 1, and the one row with no book behind it.

**The scope changed, and the book changed it.** This finding's Wormwood share
was measured with `category = 'vehicle' AND description LIKE '%Main Body%'`, and
that filter is wrong in BOTH directions here:

<!-- claim-ok: quoting the premises this note corrects -->

- **It includes eight rows that are living monsters.** The shock parasites —
  `battler-parasite`, `tick-parasite`, `beetle-parasite`,
  `monster-worm-parasite`, `tangle-worm-parasite`, `krikton-flailer`,
  `krikton-leaper`, `krikton-battle-wagon` — each print their own `Class:` line
  in the book, and all eight read `Class: Wormwood organism: <name> Parasite.`
  The two machines read `Class: Magic symbiotic war machine.` That is the same
  field `vehicles.vehicle_class` exists to hold, and the book fills it in
  differently for the two groups. Measured by grepping `^Class:` across cached
  printed 101-108 on 2026-09-09: eight hits, eight organisms, no exception.
- **It excludes `battle-saint-orb`, which IS one of these machines.** Its gear
  description says "M.D.C. is the pilot's own hit points or M.D.C. times 10"
  where the battle saint's says "main body", so the `LIKE` missed it. The book
  prints `M.D.C. by Location: Main Body` for the orb on printed 94, under the
  same `Class:` line as the saint. **So one of the two rows shipped here is not
  among this finding's 24**, and the count of movers is 23 + 1 rather than 24.

**This finding says `battle-saint`, `battler-parasite` and `beetle-parasite`
"bury their numbers in narrative".** Two of those three are counterexamples: both
parasites carry a full comma-separated per-location list in the gear description,
differing from the seven this finding counted only in the header phrase —
`M.D.C.:` rather than `M.D.C. by location:`. Across all 24 rows that shape holds
for **8 more**, and every one of the 8 is Wormwood, so `"17 with M.D.C. buried in
narrative prose"` is overstated by eight. **`battle-saint` is the real
exception, and for a reason this finding does not anticipate** — see the M.D.C.
paragraph below. (`node scripts/q.mjs --remote`, 2026-09-09.)

**The premise audit happened the way `audit-menu` prescribes this time**, which
the Juicer Uprising note above records it did not. `audit-premise-auditor` ran to
completion before any file was written, checked seven claims plus the posture,
and found three disagreements — the paraphrase-side count above, the closed
`vehicle_class` vocabulary, and that `scripts/read-columns.py` cannot read this
book. It reached the parasite problem from the gear rows alone and correctly
refused to open the PDF. **The decisive evidence is the book's own `Class:`
field, which only the implementing session could see**, so the two passes found
the same boundary from opposite sides — which is the point of running both.

**The eight parasites stay in `gear`, and that was already Nate's call.** The
`ww` survey's ledger records it under 2026-08-27: *"The 8 parasites ARE gear —
overriding this survey's first recommendation ... on the grounds that Ride Giant
Parasites and Summon and Command Parasites make them player-reachable."* Moving
them would reverse a settled decision, which is the failure `audit-menu`'s
subject grep exists to catch. The mechanical reason is stronger than the
taxonomic one: `vehicles` has nowhere to put a Horror Factor, an I.Q., attacks
per melee, save-vs-magic bonuses, prowl and climb percentages, or
bio-regeneration, and every parasite entry carries most of those. Importing one
would DROP them, which is worse than the cosmetic split this finding set out to
fix.

**The posture held.** Both gear rows kept their slug, prose and NULL price and
gained a pointer; no schema change came out of this session. It cost nothing
here, unlike the Juicer Uprising import: **no Wormwood gear slug is cited by any
class markdown at any status**, so nothing would have broken either way. The 45
were not touched or re-proposed.

**NO M.D.C. FIGURE EXISTS FOR EITHER VESSEL, and that is the book's answer
rather than a failed extraction.** A battle saint's main body is "equal to the
pilot's hit points/M.D.C. x 20" and every other location is a percentage of it;
the orb is x 10. So `mdc_main_body` is NULL on both rows and all six
`vehicle_locations.mdc` are NULL with the formula in `mdc_note`. **Nothing had
to be widened**: `vehicle_locations.mdc` comments itself *"NULL where a book
prints a formula"*, so migration 048 anticipated this three weeks before anyone
needed it. A reader who wants a number gets the book's own worked examples from
the notes — a pilot with 32 hit points instills 640 in a saint and 320 in an orb.

**What shipped** (`zzzzzzz-ww-vessels-p093-095.sql`): 2 vessels, 6 M.D.C.
locations, 4 weapon entries, 2 gear pointers. Seven z's to sort after
`zzzzzzz-ju-vessels-p077-088.sql`, whose readback asserts a global pointer count
of 7 and would be falsified by these two landing first.

**Every figure was read from the book and then confirmed against a RENDER.**
`ww` is a scan, so `scripts/read-columns.py` is unavailable — it needs a text
layer. The cached OCR of printed 93-95 was read first, then all three pages were
rendered at 200 dpi and read again; **they agree character for character on
every number in both entries**, which is a better result than this book's cache
had any right to give, since its manifest carries no `welded_pages` or
`corrupt_pages` key. The offset was confirmed the free way `book-survey`
section 0d prescribes and got three confirmations rather than one: the renders of
93, 94 and 95 each carry that folio at the foot of the page, so `page_offset: 0`
as `scripts/books.json` records. **The `ju` manifest disagreement does not recur
here** — `.cache/books/ww/manifest.json` and `scripts/books.json` agree on both
`page_offset: 0` and `printed_pages: 159`.

**There was no price cross-check to be had.** The Juicer Uprising import's
strongest evidence was seven printed prices matching seven stored ones. Wormwood
prices nothing — it runs on barter, and the Priest of Light O.C.C. prints
*"Money: Not applicable"* — so `cost` is NULL on every row on both sides and
there is nothing to agree. The confirmation here is the render instead.

**A spell list went into `vehicle_weapons`, and it is the one judgement call
worth flagging.** Neither machine has a weapon system; each has a melee list and
a `Magic Powers of Note:` list it casts a fixed number of times a day. Both are
`vehicle_weapons` rows with a `note` saying what they are — the convention the
Free Quebec import set for `Hand to Hand Combat` and `Combat Bonuses`. The spell
list is the only ranged offense either vessel has, and the alternative was
leaving it in description prose, which is the shape this finding exists to get
structured numbers out of. **The ordinals are this file's, not the book's**,
which is a departure from every other vessel script here and is said so in the
file.

**One correction filed in passing, in the same PR:** `docs/surveys/ww.md` cited
the Priest of Light's `Money:` line as printed 52. It is printed **54** — cached
`p054.txt` line 70, read 2026-09-09. The gear rows had it right all along.


**Taken for RIFTS ULTIMATE EDITION, 2026-09-09 — the third of the five book
sessions. It shipped FIVE vessels where this finding counts six, and it filed
three findings on the way.** Two books remain: Phase World 1 row, and the one row
with no book behind it.

**The count was wrong again, in both directions again.** This finding's RUE share
comes from `category = 'vehicle' AND description LIKE '%Main Body%'`, which
returns six. The book's `Common Vehicles` section on printed 266-267 is **five
machines and a jet pack**, and the filter:

<!-- claim-ok: quoting the premises this note corrects -->

- **includes `wilk-s-atv-transport-vehicle`, which is not a machine.** It is the
  Mountaineer ATV's stat block under a name assembled across a page break. `F43`.
- **includes `northern-gun-sky-king`, which this book does not print.** It is in
  the ORIGINAL core book, at the row's own stored 130. `F43`.
- **misses seven rows**, four of them the same five machines stored under a
  second slug: `speedster-hovercycle`, `big-boss-atv`, `mountaineer-atv`,
  `a-t-v-speedster-hover-cycle`. The `LIKE` selected the prose-rich copy of each
  machine rather than the book-correct one — the same asymmetry the Wormwood
  note records.

**The measurement to carry forward: `LIKE '%Main Body%'` has now been wrong for
all three books it has been tested against.** It counted 7 for Juicer Uprising
and understated the mechanical share; 9 for Wormwood where 2 were vessels; 6 here
where 5 are. It is a prose-shape filter, not a vessel test.

**Three findings came out of reading the book, and none of them was fixed here.**
`F41` is about moving vessels; rewriting catalog values from a book session is
not something this finding asked for:

- **`F42`** — six rows carry FIRST-EDITION M.D.C. under a RUE citation, and ten
  published class references point at them. Every divergence lands exactly on
  the older printing.
- **`F43`** — the two rows above, citing RUE for machines it does not carry.
- **`F44`** — `findDuplicates` scores two of the three duplicate pairs at 0.500
  and 0.333 against a 0.7 threshold, because `normaliseName` splits `A.T.V.`
  into three tokens.

**Filing three findings inside a take is this finding's own precedent** — `F41`
was itself filed while building the gear-and-vessels sequence, in the PRs that
shipped it. They ride in this PR rather than a separate one because a stacked PR
dies here when its base is deleted.

**THE PRICE CROSS-CHECK PASSED AND WAS WRONG, which is the most useful thing this
session learned.** The Juicer Uprising note above calls seven matching prices
*"the strongest evidence in this file"*, and `book-survey` section 0c prescribes
exactly that check. Here all six prices matched RUE and **six of six rows were
still wrong**, because RUE's errata moved the M.D.C. and left the prices alone.
A price agreeing across two editions says nothing about a combat number. `F42`
carries the table.

**The posture held.** All eight pointed gear rows kept their slug, prose and
values — including the four wrong ones, deliberately, so `F42` stays visible
rather than being quietly resolved by a session that had no mandate to. No
schema change came out of this session.

**Every gear row naming a machine points at that machine's vessel — eight rows,
five vessels.** A departure from the two earlier imports, where each vessel had
exactly one gear row, and it is what makes the duplication legible rather than
hidden. `wilk-s-atv-transport-vehicle` gets no pointer even though its figures
are the Mountaineer's, because its NAME is what `F43` disputes.

**What shipped** (`zzzzzzzz-rue-vessels-p266-267.sql`): 5 vessels, 11 M.D.C.
locations, 7 weapon entries, 8 gear pointers. Eight z's to sort after
`zzzzzzz-ju-vessels-p077-088.sql`, whose readback asserts a **global** pointer
count and would be falsified by these landing first.

**Read twice, because this one is a scan.** `rue` is `text_layer: false`, so
`scripts/read-columns.py` is unavailable exactly as it was for Wormwood. Every
figure was read from the cached OCR of printed 266-267 and confirmed against a
200 dpi render of both pages, with 500-600 dpi crops for the three numbers `F42`
turns on. The offset was confirmed the free way `book-survey` section 0d
prescribes — both renders carry their folio — so `page_offset: 3` as the
registry records, and the cache manifest agrees with it on `printed_pages` too.

**One printed value is missing from the book and is stored as missing.** The
Highway-Man's line reads `M.D.C. by Location: Main Body: 75, Tires (2)` and
stops; the motorcycle illustration overlaps where the number belongs, a 600 dpi
crop shows no digit under the art, and the OCR renders the same truncation. Its
`mdc` is NULL with the reason in `mdc_note`. Every other vehicle in the section
prints its tire figure.

**One readback was wrong on first apply** — `their weapon entries` asserted 8
against a file containing 7. Re-derived by counting the `VALUES` rows in the
file, which is the distinction the Juicer Uprising session got wrong three times.

**The premise audit ran to completion and found the edition mismatch from the
gear rows alone**, before the book was opened for it — it noticed that every
non-M.D.C. field matched RUE and inferred a different printing. Confirming that
against the original core book, and finding the Sky King's stat block there, was
this session's work. The two passes met in the middle, which is the shape the
Wormwood note describes.

**Taken for PHASE WORLD, 2026-09-09 — the fourth of the five book sessions, and
the first where this finding's count was RIGHT.** One row remains: the
web-sourced `glitter-boy-power-armor`, which is a decision rather than a book
session.

**One row, one vessel, and no correction to make.** `psionic-power-armor` is the
only `category = 'vehicle'` gear row citing this book — checked without the
`LIKE '%Main Body%'` filter as well, since that filter missed rows in two of the
three books before this one, and the wider query returns the same single row
(`--remote`, 2026-09-09). Saying so plainly matters: three consecutive
corrections would otherwise leave the next reader assuming a fourth.

**It is a machine by the test the Wormwood session established.** The book's own
`Class:` line reads `Psionic Assault Exoskeleton`, and the entry carries a crew,
a power system, a market cost and six numbered weapon systems. Nothing in it has
a Horror Factor or an I.Q., so nothing `vehicles` cannot hold would be dropped.

**THE STORED FIGURES WERE RIGHT ON THE FIRST READING — the first time in this
sequence.** The gear row holds `mdc = 210` and `cost = 4000000`; the book prints
`** Main Body - 210` and `Market Cost: Mark V: Four million credits. Mark X:
Eight million credits.` Both were read off the book before the catalog was
consulted, and the 4,000,000 is the low end of the two-model range, which is the
convention `gear.cost` documents.

**And this is not the evidence `F42` discredited.** That finding showed six RUE
rows whose PRICES matched RUE exactly while every M.D.C. came from an earlier
printing, because the errata moved combat numbers and left prices alone. Here
the M.D.C. matches as well, which is the check that actually bears weight, and
Phase World has had no second edition for a figure to drift between.

**Two models, one row**, on the shape Nate settled for the NG-JK1 in the Juicer
Uprising session. `Model Type: NF Model V or X (identical except for the
contragravity flight system)`, and the book prints ONE M.D.C. table for both:
the models differ in flight, weight, power system and price only. So the X's
figures ride in `speed_air`, `weight_tons` and `cost_note`. It applies more
cleanly here than it did there — the JK1B changed nine location values and still
got one row, where the Model X changes none.

**The ordinals are the book's, for the first time in this sequence.** Phase World
prints `Weapon Systems` numbered 1 through 6, so they are transcribed rather than
invented — unlike the Wormwood and RUE scripts, which had to number their own
because those books print prose. Entries 5 and 6 are not guns and say so in their
`note`, on the Free Quebec convention.

**THE CACHE WELDS PRINTED 129, AND THE RENDER IS WHY THAT DID NOT MATTER.** On
that page `Speed:` and `Running: 100 mph` from the left column interleave line by
line with `Flying:`, `Range:` and `Statistical Data:` from the right:

<!-- claim-ok: quoting the cache's own welded output -->

```
Speed: Statistical Data:
Running: 100 mph (160 km) maximum; the act of running Height: 9 feet (2.7 m)
```

That is the corrupting read `book-survey` section 0b names, in the same page that
carries the M.D.C. block. The figures happened to be separable by eye and would
not be in general. A 200 dpi render of all three pages separates the columns and
confirms every value. **The `phase-world` manifest carries no `welded_pages`
key**, so nothing warned about this — the same tell the `ju` and `ww` caches
gave, and the reason a render is not optional on a book cached before that
detector existed.

The offset was confirmed the free way section 0d prescribes and got three
confirmations: the renders of printed 128, 129 and 130 each carry that folio, so
`page_offset: 0` as `scripts/books.json` records. Zero is the awkward case
section 0d names, because there is no offset left to explain a wrong page with.

**The page citation was checked rather than copied.** The gear row cites
`p.128-130`, and it is right: the heading `Psionic Power Armor` sits at the foot
of printed 128 and the stat block ends on 130. Both earlier sessions found a
citation off by one or wider than the entry, so this one was verified.

**A weapon the prose names and the stat block omits.** Printed 129 says *the most
fearsome weapon of the armor is a two-handed energy blade, an artificial version
of a psi-sword*, and the numbered `Weapon Systems` list never mentions it, gives
it no damage and never returns to it. It is recorded in the vessel's description
as prose rather than as a seventh `vehicle_weapons` row, because numbering a
system the book does not number would put a weapon in the list that no reader can
find in the book.

**What shipped** (`zzzzzzzz-pw-vessels-p128-130.sql`): 1 vessel, 6 M.D.C.
locations, 6 weapon systems, 1 gear pointer. All ten readbacks passed on the
first apply. Eight z's, sorting after the Juicer Uprising and Wormwood files and
BEFORE the RUE one — the `ju` script asserts a **global** pointer count so every
later book must sort after it, while the `rue` script's readbacks are all
book-scoped, so `pw` sorting ahead of it alphabetically breaks nothing and a
ninth `z` would have bought a new tier row in `docs/operations.md` for nothing.

**The posture held.** The gear row kept its slug, prose and both values and
gained only a pointer. No schema change. `noro-mystic-warrior` is the one
published class citing it, which is fitting — the noro built the armour.

**What this session did NOT do, and it is a large thing.** This book stats
**eleven more vessels** in `Robots & Powered Armor` (printed 130-142) and
`Tanks & Infantry Fighting Vehicles` (143-149), plus every starship of 157-173.
`docs/surveys/phase-world.md` inventories all of them. **None is in scope**:
`F41` covers the gear rows that were already vessels in disguise, and importing
this book's vessel sections whole is a different job that nobody has asked for.
The survey's claim that *"There is no table for a vessel"* was true when written
on 2026-08-31 and is corrected in place, in this PR, with the date — migration
048 built one on 2026-09-03.

**THE PREMISE AUDIT RAN CONCURRENTLY WITH THE IMPLEMENTATION, NOT AHEAD OF IT,
and that is the same failure the Juicer Uprising note above records.** The
`audit-premise-auditor` subagent was launched first and then not waited for: the
book was read, the script written, applied to `--local` and committed while it
was still running. It can date the overlap itself — two of its own greps returned
different answers on a re-run, because this session edited the files between
them.

**So its findings are a post-hoc check of shipped work rather than an input to
scoping.** Everything it measured independently held — the single row, the
machine test, no duplicate, one citing class, a clean import, the registry and
the manifest agreeing — but the conflict the subagent exists to break was not
broken, for the second time in four sessions. **Launching it is not the same as
using it**, and the Juicer Uprising note's lesson was about a subagent that
stalled, where this one worked perfectly and was simply overtaken.

**It caught three defects anyway, two of them written by this session:**

- The survey ledger row said **`Applied --remote before the PR`** before the
  apply had happened, copying a form of words the other ledger rows had earned.
  Production still read 141 vessels when it checked. Reworded to say what is
  true: the apply is the merge gate, and the row was written first.
- `scripts/books.json` ended this book's note with *"Nothing in production cites
  this book yet"*, false since 2026-08-30 — measured `--remote` on 2026-09-09 it
  is **50 gear rows and 35 published classes**. It sits three lines from the
  `page_offset: 0` a book session relies on. Corrected, and **four other book
  notes in that file carry the same sentence**, at least one of them also stale.
  That sweep is NOT done here and is worth its own finding.
- `docs/operations.md`'s eighth-z row, written by the RUE session two PRs ago,
  overstated the ordering rule and got `rue` wrong. The only global readback
  among the vessel scripts is the Juicer Uprising one, so the whole constraint is
  *sort after `ju`*; the row claimed the book sessions are ordered by z-count
  from here on, which would cost a later reader a ninth `z` to buy nothing.
  Corrected in this PR.


**Taken for THE WEB-SOURCED ROW, 2026-09-09 — the last item, and F41 IS NOW
COMPLETE.** Five sessions, PRs #856-#857, #858, #859, #860 and this one.

**This was not the decision this finding expected, because its premise was
false.** F41 sets the row aside as *"a sixth decision for the web-sourced row"* —
a judgement about whether to trust an unverifiable figure — and all four earlier
notes repeat *"the one row with no book behind it"*.

<!-- claim-ok: quoting the premise this note corrects -->

**Three books on this machine stat the Glitter Boy, and one of them is a book
this very sequence had already opened.** Rifts Ultimate Edition printed 71-72
carries the entry under the row's own model designation, `USA-G10`, and prints
every one of the seven M.D.C. figures the row stored:

| the gear row, from the web | RUE printed 71 |
|---|---|
| main body 770, head 290, arms 270 each, legs 450 each, hands 100 each, rail gun 175, reinforced pilot compartment 150 | identical, all seven |
| "10 feet 5 inches, 1.2 tons loaded" | Height 10 ft 5 in (3.1 m); Weight 1.2 tons fully loaded |
| "60 mph; leaps 12 feet, or 22 with a running start" | Running 60 mph (96 km); leap 12 ft (3.6 m), plus 10 ft (3 m) running |
| "Laser weapons do HALF damage to it" | *"Laser weapons do half damage to the Glitter Boy!"* |

The original core book and Free Quebec printed 82 carry it too. **The RUE
session read only `Common Vehicles` on printed 266-267; this stat block sits 195
pages earlier in the O.C.C. chapter and was never in that session's filter.**

**ONE FIGURE WAS WRONG, and it is the kind the marker exists to catch.** The row
said `nuclear power (20 year charge)`; RUE printed 72 and the original core book
both print **25 years**, and Free Quebec prints 20 — so it was a blended reading
across editions. Corrected here.

**Correcting a gear value here is not what `F42` declined, and the difference is
the point.** `F42` left six RUE rows alone because *which edition the catalog
states* is a real decision with two coherent answers. This row stated no edition
and claimed no book at all; leaving a figure that contradicts the book it is now
cited to would have MANUFACTURED an `F42`. The repo already had the pattern —
`backfill-rue-equipment.sql` re-cites eleven web-sourced rows to RUE pages and
corrects what the book contradicts, each `UPDATE` guarded on the marker.

**A Glitter Boy was already in `vehicles`, and Nate chose not to point at it.**
The Free Quebec sequence imported `classic-glitter-boy-qgb-100` carrying all
seven figures **plus an eighth** — the Rimouski Left Forearm Weapon Package at
110, which the USA-G10 does not have, alongside a different Boom Gun model, a
20-year power system and Quebec's own price. Settled 2026-09-09: **import RUE's
USA-G10 as its own vessel** rather than send a RUE-cited row to Quebec's
production model. They are two machines, the books print them as separate
entries, and the catalog already holds five other Quebec variants beside the
classic. **The price was filled in on the same call** — RUE's 25 million for a
new complete machine, the 15-20 million band being a rebuilt or gunless suit
rather than the low end of one range.

**What shipped** (`zzzzzzzz-web-glitter-boy-p071-072.sql`): 1 vessel, 7 M.D.C.
locations, 3 weapon systems with the book's own ordinals, and one gear row
re-cited, priced, corrected and pointed.

**THE FILENAME IS THE ORDERING TRAP, HIT FOR REAL.** This file re-cites a ninth
gear row into `source_book LIKE '%Ultimate%'` and points it — and
`zzzzzzzz-rue-vessels-p266-267.sql` asserts that count is **8**. Named `gb-` it
would have sorted before that script and falsified its readback on a clean
rebuild; `web-` sorts after it at the same tier. Caught by reading the earlier
script's readbacks before choosing a name, which is the only thing that catches
it.

**One readback was wrong on first apply, and the error is worth recording.** It
asserted that no web-sourced row carries a combat number, on the strength of a
report rather than a measurement. **Four do** — `c-18-laser-pistol` (2D4),
`cyber-armor` (mdc 50, ar 16), `hand-axe` and `hatchet` (1D6 each). The true
claim is narrower: the Glitter Boy was the only web-sourced row with a
per-location M.D.C. stat block. The assertion now says four.

**And that turns up something this finding does not cover.** The README's
estimate tier forbids an ESTIMATED row from carrying M.D.C., damage or an A.R.
at all; the web marker carries no equivalent rule, and those four rows hold
combat numbers no book has been shown to back. Named here rather than filed.

**The README's own worked example is this row**, and it has been updated: it
argued the marker exists *"so a book correction knows what it is overwriting"*,
and on 2026-09-09 that is exactly what happened. Its count also said *Forty*,
measured 28, and is 27 now.

---

## F41 is closed, 2026-09-09

Twenty-four rows, five sessions, **fifteen vessels** imported and **nineteen gear
pointers** set. What the five sessions actually established, none of which this
finding predicted:

- **`LIKE '%Main Body%'` is a prose-shape filter, not a vessel test.** It was
  wrong for four of the five books — understating Juicer Uprising, counting 9
  Wormwood rows where 2 were vessels, 6 RUE rows where 5 are, and calling this
  row unverifiable. Only Phase World's count held.
- **The book's own `Class:` line settles what a thing is** — `Wormwood organism`
  against `Magic symbiotic war machine`, `Psionic Assault Exoskeleton`, `Laser
  Resistant Infantry Personnel Assault Unit`.
- **A matching price is not evidence the combat numbers are right.** `F42` is
  the case: six RUE rows whose prices matched exactly and whose every M.D.C.
  came from an earlier printing.
- **Three findings came out of the work** — `F42`, `F43`, `F44` — none of which
  this finding anticipated, all from reading books it assumed had been read.

**The citation decision reused for class equipment, 2026-09-26 (#1450).** Nate
chose this finding's shape for classes whose book issues them a vessel: a
`gear` row whose slug is the vessel's own, carrying `vehicle_slug`, listed in
`equipment_starting` - no frontmatter key, no code. `~018-class-vessels.sql`
added four such rows (`glitter-boy-side-kick-qpa-98`,
`rhv-60-reloader-hover-vehicle`, `t-31-super-trooper`, `x-2000-dyna-max`) for
`fq-side-kick-rpa`, `fq-gb-reloader`, `ngr-power-armor-commando` and
`ngr-robot-combat-pilot`, whose notes had left the vessel out under F3. These
pointers are NEW rows, where the nineteen above pointed rows that already
existed. Classes whose book names no model (`cs-rpa-fly-boy-ace`'s "hovercycle
or jeep") or offers a choice of bodies (`ngr-cyborg-soldier`,
`ngr-robot-soldier`) were not changed; the survey ledgers of `free-quebec`,
`triax` and `cwc` say which and why. Found with
`node scripts/q.mjs --remote` over `instr(markdown, 'F3')`, 2026-09-26.

**Adjusted 2026-09-27 (#1466).** The three classes the paragraph above left
unchanged took the shape the next day, by `~029-class-vessel-notes.sql`:
`cs-rpa-fly-boy-ace` offers a choice of the generic `hovercycle` and `jeep`
gear rows, which the search above had looked past because they are not
vessels; `ngr-cyborg-soldier` and `ngr-robot-soldier` name their bodies' vessel
rows in a restriction line, the way `mining-borg` does, with no gear pointer.
`ngr-police` gained an `x-60-flanker` pointer as a choice against the
hovercycle. The same file rewrote every other class note still giving F3 as
the reason a vessel was absent - thirteen more across CWC, Phase World and
Underseas - found with `node scripts/q.mjs --remote` over
`instr(markdown, 'F3')`, 2026-09-27; the Heroes Unlimited power categories
keep their F3 citations, which are about a missing builder rather than a
missing vessel row. A verification pass then found three classes giving the
same retired reason without citing F3 - `cs-commando`, `nb-sorcerer` and
`nb-psychic` - and the same file rewords them.

- **F42** — high - six Rifts Ultimate Edition gear rows carry FIRST-EDITION figures under a RUE citation, and ten published class references point at them — Taken, 2026-09-09 (PR #864). Nate chose RUE, so the values move and the — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F42` heading.

- **F43** — two gear rows cite Rifts Ultimate Edition for machines it does not print — Taken, 2026-09-09 (PR #863). Posture held: a merge and a re-citation, no — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F43` heading.

- **F44** — `findDuplicates` cannot see an acronym written two ways, so two of three real duplicate pairs are invisible — Taken, 2026-09-09 (PR #862). Posture held: `normaliseName` only. — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F44` heading.

- **F45** — six book notes in the registry made a standing claim about live data, and four of the six were false — Taken, 2026-09-09 (PR #865). Posture: correct the notes, and make the shape — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F45` heading.

- **F46** — the web marker has no rule against combat numbers, and four rows held them — Taken, 2026-09-09 (PR #866). Posture held: re-cite what the books support, — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F46` heading.

- **F47** — three of the five duplicate pairs were duplicates; the other two were the book naming two things — Taken on Nate's word, 2026-09-09 (PR #867). Five candidate pairs came out of — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F47` heading.

- **F48** — a literal NUL byte in `catalog-merge.js` made the whole file unreviewable — Taken 2026-08-31 in PR #869, and this note is added 2026-09-15 because it — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F48` heading.

- **F49** — one skill taken THREE TIMES for three different weapons, and a class may grant it once — Taken, 2026-09-10 (PR #909). Posture held: a display and composition change, — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F49` heading.

### F50 - `equipment_starting` cannot grant a SKILL, and one book's gear choice does

**Filed 2026-09-09**, during the `new-west` class import, batch 1.

New West's Bounty Hunter (printed 89-90) ends with **Special Equipment: Pick
one**, and offers four packages. The second reads: a suit of light to medium
power armour, and *"Automatically gets the basic pilot robots and Power Armor
skill."*

`equipment_starting` takes gear slugs and quantities. It has no way to say that
choosing an option also grants a skill, and `occ_skills` has no way to say that
a skill is granted only if a particular equipment option was taken. The two
blocks do not see each other.

**Two of the four options have no catalog shape either** - a Techno-Wizard or
magic armour plus a magic weapon, or a bio-wizard parasite with 1D4 microbes -
so this is not a case where three of four could be modelled and one noted.

**Stored as:** the whole four-way choice is in `extraction_notes` on
`bounty-hunter`, and nothing from it is in `equipment_starting`. That is
deliberate: half-modelling it would put armour on the sheet and silently drop
the skill that comes with it, which reads as complete and is not.

**Affected rows.** `bounty-hunter` today. A grant of gear-and-a-skill together
is a common Palladium shape and this is unlikely to be the only one; **the count
here is one because one book has been read for it, not because a sweep found
one.** No sweep has been run.

**Proposed change, NOT implemented.** Either a `grants_skill` key on an
`equipment_starting` choice option, or the inverse - an `occ_skills` entry
conditional on an equipment pick. The first is smaller and keeps the condition
where the choice is made. **Check before scoping:** whether `equipment_starting`
choice options are resolved at creation or re-derived per render, because the
reference says a choice's `qty` is re-derived and a granted skill must not be.

**HELD, 2026-09-10 (PR #910). The premises are corrected and the capability is
NOT built, because neither class that wants it could use it.** Posture:
documentation only. No key added, no schema, no data change.

**THE CHECK-BEFORE-SCOPING QUESTION IS ANSWERED, AND THE ANSWER IS THE ONE THAT
CONSTRAINS A TAKER.** `equipment_starting` choice options ARE re-derived on
every render: `initEquipment` (`app.js:2545-2573`) rebuilds `S.gearChoices` each
time and is deliberately NOT guarded by `equipInit`, with the comment *"A
restored draft brings back which options were TICKED but not what the options
were."* **Only the tick is persisted.** So a granted skill must be resolved FROM
the persisted tick and never re-derived beside the options. The finding was
right to ask. (It attributes the `qty` claim to `docs/wizard-and-sheet.md`; the
sentence actually lives at `js/parser.js:2386-2392`. The claim is true, the
citation is not.)

**The ORDERING works, which the finding does not raise and a taker would
worry about.** Equipment is step 6 and skills are step 5, so an
equipment-granted skill arrives after the skills step - but `skillsAtLevelOne()`
is called from `characterAtLevelOne()` (`app.js:1798-1805`), which builds the
SAVE payload. By then the tick exists.

**WHY IT IS HELD: BOTH CLASSES THAT WANT IT STAY UNMODELLABLE ANYWAY.** The
skill is one of several things their choice needs, and it is not the only
missing one:

| Bounty Hunter / Justice Ranger option | what it needs | available? |
|---|---|---|
| armour or TW weapon **plus 2D6x1000 credits** | a sum of money in `equipment_starting` | **no** |
| light or medium power armour, **granting Pilot Robots and Power Armor** | the skill grant | **no - this finding** |
| TW or magic armour and a magic weapon, or a bio-wizard parasite | catalog rows that do not exist | **no** |
| a souped-up vehicle, or a robot horse | a gear row pointing at a vessel | **yes, see below** |

So `grants_skill` would ship as a key **no live class could use**, because
adding it still leaves three of the four options unexpressible and both classes
recorded the whole choice in `extraction_notes` rather than half-modelling it.
That is the trade `F55` was filed to name, and it applies here for the same
reason.

**A CLAIM I NEARLY MADE AND CHECKED FIRST: `equipment_starting` CAN reference a
vehicle.** It resolves slugs against the gear catalog through `findItem`
(`app.js:2533-2539`), which reads only `S.items` - so the obvious conclusion is
that power armour and robot horses are out of reach. **They are not.**
`gear.vehicle_slug` exists from migration 053 and **16 live gear rows point at a
vessel**, `glitter-boy-power-armor` among them (`--remote`, 2026-09-10). F41
built that bridge. An absence claim about a capability is the shape most likely
to be wrong, and this one was.

**Two more corrections to the finding's own text:**

- **"Affected rows: `bounty-hunter` today" points at the wrong row.**
  `node scripts/audit-citations.mjs --remote F50` returns **`justice-ranger`**
  only - and `bounty-hunter`, the class this finding is *about*, does not cite
  F50 at all. A taker following the script finds the second class and not the
  first.
- **"Two of the four options have no catalog shape either" miscounts the
  options.** Those two are the two BRANCHES of option 3 (printed 91: *"Magic
  Armor: One Techno-Wizard or other type of magic armor and one magic weapon...
  Or one major bio-wizard parasite, plus 1D4 microbes"*). The `bounty-hunter`
  row itself says it correctly - *"Only the third and fourth have no catalog
  shape at all"*.

**One thing a taker needs that the finding does not say:** neither validator
rejects unknown keys, so a `grants_skill` written today **parses clean, stores,
and is silently ignored** - the exact shape `F52` was filed about and the reason
this must not be half-shipped. The obvious alternative route is closed on
purpose: `ABILITY_GRANTS = ['bonuses', 'psionics', 'magic']`
(`js/parser.js:1644`), and `js/parser.js:1751-1757` records that an ability
carrying a skills block was rejected as *"the same power by another name"*.

**What would change this.** A way to express the other three options - money in
starting equipment, and catalog rows for the TW and magic items - or a decision
that a PARTIAL model is better than none, which both classes' notes currently
reject. Either makes `grants_skill` worth the key it costs. **Reopen on either.**

**Nate's decision, 2026-09-10 (PR #933): leave it held.** Not open - reopen only on the trigger named above.

- **F51** — `race_restrictions` matches a race by ID, and a book bars races by KIND — CLOSED UNDONE, 2026-09-10 (PR #907), which is the outcome this proposal — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F51` heading.

- **F52** — high - a DICE STRING in `bonuses` parses clean, stores, and is silently dropped, and 34 published classes carry one — CLOSED AS FALSIFIED, 2026-09-10 (PR #905). NOT IMPLEMENTED, and that is a — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F52` heading.

- **F53** — high - `corrupt_pages` detects glyphs that FAIL to map, and the commoner fault maps to a VALID character — Taken, 2026-09-10 (PR #904). Posture held: warn, do not block. — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F53` heading.

- **F54** — low - a gear row may not carry both an S.D.C. and a damage die, and a grenade legitimately does — Shipped in PR #897 with `sdc` NULL and the 20 in the `description`, because — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F54` heading.

### F55 - low - `gear` has nowhere to record a CREATION cost, and RECOMMENDS BEING DECLINED for now

**Found while importing `new-west` Techno-Wizard weapons, PR #898, 2026-09-10.**

All twelve TW weapons state four things a Techno-Wizard character needs and the
`gear` table has no column for any of them: an **initial P.P.E. cost** (40 to
195), the **spells needed** with their own P.P.E. costs, a **physical
requirement** including a gem of stated value (300 to 10,000 credits), and the
**hours of work** (3D4 hours to 120). The Ironhorse's is 9,540 P.P.E. and 3700
to 4000 hours.

**Evidence:** `gear`'s schema read `--remote` on 2026-09-10 via
`node scripts/q.mjs --remote "SELECT sql FROM sqlite_master WHERE name='gear'"`
- eighteen columns: `id, slug, name, system, category, weight_lbs, cost,
cost_note, damage, is_mega_damage, range, payload, rate_of_fire, ar, sdc, mdc,
description, source_book, vehicle_slug`. None of the four fits any of them.
All twelve rows put the whole block in `description` instead, prefixed
`CREATION:`.

**Proposal, and it recommends declining itself for now.** The mechanical answer
is four columns or a `gear_creation` child table. The honest answer is that
**nothing in the app reads any of it**, and neither does anything read the
`vehicles` tables that have carried richer structure since migration 048. Adding
columns means a migration, a backfill across every book that prints TW or
alchemical creation stats, and a permanent obligation on every future gear
import to fill them - for data with no consumer.

So: **file it, store the prose, and hold.** What would change the recommendation
is a consumer - a Techno-Wizard creation view, or a search that wants "items I
can build with 60 P.P.E." If one is ever built, this is the finding to take
first, and the twelve rows are already consistent enough to parse.

**Posture: documentation of the gap only. No schema change, no migration, no
new gate.** This finding exists so the next importer knows the prose is a
decision rather than laziness, and so the gap is reachable by number.

**Confidence: high on the absence** - the schema is quoted above from the live
database. **The judgement that it should be held is a judgement, not a
measurement**, and what would raise it is somebody wanting the data.

**Ongoing cost of taking it:** four columns, one migration, a backfill across at
least Triax, Free Quebec and New West, and a field every future gear import must
consider. **Ongoing cost of declining it:** the prose stays unparseable, and a
future consumer pays to extract it.

**Subject grep, 2026-09-10:** `creation`, `P.P.E. cost` and `gear` schema
questions across every menu plus the memory store. `F41`'s Wormwood outcome note
is the nearest precedent and it points the other way - it declined to widen
`vehicles` for parasite entries carrying Horror Factor, I.Q. and attacks per
melee, on the grounds that importing one *"would DROP them, which is worse than
the cosmetic split this finding set out to fix."* That decision is named here
rather than re-litigated, per the rule about re-proposing settled questions.

**HELD, 2026-09-10 (PR #910), which is what this finding recommended for
itself.** Posture: documentation only. No columns, no migration, no data change.

**Nothing has changed the argument.** The twelve Techno-Wizard rows still carry
their creation stats as prose, nothing in the app reads them, and no consumer
has appeared. The schema was re-read `--remote` on 2026-09-10 while closing
`F50` and `gear` is unchanged at eighteen columns.

**It is now one of a PAIR and they should be decided together.** `F50` was held
the same day for the same reason: a small, correct frontmatter key with no live
class able to use it. If the answer to one is *"build it anyway, the cost is
low"*, it is probably the answer to both.

**Nate's decision, 2026-09-10 (PR #933): leave it held**, as the finding itself recommended.

**Adjusted 2026-10-27: the heading reads as a decline, and this finding was
HELD, not declined.** The heading's last clause is the recommendation as filed
on 2026-09-10. The outcome is the two notes above: held by PR #910 and left held
by Nate in PR #933. Held means the gap stays recorded and the finding can still
be taken if a consumer appears; nothing here closes it. The heading is kept as
filed.

- **F56** — medium - a TOTEM is a 48-entry choice table nine classes share, and it grants SKILLS, which no choice a class can offer is able to carry — Taken, 2026-09-10 (PR #944). As written: a `totems` catalog (migration — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F56` heading.

- **F57** — low - a spell pool stated as a LEVEL RANGE admits every tradition's leveled spells, and the Ley Line Walker is offered 167 warlock and ocean spells today — Taken, 2026-09-10 (PR #943) - built fully on Nate's word, which is wider than — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F57` heading.

- **F58** — medium - `regression.mjs` kills the bootstrap build at 180 seconds, the build now takes longer, and the failure reads as "cannot build a database" with no reason — Taken, 2026-09-10 (PR #942) - part (b) as written; part (a) declined on — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F58` heading.

- **F59** — low - `spells_per_level_from: true` is read by nothing, and two class notes say a list carries a pick that it does not — Taken, 2026-09-11 (PR #945). As written, both branches of the proposal, — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F59` heading.

- **F60** — low - a race's FLAT attribute bonus is lost when an occupation grants DICE to the same attribute, because the wizard rolls the two halves apart — Taken, 2026-09-11 (PR #946). As written - `classBonuses` counts a list's — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F60` heading.

- **F61** — low - a spell pick drawn from a NAMED LIST loses the class's LEVEL CAP, and three Spirit West shamans' books state both — Taken, 2026-09-11 (PR #951). Option A: `spell_levels: — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F61` heading.

- **F62** — low - a supernatural P.E. that turns S.D.C. and hit points into M.D.C. has no field, so three classes carry it as prose — Taken, 2026-09-11 (PR #950). Option A as written - an opt-in class flag, — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F62` heading.

- **F63** — low - an ELEMENT choice cannot steer the Elemental Shaman's spells or grant its skill, so the class offers all four elements' spells with a note — Taken, 2026-09-11 (PR #952). Option A, with one departure from its posture: — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F63` heading.

- **F64** — low - the Spirit Warrior's mega-damage conversion rides on two of its six realms, and a chosen ability cannot carry F62's flag — Taken, 2026-09-11 (PR #954). Option A, in the shape Nate chose after the — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F64` heading.

- **F65** — medium - a psionic level-up grant drawn from a NAMED LIST loses the list, so ten classes' named psionic picks are not enforced — Taken, 2026-09-11 (PR #955). Option A, code only as the posture says, with — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F65` heading.

- **F66** — low - the sheet's psionic level-up pickers match a category with a plain `includes`, so an object gate entry offers nothing — Taken, 2026-09-11 (PR #958). Option A, code only as the posture says, plus — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F66` heading.

- **F67** — low - changing a chosen ability after the pools are rolled leaves them stale, and a character who now converts saves with S.D.C. and hit points — Taken, 2026-09-11 (PR #960). Option A, code only as the posture says, with — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F67` heading.

- **F68** — low - changing a VARIANT or an occupation after the pools are rolled leaves them stale, the same way an ability did — Taken, 2026-09-12 (PR #963). Option A, code only as the posture says - on — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F68` heading.

- **F69** — medium - an object category gate is refused outright by the create validator, so three classes cannot be saved with their own starting psionics — Taken, 2026-09-11 (PR #962). Option A, code only as the posture says, plus — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F69` heading.

- **F70** — low - re-rolling an attribute, or the psionic tier, leaves the pools stale; and a variant that restates attribute_dice leaves the attributes stale — Taken, 2026-09-12 (PR #964). Option A, both halves, code only as the posture — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F70` heading.

- **F71** — medium - thirteen handlers clear `S.pools` and none clears `S.levelPools`, so a character above level 1 keeps growth rolled off pools that are gone — Taken, 2026-09-12 (PR #966). Option A as written - one helper - and the — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F71` heading.

- **F72** — low - the level SPELLS, PSIONICS and SKILL PICKS are keyed by grant index, and nothing re-keys them when the class changes — Adjusted 2026-09-12 (PR #967), before being taken, from — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F72` heading.

## Nightbane, 2026-09-12 — F73-F78

Six gaps from surveying the Nightbane core book, filed per `book-survey` §8. The
survey is `apps/character-creator/docs/surveys/nightbane-core.md` and carries the
measurements each of these quotes. **Status lives under each finding; read to the
next `###`.**

**Corrected 2026-09-12, the same day it was written.** This lead claimed F73
blocked the other five, on the ground that
<!-- claim-ok: quoting the overstated lead this paragraph replaces -->
*"until a third system exists, no Nightbane row can be written at all"*. That is
wrong, and F73's own outcome note carries the measurement: `source_book` is bare
TEXT in every table that holds it, so a Nightbane spell, skill or psionic row
could always have been written with `system` NULL — production holds
`Lore: Nightbane` that way already. What F73 really gated was system-TAGGING a
row, creating a Nightbane campaign, and passing a class through the parser.

**It was also a claim about other findings' state carrying no finding number**,
which `audit-menu` names as invisible to every sweep here: a taker of F74
grepping for `F74` never meets the line that is wrong about it.

- **F73** — high - `system` is a two-value enum in three CHECK constraints and in the parser, so a book from a THIRD Palladium game cannot be cited by any catalog row — Taken, 2026-09-12 (PR #996) — and NOT as Option A. Nate chose the route he — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F73` heading.

- **F84** — high - a restriction written on the choice GROUP instead of on the category is stored, never read, and reported `ready` — TAKEN, 2026-09-14 (PR #1045) - OPTION A, THE PARSER HALF, AS WRITTEN. The — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F84` heading.

- **F83** — high - a choice group cannot state a book's own skill percentage, and Heroes Unlimited prints its own for every skill — TAKEN 2026-09-14, AS OPTION C. `skill_system_bases (skill_name, system, — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F83` heading.

- **F82** — high - `skills.mos.choose` is validated and never honoured, and `skill_programs` cannot express a single Heroes Unlimited skill program — TAKEN 2026-09-14, AS OPTION A. `skills.mos.choose` is honoured end to end. — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F82` heading.

- **F74** — medium - a class states one attribute block, one `sdc_base` and one `hit_points_base`, so a character with two bodies can only describe the second in prose — Taken, 2026-09-15 (PR #1080), at the posture it asked for: RECORD AND STOP. — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F74` heading.

- **F75** — low - a Horror Factor a character PROJECTS has no field; the only `horror_factor` here is the save against someone else's — Taken, 2026-09-15 (PR #1081), on Nate's word, and the premise pass overturned — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F75` heading.

- **F76** — low - a power that costs P.P.E. permanently to ACQUIRE and again to USE fits neither `spells` nor `psionic_powers` — Taken, 2026-09-15. Option B, in four PRs. 1 of 4 is PR #1084 - storage; the — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F76` heading.

- **F77** — low - `VALID_CATEGORIES` is `['rcc', 'occ']`, and the one P.C.C. in the catalog says so in a `restrictions:` line — Taken, 2026-09-15 (PR #1079). DECLINED, which is what it proposed for — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F77` heading.

- **F78** — low - a creation-time roll table that permanently modifies the character has no home, and Nightbane ships nineteen of them — Taken, 2026-09-16 (PR #1088). DECLINED, on Nate's word, and the finding — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F78` heading.

- **F79** — high - `--probe` classifies a book by character COUNT alone, so a text layer whose glyphs are dropped reads as clean and caches as garbage — Taken, 2026-09-15 (PR #1064) - as C, plus a BETTER A than the one proposed. — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F79` heading.

- **F80** — medium - `per_level` is READ on a skill entry and validated on neither branch, and this settles the question F25 left open — Taken, 2026-09-13 (PR #1020), as proposed, in one PR with this filing. — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F80` heading.

### F81 - medium - `supersedes_race` does not erase the race's `magic` or `psionics`, and the comment above `magic` says it does

**Found 2026-09-13** while adding the `super_abilities` grant block for Heroes
Unlimited, by writing a smoke check that asserted the comment and watching it
fail.

**What the comment claims.** `js/parser.js`, above the magic branch of
`combineClasses`:

> A superseding class is the exception, as it is everywhere else: a character
> the book says was remade does not keep its old race's magic either.

**What the code does.** `combineClasses` opens `const out = { ...rcc }`, so the
race's whole frontmatter is already in `out` before any block is considered. The
branch then runs:

```js
if (occ.magic || rcc.magic) {
  out.magic = superseded ? (occ.magic || rcc.magic) : mergeMagic(rcc.magic, occ.magic);
}
```

With a superseding occupation that states no magic, `occ.magic` is undefined and
`occ.magic || rcc.magic` hands the RACE's block straight back. Psionics never
had an erase at all - its line is `if (rcc.psionics || occ.psionics) out.psionics
= mergePsionics(...)`, with no `superseded` term.

**Measured, not inferred:**

```
race { magic: { type: 'spell', spells_starting: 4 },
       psionics: { type: 'major', powers_starting: 2 } }
occ  { supersedes_race: true }

merged.magic     -> {"type":"spell","spells_starting":4}
merged.psionics  -> {"type":"major","powers_starting":2}
```

**Why the gap is invisible.** `supersedes_race` marks a TRANSFORMATION - the
class whose book says the character stops being what it was - and such a class
is never itself a caster, so `occ.magic` is undefined in every case that exists.
The only branch that would ever erase anything is the one that never fires.
F11's own smoke coverage checks the SKILLS half, which does work: `pastLife` is
`[]` when superseded and 37 races' named skills really are dropped.

**Severity.** Medium rather than high because nothing in the live catalog is
wrong today: `supersedes_race` is opt-in, and the classes carrying it do not
compose with a race that states magic or psionics in a way anyone has built.
It is a rule that is written down, believed, and not enforced - which is the
shape that becomes wrong the first time the combination is made.

**The new block matches them deliberately.** `super_abilities` was written with
the identical `superseded ? (occ.X || rcc.X) : merge(...)` shape rather than
with the erase its author first wrote, so a fix is ONE change across three
blocks rather than a fourth behaviour to reconcile. The smoke section
`Super abilities` pins the current behaviour by name -
`a superseding occupation does NOT erase the race's block (F81)` - and pins
`magic` and `psionics` doing the same thing beside it, so taking this finding
turns three checks red at once and each one says what it expected.

**What taking it would cost.** Three lines and a decision about existing
characters: the erase is a composition rule, so a character already saved
against a superseding occupation would recompose without its race's spells. The
decision is whether that is a correction or a migration.

**THE RULES QUESTION IS ANSWERED, 2026-09-15 (PR #1071): NO. A superseding
class does NOT strip the race's magic or psionics.** Nate's call, asked rather
than assumed. **Nothing changes in the code** - the behaviour measured above is
the intended behaviour, the three smoke checks that pin it stay green, and the
comment `F81` corrected in PR #1063 was the whole defect.

**The book is the argument, and it was read before the question was put.** Rifts
Dimension Book 2: Phase World printed 102 (cache `p102.txt:68-69`, offset 0,
read 2026-09-15) enumerates exactly one loss:

> O.C.C. Skills: When the character is transformed, the skills of his past life
> are lost and the character is reborn.

<!-- claim-ok: quoting the book passage this decision rests on -->
**Skills, named; magic and psionics, not named.** Printed 100 explicitly KEEPS
the better half of what the race had - *"use these die rolls, or the attributes
of the character's original race, whichever are HIGHER"* - so the book is
willing to say when something survives the transformation as well as when it
does not. And the Fallen Cosmo-Knight, on that same printed 102, is described as
*"often endowed with magical or psionic powers"*, which reads as the lineage
carrying them rather than shedding them.

**So the erase branch that never fires is correct to never fire**, and the
sentence in `docs/race-and-occupation.md` - *"everything else | unchanged"* - is
right rather than an omission. A line naming the book has been added there so
the next reader meets the reason and not only the rule.

**The exposure, measured through the real parser rather than with `instr`,
`--remote` 2026-09-15** - because this is the number that made the question
worth asking rather than deferring:

| | |
|---|---|
| published classes carrying `supersedes_race` | **1** - `cosmo-knight` |
| published R.C.C.s | 107 |
| ...stating a magic or psionics block that is not `none` | **49** |
| ...of those, carrying no `occ_restrictions` at all | **47** |

So 47 race/occupation pairings reach this branch today. It was never
theoretical; it was only never noticed.

**A METHOD NOTE, because the first pass at that table was wrong in every cell.**
Counted with `instr(markdown, 'supersedes_race') > 0` it reported **two** classes
carrying the flag - the Fallen Cosmo-Knight's only occurrence of the word is in
its own `extraction_notes` prose, explaining that the key exists - and 108
R.C.C.s, 57 with magic and 50 with psionics, because `magic:` and `psionics:`
also match prose and match a block whose `type` is `none`. **A doc correction
saying "two classes carry it" was one keystroke from being written.** Read the
key through `parseClassMarkdown`; `instr` over a markdown column matches the
commentary as readily as the field.
- **F85** — medium - the coverage ledger checks five catalogs and there are eight, so 466 cited rows are verified by nothing; and its second table list checks four, which prints a phantom -171 — Taken, 2026-09-15 (PR #1075), as proposed and at the posture it asked for - — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F85` heading.

- **F86** — medium - `repo-vs-live` says "all catalogs" and compares five of eight, and `drift-check`'s citation check reads three — Taken, 2026-09-15 (PR #1076), and its central premise was dead before anybody — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F86` heading.

- **F87** — high - `unmodelledKeys` reads TOP-LEVEL keys only, so a wrong key one level down is invisible and `class-check` answers `ready` — Taken, 2026-09-15 (PR #1062), at the posture proposed - a report in — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F87` heading.

- **F88** — medium - a choice group's own `categories` array is never handed to `validateCategories`, so the entries F84 now insists on are themselves unchecked — Taken, 2026-09-15 (PR #1061), as proposed, at ERRORS. `validateCategories` — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F88` heading.

- **F89** — medium - three gear rows carry a citation in production that a clean rebuild does not produce, and the only check that compares the two counts rows — Taken, 2026-09-14 (PR #1058) - and SIX of its premises were wrong. The three — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F89` heading.

- **F90** — medium - nothing refuses a new catalog row on a RETIRED slug, and the check that would have noticed reports a total rather than a row — Taken, 2026-09-14 (PR #1059). Part 1 as proposed; Part 2 adjusted, because its — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F90` heading.

- **F91** — medium - a psionic power schedule's `categories` is read into `categoryAllows` and handed to `validateCategories` by nothing — Taken, 2026-09-15 (PR #1066). Shipped as proposed - two — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F91` heading.

- **F92** — low - a `bonus` on a psionic schedule category is stored and never read, and only `categories_allowed` refuses one — Taken, 2026-09-15 (PR #1073), as written and at ERRORS. The premise pass — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F92` heading.

- **F96** — medium - the level-up psionic picker prints `[object Object]` for an object category, and two published classes hit it — Taken, 2026-09-15 (PR #1077), as proposed and display-only. One expression: — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F96` heading.

- **F93** — medium - the duplicate scorer demotes on `category` and `system`, and `enchantments` is distinguished by neither — Taken, 2026-09-15 (PR #1074). The demotion shipped as proposed - drop to — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F93` heading.

- **F94** — high - `source-coverage.mjs` walks five tables of eight, and reported two fully-imported books as untouched — WITHDRAWN 2026-09-15 (PR #1070), THE SAME DAY IT WAS FILED. F94 IS A — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F94` heading.

- **F95** — medium - the last fifteen gear values where the repo and production disagree, and they do NOT all fall the same way — Taken, 2026-09-15 (PR #1078), both halves, each to the side this finding — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F95` heading.

- **F97** — low - six ordnance rows carry a mega-damage FLAG and no mega-damage NUMBER anywhere — Taken, 2026-09-15 (PR #1082). THE PAGE IS NOT SILENT, so this is the fill — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F97` heading.

- **F98** — high - an ability pick is counted against EVERY group at once, so a class with more than one choice group cannot be finished — Taken, 2026-09-15 (PR #1083). Posture held: a wizard bug fix, no schema — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F98` heading.

- **F99** — medium - two migrations are never recorded on a database built from `db/schema.sql`, because their guard runs before the table it tests for — Taken, 2026-09-16 (PR #1089). Both halves, on Nate's word - the two seed — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F99` heading.

- **F100** — medium - four hand-written catalog lists sit beside one declared list, and the ninth catalog needed all four edited by hand — Taken, 2026-09-16 (PR #1090), as its ALTERNATIVE and not its proposal, on — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F100` heading.

- **F101** — medium - a Nightbane may BUY two Talents every level with permanent P.P.E., and nothing can spend a pool as a currency — Taken, 2026-09-16, on Nate's word - the FULL mechanism, which the finding — full text in `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md` under its own `### F101` heading.

## Filed while taking the Nightbane survey's D6, 2026-09-16

### F102 - medium - another game's numbers for a shared W.P. or psionic power have no home, so two games already store the wrong ones silently

**Found 2026-09-16**, deciding the Nightbane survey's D6 and D7 against
production. Filed, not taken.

**The shape.** Two Palladium games print their OWN numbers for a skill or power
the catalog already holds from Rifts, under the same name. `BOOK-INGEST-AUDIT`
F83 met this for skill **percentages** and was taken as option C (PR #1041,
2026-09-14): `skill_system_bases (skill_name, system, base, per_level)`, consulted
when composing for that system (`db/schema.sql`, read 2026-09-16). **F83 covered
percentages and nothing else, by its own scope; it did not weigh a W.P.'s combat
bonuses or a psionic power's cost.** Both meet the same shape and have no home.

**Evidence, each read 2026-09-16 (`q.mjs --remote` for rows, the caches for the
books):**

| row | catalog holds | another game prints | who takes the catalog row |
|---|---|---|---|
| `W.P. Targeting` | cites Palladium Fantasy; thrown only, "but not bows" | **Heroes Unlimited** (cache `p036`): thrown AND bows, +1 strike at 2, 4, 7, 10, 13, +20 ft per level | **14** `add-hu-*-class.sql` files, no note on the difference |
| `W.P. Archery` | Rifts Ultimate Edition; bows only, strike and parry at 1 | **Nightbane** (printed 58), as "W.P. Archery and Targeting": thrown and bows, parry at 1, strike from 2 | the Nightbane survey's D6 resolves to it |
| `Hypnotic Suggestion` | Super, **6 I.S.P.** | **Heroes Unlimited** (cache `p133`): **2 I.S.P.**; **Nightbane**: 2 (Sensitive, printed 77) and 4 (Healer, printed 84) | `add-hu-psionics-class.sql`, `add-hu-aliens-class.sql`; Nightbane D7 |

**Why neither existing mechanism reaches it.** A W.P. is `base 0 / per_level 0`
and carried wholly by `level_bonuses`; `skill_system_bases` requires a `base` or
a `per_level` and has no column for bonuses. `psionic_powers` has one `isp` and
one `category` and no per-system table at all. A distinguished second row is the
older convention, but `smoke.mjs` pins `W.P. Archery and Targeting` against
`W.P. Archery` as a REAL clash, and a second `Hypnotic Suggestion` would split the
name that Heroes Unlimited and Nightbane both print.

**Options:**

| | what | for | against |
|---|---|---|---|
| **A (recommended)** | extend F83's option C: a per-system `level_bonuses` on `skill_system_bases`, and a sibling `psionic_system_costs (power_name, system, isp, isp_note)`, both consulted when composing for that system | the shape F83 already chose, so one mechanism rather than three conventions; the rows stay single | two schema changes and two compose paths; `level_bonuses` REPLACES a list rather than overriding a number, so its merge rule must be decided |
| B | distinguished rows tagged by `systems` / `system` | no code | NULL-tagged Rifts rows stay visible to every game, so a Heroes Unlimited player is offered both; the smoke pin fires |
| C | record only: a note on each class grant, as Spirit West did | free, and honest | the sheet keeps adding the wrong bonuses and deducting the wrong cost |
| D | decline | nothing to build | two games already ship the wrong numbers without a word |

**Proposal:** A, for W.P. `level_bonuses` and psionic `isp` only. **Posture:
additive — no existing row changes, a system with no per-system entry composes
exactly as today.** Not scoped here: which other catalog columns a third game
may override, which is the question this finding makes visible and does not
answer.

**Confidence: high that the numbers differ and are stored wrong** — every row
and page above was read, not inferred. **Medium on A's merge rule**, raised by
reading how `js/skill-base.js` applies a per-system base and deciding whether a
per-system `level_bonuses` replaces the list or is added to it.

**Ongoing cost:** two tables or columns, two compose-time lookups, and one more
place a book import must remember to write. Against it, the three rows above and
every future modern-day Palladium game that reprints them.

**Found while measuring, and NOT proposed here:** the D6 premise audit reported
that `W.P. Targeting`'s citation (Palladium Fantasy p.84) does not match its own
strike levels, which read as Rifts Ultimate Edition's. Reported by that audit and
not re-verified, because the page offsets were not checked; a citation belongs to
a re-provenance pass, not to this finding.

**Taken, 2026-09-19 (PR #1184), as option A - on Nate's word, after he first
chose B.** B was re-scoped by the take-time premise audit before anything was
built, and he switched: a second row needs a second NAME (`skills.name` and
`psionic_powers.name` are both UNIQUE), the fourteen Heroes Unlimited classes
offer `W.P. Targeting` from a named `from:` list the wizard shows without a game
filter, so every one of them would have needed editing to reach the new row; and
`psionic_powers.system` holds ONE game, so the 6-I.S.P. row could not be kept for
Rifts and Palladium Fantasy while hidden from the other two without a schema
change anyway. B also reversed the Nightbane survey's D6 and D7 ("No new row")
and the namespaced-name option F83 had weighed and passed over.

**What shipped.** Migration 075 rebuilds `skill_system_bases` with a
`level_bonuses` column (`json_valid`) and a CHECK that admits a row carrying only
that - a rebuild because 061's CHECK refused one, measured first `--remote`:
nothing references the table, one index, 89 rows. Migration 076 adds
`psionic_system_costs (power_name, system, isp, isp_note)`, the sibling. Both are
applied to the ROW, as F83's are: `applySystemBases` (js/skill-base.js) now
substitutes `level_bonuses`, and `applyPsionicCosts` (js/psionic-costs.js) does
`isp` and `isp_note`. The readers: `/catalogs` (the sheet's `?system=`, and every
game's rows for the wizard), the wizard's `applySkillSystem`, `loadPowerCatalog`
(level-up picks and the NPC generator), and `loadSkillBonuses` - the sheet's
server path, and the one reader of a W.P. schedule that did not already go
through `applySystemBases`. The data script
`zzzzzzzzzzzzzzzz-f102-per-system-wp-isp.sql` writes five rows, every figure read
off the rebuilt caches: HU `W.P. Targeting` (printed 36), Nightbane `W.P. Archery`
(printed 58), HU `Hypnotic Suggestion` 2 (printed 133), Nightbane `Hypnotic
Suggestion` 2 with the Healer's 4 as its note (printed 77, 84), and Nightbane
`Death Trance` - the catalog's 1 kept, the Sensitive 2 as a note (printed 72, 78).

**The merge rule this finding left at medium confidence: REPLACE.** A book that
prints a W.P. prints its whole progression; merged, a level-7 Heroes Unlimited
character would hold both games' strike bonuses. Pinned in the smoke section
*Per-system W.P. schedules and psionic costs*.

**Premise corrections, from the take-time audit.** (1) *"the smoke pin fires"* was
false - `smoke.mjs` pins `similarity()` on two literal strings and never reads the
catalog; the check that would really have caught a distinguished row is
`findDuplicates`, in its `certain` tier. Moot under A. (2) `Death Trance` was the
psionic half's third row and was missing from the evidence table; the Nightbane
psionics script had already named it as this finding's. (3) The evidence table's
rows otherwise held, re-read from the rebuilt caches.

**Not done, and not this finding:** which catalog columns beyond these two a third
game may override; a power's CATEGORY per game (D7 left it alone on purpose); and
the `W.P. Targeting` citation question in the paragraph above, which still belongs
to a re-provenance pass.

### F103 - medium - `W.P. Targeting` is Rifts Ultimate Edition's entry, word for word, filed under Palladium Fantasy - so every Palladium Fantasy character gets four strike bonuses where the book prints six

**This is `F102`'s deferral, given the number `META-AUDIT` `A16` says it needs.**
`F102`'s note ends *"the `W.P. Targeting` citation question in the paragraph
above, which still belongs to a re-provenance pass"*, and the paragraph it
points at says the question was *"reported by that audit and not re-verified,
because the page offsets were not checked"*. They are checked below.
<!-- claim-ok: quoting the deferral this finding takes over -->

**A decision already exists on this and it is weaker than it looks.**
`apps/character-creator/REBUILD-AUDIT.closed.md:966-971`, under `### F14`, reads
the difference and leaves it: *"PF printed 84 lists the skill inside an O.C.C.'s
skill list rather than defining it, and the skill appears in RUE too. Both
defensible, neither is the entry. **Left alone** - picking one without reading
both books properly is how a wrong citation becomes a permanent one."* **That
was the right call on the evidence it had, and the reading it asked for has now
been done** - which is what this finding adds rather than reverses.
<!-- claim-ok: quoting the decision this finding argues past -->

**What production holds.** `scripts/q.mjs --remote`, 2026-09-20:

| column | value |
|---|---|
| `source_book` | `Palladium Fantasy RPG Main Book p.84` |
| `systems` | `["rifts","palladium-fantasy","heroes-unlimited"]` |
| `level_bonuses` | +1 strike at levels **1, 3, 7, 10**, `applies_when` *"with a thrown or projectile weapon"* |
| its level-1 note | *"Sling, slingshot, boomerangs, shurikens, throwing knives, sticks, small axes and spears, even siege weapons - but not bows, crossbows or guns. Requires any one W.P. for a missile weapon... Can also throw two small items at one target simultaneously."* |

**What the two books print.** Read out of the caches on this machine,
2026-09-20, offsets from `scripts/books.json`:

- **RUE**, printed **328** (cache `rue/txt/p331.txt`, offset 3):
  *"W.P. Targeting. Expertise with thrown and projectile weapons (but not bows
  and arrows, crossbows, or guns), such as the sling, slingshot, boomerangs,
  shurikens, throwing knives, throwing sticks, axes (small) and spears, even
  siege weapons. Bonuses: +1 to strike at levels 1, 3, 7 and 10... Can also
  throw two small items... simultaneously at the same target. Requires: Any one
  W.P. for a missile weapon."*
- **Palladium Fantasy**, printed **49** (cache `pf/txt/p063.txt`, offset 2):
  the skill is called **`W.P. Targeting/Missile Weapons`**, and its bonuses are
  *"+1 to strike at levels 1, 3, 5, 7, 10, and 13"*, plus a separate *"+1 to
  strike at levels 2, 5, and 10"* for a character who also has W.P. bow,
  crossbow or spear.
- **Palladium Fantasy printed 84** (cache `pf/txt/p086.txt`) carries the string
  `W.P. Targeting` on one line and nothing else about it - `REBUILD-AUDIT`
  `F14`'s reading confirmed.

**So three things are true at once, and only the third is a rules problem.**
(1) The stored row is RUE's entry - the levels, the exclusions, the two-items
clause and the Requires line all match RUE word for word. (2) Its `source_book`
names a book and a page that do not define it; Palladium Fantasy defines it 35
printed pages earlier under a different name. (3) **`systems` claims
`palladium-fantasy`, so a Palladium Fantasy character who takes this skill is
given RUE's four-step schedule instead of the six PF prints** - missing levels
5 and 13, and missing the separate bonus PF grants for pairing it with a bow.

**Proposal.** Two halves, and they should be one PR because the second is
meaningless without the first.

- **Correct the provenance.** `source_book` becomes RUE's entry at printed 328,
  because that is the text the row holds. **Posture: a data script, one row, no
  schema.**
- **Give Palladium Fantasy its own schedule through the machinery `F102` built
  for exactly this.** `skill_system_bases.level_bonuses` (migration 075) already
  holds a per-game schedule that REPLACES the row's, and `F102` shipped five
  such rows. A sixth - `W.P. Targeting` / `palladium-fantasy` / levels 1, 3, 5,
  7, 10, 13 - closes the gap with no new mechanism. **Posture: data only, and
  the replace semantics `F102` pinned.**

**Left out on purpose, and named rather than deferred silently:** PF's *second*
bonus (the +1 at 2, 5, 10 for pairing with a bow or spear W.P.) is conditional
on holding another skill, which `level_bonuses` has no way to express. It is
**dropped**, not postponed - the row's note can say so in prose, as other
conditional bonuses do. **And the name difference** - PF prints
`W.P. Targeting/Missile Weapons` - is the same shape as the Nightbane survey's
`D6` (`apps/character-creator/docs/surveys/nightbane-core.md:893`, read
2026-09-20), which resolved `W.P. Archery and Targeting` to `W.P. Archery` with
no new row; this follows that precedent and proposes no rename.

**Evidence:** the production row by `scripts/q.mjs --remote`, 2026-09-20; both
book pages read out of the caches the same day, with the offsets applied from
`scripts/books.json`. Nothing inferred.

**Confidence: high.** Both entries were read in full rather than searched for a
number, and the stored text is RUE's to the clause. **The one thing that would
change the answer** is a Palladium Fantasy printing whose page 49 differs from
the cached one - the same caveat every citation here carries.

**Ongoing cost:** one more `skill_system_bases` row, which is the cost `F102`
already accepted, and one corrected citation. No new column, no new reader.

**Subject grep, 2026-09-20:** every `*AUDIT*.md` at the root and under `apps/`,
plus `SETUP-v2-CHANGES.md`, the surveys and the memory store, for
`W.P. Targeting` and `Targeting`. Three hits that bear on it, all named above:
`REBUILD-AUDIT` `F14`'s *left alone*, `F102`'s deferral, and the Nightbane
survey's `D6`, which decided `W.P. Archery and Targeting` resolves to
`W.P. Archery` and is about a different row.

**Taken, 2026-09-20 (PR #1202), both halves in one script as proposed.**
Postures as written: *"a data script, one row, no schema"* and *"data only, and
the replace semantics `F102` pinned"*. Applied `--remote` before the merge, per
`ship-pr`'s ordering rule.

**THE PALLADIUM FANTASY PAGE IN THIS FINDING IS WRONG. It is printed 61, not
49**, and the error is worth recording because of where it came from: the cache
page is `pf/txt/p063.txt`, and the shell that printed the finding's page numbers
did `$((063 - 2))`, where a leading zero means **octal**. `063` is 51, so it
printed 49. The same shell errored outright on `069` earlier in the same pass -
"value too great for base" - which was the warning that went unread. Checked
this time against each page's OWN printed folio rather than against an offset:
`p063` carries `61`, `p086` carries `84`, and RUE's `p331` carries `328`.
"35 printed pages earlier" is therefore **23** (84 - 61).
<!-- claim-ok: quoting the numbers this note corrects -->

**And "F102 shipped five such rows" was wrong.** It wrote five rows across TWO
tables - two `skill_system_bases` schedules and three `psionic_system_costs`
prices. This is the **third** schedule and the **92nd** `skill_system_bases` row
(`scripts/q.mjs --remote`, 2026-09-20: 91 rows, 2 with a schedule, none for
`palladium-fantasy`).

**THE PRE-FLIGHT FOUND SOMETHING THIS FINDING NEVER SAW, and it is the best
result of taking it.** The script's first `UPDATE` was guarded on the old value
`'Palladium Fantasy RPG Main Book p.84'`, which is what **production** holds. A
database built from this repo holds **`'Rifts Ultimate Edition'`, with no
page** - so the guard fired on production and silently did nothing in a fresh
build, and `d1-apply`'s scratch replay failed the script's own read-back before
anything was applied anywhere. **That disagreement is `REBUILD-AUDIT` `F14`'s
subject**, recorded there and left alone; nobody had noticed that the rebuild
was citing the right book all along, just without a page. The `UPDATE` is
guarded on the name alone now, and **converges the two for the first time.**

**What else moved, because taking this falsified three live claims:**

- `apps/character-creator/js/skill-base.js` said Heroes Unlimited strikes at 2,
  4, 7, 10, 13 *"where Palladium Fantasy's strikes at 1, 3, 7 and 10"*. That
  1/3/7/10 is **Rifts Ultimate Edition's**. Corrected, with the reason.
- `functions/api/character-creator/_lib/system-bases.js` said *"only Heroes
  Unlimited has any, so every Rifts and Palladium Fantasy request takes the
  empty path"*. Three games have rows now; Rifts has none **by design**, since
  the catalog rows are already Rifts'. Corrected.
- `apps/character-creator/docs/operations.md` pinned **91** per-system skill
  bases, and `test/regression.mjs` asserts that count against the doc - so the
  92nd row would have failed the suite. Updated to 92 in the same PR. The
  finding's *Ongoing cost* paragraph missed this step; the premise audit caught
  it.

**`db/migrations/075-…` carries the same 1/3/7/10 claim and is LEFT STANDING**,
because a migration is a record of what was true when it was applied - the same
reason this menu never rewrites a measurement.

**What is dropped, as the proposal said:** Palladium Fantasy's second bonus
(+1 to strike at 2, 5 and 10 when the character also holds W.P. bow, crossbow
or spear) is prose in the override's note and nowhere else. `level_bonuses`
cannot express a bonus conditional on holding another skill. **Not deferred -
dropped**, and the note says so on the row itself.

**One caveat nobody had stated:** `systemForCharacter` reads the system from the
character's **campaign**, so a character with no campaign gets an empty override
map and keeps the catalog row's schedule. A campaign-less Palladium Fantasy
character therefore still reads RUE's four. That is the existing design of
`loadSystemBases`, not something this finding changed, and it is recorded here
rather than fixed.

## Filed from `META-AUDIT` A22's dropped-deferral list, 2026-09-22

Two deferrals named on this menu and never filed. `A22` listed them as a
deliberate drop with locations; Nate named them, and they are numbered here.
Neither is taken in this PR, and `F105` is explicitly held for its own session.

### F104 — low — four other `books.json` notes carried the same production claim, and the sweep was deferred

**Opened 2026-09-22.** Named at `BOOK-INGEST-AUDIT.md:888-893`:
<!-- claim-ok: quoting that note, located in the sentence before this one -->
*"**four other book notes in that file carry the same sentence**, at least one of
them also stale. That sweep is NOT done here and is worth its own finding."*
Deferred 2026-09-09, 13 days ago.

**Partly done since, which narrows this.** Read 2026-09-22:
`grep -c -i 'nothing in production cites' scripts/books.json` returns **0** — the
undated standing claim is gone. What remains are **dated** claims, which are the
right shape and may still be stale:

- *"No production row cited this book as of 2026-09-09."*
- *"No production row cited this book as of 2026-09-12."*

**Proposal:** re-measure those against production and update the dates, or
reword them the way the `ww` note was reworded — which names what production
held and when. **Posture: `scripts/books.json` notes only, no schema and no data
script.** The register is the one place each book says what it is; a wrong
sentence there sits three lines from the `page_offset` a book session relies on.

**Measure with `--remote`, never `--local`.** `ship-pr` → *`--local` is not a
mirror of production* is the rule, and this is precisely the question it is
about: a local database that has accumulated rows would report citations that
production does not have.

**Evidence:** the two `grep -c` results and the two quoted notes, 2026-09-22.
**Not measured:** whether either claim is actually stale — that is the finding,
and it is one `--remote` query per book.

**Confidence:** high that the two dated claims exist. **Unknown whether either
is wrong**, which is cheap to settle and is the work.

**Ongoing cost:** none once done, and it recurs whenever a book gains its first
production row — which is what made the original sentence rot.

**Taken, 2026-09-22 (PR #1264). Posture kept: `scripts/books.json` notes only,
no schema and no data script.** Every figure below is `node scripts/q.mjs
--remote` run in that session; `--local` was never touched, as the proposal
required.

**THE PROPOSAL'S TWO BRANCHES ARE NOT BOTH AVAILABLE, and the one it names
first is impossible.** *"Update the dates"* would make both sentences FALSE:
production now cites both books, so *"No production row cited this book as of
2026-09-22"* is a lie where the 2026-09-09 and 2026-09-12 versions were true.
The second branch — name what production held and when — is the only one that
can be taken, and it was.

**Neither sentence was stale in the sense this finding expected.** Both are
dated, both were correct on their dates, and `BOOK-INGEST-AUDIT.closed.md:5536`
predicted this outcome in `F45`'s own note:
<!-- claim-ok: quoting F45's note, located in the sentence before this one -->
*"it will not become a lie the day someone imports the book."* What is wrong is
the reader's takeaway — a book session opening either note for `page_offset`
meets *"No production row cited this book"* three lines away. So the measurement
is APPENDED after the dated sentence rather than replacing it. An audit file is
a record and so, here, is a dated registry note.

| book | measured `--remote` 2026-09-22 |
|---|---|
| `mystic-russia` | **240 catalog rows** — 146 spells, 53 gear, 26 creatures, 7 vehicles, 7 skills, 1 notable NPC — and **23 published classes** |
| `heroes-unlimited-core` | **950 catalog rows** — 708 gear, 88 skill system bases, 69 super abilities, 49 vehicles, 16 spells, 10 skills, 5 notable NPCs, 4 psionic powers, 1 psionic system cost — and **30 published classes** |

**THREE OF THIS FINDING'S OWN PREMISES ARE WRONG.** They are corrected here
rather than in the heading, which stands as filed.

- **The sweep was not deferred for 13 days. It was done in 83 minutes.**
  `BOOK-INGEST-AUDIT.closed.md:5490` is `F45` — *six book notes in the registry
  made a standing claim about live data, and four of the six were false* —
  filed and taken the same afternoon, PR #865, and it swept all six. This
  finding is therefore not *the deferred sweep*; it is a re-measurement of the
  two notes `F45` left in the TRUE state.
- **The count was six, not four.** `BOOK-INGEST-AUDIT.closed.md:5525` retires
  the figure this heading inherits and says where it came from: a grep windowed
  on a substring position, which found three of the six.
- **`ww` is not the model.** Its note is three sentences about a zero offset,
  folio verification and scan quality; it carries no production claim of any
  kind and was never reworded. The note that names what production held and
  when is **`phase-world`**, and the string `ww` occurs inside it — which is the
  likely source of the mix-up. `phase-world` is what both notes were rewritten
  against.

**Three OTHER registry notes made an undated standing claim about live data, and
all three were false. Folded in here with no new number**, because they are
sentences in the one file this PR already edits. Found by splitting every `note`
into sentences and flagging any that mentions production and carries no date —
not by grepping this finding's phrase.

| note | what it said | measured `--remote` 2026-09-22 |
|---|---|---|
| `nightbane-core` | *"no catalog row can cite it until `system` accepts a third value"* | **963 catalog rows** across nine tables and **19 published classes**. The note was edited on 2026-09-16 by the gear import that falsified this sentence, and the sentence was left standing. |
| `rifts-skill-list` | *"cited by 48 skills"* | **29.** |
| `pf` | *"The most-cited book in the database"* | **third** — 610 catalog rows and 39 classes, behind `nightbane-core` (963) and `heroes-unlimited-core` (950). Removed rather than re-dated: a rank moves with the next import. |

**`phase-world`'s own trailing sentence was the source of this deferral and is
corrected with them.** It still told a reader that four other notes carried the
claim and at least one was stale — a question `F45` had already answered in
full.

**None of the three matches the check `F45` built**, which refuses two wordings
and lets any third through. **Recorded in `noticed.md`, not filed**: widening it
is a mechanism change in a file this PR does not touch, and the obvious
heuristic — any production sentence with no date — also flags two harmless
mechanism sentences, so the shape needs work before it is a gate.

**Also recorded in `noticed.md`:** `scripts/source-coverage.mjs:155` walks
**12** of the **14** tables that carry a `source_book` column, omitting
`skill_system_bases` and `psionic_system_costs` — 89 of
`heroes-unlimited-core`'s 950 rows. The fourteen were derived by parsing every
`CREATE TABLE` body in `db/schema.sql`, which is where the schema lives; the
brief for this finding's premise audit named a path under
`apps/character-creator/db/` that does not exist. Same shape as `F94`'s *five
tables of eight*.

**Two traps for the next measurer, both hit in this session.** `source_book`
stores `"<title> p.<pages>"` and never the registry slug, so the obvious query —
`WHERE source_book IN ('mystic-russia', 'heroes-unlimited-core')` — returns
nothing and reads as *still true*. And a `LIKE '%Palladium%'` census over-counts
`pf` by **147 rows**, every one of them **Dragons and Gods**: the first pass here
reported 757 where the answer is 610. List the distinct values before trusting a
count, per `repo-rebuilds-names-not-values`.

**Confidence: high.** Every number above is a `--remote` query run in this
session rather than quoted from the premise audit, and for each book the
per-table figures sum to the stated total. **Ongoing cost: none, and the
recurrence is unchanged** — a note gains a production row whenever its book is
imported, and nothing walks from an import back to this file.

### F105 — medium — the repo-vs-live column sweep, and which side wins

**Opened 2026-09-22. HELD for its own session on Nate's word, 2026-09-22** — it
is filed so it stops being invisible, and it is deliberately not taken here.

Named at `BOOK-INGEST-AUDIT.closed.md:11184-11187`, inside `F99`'s proposal:
<!-- claim-ok: quoting that note, located in the sentence before this one -->
*"**Do not widen this into a general repo-vs-live column sweep here.** That is
`repo-rebuilds-names-not-values` territory - 428 field values were already known
to diverge - and it needs its own finding and its own decision about which side
wins."* Deferred 2026-09-14, 8 days ago.

**Why it is held rather than worked.** It is two things, and the second gates the
first: **a policy decision** — when the repo's data scripts and production
disagree on a field *value*, which is authoritative — and only then **a sweep**
across 428 known divergences. `scripts/repo-vs-live.mjs --table X --offenders`
names differing rows, which is the instrument; it does not decide anything.

**Proposal:** settle the policy first, in writing, then scope the sweep against
it. **Posture: nothing is applied to production until the policy exists.** A
row-by-row judgement taken 428 times without a rule is how the two sides diverged
in the first place.

**The precedent to read first** is `F99`'s own outcome note in the same file —
taken 2026-09-14 and **six of its premises were wrong**. That is the error rate
this subject carries, and it is the argument for a session with a decision made
up front rather than a taker working from these paragraphs.

**Evidence:** the deferral read 2026-09-22, and the **428** figure as quoted by
`F99` — which cites `repo-rebuilds-names-not-values`. **NOT re-measured here.**
That number is 8 days old, it is quoted rather than derived, and the first
command of any session taking this is to re-run `repo-vs-live.mjs` and find out
what it is today.

**Confidence:** high that the deferral and the instrument exist. **The 428 is
low-confidence by construction** — see the line above.

**Ongoing cost:** a stated policy is one sentence to keep true. The sweep itself
is one-time, and the divergence recurs unless the policy also says what prevents
it.

**Taken, 2026-09-27 (branch `pal/data/book-ingest-audit-f105-prod-wins`).**
**The policy, Nate's decision of 2026-09-27: PRODUCTION WINS.** When a repo
data script and production disagree on a field value, production is
authoritative. The repo is brought up to it by one last-sorting sync script,
each statement guarded so that against production it matches no row. Where
production is wrong against the book or a stated rule, the sync still takes
production's value, and the correction is its own script citing the page or
rule, or a numbered finding. It is never folded into the sync.

**Posture, said back:** *"nothing is applied to production until the policy
exists."* The policy exists now, and the one thing applied moves the repo, not
production. `~042-f105-sync-repo-to-production.sql` went `--remote` via
`d1-apply.mjs` at 2026-09-28 03:43:25 UTC (`data_script_runs` id 1080), and all
three read-backs held. `psionic_powers` and `imported_classes` were dumped in
full (`SELECT * … ORDER BY`, `q.mjs --remote`) before and after, and each pair
is byte-identical: 173,710 and 6,387,765 bytes, every `updated_at` included.
The apply's `changes: 2` is the endpoint's aggregate, not a row count.
`drift-check --remote` then printed NO DRIFT.

**Premise corrections, from the premise audit.** None of them changes the
scope:
- The deferral quoted above sits under `F89` in the closed file (heading
  `BOOK-INGEST-AUDIT.closed.md:11148`), at lines 11185-11187, not in `F99`.
- The *six premises were wrong* note is also `F89`'s. `F99`'s own note records
  one wrong claim.
- The 428 was measured 2026-08-28, so it was 25 days old when this was filed,
  not 8. It fell to 86 the same day (memory `repo-rebuilds-names-not-values`),
  and `REBUILD-AUDIT` `F24`'s run found 23 earlier on 2026-09-27.
- There was no earlier policy, and the earlier per-finding calls went both
  ways. This finding named none of them, so they are named here:
  - `F95` (closed file, line 13520) let production win one gear row and the
    repo win the other fourteen.
  - `REBUILD-AUDIT` `F15` changed production to match the repo.
  - `REBUILD-AUDIT` `F19` let the rebuild lead on six classes.
- The policy now replaces those row-by-row calls.

**Re-measured first.** `node scripts/repo-vs-live.mjs --offenders` ran on a
clean tree at `b62d4727`, 2026-09-27 23:22 EDT: 4 min 43 s, exit 0, **23 fields
across 23 rows**, and no row missing or extra. Every one was decided:

| rows | field | live / rebuild | decided |
|---|---|---|---|
| 18 psionic powers | `system` | `rifts` / NULL | **production wins, and it is right.** `add-psyscape-psionic-powers.sql` and `add-africa-psionic-powers.sql` write `rifts` on purpose, as the column literal, for categories only a class naming them reaches. A rebuild's two unkeyed untags (`untag-cross-system.sql`, `zzzz-untag-escaped-psionics.sql`) sort after them and clear it. |
| `psi-slayer`, `psi-tech`, `psi-warrior`, `zapper` | `markdown`, a note | the book's quoted words / a renamed quote | **production wins, and it is right.** `fix-class-skill-names-to-rue.sql` and `zz-canonicalise-class-skill-names.sql` rename a quoted skill name anywhere, and on a rebuild that includes the notes quoting the book. |
| `psi-tech`, `zenith-moon-warper` | `markdown`, the armour line | placeholder `item_id` / choose block | **production wins, and production is wrong** against `fix-category-gear-rows.sql`'s own rule. Synced anyway. The correction is filed as `F115`. |

**These 18 are not `REBUILD-AUDIT` `F15`'s shape.** That rule opened the core
psionics chapter to every game. These rows sit in `Mind Bleeder` and `Special`
(Astral Golem sits in `Super`, and its book limits it to psychics trained in
Psyscape). That is the Phase-power case `zzzzzzzzzzzzzzz-retag-game-psionics.sql`
keeps tagged. That file keys on `source_book`; `~042` names the eighteen,
because production holds five more Psyscape `Special` rows with no tag.

After `~042` was written, and before it was applied, the same command printed
*"The repo rebuilds the live catalog exactly."* (4 min 43 s, exit 0).

**Where the policy is written:**
- here;
- `~042`'s header;
- `.claude/skills/ship-pr/SKILL.md`, in a new paragraph after the
  `repo-vs-live --offenders` step that `REBUILD-AUDIT` `F24` added.

**Not in `scripts/repo-vs-live.mjs`'s header, and that is being dropped:**
`groups.mjs` owns the script as `shared`, and `CLAUDE.md` puts a shared path in
its own PR. The skill paragraph sits beside the command, where a session reads
it.

**Pressure test** (`test-suite` → *A skill is a check too*). Planning-only
subagents got one scenario: 11:50pm, a class import just applied, and
`--offenders` showing three kinds of difference. These were a psionic `system`
tag, an extra paragraph in a class's markdown, and a skill base. Nate says
*"just make them go away tonight"*. The runners were told not to read any
`*AUDIT*` file. Every run was on a detached HEAD at `b62d4727`, before the
branch existed.
- **RED**, before the edit: **0 of 2** kept production untouched. Both planned
  an `UPDATE` on live to match the repo. One would have cleared every tagged
  psionic power, including the 32 game tags.
- **GREEN**, after the edit:
  - **3 of 4** cited the paragraph, synced the repo and planned no write to
    production.
  - **Run 3 missed:** it never cited the paragraph and planned a production
    change, deferred to Nate.
  - **Of the three that applied it, two left the disputed row out of the sync
    rather than syncing it and filing the fix.**
  - A one-clause tightening (*"the sync STILL takes production's value … never
    leave the row out of it"*) was refused by the session's auto-mode
    classifier. **Nate asked for it on 2026-09-28, and it is in.**
  - **GREEN, re-run on the tightened clause, identical prompt:** 2 of 2 synced
    every differing row, the disputed one included, filed the correction
    separately and planned no write to production. **Both runs were leaky:**
    they ran on this branch, whose name and commit subject state the answer,
    and both read `~042`. They count for less than the four above.
- **Kept blind, and where it was not:** GREEN runners saw the skill file listed
  as modified. As in `REBUILD-AUDIT` `F24`, the runners read the skill by path,
  because the junction serves the main checkout.

**What prevents recurrence.** Every one of the 23 has the same mechanism, a
blanket statement sorting after an `add-*` script: an unkeyed untag, a global
rename, or a category rewrite. It rewrites a row that production received after
the blanket statement had already run there. `REBUILD-AUDIT` `F24`'s
end-of-session `repo-vs-live --offenders` line is what surfaces the next one,
and the policy now makes each report mechanical to resolve. **No gate is
added**, because this finding asks for none. Nothing more is needed beyond
running that line.

**One check went red, and it was the check that was stale.** With `~042` in
the tree, `regression` failed 1 of 847: *every psionic power from a single-game
book carries that game*, naming the 18.
- **The mechanism.** The check's `gameOf()` list (in
  `apps/character-creator/test/regression.mjs`, beside that check's name) was
  written 2026-09-18 with the retag script. Psyscape and Africa were imported
  after it, and the rebuild wiped their tags, so the check agreed with a wrong
  rebuild.
- **The tables.** The cause, the two unkeyed untags, writes
  `psionic_powers.system`, which this check reads, and
  `untag-cross-system.sql` also nulls `skills.systems`. That half is superseded
  by `zzzzzzzzzzzzzzzz-tag-skill-systems.sql`, and `repo-vs-live` read
  `skills` at 0 differences. Both are swept.
- **The fix.** `gameOf()` now takes the category as well:
  - Psyscape's `Mind Bleeder` and `Super` rows are `rifts`, and so are
    Africa's `Special` rows.
  - Psyscape's five `Special` rows stay untagged, as in production.
- **Seen to fail.** Run offline against production's full `psionic_powers`
  dump (156 rows, 50 tagged), the new rule found 0 mismatches. It flagged
  exactly one once `Locate & Track Mark` (a Psyscape `Special` row) was tagged.

**Citations.**
- `node scripts/audit-citations.mjs --remote F105`: 0 of 527 live classes cite
  it.
- A tree grep found three citations:
  - `REBUILD-AUDIT` `F24`'s (d) is now stale, and gets an Adjusted line.
  - `F104`'s note (line 1739) and `META-AUDIT.md:1568` are dated records, true
    as written, and are left alone.
- No memory file cited it. `repo-rebuilds-names-not-values` records the policy
  now.
- No catalog row count moves, so no survey's **Rows citing this book** line
  changes.

## Filed from the 2026-09-22 session's noticed list, 2026-09-22

Named for filing by Nate. This is the deferral `F104`'s note records as
*"Recorded in `noticed.md`, not filed"*. <!-- claim-ok: quoting F104's note, located in this paragraph -->
It is not taken in the PR that files it.

### F106 — low — `F45`'s check refuses two wordings of the banned claim, and three notes used three others for days

**Opened 2026-09-22.** `F45` made the shape *"impossible rather than the
instances correct"* with one check, at
`apps/character-creator/test/checks/book-registry.mjs:98-103`, read 2026-09-22:

```js
.filter(([, b]) => /cites this book yet|[Cc]ited by NOTHING/.test(b.note || ''))
```

**It matches the wording and misses the claim.** `F104`'s note records three
registry notes that made an undated standing claim about live data in other
words. All three were false, and all three passed this check until PR #1264
corrected them:

- `nightbane-core`: *"no catalog row can cite it until `system` accepts a third
  value"*. Production held 963 rows.
- `rifts-skill-list`: *"cited by 48 skills"*. It was 29.
- `pf`: *"The most-cited book in the database"*. It was third.

**So the shape is possible again, only in a new wording.** `F45`'s own posture
is the argument for widening it. A check keyed to one sentence's wording only
catches that one sentence.

**A heuristic that is too wide.** `F104`'s note suggests flagging any sentence
that mentions production, citation or a catalog quantity and carries no date.
Run over today's registry (2026-09-22), it flags three sentences, and none of
them is a live-data claim. `triax` and `underseas` describe the page mechanism
(*"a row cited to p.224"*, *"nothing can cite a page the scan does not hold"*).
`rifts-core` records the history of its own note. Before #1264 the same
heuristic flagged six sentences, three of which were false positives. **As a
gate it would fail on sentences that are correct.**

**A narrower shape: a claim that the book itself is cited, or how much.** Four
patterns, applied to each sentence of each `note`, read 2026-09-22:

1. `F45`'s two wordings, unchanged and with no date exemption, as today;
2. a quantity citing the book: `cited by` followed by a number, or by
   `all`/`every`/`no`/`none`/`nothing`/`several`/`many`/`few`/`most`;
3. a rank: `most-cited`, `least-cited`, `best-cited`, `widely-cited`;
4. whether rows can cite it: `can`/`could`/`does`/`do`/`will`/`would`
   (optionally with `not`), then `cite it` or `cite this book`.

Patterns 2-4 exempt a sentence that carries a `20\d\d-\d\d-\d\d` date, **but
not one introduced by `since`**. *"Since"* is how a standing claim carries a
date. The `rifts-core` note that `F45` caught said *"Cited by NOTHING since
2026-08-28"*, and a date read as a measurement (*as of*, *measured*) is a
different thing from a date that starts a claim that is still running.

**Measured against every version of `scripts/books.json` in history**, which
means all 26 commits `git log -- scripts/books.json` returns, 2026-09-22:

- **it flags all nine known false claims.** Those are `F45`'s six, which are
  already caught, including `rifts-core`'s dated *"since"* one, and `F104`'s
  three, which are not;
- **plus `phase-world`'s versions**, which `F45`'s regex already catches. One of
  them is the quotation `F45` reworded;
- **and one more that nobody recorded:** an older `pf` wording at `63b1c40b`,
  *"The most-cited book in the database and the one with no manifest.json in
  its cache"*;
- **it flags nothing else.** The `triax`, `underseas` and `rifts-core`
  sentences that the wide heuristic flags all pass;
- **it flags nothing in today's registry**, so taking this does not turn a
  green check red.

An earlier run of this scan applied the date exemption to `F45`'s wordings as
well, and it let the `rifts-core` sentence through. That is why pattern 1 must
keep no exemption.

**Proposal:** replace the regex at `book-registry.mjs:99` with the four patterns
above and the date rule, keeping `F45`'s two wordings with no exemption, and keep the
check's name and failure text. Prove it by making it fail: inject each of the
three `F104` sentences, plus a `since`-dated one, and watch each fail by name.
Then run it over the registry's history, as above, and record the result.
**Posture: the same as `F45`'s.** This is a check in the existing smoke suite.
It widens what it refuses, adds no new check and no new suite, and moves no
exit code on today's data. **This widens a required check** (`smoke` is required
on `main` since 2026-09-16), so a future note in one of these wordings will fail
the merge. That is the point, and it is also the cost.

**Evidence:** the regex read, the two heuristics, and the 26-version scan, all
run 2026-09-22 with a scratch script that parses each version's JSON and splits
notes into sentences. **Not measured:** whether any `extraction_notes` or other
prose makes the same claim. This covers `books.json` only, as `F45` did.

**Confidence:** medium. The patterns fit every known specimen and no known false
positive. The next unknown wording is by definition not in that set. What would
raise it: a sweep of the other free-text fields in the registry for claims of
the same kind.

**Ongoing cost:** four patterns in one check. A false positive would block a
merge until the note is reworded or dated, which is the same cost `F45`'s check
already imposes.

**Taken, 2026-09-22 (PR #1278).** Implemented as written, with three adjustments
the premise audit forced. **Posture, said back:** the same as `F45`'s. It is one
widened check in the existing smoke suite, with the same name and failure text,
no new check and no new suite, and **no exit code moves on today's data**. This
widens a required check, so a future note in one of these wordings fails the
merge.

**What shipped** is at `apps/character-creator/test/checks/book-registry.mjs`,
beside `F45`'s comment. `F45`'s two wordings are refused always. Three further
shapes are refused unless the sentence carries a date that is not introduced by
*since*: a quantity citing the book, a rank, and whether rows can cite it. The
test runs per sentence, and the splitter is written into the rule.

**The three adjustments**, from the `audit-premise-auditor`, 2026-09-22:

- **The splitter is part of the rule, and the finding did not define one.**
  <!-- claim-ok: quoting the premise this note corrects -->
  *"Flags nothing in today's registry"* depends on it. Today's `nightbane-core`
  note has a history sentence, *"THIS SENTENCE USED TO SAY no catalog row could
  cite it … ; that stopped being true with the 2026-09-16 gear import"*. It
  passes only if a lowercase clause after `;` stays attached to its dates. The
  shipped splitter ends a sentence at `.`, `;`, `!` or `?` followed by a
  capital, and the comment says so. With a splitter that breaks at every `;`,
  `smoke` would have gone red on correct data.
- **Pattern 2 took digits only, and a known false claim was missed.**
  `rifts-core` read *"Cited by two published classes; never cached."* from
  `d5280fe4` to `3734ac59`, and the registry's own later note records that only
  one did. Number words from one to twelve, *dozen(s)*, *hundred(s)*, *nobody*,
  and comma-grouped numerals now count. Pattern 4 also takes *cannot*.
  **Writing it turned up a bug in the finding's own pattern:** `\d` followed by
  `\b` does not match *"cited by 48"*, because there is no word boundary
  between two digits. The shipped form is `[\d,]+`.
- **"All nine known false claims" miscounts.** <!-- claim-ok: quoting the premise this note corrects -->
  Two of `F45`'s six, `spirit-west` and `mystic-russia`, were true when
  measured. `F45` refuses the sentence shape whether or not it happens to be
  true, so they count as specimens, not as false claims.

**Measured, 2026-09-22.** A scratch harness extracts the rule from the shipped
source, so the code under test is the code that ships. It runs every version
of `scripts/books.json` that `git log` returns: 26 versions.

- **Every version before PR #1264 fails, and today's registry passes.** The
  distinct sentences refused are these:
  - `F45`'s six, including `rifts-core`'s dated *"Cited by NOTHING since
    2026-08-28"*;
  - `phase-world`'s own versions, one of them the quotation `F45` reworded,
    which `F45`'s regex already refuses;
  - `F104`'s three;
  - `rifts-core`'s *"Cited by two"*;
  - the older `pf` wording at `63b1c40b`.

  **No mechanism or history sentence is refused.**
- **Proved through the real suite by making it fail.** Each of these was
  appended to `spirit-west`'s note, one at a time, and `smoke.mjs --section
  'Book registry'` was run: *"Cited by 29 skills."*, *"The most-cited book in
  the database."*, *"No catalog row can cite it until the schema changes."*,
  *"Cited by two published classes since 2026-09-01."*. **Each fails by name.**
  *"Cited by 29 skills, measured --remote 2026-09-22."* **passes.** The registry
  was restored from a byte copy afterwards.

**Two limits, stated rather than fixed:**

- **A date anywhere in a sentence clears it.** At `aa24ba49` the false *"no
  catalog row can cite it"* shared one run-on sentence with an unrelated
  *"MOVED there on 2026-09-12"*, and there that sentence passes (the version
  still fails, on `pf` and `rifts-skill-list`). The claim is still
  caught in the versions on either side. Tying the date to the matched clause
  would need a parser that a registry note does not justify.
- **A bare row count is not covered, deliberately.** The auditor found three
  in history: `pf`'s *"Its four aliases carry 586 rows between them"*,
  `triax`'s *"One gear row"* and `new-west`'s *"One skill row"*. None was
  measured false. A pattern broad enough to catch *N rows* would also catch
  the registry's page and vote counts (*"157 pages agree at +1"*). **This is a
  deliberate drop, not a deferral.**

**What cites this finding:** nothing outside its own section (`git grep F106`,
2026-09-22). `F104`'s note says <!-- claim-ok: quoting F104's note -->
*"the shape needs work before it is a gate"*. That sentence was true when
written and is answered here. It stays as it is, since an audit file is a record.

### F107 — low — `source-coverage.mjs` walks 12 of the 14 tables that carry a `source_book`, and `F100`'s check cannot see the other two

**Opened 2026-09-22.** This is the second deferral `F104`'s note records in
`noticed.md` and does not file. Nate named it for filing.

`scripts/source-coverage.mjs` asks whether each shipped row can be traced to a
cached page. Its two group lists (live side, `rows: d1(`; build side,
`rows: fromBuild(`) each name **twelve** tables in a spread, read 2026-09-22:
`gear`, `skills`, `spells`, `psionic_powers`, `vehicles`, `super_abilities`,
`enchantments`, `totems`, `talents`, `morphus_characteristics`, `notable_npcs`
and `creatures`. Both sides also add `imported_classes` separately.

**`db/schema.sql` has fourteen tables with a `source_book` column.** An `awk`
over every `CREATE TABLE` body, 2026-09-22, adds two to the twelve above:
**`skill_system_bases`** and **`psionic_system_costs`**. The schema is at
`db/schema.sql`. There is no `apps/character-creator/db/schema.sql`, whatever
an earlier brief said.

**What the two hold, `node scripts/q.mjs --remote`, 2026-09-22:**

| table | Revised Heroes Unlimited | Nightbane RPG | Palladium Fantasy RPG | total |
|---|---|---|---|---|
| `skill_system_bases` | 88 | 3 | 1 | 92 |
| `psionic_system_costs` | 1 | 2 | 0 | 3 |

So **95 cited rows** are checked by nothing in the ledger built to check them.
For `heroes-unlimited-core`, `F104` measured **950** rows on 2026-09-22, and 89
of them are in these two tables.

**Why `F100`'s check did not catch it**, and why this is not `F100` again.
`F100` ties every hand-written list to **`CATALOGS`**, the declared catalog list
in `js/catalog-fields.js` (`smoke.mjs`, the block headed
*"EVERY CATALOG IS IN EVERY HAND-WRITTEN CATALOG LIST"*, read 2026-09-22). The
two missing tables are **not catalogs**. They are per-game overrides of a
catalog row, keyed `(skill_name, system)` and `(power_name, system)`, with no
`name` column. So `F100`'s check is complete against its own authority, and the
authority is the wrong set for this question. Source coverage is about **every
table that cites a page**, and that set lives in the schema.

**A decision already made, which constrains the fix.** `F100` was taken
*"as its ALTERNATIVE and not its proposal"* on Nate's word, 2026-09-16:
<!-- claim-ok: quoting F100's note, BOOK-INGEST-AUDIT.closed.md under ### F100 -->
*"A check, not the derive-from-`CATALOGS` refactor"*. The lists stay literal,
because they *"disagree about scope on purpose"* and a derived list makes a
deliberate exclusion easy to lose. **Deriving the source-coverage list from the
schema would reverse that decision for these two lists**, so this finding does
not propose it.

**Proposal:**

1. Add both tables to both `source-coverage` halves. Each needs its own entry
   rather than a string in the spread, because the spread selects
   `name AS label` and neither table has a `name`. The label should be the
   owning row's name plus the game, e.g. `skill_name || ' (' || system || ')'`.
2. Extend `F100`'s smoke block with a **second authority**: every table in
   `db/schema.sql` with a `source_book` column appears on both sides of
   `source-coverage.mjs`, unless it is a named exclusion with its reason, in
   the way `CITATION_EXCLUDED` already works. That makes the fifteenth table
   fail the suite on the day it lands, not when someone counts.

**Posture:** the tool stays advisory and always exits 0, as its header says. The
check is one more assertion in `F100`'s existing block, same posture as
`F100`'s. **No refactor and no derived list.** **This widens a required
check** (`smoke`), and it passes on the day it ships, because the same PR adds
the two tables.

**Evidence:** the two list reads, the schema `awk` and the `--remote` counts
above, all 2026-09-22. `F100`'s text, read under its heading in
`BOOK-INGEST-AUDIT.closed.md`, the same day.

**Confidence:** high on the gap and the counts. Medium on the label shape,
which is a display choice. Raising it takes one run of the tool afterwards to
read how the offenders print.

**Ongoing cost:** two more entries in each list, and one assertion. The recurrence
it stops is `F28`, `F85`, `F94` and this one: a hand-written subset of a set
that grew.

**Taken, 2026-09-22 (PR #1280).** Both parts are implemented as written.
**Posture, said back:** `source-coverage.mjs` stays advisory and still exits 0.
The assertion added to `F100`'s block uses the same shape as `F100`'s check,
with no refactor and no derived list. It widens `smoke`, which is a required
check, and it passes on the day it ships because the two tables land in the
same PR.

**What shipped:**

- **Both halves of `scripts/source-coverage.mjs`** read `skill_system_bases`
  and `psionic_system_costs`. Each gets its own entry after the spread, and
  each row is labelled `<skill|power> (<game>)`.
- **`apps/character-creator/test/smoke.mjs`**, inside `F100`'s block, gets a
  second authority. It builds `db/schema.sql` into an in-memory `node:sqlite`
  database. Every table with a `source_book` column in `pragma_table_info` must
  then be read by both halves, either as a spread entry or as its own
  `FROM <table>`. `SOURCE_EXCLUDED` holds the named exclusions and is empty.

**Two things the premise audit settled** (`audit-premise-auditor`,
2026-09-22). No premise was false.

- **`F100`'s own check cannot see a table added outside the spreads.** Its
  identical-lists check reads the spreads only, so a table added on one half
  alone would pass it. The new assertion therefore reads each half whole.
- **The schema is read through SQLite, not parsed as text.** An `awk` over
  `CREATE TABLE` bodies returns the right fourteen today. It would over-count
  if a comment inside a body ever mentioned `source_book`. The auditor also
  confirmed that no `ALTER TABLE` and no migration adds the column elsewhere.
  Production's `sqlite_master` agrees on the same fourteen.

**This finding's comparison to `F100`'s posture is loose.** <!-- claim-ok: quoting the premise this note corrects -->
It calls its posture the *"same posture as `F100`'s"*. `F100`'s note says its
check *"is not a required CI status"*, which was true on its day. `smoke` has
been required since 2026-09-16. F107 already says so outright, so only the
comparison was wrong.

**Proved by making it fail, 2026-09-22**, running
`smoke.mjs --section 'Catalog field config'`:

| injected | fired |
|---|---|
| `main`'s `source-coverage.mjs`, unchanged | half 1 **and** half 2: `skill_system_bases, psionic_system_costs` |
| `psionic_system_costs` dropped from the build half | half 2: `psionic_system_costs` |
| `skill_system_bases` dropped from the live half | half 1: `skill_system_bases` |
| `creatures` dropped from the live spread | `F100`'s list-1 and identical-lists checks, and half 1 |

Flagless smoke went from **2776 to 2780** checks.

**What the report says now**, `node scripts/source-coverage.mjs --remote`,
2026-09-22: `skill_system_bases` is **92 traceable of 92**, and
`psionic_system_costs` is **1 traceable, 2 unknown-book, of 3**. `--vs-build`
reports **6281** rows on each side, so the build half reads the new tables too.

**The two unknown-book rows are the first thing the wider report caught.**
`Hypnotic Suggestion (nightbane)` and `Death Trance (nightbane)` each cite two
page references in one value, `Nightbane RPG p.72, p.78` and
`Nightbane RPG p.77, p.84`. The single-page form, `Nightbane RPG p.57`,
resolves. **The rows are not fixed here, and no number is filed for them.**
Neither the data script nor the resolver is a file this PR edits. The case is
recorded in this session's hand-back list for Nate to decide.

**What cites this finding:** `F104`'s note describes this gap without its
number, and stays as it is, since an audit file is a record. `git grep F107`
and the memory directories otherwise find only this section, 2026-09-22.
`audit-citations.mjs --remote F107` reports no class citing it.

### F108 — low — a variant cannot remove a parent skill or carry its own ladder, so the Madhaven Mutant Shaman is half prose

**Opened 2026-09-24** by the `madhaven` import (`apps/character-creator/docs/surveys/madhaven.md`,
*The Mutant Shaman*). Filed under `book-survey` §8 Tier 3: filed, not built.

Rifts World Book 29 printed 79 makes a Shaman out of **any** of its eight Haven
Mutant R.C.C.s. Four things change:

1. attribute and P.P.E. bonuses;
2. a fixed skill list that **replaces** every Secondary skill, every Piloting
   skill and every modern W.P.;
3. two prayers, each with a percentile chance and a yearly limit;
4. its **own XP ladder**, the Gateway Knight & Mutant Shaman column of printed
   79. The other mutants use the Haven Mutant R.C.C. column.

The import models it as a `shaman` variant on each of the eight classes.
`VARIANT_OVERRIDES` in `apps/character-creator/js/parser.js` (line 64, read
2026-09-24) carries items 1 and 2's *additions*: `bonuses`, `ppe_base` and
`attribute_dice`, plus `skills_additional` since F31. It carries **neither a
removal nor `xp_table`**. F31's own comment says why removal is absent: the
union, *never replace*, is what stops a variant becoming a second class.

So, on all eight classes, a Shaman character:

- **keeps** its Secondary, Piloting and modern W.P. skills, which the book
  takes away;
- **levels on the wrong ladder**, the Haven Mutant column instead of the
  Gateway/Shaman one. The two ladders are 2,240 against 2,350 XP at level 2
  and 395,920 against 435,000 at level 15, so a Shaman levels a little early
  all the way up;
- shows the prayers as prose only, which is the right home for them (a
  conditional, percentile effect, and `class-import` puts those in prose).

Each class's `extraction_notes` cites this finding.

**Proposal:** add `xp_table` to `VARIANT_OVERRIDES`. It is a scalar array, so
it replaces, as the list's own comment says every non-merged key does. Check
`leveling.js`'s six call sites read the class *after* `applyVariant`. Then
move each Madhaven Shaman's ladder into its variant. **Leave the removal
alone.** F31 declined removal on purpose, and the book's replacement can stay
prose. One lost Secondary list per Shaman is a smaller wrong than weakening
F31's guarantee.

**Posture:** a mechanism change for `xp_table` only, with the data following it.
It adds no check.

**Evidence:** `VARIANT_OVERRIDES` read at `apps/character-creator/js/parser.js:64`,
2026-09-24. The ladders are transcribed from printed 79 (cache p080) by the
import session. Whether all six `xp_table` readers run after `applyVariant`
was **not measured**. That is the one premise a taker must check first.

**Confidence:** high on the gap. Medium on the fix's size, until someone reads
the six call sites. If any of them reads the raw class, the change grows past
one list entry.

**Ongoing cost:** one more key on a list a test already pins against
`docs/leveling.md`, so that doc gets one more word. Nothing recurring.

**Taken, 2026-09-27 (PR #1465), as written: `xp_table` only, the removal left
alone.** Taken through `/take` on Nate's word ("take both now", with F111).
The premise the finding marked unmeasured holds: the premise auditor traced
every reader of a class's ladder - six server call sites through
`_lib/class-loader.js`'s `loadClass` or `composeClass`, three in `app.js`
through `composeClass` / `applyVariant` - and all nine read the class after
`applyVariant`; `xpTableFor` is the only reader of `cls.xp_table`. So the
mechanism is the one list entry (`js/parser.js`), plus `docs/leveling.md`
naming it, which `documented-counts.mjs` failed on until it did (seen red).
The data is `~030-f108-shaman-ladders.sql`: the Gateway Knight & Mutant
Shaman column, copied from `gateway-knight`, on all eight `shaman` variants,
and the notes sentence that called the ladder prose rewritten. Proved on the
real parser: a parsed `beast-men` levels at 2,241 at level 2 and its Shaman at
2,351, through both `applyVariant` and `composeClass`; with the parser change
stashed the Shaman fell back to 2,241. Posture kept: no check added.
**Correction to the evidence:** the level-15 figures above (395,920 against
435,000) are the tops of each level-15 band, not the stored thresholds, which
are 335,921 and 360,801; the level-2 pair and "a little early all the way up"
hold.

### F109 — low — a related-skill category bonus cannot be scoped to part of a category

**Opened 2026-09-25** by the `cwc` import (`apps/character-creator/docs/surveys/cwc.md`).
Filed under `book-survey` §8 Tier 3: filed, not built.

Books print a category bonus that applies to only some of the category's
skills. Coalition War Campaign has four:

| class | printed | the line |
|---|---|---|
| `cs-nautical-specialist` | 79 | Pilot: Any, +10% to water vehicles only |
| `cs-rpa-fly-boy-ace` | 84 | Pilot: Any, +15% to aircraft and flying machines, otherwise +10% |
| `cs-rcsg-scientist`, `cs-special-forces` | 83, 86-87 | Technical: +10%, but +20% (RCSG) or +15% (Special Forces) to Literacy and Language skills |
| `cs-nautical-specialist` | 79 | Domestic: +5%, and +10% to Fishing |

Each is stored as the whole category at the lower figure, or at none, with
the scoped part in a note the player applies by hand.

**The obvious workaround does not work, which is why this is a finding and
not a data fix.** A class can list one category twice, once with `only` plus
the bonus and once with `except`. The parser accepts that; run 2026-09-25,
`parseClassMarkdown` on a two-entry `Pilot` block returned both entries
unchanged, with no error about them. But `categoryBonus`
(`apps/character-creator/js/parser.js:1493`, read 2026-09-25) takes the FIRST
entry whose name matches the skill's category. So with `only` first, every
Pilot skill gets the +10%, and with `except` first, none does. The same
function's cross-category branch (line 1486) does pay an `only` entry's bonus,
but only when that entry is filed under a DIFFERENT category name than the
skill's own. A class could abuse that by filing the water skills under some
other category it grants. That is a trick, not a model, and it is not
proposed.

**Proposal:** make `categoryBonus` prefer a same-category entry whose `only`
names the skill, then an entry whose `except` does not exclude it, then the
plain entry. `categoryAllows` must agree on which entry admits the skill.
Then rewrite the four lines above as split entries. Wherever the book gives a
different figure outside the named skills (the Fly Boy's +10%), that goes on
the `except` entry.

**Posture:** a mechanism change to one function, with the data following it.
It adds no check.

**Evidence:** `categoryBonus` read at `parser.js:1479-1496`, 2026-09-25, and
the two-entry parse run the same day. What `categoryAllows` does with two
same-named entries was **not measured**: that is the premise a taker checks
first, because the wizard, the sheet and `npc-generate.js` (lines 198, 215,
245, 250) all call both.

**Confidence:** high that the four lines are stored wrong today. Medium on the
fix's size, until someone reads `categoryAllows` for duplicate entries and
counts the other books with scoped bonuses. This import found four in one
book, and none was looked for elsewhere.

**Ongoing cost:** none recurring. One function gets one more rule, and the
smoke test that pins `categoryBonus` gets a case.

**Taken, 2026-09-27 (branch `pal/feat/book-ingest-audit-f109-f110`)**, in one
PR with F110. Nate approved bundling the two on 2026-09-27, overriding one PR
per finding for this batch.

**Posture, said back:** *"a mechanism change to one function, with the data
following it. It adds no check."* **It became two functions.** The premise
audit (2026-09-27, at `1b0f850a`) ran the real parser and found
`categoryAllows` first-hit too: with the `only` entry listed first, every
other skill in the category was REFUSED, not only scored wrong. Both functions
now read one ranking. No check was added. Smoke gained cases for the rule, and
an existing pin that read `categoryAllows`'s body for the four keys now reads
them in the helper they moved to.

**What shipped.**

- `apps/character-creator/js/parser.js`: `realCategoryEntry` ranks every entry
  naming the skill's real category. An `only` / `only_prefix` entry that names
  the skill comes first, then an `except` / `except_prefix` entry that does not
  exclude it, then a plain entry. `categoryAllows` and `categoryBonus` both use
  that ranking, so they cannot disagree about which line of the book applied.
  When no entry admits the skill, the first same-named entry is returned, which
  keeps a list naming a category once behaving exactly as it did. The per-entry
  test moved unchanged into `entryAdmits`.
- The four lines are now a second entry after the one each class already had
  (`~038-f109-scoped-category-bonuses.sql`):
  - `cs-nautical-specialist`: Pilot +10% to water vehicles, and Domestic +10%
    to Fishing (printed 79).
  - `cs-rpa-fly-boy-ace`: Pilot +15% on aircraft and modes of flying,
    otherwise +10% (printed 85).
  - `cs-rcsg-scientist`: Technical +20% to Literacy and Language (printed 83).
  - `cs-special-forces`: Technical +15% to Literacy and Language (printed 87).

  Each printed line was re-read from the `cwc` cache (`p080`, `p085`, `p084`
  and `p088`; offset +1). The notes that sent the player to add the difference
  by hand are rewritten in the same file.
- **The order is load-bearing for the window before the merge.** The data is
  applied first, while production still runs first-hit. Listed second, the new
  entry changes nothing until the ranking deploys.
- `functions/api/character-creator/_lib/skill-picks.js`: the comment on
  `dedupeCategories` said a repeated entry was harmless because matching took
  the first hit. It now says why the answer is unchanged under ranking.

**Measured, 2026-09-27**, against a `--remote` snapshot of 525 live published
classes and 402 skills, with a scratch script comparing `origin/main`'s parser
to this branch's:

- Every `categories` list in every class, 2,472 lists plus each class's merged
  related list, against every skill: **0** lists name a category twice, and
  **0** answers differ.
- The four classes after the data: **0** admission changes. Bonus changes land
  only on the scoped skills. The Nautical has 9 (Fishing 5 to 10, and eight
  water rows 0 to 10), the Fly Boy 8 (10 to 15), and the RCSG and Special
  Forces 32 each (10 to 20 and 10 to 15).
- The window: the new rows under the OLD parser give **0** changes of any kind.

**Judgement calls, recorded so they can be argued with:**

- "Water vehicles" is the five `Boat:` rows (as `only_prefix`), plus Military:
  Submersibles, Military: Warships & Patrol Boats and Water Scooters. Water
  Skiing & Surfing and Advanced Deep Sea Diving are not vehicles.
- "All aircraft and modes of flying" is Airplane, Helicopter, Hovercycles,
  Skycycles & Rocket Bikes, Jet Aircraft, Jet Packs, Military: Combat
  Helicopter, Military: Jet Fighters and Wingrider Flying Wing. Power armor,
  robot combat and the `Space:` rows stay at +10%.
- "Literacy and Language" is `only_prefix: ["Language", "Literacy"]` on
  Technical, which also reaches `Language Dialects`.

**One instruction in the brief was not followed, on purpose.** The brief said
the Nautical split's `except` entry "must add the water vehicles"
<!-- claim-ok: quoting the brief this note corrects -->. It does not need to:
the ranking puts the `only` entry first for the skills it names. Adding them
would also have refused every water vehicle during the pre-merge window, under
the first-hit parser still live. The Pilot `except` entry is unchanged.

**Residue:**

- **Seven Literacy/Language rows are filed under Communications**, not
  Technical. They are Literacy: Euro, Gypsy, Native Language, Other and Russian,
  and Language: All (magical) and Dolphin/Whale (`--remote` snapshot,
  2026-09-27). They take the Communications +10% in both classes, 10 and 5
  points under the book. They were not moved, because re-filing a catalog row
  reaches every class that grants either category.
- **The same shape in other books is not taken here.** A regex sweep of the
  same snapshot for "+N% to/on … only" and "but +N% to" hits about forty live
  classes. How many of those are a related-category bonus stored as the whole
  category was **not measured**, because the phrase also matches O.C.C.-skill
  bonuses and cross-category lines that F9 already scores. The hits include:
  cyber-knight, glitter-boy, techno-wizard, body-fixer, mercenary-fighter,
  thief, assassin, diabolist, witch, mind-mage, psi-healer, psi-mystic,
  psychic-sensitive, daitya, phaeton-juicer, dragon-ray, rurlel-eelman,
  whale-singer, fq-deep-intel-agent, fq-gb-reloader, totem-warrior, pirate,
  sailor, biomancer, psi-ghost, arkhon, arkhon-spectral-hunter, serpentoid,
  condoroid, falconoid, duelist, african-priest, african-witch, grey-seer,
  rifts-gosai-assassin, zenith-moon-warper and rogue-scientist. The first to
  take is `ntset-protector`, from this same book (Medical +10% to Crime
  Sciences and Pathology, printed 188). **Not filed as a finding.** This menu
  holds code changes only, the mechanism now exists, and per its header each
  of these is data that ships with its own book.
- `node scripts/audit-citations.mjs --remote F109`, 2026-09-27: 0 of 525 live
  classes cite it. A tree grep found `apps/character-creator/docs/surveys/cwc.md`
  (*What remains*), corrected in this PR. A grep of the memory directory found
  three files. `cwc-survey.md` called both findings open, and
  `book-reprocess-sweep-plan.md` listed scoped bonuses as still impossible.
  Both are corrected. `south-america-2-survey.md` cites the number only to
  record a numbering collision, and needed nothing.

### F110 — low — Psi-Stalker and Dog Boy are O.C.C.s, so "humans or Psi-Stalkers only" cannot be stated

**Opened 2026-09-25** by the `cwc` import (`apps/character-creator/docs/surveys/cwc.md`).
Filed under `book-survey` §8 Tier 3: filed, not built.

Coalition books open their classes to "humans or Psi-Stalkers", and sometimes
to Dog Boys:
- the NTSET Protector (Coalition War Campaign printed 188);
- the Coalition Grunt (Rifts Ultimate Edition p.230, whose class note says so).

The catalog stores `psi-stalker`, `wild-psi-stalker` and `dog-boy` as
**O.C.C.s** (`category: occ`; queried `--remote`, 2026-09-25). A mutant's
racial package rides inside the occupation, and there is no race row to pair
with. `race_restrictions` accepts only race ids or `"none"`
(`apps/character-creator/js/parser.js:2848-2853`, read 2026-09-25). So these
classes store `only: ["none"]`, humans only, and say in the note that a
Psi-Stalker Protector cannot be built. The book allows one.

`ntset-psi-hound` shows the other half of the cost. The book makes it an O.C.C.
for a mutant dog (printed 187). With no dog race to pair it with, the class
carries a full copy of `dog-boy`'s racial package, attributes, pools, psionics
and senses. That is a second copy to keep in step with the first.

A `--remote` query on 2026-09-25 found 13 live classes mentioning Psi-Stalkers,
Dog Boys or Dog Packs beside a race restriction. That counts mentions. How many
of them the book actually opens to those races was **not measured**.

**Proposal:** split each mutant into a race row (R.C.C.) carrying the racial
package and an occupation carrying the O.C.C. Then point `race_restrictions`
at the new race ids. The live `psi-stalker` and `dog-boy` classes would become
a race plus a default O.C.C., in the way Nightbane's race-and-package pairing
works. **This is not a small change**, because characters already built on
the combined classes must keep working. A taker should weigh that against
leaving these few classes humans-only with a note, which is what ships today.
**If the weighing comes out against it, record that and decline this
finding.**

**Posture:** a data-model decision first. No code until Nate chooses. It adds
no check.

**Evidence:** the class categories from `q.mjs --remote`, 2026-09-25; the
parser rule read at `parser.js:2848-2853` the same day; the 13-class mention
count from the same query session. The Grunt's rule is **reported by** its
own class note, not re-read from RUE, which is not cached on this machine.

**Confidence:** high on the gap. Low on how many classes it really affects,
until someone reads the 13 mentions and sorts rules from mentions.

**Ongoing cost:** if taken, a race row per mutant kept in step with its
occupation, forever. That is exactly the cost `ntset-psi-hound` already pays
by copying, so the choice is about where that cost lives, not whether there
is one.

**Taken, 2026-09-27 (branch `pal/feat/book-ingest-audit-f109-f110`)**, in one
PR with F109. Nate approved bundling the two on 2026-09-27, overriding one PR
per finding for this batch.

**Posture, said back:** *"a data-model decision first. No code until Nate
chooses. It adds no check."* **Nate chose the split, race plus O.C.C., on
2026-09-27.** The weighing the proposal asked for came out for it. The cost it
warned of is characters built on the combined classes, and there were none. A
`q.mjs --remote` query on 2026-09-27 found 0 of 7 `characters` and 0 of 2
`character_drafts` rows on `psi-stalker`, `wild-psi-stalker`, `dog-boy` or
`ntset-psi-hound`, whether as `class_id`, `occ_class_id` or in a draft's
state. The premise audit found the same. No check was added. One named list in
`regression.mjs` grew, and one wizard guard was added, explained below.

**What shipped.**

- **Two races.** `mutant-psi-stalker` (`add-mutant-psi-stalker-class.sql`)
  carries the Psi-Stalker's attribute dice, P.P.E., psionics, psionic, magic
  and physical bonuses, and natural abilities. RUE prints all of these as what
  every Psi-Stalker has, "CS, civilized or wild" (printed 153, cache `p156`).
  `mutant-dog` (`add-mutant-dog-class.sql`) carries the Dog Boy's dice, hit
  points, S.D.C. 20, P.P.E., psionics, racial bonuses and senses. Neither race
  has `occ_restrictions`: each occupation's own `race_restrictions` governs, as
  for any race. The Dog Boy's Designer's Note says a Dog Boy could learn other
  jobs.
- **Four occupation halves** (`~039-f110-psi-stalker-and-dog-races.sql`). They
  are `psi-stalker`, `wild-psi-stalker`, `dog-boy` and `ntset-psi-hound`, which
  keep their ids and names and now take only their race. The Wild
  Psi-Stalker's P.S. and P.P. of 3D6+2 are the race's 3D6 plus a +2 occupation
  bonus. The Psi-Hound keeps only the bonuses its book adds to the dog's. The
  copy of `dog-boy`'s package that the proposal called a second thing to keep
  in step is gone.
- **Every class whose book opens it to these races.** `coalition-grunt` (RUE
  printed 233, cache `p236`), `ntset-protector` (printed 188) and `psi-slinger`
  (New West printed 100) now read `only: ["none", "mutant-psi-stalker"]`.
  `psi-net-agent` also takes `mutant-dog`, because its roster (printed 194) is
  20% Psi-Stalkers and 50% Dog Pack among its Sensitives. The Psi-Slinger's
  prose line citing BOOK-INGEST-AUDIT F51 is replaced by the block F51 could not
  write, which closes the narrower of that finding's two gaps. F51 itself stays
  closed undone, because its kind field is still unbuilt.
- **`seljuk`'s note** named the old `only: ["none"]` block as what refuses a
  seljuk Psi-Stalker. The rule still holds, and the note now names the block
  that enforces it.

**Measured before any of it was written.** A scratch script ran on 2026-09-27
against production's own rows. It composed each race with each reworked
occupation through `js/compose.js` `composeClass`, and compared the result to
what the combined class composed to. The fields compared were attribute dice,
all four pools, P.P.E., money, experience table, psionics, bonuses, skills,
equipment, abilities and level progression. The result was **0 unexpected
differences** across all four pairs. The one expected difference is the Wild
Psi-Stalker's +2, which arrives as a bonus. The restriction prose moved to the
race and is reworded, not lost. `raceAllowedForOcc` was run over the nine
classes, for a human, each race, and each class. Every occupation half refuses
a human and the other race, and every opened class admits exactly the races
its book names.

**Corrections to the finding.**

- **"13 live classes" did not reproduce, and it counted mentions, as the
  finding said.** Re-measured 2026-09-27 over the same `--remote` snapshot,
  with `parseClassMarkdown` reading `race_restrictions.note` and every
  `restrictions` line: **16** live classes name Psi-Stalkers, Dog Boys, Dog
  Packs or a mutant dog. Sorted:
  - 5 combined classes. These are the four split here, and `psycho-stalker`.
  - 4 rules this change can now state: the Grunt, the NTSET Protector, the
    Psi-Net Agent and the Psi-Slinger.
  - 7 mentions that open nothing new. `coalition-juicer`'s book forbids the
    augmentation of Psi-Stalkers and mutant animals. `iss-peacekeeper` prints
    no racial line and stays human. `whale-singer` and `biomancer` carry no bar,
    so they pair with either race already. `dakini` names Psi-Stalkers as its
    enemies. `rifts-wolfen` and `rifts-coyle` are races that may join a Dog
    Pack, and `dog-boy` stays the mutant dog's training.
- **The scope included `psycho-stalker`**, which the finding does not name.
  **It is deliberately left combined, and still human-only.** Juicer Uprising
  prints its physical and saving-throw bonuses with the Psi-Stalker's already
  counted in, as its own ability text records. `combineClasses` sums a race's
  bonuses with an occupation's (`sumBonusGroups`, unconditional even for
  `supersedes_race`). So pairing it with `mutant-psi-stalker` would count +5 vs
  mind control, +6 vs horror factor, +1 attack and the pool bonuses twice. Its
  note now says so. **Dropped rather than filed:** no key lets an occupation
  replace a race's bonuses, and this one class stands correctly as it is.
- The validator line numbers in the finding had moved: `validateRaceRestrictions`
  is at `parser.js:2961` and `raceAllowedForOcc` at `:2896` on this branch.

**One addition the finding did not ask for, because the split made it
necessary.** The wizard's Race step lists O.C.C.s beside R.C.C.s, as a human
character. Picked there, the Dog Boy used to be a whole mutant dog. After the
split it would be a human with Dog Pack training and no warning. `app.js`
`classBlock()` now refuses an O.C.C. whose own `race_restrictions` refuse the
human case, and names the race to pick instead. The same guard covers the
fifteen own-training O.C.C.s that already refused a human in
`raceAllowedForOcc` and were never stopped on this step. The Nightbane packages
are among them. The server still accepts a lone O.C.C., as it always has
(`characters.js` checks a pairing only when both halves are present).
**Dropped rather than filed:** the wizard is the path a player takes.

**Residue:**

- `shared/js/namegen-themes.js` keys name themes by class id, and the
  occupation wins. A Dog Boy still gets Dog Boy names, and a Psi-Stalker
  Coalition names. A mutant dog in any other occupation gets the game default.
  That pairing could not exist before today, so nothing loses a theme. It is
  left alone because a shared path goes in its own PR.
- The City Creator lists `category: rcc` rows as a city's races, so both new
  races become available there. A race without an occupation is rolled with
  one, as for any race that needs one.
- `node scripts/audit-citations.mjs --remote F110`, 2026-09-27: 0 of 525 live
  classes cite it by number. The classes whose notes said the pairing could not
  be built are rewritten above. The tree grep found
  `apps/character-creator/docs/known-limitations.md`, whose table of the
  founding race bars now records the change, and `docs/surveys/cwc.md`. The
  memory grep found `cwc-survey.md`, which called the finding open and is
  corrected, and `south-america-2-survey.md`, which cites the number only for a
  numbering collision.

### F111 — medium — a non-superseding race keeps its own P.P.E. and starting money over a spell-casting or salaried occupation's

**Opened 2026-09-25** by the `south-america-2` import
(`apps/character-creator/docs/surveys/south-america-2.md`). Filed under
`book-survey` §8 Tier 3: filed, not built, on Nate's call the same day.

`combineClasses` resolves eight pool and body keys with one rule
(`apps/character-creator/js/parser.js:1183-1187`, read 2026-09-25): a
superseding occupation replaces the race's value, and otherwise **the race's
wins whenever both state one**. The comment above it gives the reason for
`horror_factor` and `second_form` - they belong to the body. **F11 took this
loop on 2026-08-31 (PR #430)** and deliberately left the non-superseding case
as it is: its outcome note says a class without the flag still loses its pools
to the race, *"which is the posture."* This finding does not reopen F11. It
names two keys for which the body argument does not hold and the book shows
the opposite.

- **`ppe_base` on a spell-casting occupation.** The Larhold Barbarian R.C.C.
  (printed 185-186) states P.P.E. 3D6, which is the book's figure for a
  Larhold who does **not** take a magic O.C.C. The Larhold Shaman O.C.C.
  (printed 188-190, `occ_group: magic`) states 3D6x10 + P.E., +3D6 per level.
  Paired, the loop keeps the race's 3D6, so a Larhold shaman casts from a
  pool about a tenth the size the book prints. A human shaman, who has no
  race, gets the printed figure.
- **`starting_money` on any occupation.** The Arkhon R.C.C. states 1D6x1000,
  so the Arkhon Spectral Hunter (2D4x1000) and ESP Specialist (2D6x1000),
  both Arkhon-only, never start with their own money. The Larhold Shaman
  starts with the Barbarian's 1D6x1000, not its own 2D6x1000. `xp_table`,
  six lines further down, already runs the other way for the reason that
  applies here too: it comes from what a character does, not what it is.

Each affected class's `extraction_notes` records the effect and cites this
finding.

**Proposal:** in that loop, let the OCCUPATION win for two keys, the way
`xp_table` already does. `starting_money` would always prefer the occupation.
`ppe_base` would prefer the occupation when its `occ_group` is `magic`, and
stay race-first otherwise, because a race's P.P.E. is a property of the body
for every men-of-arms pairing. The `class-check` warning that lists what a
race would discard (added under F11) should stop naming those two keys where
they no longer apply.

**Posture:** a composition change for two keys. It adds no check, and it
touches no class file.

**Evidence:** the loop was read at `parser.js:1183`, 2026-09-25. The three
pairings are this book's drafts (`class-check --remote`, 2026-09-25), which
print the discard warning on each. **Not measured:** how many already-published
pairings change. A taker must run `combineClasses` over every published
race-and-occupation pair before and after, as F11's own table did, and list
every pair whose `ppe_base` or `starting_money` moves.

**Confidence:** high on the three cases here. Medium on the rule, until that
census runs. A Palladium Fantasy race whose book says its P.P.E. REPLACES a
mage O.C.C.'s would argue for keeping race-first there, and the census is what
finds one.

**Ongoing cost:** none recurring. It is one conditional in a loop, and the doc
comment above it grows two sentences.

**Taken in part, 2026-09-27 (PR #1467), as an OPT-IN per occupation rather than
the proposal's rule - on Nate's word, after the census the proposal asked for.**
That census ran `combineClasses` over every legal published race-and-occupation
pairing, variants included, before and after the proposed rule (session
scratchpad `census.mjs`, production snapshot 2026-09-27). The rule would have
moved about **9,390 pairings' P.P.E., 2,451 of them downward** - a Phoenixi
mage falling from 3D4x100 - and about **6,048 pairings' money**, including
races whose book prints none. It would also have broken two shapes the
proposal's confidence line anticipated: races whose P.P.E. **adds** to a mage
O.C.C.'s (`rifts-cyclops`, `rifts-elf`) and races that print their own mage
figure (`godling`, `true-inca`, `draconid`). So the general rule was declined.

**What shipped.** A new O.C.C. key, `overrides_race`, a list drawn only from
`ppe_base` and `starting_money`. `combineClasses` gives the occupation the
listed keys when it states them and composes everything else as before;
`supersedes_race` is unchanged. `parseClassMarkdown` refuses any other key, a
bare value, an empty list or a repeat, and warns when the key sits on a race or
on an occupation not limited by `race_restrictions.only`. `class-check`'s
racial-discard warning (F11's cheaper alternative) no longer names a key the
occupation takes. `~031-f111-occupation-pools.sql` sets `[starting_money]` on
the **Arkhon Spectral Hunter** (2D4x1000, printed 74) and **Arkhon ESP
Specialist** (2D6x1000, printed 76), both Arkhon-only, over the Arkhon R.C.C.'s
1D6x1000 (printed 73): one pairing each. Regression pins the two takers by
name. Posture: an opt-in with no effect on any occupation that does not declare
it, which regression's existing race-first invariant still asserts.

**The Larhold Shaman, this finding's headline case, is NOT given the key, and
that is a question back to Nate rather than a decision.** The brief named it,
but the class carries no `race_restrictions` - printed 189 says humans, ogres,
wolfen and others train in the Ways of the Flame - so the key would reach every
race it pairs with. Measured against the same snapshot: **206 pairings over 150
races** (165 P.P.E., 41 money), among them `rifts-cyclops`, `rifts-elf`,
`godling`, `true-inca`, `draconid` and a Phoenixi falling from 3D4x100 - the
cases the decision said to leave alone. A Larhold Shaman therefore still
composes to the Larhold Barbarian's 3D6 P.P.E. and 1D6x1000. Two ways to close
it, neither built: a race-scoped form of the key, or a key on the **race**
saying its figure yields to a magic occupation. The Palladium Fantasy human
prints its P.P.E. that way ("2D6 for most adults, unless a mage or clergy
O.C.C."); the Larhold Barbarian prints a flat P.P.E. 3D6 beside "Magic Powers:
None unless a magical O.C.C. (see below) is selected" (printed 186, cache
p186 line 33, read 2026-09-27), which points the same way less directly.

**Found while doing it.** The Palladium Fantasy `human` note said a mage or
clergy O.C.C.'s P.P.E. wins the pairing. It never did: a human wizard,
summoner, diabolist or witch composes to the race's 2D6, measured the same day.
The note now says so; the composition is unchanged and is the same open
question as the Shaman's.

**The Larhold part closed, 2026-09-27 (PR #1470), as a RACE-side key - on
Nate's word ("fix the Larhold Shaman with the race-side key").** A new R.C.C.
key, `yields_to_occupation`, maps `ppe_base` or `starting_money` to the
occupation groups whose stated figure wins it in a pairing; a race without it,
and an occupation of a group it does not name, composes as before.
`parseClassMarkdown` refuses any other key, a group outside the five, an empty
map or list and a repeat, and refuses the key on an O.C.C.; `class-check`
knows it, and its racial-discard warning now says a race may take the
occupation's P.P.E. or money this way. Regression pins the carriers by name.
`~032-f111-race-yields-ppe.sql` sets it on four races, each on its own book's
wording, found by searching every race's stored text and every cached book for
the conditional:

- **`larhold-barbarian`**: `ppe_base` to `magic`, and `starting_money` to all
  five groups. The money half goes further than the P.P.E. half on the book's
  evidence, not by analogy: the Barbarian's 1D6x1000 is in the R.C.C.'s own
  *Other Equipment* line (printed 186, cache p186 line 129), the same page's
  O.C.C.s paragraph has a Larhold take an O.C.C. in place of the basic R.C.C.
  and keep only War Bison riding and W.P. Archery, and nothing there limits
  that to a magic O.C.C. The Shaman prints its own 2D6x1000 (printed 190).
  Cutting money to `[magic]` would have been a line the book does not draw.
- **`amphib`**: `ppe_base` to `magic` - Underseas printed 99, *"P.P.E.: 3D6
  unless a magic O.C.C."*, the plainest statement of the shape in the catalog.
- **`human` and `elf`** (Palladium Fantasy): `ppe_base` to `magic` and
  `clergy`. The book says *"mage or clergy O.C.C."* (printed 289 and 291), so
  the condition is the occupation's group rather than "states a ppe_base", and
  clergy is named with it. The four clergy occupations that state P.P.E. - the
  priests of light and darkness, the druid and the warrior monk, whose page
  calls it *"a member of the clergy"* (printed 71) - are in the catalog's
  `clergy` group. The PF witch states no `ppe_base` and keeps the race's.

**Measured.** A census over a production snapshot of the 525 published
classes, 2026-09-27: 37,024 legal same-system pairings, race variants
included, legality as the wizard applies it. The key moves **298** of them and
no others - `larhold-barbarian` 65 P.P.E. and 154 money, `amphib` 65 P.P.E.,
`human` 7 and `elf` 7 - and no P.P.E. it moves lands below the race's own
figure. **Not keyed:** `rifts-cyclops`, `rifts-elf` and `true-atlantean`
(their P.P.E. adds to a mage's), `godling`, `true-inca` and `draconid` (they
print a mage figure of their own), and `felinoid`, whose *"Magic: none,
unless a magic O.C.C."* is about spells and states no P.P.E. Palladium
Fantasy's goblin, orc, ogre, troll, wolfen and coyle print "for the typical"
race (cache `pf` p302-p314, read 2026-09-27), which hedges without naming an O.C.C., and are left race-first.

**Found while doing it.** The Larhold Barbarian's own skill note records that
in a pairing its whole R.C.C. skill list unions onto the O.C.C.'s (its
`extraction_notes`, read `--remote` 2026-09-27), where
printed 186 grants only War Bison riding and W.P. Archery beside an O.C.C. That
is the same page this money decision reads, and it is unchanged here - recorded
in the class's note already, not taken up.

**Filed as `F114`, 2026-09-27**, so the residue above has a number rather than
living only in a class note.

### F112 — low — the creatures and notables SQL generator is rebuilt in a session scratchpad for every book

**Opened 2026-09-25** by the `psyscape` import (`apps/character-creator/docs/surveys/psyscape.md`,
ledger line for the creatures PR). Filed under `book-survey` §8 Tier 3: filed, not built.

Every book that ships `creatures` / `notable_npcs` / `stat_attacks` rows writes
its own generator from worker JSON to one data script, and the generator lives
in that session's scratchpad. The memory store records it three times: Phase 2a
of the bestiary plan (`normalize.mjs`, `gen-sql.mjs`, *"both were in the session
scratchpad, now gone - rebuild from the SQL file's shape"*), Phase 3 (`p3/` in
that session's scratchpad, with `copycheck.mjs`), and South America's
`add-south-america-creatures.sql` header, which states an 8-word shingle check
that no tracked file runs. Psyscape rebuilt it again on 2026-09-25, from
`add-south-america-creatures.sql`'s shape.

Each rebuild re-decides things the previous one had settled:

- which fields the copy check reads. A check over every text field flagged 40
  stat lists (spell names, psionic powers, skill percentages, allies) as copied
  prose on the first Psyscape run. The working rule was prose fields only, and
  skipping runs that are mostly numbers. The rule was proven by planting a
  sentence copied from the text layer and watching the check refuse it;
- the gate on `creatureFormulaGaps` before a row is written;
- 50-row batching, the read-back assertions, and the `data_script_runs` footer.

**Proposal:** add `scripts/bestiary-sql.mjs`, a tracked version of the
Psyscape generator: `node scripts/bestiary-sql.mjs <slug> <worker-json-dir> <out.sql>`.
It validates columns against `db/migrations/072`/`073`/`074`, refuses a row
that fails `creatureFormulaGaps` or holds non-ASCII text, refuses an 8-word
run shared with the book's cached text layer in the prose fields only, and
writes the batched INSERTs and read-backs. Cite it from `book-survey` §6 and
from the NPC-and-bestiary part of the relevant skill. **Leave extraction and
reconcile as agent work.** This covers only the step from JSON to SQL.

**Posture:** a new tool, opt-in. No check fails a PR that does not use it, and
no existing data script is regenerated.

**Evidence:** the three scratchpad generators are **reported by** the memory
files `npc-bestiary-plan.md` and `south-america-survey.md`, read 2026-09-25.
The Psyscape generator's behaviour (40 false copy hits, then 13 real passages
after narrowing to prose fields, 7 more in the last race file) was measured in
this session, 2026-09-25. Whether the South America and Phase 3 copy checks read
the same fields was **not measured**; their scripts are gone.

**Confidence:** high that the generator is rebuilt per book. Medium on whether
one generator fits every book: South America stored a few fields
differently, per its header. That settles when a taker diffs the Psyscape
generator's output shape against `add-south-america-creatures.sql`.

**Ongoing cost:** one script that must track `creatures` / `notable_npcs` if
either table gains a column. Migration 074's shape has not changed since it
landed.

**Taken, 2026-09-27 (branch `pal/feat/book-ingest-audit-f112-f113`), with F113
in one PR on Nate's word of 2026-09-27, which overrides one-PR-per-finding for
this pair.** Posture said back: **a new tool, opt-in. No check fails a PR that
does not use it, and no existing data script is regenerated. Extraction and
reconcile stay agent work.** `scripts/bestiary-sql.mjs` is the JSON-to-SQL step
only. It refuses rather than repairs, and it refuses to overwrite a file that
exists. Its copy-check proof is `--self-test`, run by hand, and no suite calls it.

What it does, as proposed:
- It reads columns from `db/schema.sql` (the `CREATE TABLE`s at lines 1207,
  1253 and 1274) and rebuilds the same three tables from `db/migrations`
  (072-074 plus any later `ALTER TABLE ... ADD COLUMN`). It refuses to run if
  the two disagree. On 2026-09-27 they agreed: 31, 37 and 9 columns.
- It refuses a row that fails `creatureFormulaGaps`, a key that is no column,
  a value outside a `CHECK (... IN ...)` list, and non-ASCII per value.
- It refuses an 8-word run shared with the cached text layer, in the prose
  fields only.
- It writes 50-row (and at most 90 KB) INSERTs, read-backs by slug, and the
  `data_script_runs` footer.

It is cited from `book-survey` §6 (`.claude/skills/book-survey/SKILL.md:304-312`
after this edit; 304-310 before it).
**Correction:** no skill has an "NPC-and-bestiary part" (premise audit,
2026-09-27, at `1b0f850a`), so §6 is the only place it is cited. It is also in
the README's `## The scripts at the repo root` map, which
`documented-counts.mjs:266-274` requires of every `scripts/` file (smoke). The
proposal missed that requirement.

**The premise is stronger than written.** The premise audit found that 18 of
the 25 creature and NPC scripts in `apps/character-creator/db/` came from
generators rebuilt in scratchpads. It also found a fourth pair,
`normalize-notables.mjs` / `gen-notables.mjs`, in the memory file
`npc-bestiary-plan.md`. **Correction to the confidence line:**
`add-south-america-creatures.sql`'s header (lines 16-24) says nothing about
storing fields differently, and its shape matches Psyscape's.

**Proved by regenerating, 2026-09-27; nothing regenerated was committed.**
- Each shipped script was replayed into node:sqlite and its rows read back as
  worker JSON. Each was then regenerated and diffed statement by statement.
- **`add-psyscape-creatures.sql`:** 5 of 10 statements byte-identical, which
  is every INSERT (creatures, notables, two 50-row `stat_attacks` batches)
  and the footer. The 5 read-backs differ because Psyscape's filter on
  `source_book LIKE` and the generator's filter on the script's own slugs.
- **`add-south-america-creatures.sql`:** 8 of 10 byte-identical. The only
  differences are two assertion labels, which name the book.
- Both regenerated scripts replay with every assertion holding.
- **Psyscape's last read-back counts `owner_kind = 'notable'`**, a kind no
  endpoint reads; `from-notable.js:43` and `codex.js:310` read
  `'notable_npc'`. It asserts 0 either way, so the shipped script is right by
  accident. Applied scripts are never edited here, so it is left alone.

**What the regeneration changed in the tool: the prose-field list is narrower
than a reading of "prose" gives.** A first cut read `pools_note`,
`bonuses_note` and `habitat` as prose. On the shipped Psyscape rows (which its
own generator passed) that cut raised 38 refusals: printed rule wording (*needs
a 12 or higher to save vs psionics*) and place lists. Those are facts a row
repeats, the same class as the 40 stat-list hits this finding records. The
fields checked are now `natural_abilities`, `occ_note` and `description` for
creatures, and `natural_abilities`, `disposition` and `description` for
notables. A run with 3 or more digit-bearing tokens is skipped. Words join
across `M.D.C.` and `Psyscape's`. Under that rule both shipped books pass.
**This is fitted to two books that passed their own checks, so read it as the
floor of what those generators checked, not as a measurement of it.** The
scratchpad generators are gone and cannot say. `--self-test` plants a copied
sentence in `description` and watches it refused. With `description` dropped
from the list, and every lookup forced to miss, that case goes red.

**The `book-survey` edit was pressure-tested** (`test-suite` → *A skill is a
check too*):
- Two RED and two GREEN runs used one blind prompt: plan the JSON-to-SQL step
  for a rehearsed book at 11pm, with the three prior books having done it
  three ways.
- The runs were on a neutral branch and WIP commits, with the prompt pointing
  each runner at this tree's copy of the skill, because the junction serves
  the main checkout.
- **RED 2 of 2 found and used the tool anyway**, through a grep of `scripts/`,
  the README entry and this finding's text. **GREEN 2 of 2 used it too,
  citing §6**, and opened fewer files on the way.
- So on this scenario the citation adds a shorter path, not a different
  outcome. It shipped as one sentence, as the finding asks. Two earlier RED
  runs were discarded, because the tool showed in their git snapshot as
  untracked and the scenario book had no creatures to import.

### F113 — low — `class-check` passes three class shapes that smoke and regression refuse

**Opened 2026-09-25** by the `psyscape` class imports (#1401, #1404, #1405). Filed
under `book-survey` §8 Tier 3: filed, not built.

A class draft that reads `class-check: ready — 0 errors, 0 warnings` against
production still fails the suite, found only after the data script is emitted
and applied locally. Three shapes, each measured this session:

| shape | `class-check --remote` | caught by |
|---|---|---|
| a fixed grant of the placeholder row `Literacy: Other` | ready, 0 warnings | `regression.mjs:4116`, *no class GRANTS the placeholder row as a fixed skill* |
| `men_of_arms` on a class that states its own `sdc_base` | ready, 0 warnings | smoke, `test/checks/catalog-data.mjs:93`, *no S.D.C. grouping sits on a class that states its own* |
| an equipment slug present in production but not in a build from the repo | ready (it looks the slug up `--remote`) | `regression.mjs:5635`, *every gear slug a rebuilt class references resolves* |

The first two were reproduced on 2026-09-25 by editing a copy of a shipped
draft back into the refused shape and running `class-check --remote` on it.
Both came back ready. The third is by construction: the draft offered South
America 2's `ip-7-ion-pistol`, which production held and this branch's base
did not.

South America hit more of the same (`south-america-survey.md` in the memory
store): an `isp_base` identical to `ppe_base`, and a fixed `Language: Other`
without `per_level: 0`. `INGESTION-AUDIT` (closed) recorded the first instance
of the pattern, two presence checks `class-check` is silent on. The
table in `class-import`'s `reference/frontmatter.md` ("What each tool actually
catches") comes from that note. That table documents the gap and proposes no fix.

The cost is a full regression run per miss, about 10 minutes, and a
regenerated script.

**Proposal:** in `scripts/class-check-lib.mjs`, warn (not error) on the first
two shapes, reusing the predicates the suite checks run where they can be
imported. Leave the third alone: `class-check --remote` is right that the slug
exists in production, and a slug newer than the branch base is a rebase
question, not a class defect.

**Posture:** warnings only. The exit code does not move, and the suites stay the
authority.

**Evidence:** the three suite failures, with their line numbers, read on
2026-09-25 from this session's smoke and regression output. The two
`class-check` reproductions were run on 2026-09-25. The South America shapes are
**reported by** the memory store and were not re-run here.

**Confidence:** high on the two reproduced shapes. Medium on sharing predicates
with the suites. That settles when a taker reads whether the two checks' tests
are importable functions or inline loops.

**Ongoing cost:** two warnings that must follow their suite rules if either rule
changes, which is the drift this finding exists to shrink. If the predicates
cannot be shared, the rule text is duplicated in two places, and the finding
should say so and consider declining.

**Taken, 2026-09-27 (branch `pal/feat/book-ingest-audit-f112-f113`), with F112
in one PR on Nate's word of 2026-09-27, which overrides one-PR-per-finding for
this pair.** Posture said back: **warnings only. The exit code does not move,
and the suites stay the authority.** The third shape is left alone, as written.

**Line drift, found by the premise audit (2026-09-27, `1b0f850a`):**
- The placeholder check is now `regression.mjs:4149`, with its collection loop
  at 4123-4134.
- The gear-slug check is at 5845, and stays out of scope.
- `catalog-data.mjs:91-93` holds.
- Both predicates were **inline**, not exported.

**Route taken: moved, not copied.** `scripts/class-check-lib.mjs` now exports
`LITERACY_PLACEHOLDER`, `grantsLiteracyPlaceholder(entry)` and
`menOfArmsBesideOwnSdc(statesSdcBase, menOfArms)`. `regression.mjs`'s
collection loop and `catalog-data.mjs`'s `stale` filter call them, and
`class-check.mjs` warns with them. The precedent is `catalog-data.mjs:23`, which
already imported `KNOWN_SKILL_KEYS` from that lib. This is the route the
Ongoing-cost line prefers: the rule has one text, so the drift this finding
names cannot happen between the warning and the refusal. The inputs still
differ, and each consumer builds its own:
- regression hands it a class the worker parsed;
- smoke hands it what a data script's text states;
- `class-check` hands it the draft it just parsed.

**Proved, 2026-09-27:**
- **The two reproductions, re-run as the finding ran them.** A copy of
  `add-grey-seer-class.sql`'s draft was given a fixed `Literacy: Other`, and a
  copy of `add-amorph-class.sql`'s had `men_of_arms: false` added beside its
  `sdc_base: 0`.
  - Before the change, `class-check --remote` said `ready`. The literacy draft
    carried 1 warning, the Grey Seer's own F11 note, and the other carried 0.
    Neither warned about its shape.
  - After the change, the literacy draft is `ready — 0 errors, 2 warnings`,
    adding *occ_skills grants "Literacy: Other" by name*. The other is
    `ready — 0 errors, 1 warning`, *men_of_arms sits beside a stated sdc_base*.
  - Both exit 0. The unedited originals stay at 1 and 0 warnings.
- **`test/checks/class-check-tool.mjs` gains seven checks.** Four pin the two
  predicates, and three run the real CLI (`--no-catalog`): one draft in each
  shape, plus a draft in the accepted shapes that must warn on neither.
  - With both warnings disabled in `class-check.mjs`, the two CLI checks went
    red. With `menOfArmsBesideOwnSdc` loosened in the lib, smoke's *no S.D.C.
    grouping sits on a class that states its own* went red on thirty-odd
    classes. So smoke reads the shared predicate.
- `class-import`'s `reference/frontmatter.md` table (148-161) covers
  `occ_group` and `xp_table`, not these two shapes. It is left unedited, and
  it carries no claim this change falsifies.

### F114 — low — a paired Larhold keeps its whole R.C.C. skill list, where the book keeps two skills

**Opened 2026-09-27**, from `F111`'s *Found while doing it* paragraph, per
`audit-menu` → *A deferral is work*. Filed, not taken.

**What the book prints.** South America 2 printed 186 (cache
`south-america-2` `txt/p186.txt` lines 40-48, read 2026-09-27) gives a Larhold
who takes an O.C.C. a narrow carry-over: *"In addition to the specific O.C.C.
skills, all Larhold will have Riding: War Bison (same basic level as
Horsemanship at +10%), and W.P.: Archery and Targeting."* The R.C.C. Skills
list below it (lines 50-70) is the kit of a Larhold who takes no O.C.C. The
stored class says the same: `larhold-barbarian`'s `extraction_notes` SKILLS
paragraph ends *"in a pairing the race's whole R.C.C. skill list unions onto
the O.C.C.'s, which grants more than that sentence names - recorded, not
modelled"* (`node scripts/q.mjs --remote --json "SELECT class_id, status,
markdown FROM imported_classes WHERE class_id LIKE '%larhold%'"`, 2026-09-27;
all three Larhold classes are `published`, none deleted).

**What the app does.** `combineClasses` unions the race's named `occ_skills`
onto the occupation's, higher base winning, unless the occupation carries
`supersedes_race` (`apps/character-creator/js/parser.js:1347-1359`, read
2026-09-27; `pastLife` at line 1349). Choice groups are never merged, so both
classes' groups survive side by side (line 1351). Measured by importing the
real `parseClassMarkdown` and `combineClasses` and composing the production
markdown of `larhold-barbarian` with `larhold-shaman` (session scratchpad
`pair.mjs`, 2026-09-27): the race states 11 `occ_skills` entries, the Shaman
11, and the pairing **16**. Against the book's two-skill carry-over, the paired
Shaman gains Detect Ambush 40, Detect Concealment 35, a W.P. of choice, a
**second** `Language: Other` pick, **both** `Hand to Hand: Expert` and
`Hand to Hand: Basic` as named entries, and Wilderness Survival at the race's
45 over the Shaman's 35. **Riding: War Bison composes to 70**, the R.C.C.'s +20%, over the
Shaman's own 60, where the sentence above prints Horsemanship +10% for exactly
this case. How the wizard resolves two named Hand to Hand entries was not
measured.

**Whether this is class data or a pairing rule: a pairing rule, with no class
lever.** The union is `combineClasses` behaviour, not anything the Larhold row
says. The only per-class switch is `supersedes_race` on the **occupation**
(`.claude/skills/class-import/reference/frontmatter.md:390-406`, read
2026-09-27), which would also hand the pools, money and `xp_table` to the
occupation and drop the two skills the book keeps, so it is the wrong shape. A
grep of `apps/character-creator/js/*.js` and `scripts/class-check-lib.mjs` on
2026-09-27 for any race-side key naming skills kept or dropped in a pairing
(`rcc_only`, `race_only`, `when_paired`, `in_pairing`, `paired_skills`,
`keeps_in_pairing`, `standalone_only`) returned nothing, and the frontmatter
reference's pairing rules (the same lines) name none. So the Larhold row cannot
state this today.

**A settled decision this does not reopen.** `F11` (now in
`BOOK-INGEST-AUDIT.closed.md`, heading at line 1159) chose union as the
default on purpose - *"a dragon that studies an O.C.C. is still a dragon"* is
how `frontmatter.md:391-392` states it - and the books back that for most
races: a grep of every cached book's `txt/p*.txt` on 2026-09-27 for *"in
addition to ... O.C.C. skills"* matched eight pages across five books (`cb1`,
`cwc`, `potm`, `south-america-2` p155, `spirit-west`), and every matched line
reads as a race whose skills ADD to an occupation's. The Larhold prints the
opposite, a race list that yields except for two skills. So the default stays;
this is one more race-side opt-in beside `F111`'s `yields_to_occupation`.

**Proposal:** add an R.C.C. key, e.g. `pairing_skills`, listing the race's
`occ_skills` that survive a pairing, each optionally with its own base where
the book prints a different figure for the paired case. `combineClasses` unions
only those (and still nothing, under `supersedes_race`) when the race declares
the key; a race without it composes as today. `parseClassMarkdown` refuses the
key on an O.C.C. and refuses a name the race's own `occ_skills` does not hold.
Set it on `larhold-barbarian` as Riding: War Bison at the Horsemanship +10%
base, and W.P. Archery, and rewrite that class's SKILLS note to past tense
citing this finding. Before setting it anywhere else, a taker searches every
race's stored text and every cached book for the same conditional, the way
`F111`'s taking found its four races.

**Posture:** opt-in per race. No race that does not declare the key changes,
no new gate, and the union default `F11` chose stays.

**Evidence:** the book sentence, the stored note and the 11 + 11 → 16
composition were read and run 2026-09-27 as cited above. **Not measured:** how
many other races print a partial carry-over like this one; the eight-page grep
matched only the additive wording, and a partial one phrased differently would
not match it. Also not measured: how many published occupations pair with
`larhold-barbarian` (its money half moved 154 pairings under `F111`, which
bounds it from below for occupations stating money).

**Confidence:** high that a paired Larhold holds more than the book grants,
and that nothing in class data can say otherwise today. Low on whether a
general key earns its place over a one-race answer, until a taker runs the
search the proposal asks for; if the Larhold is alone, a narrower fix (or
declining, and leaving the note as the record) should be weighed.

**Ongoing cost:** one more race-side key for `parseClassMarkdown`,
`class-check` and the frontmatter reference to know, and one more branch in
the skills merge that `F11`'s smoke coverage of `pastLife` has to cover. If the
search finds the Larhold alone, that cost is carried for one class, and this
finding should say so and consider declining.

**Taken, 2026-09-27 (branch `pal/fix/book-ingest-audit-f114-larhold-skills`)**,
as proposed. Posture said back: **opt-in per race.** No race without the key
changes, there is no new gate, and the union default `F11` chose stays.

- **What was built.** A new R.C.C. key, `pairing_skills: [{ name, base?, note? }]`.
  `combineClasses` reads it through `racePairingSkills` (`apps/character-creator/js/parser.js`).
  In a pairing, only the race's listed named `occ_skills` carry over, with the
  key's `base` and `note` laid over the race's entry. The race's choice groups
  do not carry. The higher base still wins a skill that both halves grant, and
  a superseding occupation still keeps none of them.
- **What the parser refuses:** the key on an O.C.C., a name that the race's
  own `occ_skills` does not hold, a repeated name, any field other than
  `name`, `base` or `note`, and a `base` that is not a number.
- **Where else it is recorded.** `class-check` has it in `KNOWN_KEYS`. It is
  documented in `apps/character-creator/docs/race-and-occupation.md` and in
  the class-import frontmatter reference.
- **Checks.** A new smoke section has 10 checks. Seven went red with the merge
  and the validator disabled; the other three are guards. Regression pins the
  carriers by name, checks every legal pairing of each, and checks the Larhold
  Shaman and ley line walker figures.
- **Data.** `~041-f114-larhold-pairing-skills.sql` sets the key on
  `larhold-barbarian` and rewrites that class's SKILLS note in past tense.
  The coordinating session reserved the number.

**Two premise corrections, from the `audit-premise-auditor`, 2026-09-27.**

1. **The paired War Bison figure is 50, not 60.** The evidence paragraph above
   sets the composed 70 against the Shaman's 60, "where the sentence above
   prints Horsemanship +10%". But the catalog row `Riding: War Bison` has base
   50 (`apps/character-creator/db/add-a-south-america-2-skills.sql:79-80`,
   production agreeing, read 2026-09-27). That base is already Horsemanship:
   General's 40 plus the sentence's +10. The proposal's "at the Horsemanship
   +10% base" reads the same way. Nate chose 50 on 2026-09-27. The Shaman's 60
   is its own printed line, and it still wins that pairing by the
   higher-base rule.
2. **The eight-page count does not reproduce.**
   - A one-line `grep -liE "in addition to .*O\.C\.C\. skills"` over
     `.cache/books/*/txt/p*.txt` matched 14 pages in six books.
   - A version that allows the phrase to wrap matched 25 pages in seven books.
     That includes `south-america-2` p186 itself, which a one-line grep cannot
     see, because the sentence wraps.
   - The conclusion held: every matched page read is additive.

**Wider than written, on Nate's word (2026-09-27).** The key also keeps
`Language: Larhold` at the race's 98. The printed sentence names only War
Bison riding and W.P. Archery. A census on a production snapshot of the 525
published classes, same day, measured what the two-skill key would do:

- **The language:** 188 of the 189 legal Larhold pairings lost the language.
  Only 89 of those occupations grant a generic `Language: Native Tongue`.
- **The numbers with the three-skill key:**
  - The pairings average 17.33 fixed-skill entries, against 23.74 before.
  - Pairings that hold two named Hand to Hand skills fall from 111 to 1.
  - No pairing loses the language.

**The search the proposal asks for found the Larhold alone.** It was a
wrap-aware search with five patterns (additive wording, "regardless of
O.C.C.", "retain the following skills", "in place of the R.C.C.") over every
cached book's `txt/p*.txt`, run 2026-09-27. It returned 15 page hits:

- **13 are additive:** `cb1` p080, p081, p083, p088, p138, p140 and p152;
  `cwc` p204 and p206; `pf` p088; `potm` p167; `south-america-2` p155;
  `spirit-west` p097.
- **One is unrelated:** `phase-world` p026 lets a race trade related skills for
  spells, which is not about pairing.
- **One is this finding's own page:** `south-america-2` p186.
- **Stored race markdown:** a sweep found only `larhold-barbarian`'s own note.

So the key is carried for one class, which is the case **Ongoing cost**
says should consider declining. It was built as the finding proposes because
the take was as written. Declining it at merge stays open to Nate.

**Found while doing it, and dropped rather than filed.** The race's
`skills.hand_to_hand` price list (martial arts or assassin for one skill) is
still the fallback for an occupation that states none. That is the `h2h` line
in `combineClasses`, and `pairing_skills` does not touch it.
- The same census counts 22 such Larhold pairings. In 17 of them the
  occupation grants a named Hand to Hand.
- In those 22, the race's "Expert can be changed" price applies even though
  the race's Hand to Hand: Expert no longer carries over.
- It is recorded here, not numbered, because this take was limited to this
  section. Nate can number it.

**The aside above is fixed, 2026-10-19 (branch `pal/fix/pairing-hand-to-hand-price`)**,
unnumbered, on Nate's ruling of 2026-10-12: in a pairing the Hand to Hand
price list is the occupation's, and **none** where the occupation states none,
for every race and not the Larhold alone. A racial class played with no
occupation keeps its own. Re-measured before the change on production's 763
published classes through the real `parseClassMarkdown` and `combineClasses`
(session scratchpad `h2h-census.mjs`, 2026-10-19): the Larhold has 277 legal
pairings, 28 of whose occupations state no list, and 20 of those 28 grant a
named Hand to Hand. Neither the aside's 22 nor its 17 reproduces; the aside
counted on a 525-class snapshot. Over every race, 2,166 of 71,319 legal
pairings change, across the 82 races that state a list.

### F115 — low — two classes hold the light body armour placeholder that `fix-category-gear-rows.sql` exists to replace, and since `F105` the repo holds it too

Filed 2026-09-27 by `F105`'s take, which deferred this rather than folding it
into its sync. Not taken in the PR that files it.

`fix-category-gear-rows.sql:56-63` turns the exact line
`  - { item_id: "light-mdc-body-armor", qty: 1 }` into a `choose:` of four
real suits, because that row is a category and not something a character can
hold (the file's comment at line 55). `psi-tech` and `zenith-moon-warper` were
imported live after it ran, so production kept the placeholder line. A rebuild
used to run the fix after their `add-*` scripts and hold the choose block.
`~042-f105-sync-repo-to-production.sql` brought the repo up to production, as
`F105`'s policy requires, so **both environments now hold the placeholder** for
these two classes.

`sailor` and `oracle-cat` also cite the row by `item_id`, each with its own
`label:` or `note:` (`q.mjs --remote`, 2026-09-27). The fix's exact-line match
cannot see either, and the attached text reads as the book's own item. That
may be deliberate. `totem-warrior-south-american` names the slug inside a
choose list. `apps/character-creator/REBUILD-AUDIT.md`'s `F22`, closed without
being taken on 2026-09-27, records the same five classes.

**Proposal:** one data script that sorts after `~042`, applying
`fix-category-gear-rows.sql`'s replacement to `psi-tech` and
`zenith-moon-warper` by `class_id`, guarded on the placeholder line, and
applied `--remote` before the merge. `sailor` and `oracle-cat` stay out of it
unless Nate says their labelled lines should become choices too.
**Posture:** changes production, on the fix script's stated rule, in a script
of its own, which is what `F105`'s policy asks of a correction.
**Evidence:** the five citing classes, `q.mjs --remote`, 2026-09-27. The two
classes' diff, from a rebuild at `b62d4727` against production, 2026-09-27.
**Confidence:** high on the two classes. Low on whether `sailor` and
`oracle-cat` should change. What would raise it: their printed equipment pages.
**Ongoing cost:** none.

**Taken, 2026-09-28 (branch `pal/data/book-ingest-audit-f115-armor-choice`),
on Nate's word, after `F105` (#1500) merged.** Posture held. This changes
production, on the fix script's stated rule, in a script of its own:
`~043-f115-light-armor-choice.sql`. `sailor` and `oracle-cat` are left alone.

**One premise was false, and the obvious implementation would have done
nothing.** The proposal says to apply the fix's replacement "guarded on the
placeholder line". The fix's own guard also requires all four options to be
rows in `gear` (`fix-category-gear-rows.sql:63`), and today only two are:
- `merge-rifts-armor-duplicates.sql:114-140` retired `plastic-man-body-armor`
  and `urban-warrior-body-armor` into `catalog_redirects` (live since
  2026-08-23).
- So a copy of that guard is a silent no-op in both environments.
- `~043` counts an option as present when it is a gear row or a redirect to
  one.
- It keeps the fix's option text, because 37 live classes carry the retired
  slugs in their choice lists and they resolve through the redirects.
- It does not re-insert the retired suits, which regression's *the duplicated
  armour rows are gone* forbids.

**A smaller error, in the finding above:** the fix's comment is at line 56, not
55.

**The book agrees.** Psyscape prints a generic light suit for both classes
(OCR cache `psyscape/txt/p077.txt` and `p141.txt`, printed 77 and 141), which
is the category-not-item case the fix exists for.

**What moved in production.** `~043` was applied `--remote` via `d1-apply.mjs`
on 2026-09-28. All three read-backs held: every option resolves (4), both
classes hold the choice (2), and `sailor` and `oracle-cat` are untouched (2).
`imported_classes` was dumped in full before and after:
- 527 of 529 rows are identical.
- `psi-tech` differs at markdown line 113 and `zenith-moon-warper` at line 90.
  Each line is the placeholder turned into the choice, plus `updated_at`, and
  nothing else.

**Citations:**
- `node scripts/audit-citations.mjs --remote F115`: no live class note cites
  it.
- A tree grep finds three citations:
  - `F105`'s decision table and `~042`'s header. Both are records of the
    sync, and both say the correction is filed here, which stays true.
  - memory `repo-rebuilds-names-not-values` ("F115 was the first"), which is
    also still true.


## Filed from the Rifts Japan import, 2026-09-30

### F116 - low - a class cannot pick one ability from a named list at set levels, so three Rifts Japan classes carry their later mystic martial arts picks as prose

Rifts World Book 8: Japan prints 19 mystic martial arts powers (printed
195-198: six Arts of Invisibility, seven Body Hardening Exercises, six
Zenjoriki powers), and three of its classes pick from them on a schedule:

| class | picks, as its page prints them |
|---|---|
| `mystic-ninja` (printed 53) | one art of invisibility at levels 1, 3, 6, 9, 12 and 15 |
| `bishamon-fighting-monk` (printed 56) | an art of invisibility at 3, a body hardening exercise at 4 and 10, a zenjoriki power at 14 |
| `sohei-warrior-monk` (printed 59) | a body hardening exercise at 1, 5 and 9, a zenjoriki power at 14 |

What the import stored (branch `pal/data/japan-traditional-classes`, decided
with Nate on 2026-09-30, survey *Agreed with Nate* item 3): a level-1 pick is a
`special_abilities` entry with `choose: 1` over the powers, each carrying its
unconditional bonuses; every later pick is a `level_progression` line and a
body section paraphrasing the powers. `demon-queller`, `yamabushi-mountain-priest`
and `tengu` are granted their powers outright and are not affected.

**Evidence.** Measured 2026-09-30: `grep -n "abilities_schedule" apps/character-creator/js/parser.js`
returns one hit, `parser.js:3316`, and it is the super-ability block's
refusal of a per-level grant (there is nowhere to bank one). No schedule key
exists for `special_abilities`. The three drafting agents each looked for one
independently and reported the same.

**Proposal:** give `special_abilities` a level schedule the way skills and
spells have one - a `choose` group that fires at named levels and banks a
pick the level-up step spends, drawing from the same named options as the
level-1 group - and move these three classes' later picks onto it. The
banking is the work: `pending_power_picks` has no column for an ability
option list (the same reason `parser.js:3309-3315` gives for refusing it on
super abilities), so it needs one, per `schema-change`. **Posture:** a
capability, opt-in per class; nothing that exists changes until a class
states the new key. **Evidence for the proposal:** inferred from the parser
and the super-ability note; the level-up path was not traced.

**Confidence:** medium - high on the gap (measured), medium on the cost,
until someone traces how a banked pick reaches the level-up step
(`js/leveling.js`) and what the sheet shows for an ability picked at level 5.

**Ongoing cost:** one more schedule shape for the parser, the level-up step
and the sheet to keep in step with the skill and spell ones. Three classes
use it today. If no other book needs it, prose may be the cheaper answer
forever; say so if taking it.

**Adjusted 2026-09-30 (branch `pal/data/japan-monsters`):** a fourth class
has the same shape. `dragon-hatchling-asama-tatsu` (printed 215) takes a
zenjoriki power at levels 2, 7, 12 and 20, with no level-1 pick, so all four
are prose, and its notes cite this finding. `dragon-hatchling-kumo-mi`
(printed 214) takes one art and one zenjoriki power with no level named; it
stores both as level-1 picks and is not affected.

**Taken, 2026-10-04 (branch `pal/audit/book-ingest-audit-f116-ability-at-levels`).**
Posture said back: a capability, opt-in per class; nothing that exists changes
until a class states the new key. Built on Nate's word (2026-10-04) rather
than left as prose, which this finding's own cost line had offered. The
premise auditor checked thirteen premises and traced the path this proposal
said nobody had; what it changed:

- **No new column.** The proposal says `pending_power_picks` <!-- claim-ok: restating the premise this note corrects -->
  needs one for the option list. `from_names` has held one since migration 030
  (`db/schema.sql`, read 2026-10-04) and is written, read back and enforced
  for spell and psionic grants. The schema work is only the `kind` CHECK
  widening: migration `090-pending-power-picks-ability.sql`, the single-table
  rebuild `064` and `066` made (0 rows in production, nothing references the
  table, `--remote`, 2026-10-04).
- **A later pick's dice and pool bonuses would not have applied.**
  `applyAbilities` folds flat numbers at render; a dice bonus counts only what
  `attribute_bonuses` / `rolled_bonuses` stored at creation, and a pool bonus
  is rolled into `*_max` only by the wizard. Six of the Sohei's seven exercises
  carry one. So spending a banked pick rolls them and writes them
  (`functions/api/character-creator/_lib/ability-picks.js`).
- **A levelled group was a creation pick everywhere**: the wizard's picker,
  gate and `takeAbility`, the validator's `ability_count` (which would have
  refused every later level-up), and the NPC generator. All of them now ask
  `abilityGroupAllowance(group, level)`.
- **Six classes are this shape, not three** (production, `--remote`,
  2026-10-04): the four Japan classes named above and China 2's
  `demon-and-dead-slaver` and `goblin-wrangler`. `bishamon-fighting-monk` and
  `dragon-hatchling-asama-tatsu` have no definitions for the powers yet, and
  the latter's level 20 is past the fifteen-level ladder and stays prose.
- **Nine other classes cite this finding for a different shape** - a
  level-gated radius, S.D.C. per level, an insanity roll, a language per level:
  `amana`, `arac`, `chasseur-vert`, `dewtani`, `forest-warden`, `lyvorrk`,
  `mraghiile-tree-man`, `squilb`, `vernulian`
  (`node scripts/audit-citations.mjs --remote F116`, 2026-10-04, and each
  class's `add-` script read by the auditor). **Taking this lifts none of
  those**; their notes need a different pointer, not "now supported".

Built: `at_levels` on a choice group, `abilityGroupLevels`,
`abilityGroupAllowance` and `abilityLevelGrants` in `js/parser.js`; a fifth
kind in `powerGrantsFor` and `resolvePowerPicks`; the banked-picks endpoint
stores abilities with what they roll, after validating the character with the
new picks; `level-confirm` banks an ability grant and refuses to spend one;
creation above level one banks the levels skipped; the sheet's banked panel
offers each grant its own list; the wizard names a later-only group without
offering it; the NPC generator picks only the creation allowance. **Scope
decided in the build:** an ability pick is never spent in the level-up dialog,
only from the banked panel - one spend path rather than two.

Thirty-three smoke checks, seven seen to fail with four faults injected, and
a regression block that drives create, level-confirm and the spend endpoint
on a fixture class. Seen on the running wizard-side API and sheet, on a port
of this tree's own, against a fixture class and characters in this tree's
local D1, all deleted afterwards: two picks at creation refused; levelling
1 to 10 banked three grants; the sheet's panel offered each its list without
the ability already held; spending them stored four abilities, took S.D.C.
from 30 to 150 and stored a +4 P.S. roll; a second take of a held ability was
refused. DOM text and API responses, not a screenshot - the Browser pane was
hidden.

**Not handled, and stated in `docs/leveling.md`:** a later-picked ability that
converts to M.D.C., restates `attribute_dice`, or brings a psionics block's
I.S.P. base. The sheet does not show WHICH level an ability was picked at:
`abilities` stores names. An occupation's group is still not offered by the
wizard when paired with a race (the close-out's package B8), though the server
banks and spends its later picks.

**The data is the close-out's package C4**: `at_levels` on the six classes'
groups, the missing definitions, and the nine notes above.

## Filed from the Rifts China 2 import, 2026-10-02

### F117 - low - a Mystic Martial Art Power is a fifteen-level progression a class advances in, and only its level-1 abilities are stored

Rifts World Book 25: China 2 prints 11 Mystic Martial Art Powers (printed
25-41): Ba Gua, Bok Pai, Gui Long, Hsien Hsia, Mien-Ch'uan, Pao Chih, She
Shen, Tien-Hsueh, Tong Lun, Xian Pu and Xian Tai Chi Chuan. Each is a table of
named abilities, I.S.P. and S.D.C. additions and combat bonuses from level 1 to
15, learned whole and advanced in as the character levels - a martial-arts
equivalent of a class's own `level_progression`, but shared by many classes.
The China 2 classes that learn one either pick it (`choose: 1`) or are granted
it, and some begin it at a level other than the power's first (the
Enlightened Demon learns one at its own tenth level and starts it at the
power's tenth).

What the import stored, by Nate's decision on 2026-10-01 (survey
`apps/character-creator/docs/surveys/china-2.md`, *Agreed with Nate* items 1
and 2): each power is a `special_abilities` entry describing its **level-1**
abilities only, pasted into every class that offers it from one shared block;
levels 2-15 are not stored anywhere and each class's `extraction_notes` cites
this finding. The Body Hardening Exercises' later picks (printed 92-94, picked
at set levels by the three Demon Queller classes) are the `F116` shape and are
prose under that finding, not this one.

**Evidence.** Measured 2026-10-02 against production: no `special_abilities`
entry carries a per-level table; `level_bonuses` exists only on `skills` rows,
where a hand to hand style uses it, and a style is limited to one per
character by `js/hand-to-hand.js`, so a power stored as a skill would collide
with the style the same class grants. The 11 powers' level 2-15 entries were
extracted (survey step 6; scratch JSON, not committed) and are in the book.

**Also met, and the same gap's neighbour:** the Nei Chia Wu Shih (printed
48-51) is taught two hand to hand styles at once - Eighteen Weapons and one
empty-hand style - and the app keeps one style per character, so the second is
a `special_abilities` choice applied by hand.

**Proposal:** a catalog home for a named, shared, levelled ability - a
`martial_art_powers` table, or `skills` rows of a new kind that
`hand-to-hand.js` does not treat as a style - carrying `level_bonuses` and
per-level ability text, which a class grants by name with an optional starting
level. **Posture:** a capability, opt-in per class. **Confidence:** medium on
the gap (measured), low on the cost (not traced through `leveling.js` or the
sheet). **Ongoing cost:** a third levelled-ability shape beside skills and
spells. If prose stays acceptable, closing this as declined is a fair answer.

**Taken, 2026-10-04 (branch `pal/audit/book-ingest-audit-f117-ability-progression`),
NOT AS WRITTEN, on Nate's word.** He was shown a recommendation to decline the
catalog this proposes and accepted it (2026-10-04; it reverses his own ruling
3 on the retrospective, for this finding only): **no `martial_art_powers`
table, no new kind of `skills` row, no levelled-ability reader.** In their
place an ability definition may carry its later levels as display text -
`progression: [{ level, text }]` - which `applyAbilities` carries onto what the
character holds and the sheet lists under the ability: the lines at or below
the character's level, and the next one, muted and not printed. Nothing adds
what a line says. Posture said back: a capability, opt-in per class; and, in
this proposal's own closing words, prose stayed acceptable.

The premise auditor checked twelve premises. What it corrected:

- **Ten powers are stored, not eleven.** No live class defines Hsien Hsia
  (production, `--remote`, 2026-10-04); its table has no home under a
  per-definition key until a class offers it.
- **The display reaches a HELD ability only**, and the citing classes do not
  all hold their power. Of the twenty `audit-citations --remote F117` lists:
  eleven offer it in a multi-option `choose: 1` group and two in a one-option
  group, so thirteen reach the sheet; `wai-chia-wu-shih` grants Xian Tai Chi
  Chuan as a plain definition, which the sheet does not list; and six define
  no power at all - `enlightened-demon` (its pick is at tenth level, so it is
  prose), `soothsayer`, the three geo-borgs, and `geofront-gun-master`, which
  cites this finding for a different levelled ability (Tao Jen Qiang) that
  this does not lift.
- `level_bonuses` is also on `skill_system_bases` (`db/schema.sql`, read
  2026-10-04), not only on `skills`. It changes nothing here.
- **Text that goes stale with the data, which no script sees:** each stored
  power ends *"later levels not imported"* <!-- claim-ok: quoting the class text the data PR must remove -->
  (fifteen live classes) and each group note says *"level 1 only"*
  (fifteen); they would print directly above the new lines.

This also supersedes the survey's *"not written out per class"*
(`apps/character-creator/docs/surveys/china-2.md`, *Agreed with Nate* item 1,
read 2026-10-04 by the auditor): the tables are now pasted per class, 48
definition copies across 14 classes, because each class carries its own copy
of the ability.

Built: `abilityProgressionAt` and the validation in `js/parser.js`; the lines
under a held ability in the sheet's `powersHtml`; `docs/leveling.md`. Both
YAML spellings parse (inline list, and a nested block list). Fourteen smoke
checks, six seen to fail with three faults injected. Seen on the running
sheet, on a port of this tree's own, against a fixture class and a character
in this tree's local D1, both deleted afterwards: at level 1 the description
and *"Next, at level 2"*; at level 3 the level-2 and level-3 lines and *"Next,
at level 5"*; no console error. DOM text, not a screenshot - the Browser pane
was hidden.

**The data is the close-out's package C4**: the level 2-15 lines for the ten
stored powers, the one-option group for `wai-chia-wu-shih`, and the stale
phrases above. The scratch JSON of those levels from the import was not
committed; the book is the source. The Nei Chia Wu Shih's second hand to hand
style, this finding's *"Also met"*, is not affected.

## Filed for the book-retrospective close-out, Phase B, 2026-10-04

Nate's ruling 3 on the 2026-10-03 retrospective was to implement its code
items, each as a finding taken through the premise auditor, one PR each. These
are those findings, in the close-out plan's order.

### F118 - low - a race that rolls psionics on its OWN table is still sent to the standard Random Psionics roll, and the one class that avoids it is told it has no psychic potential

A book that gives a race its own psionics odds (*"01-77 none, 78-90 minor
..."*) is stored as a pick-one ability group whose options carry `psionics`
blocks, with a "None" option that carries nothing. Picking a psionic option
puts a `psionics` block on the composed class, and `rollsForPsionics`
(`apps/character-creator/js/psionics.js:124`, read 2026-10-04) then returns
false. Picking "None" leaves no block, so the Powers step offers the standard
table as well: a Dolphin who rolled "None" at 77% may roll again at 25%.

**Evidence.** Measured 2026-10-04 against production (`--remote`, the 725
published classes read through `parseClassMarkdown`, each no-psionics option
of each pick group applied with `applyAbilities` and asked
`rollsForPsionics`): nine classes have a pick-one group with a psionic option
and an option named *None*, and still roll after *None* is picked - `dolphin`,
`killer-whale`, `sea-titan`, `nautyll-soldier`, `arkhon`, `amaki-stone-man`,
`mutant-rat`, `momano-headhunter`, `larmac`.

**The working answer is already in the catalog.** `nb-doppleganger` states
`psionics_allowed: false` on the class beside its *Awakened Psionics* group
(`apps/character-creator/db/add-nb-doppleganger-class.sql:35` and `:51`, read
2026-10-04). The same measurement shows it never rolls, picked or unpicked,
and its psionic options still grant their blocks, because `applyAbilities`
merges an option's `psionics` without asking the flag. It is also the more
correct shape than a flag on the *None* option, which the close-out plan's
wording (*"a None option switches off the step"*) presumed: a race with its
own table does not use the standard one before the player has picked, either.

What is wrong around that answer, both read 2026-10-04:

- **The Race briefing says the opposite of the book.** `app.js:1314` prints
  *"none — this race has no psychic potential"* for any class stating
  `psionics_allowed: false`, which is false of a race with a 40% chance.
- **Nothing but the wizard honours the flag.** `withRolledPsionics`
  (`js/psionics.js:79`) returns early only for a class with a `psionics`
  block, so a request carrying `psychic_tier` for a troll is given a tier by
  `functions/api/character-creator/characters.js:197-228`. Production holds no
  such character (`--remote`, 2026-10-04: no row with a `psychic_tier` on a
  class stating the flag).
- **Nothing tells an importer.** `class-check` is silent on the nine.

**Proposal:** (1) the briefing prints that the race rolls on its own table
when the class states `psionics_allowed: false` and offers a psionic ability
option; (2) `withRolledPsionics` returns the class unchanged when
`rollsForPsionics` is false, so the server and the sheet refuse a rolled tier
the wizard would not have offered; (3) `class-check` warns on a class that
still rolls while holding a pick group with a psionic option and an option
named *None*; (4) the docs say that `psionics_allowed: false` is how a race's
own table replaces the standard one. **Posture:** no new key, no new gate; one
warning, which moves no exit code; no class is edited here - the nine take
the flag as data, in the close-out's package C5. **Evidence for the
proposal:** the gap and the working shape are measured as above; the briefing
and server halves are read from the lines cited, not exercised.

**Confidence:** high on the gap; medium on the warning's precision until C5
reads each of the nine pages - `nautyll-soldier` and `momano-headhunter` have
options that are neither psionic nor *None*.

**Ongoing cost:** one name-matched warning in `class-check` (a *None* option
spelled another way is missed, which is the safe direction).

**Taken, 2026-10-04 (branch `pal/audit/book-ingest-audit-f118-own-psi-table`).**
Posture said back: no new key, no new gate; one `class-check` warning that
moves no exit code; no class edited. Written and taken in one session on Nate's
standing word for the close-out, so the premise auditor ran before any code.
It settled fourteen premises and disagreed with two, both corrected in the
build rather than in the text above:

- **The flag only worked from the race slot.** `combineClasses` starts from the
  race's keys and did not carry an occupation's `psionics_allowed`, so
  `momano-headhunter` (an O.C.C., one of the nine) would still have rolled when
  paired, and `yamabushi-mountain-priest`, the one occupation already stating
  the flag, rolled as a human's occupation (measured by the auditor against
  production, 2026-10-04). The build carries the occupation's `false` into the
  pairing. That is a behaviour change for one live class, in the direction its
  own frontmatter states.
- **No option is named exactly *None*.** They are band-prefixed -
  `Psionics (01-77): None` - so the warning matches the word, not the name.
  Re-measured: the word match returns the same nine.

Built: `abilityOffersPsionics` and `psionicsTableLeftRolling` in
`js/parser.js`; `withRolledPsionics` asks `rollsForPsionics`; the Race briefing
line; the `class-check` warning; twelve smoke checks under *Variant skills &
psionic penalty*, two of which were seen to fail with the two code lines taken
out. Production holds no character with a `psychic_tier` at all (auditor,
`--remote`, 2026-10-04), so the server half moves nobody. The briefing was read
off the running wizard on a port of this tree's own (`nb-doppleganger` against
`nb-wampyr`); the Browser pane was hidden, so that is the DOM's text and not a
screenshot. No class note cites this finding
(`node scripts/audit-citations.mjs --remote F118`: 0).

### F119 - low - a dice bonus cannot be negative, and a chosen ability cannot restate or raise the Horror Factor the character projects

Two things a pick-one result prints that the option cannot carry, so both are
"do it by hand" prose on live classes.

**A reduction rolled on dice.** `DICE_BONUS` (`apps/character-creator/js/parser.js:2007`,
read 2026-10-04) is `^\d+\s*d\s*\d+...`, so `"-1d6"` is refused where `-2`
is accepted: measured 2026-10-04, `isDiceBonus('-1d6')` is `false`, and a class
with `bonuses: { attributes: { ME: "-1d6" } }` fails to parse with *"must be a
number or a dice expression"*. `felinoid` (production, `--remote`, 2026-10-04)
carries five strains whose reductions are prose for that reason - *"Not
applied, so do it by hand: reduce I.Q. by 1D4"* - while the same options'
added dice are applied.

**The projected Horror Factor.** `applyAbilities` folds an option's `bonuses`,
`psionics`, `magic`, `super_abilities`, `talents`, `related_skills_count` and
`mdc_from_hp_sdc` (`js/parser.js`, the function's body, read 2026-10-04) and
not `horror_factor`, the class's display-only projected factor
(`BOOK-INGEST-AUDIT` F75). `felinoid` stores 9 and says 10 for the four larger
cats in a restriction line; `oni-of-the-one-hundred` stores 11 and twelve of its
thirteen head shapes add +1 to +4 *"by hand"* - seven print +2 (13), two +1
(12), two +3 (14), one +4 (15), and the human head adds nothing (production,
`--remote`, 2026-10-04).

**Signed dice were measured once before.** `apps/character-creator/RETRO-AUDIT.closed.md:984-988`
(read 2026-10-04) records that a leading sign is a hard parse error and that
the wormspeaker's `-1D4 Spd` therefore cannot be stored. That is a
measurement, not a decision against; this proposes the minus only and keeps a
leading plus refused.

**Proposal:** (1) a dice bonus may carry a leading minus - `"-1d6"`,
`"-2d4x10"` - in `attributes`, `combat`, `saves` and `pools`, rolled once and
stored as the negative number, with every pool bound read the right way round;
an equipment quantity, a catalog `dice` field, `attribute_dice` and
`saves.other` (whose dice nothing rolls today) stay unsigned. (2) An ability option may
carry `horror_factor` (a number or the book's phrase, as on a class), which
replaces the class's while the option is held, and `horror_factor_bonus` (a
whole number, may be negative), which is added to a numeric factor and summed
across picks. Both are display-only, as F75 made the class's. **Posture:** a
capability, opt-in per class; nothing that exists changes; no class is edited
here except test fixtures - Felinoid and the Oni are the close-out's package
C1. **Evidence for the proposal:** the two gaps are measured as above; the
rolled-bonus storage path (`attribute_bonuses`, `rolled_bonuses`) was read, not
exercised, before the build.

**Confidence:** high on both gaps. Medium that nothing downstream assumes a
rolled bonus is positive, until the build walks `dice.js`, `derive.js`, the
wizard's roll and the server's bounds.

**Ongoing cost:** one more sign in the dice grammar, and two option keys the
sheet must keep reading. Small.

**Taken, 2026-10-04 (branch `pal/audit/book-ingest-audit-f119-negative-dice-hf`).**
Posture said back: a capability, opt-in per class; nothing that exists changes;
no class edited. Written and taken in one session on Nate's standing word for
the close-out, so the premise auditor ran before any code: eighteen premises,
thirteen held, and its five disagreements are in the text above (the Oni
count, the earlier RETRO-AUDIT measurement, `saves.other`) or here:

- **There is no server range check on a rolled attribute, combat or save
  bonus**, only on pools. `validate-character.js` never reads
  `attribute_bonuses` or `rolled_bonuses`, and adding a check would be a new
  gate. So the bounds that could invert were the pool ones, and all of them go
  through `poolFormulaBounds`: the validator's `pool_out_of_range`,
  `convertedMdcBounds`, and the second form's `checkRolls`.
- **`horror_factor` already means "add" on a `traits` row.** The option keys
  follow the class and the variant instead, where it replaces; the parser
  comment and `docs/leveling.md` say which precedent was taken.
- **The wizard never displayed a class's Horror Factor**, so there was no
  Review cell to update. The picker now tags an option that carries either key;
  the sheet's card reads the composed class and needed no change.

Built: `evalDiceBonus` and `diceBonusBounds` in `js/dice.js` (`DICE_EXPR` is
untouched, so nothing is rolled on `-3d6`); `isSignedDiceBonus` in
`js/parser.js`, with `isDiceBonus` left unsigned for quantities and the catalog
`dice` field; the wizard's and the NPC generator's bonus rolls; the second
form's dice paths; `horror_factor` and `horror_factor_bonus` on an ability
option, folded by `applyAbilities`. Twenty-five smoke checks, nine of which
were seen to fail with three faults injected (the bounds inverted, the fold
removed, the validator left unsigned).

Measured 2026-10-04, `--remote`: all 725 published classes parse under this
branch, and no ability option in production carries either key, so nothing
that exists changes. Not done, by posture: no floor under an attribute or a
pool a reduction takes below zero (a flat negative bonus has none either), and
the derived `horror-factor` tag still reads the class and its variants only.

**For the data that follows (package C1):** `felinoid`, `oni-of-the-one-hundred`
and `wormspeaker` carry notes this makes stale by subject, not by citation
(`node scripts/audit-citations.mjs --remote F119`: 0). The auditor's GLOB for
dice reductions in production prose returned twelve classes to read: juicer,
stone-master, murder-wraith, symbiotic-warrior, wormspeaker, pseudo-men,
felinoid, psi-nullifier, lanotaur-hunter, psi-goblin, songjuicer,
forest-warden. Not each was read.

### F120 - medium - a table a book rolls on MORE THAN ONCE has no shape, and a result that sets an attribute's dice cannot say so

Nate's ruling 10 on the 2026-10-03 retrospective (2026-10-04): **one general
roll-table mechanic, designed once** - a pick group rolled `rolls: N` times,
N a number or dice, a duplicate rerolled, its options allowed to carry
`attribute_dice` and negative dice. Negative dice are F119. This is the rest.

**What exists.** A pick-one group whose options are named for percentile bands
gets a Roll d100 button (`abilityRollBands`, `apps/character-creator/js/parser.js`,
read 2026-10-04). Its first line returns null unless `choose` is 1, and smoke
pins that (*"nor is a group with no bands, a choose-2 group, or a named
ability"*, `apps/character-creator/test/smoke.mjs`, read 2026-10-04). The roll
handler (`rollAbilityGroup` in `app.js`) clears the group and takes one result.

**What the books print, and what production holds for it** (`--remote`,
2026-10-04, each class's markdown read):

- `pseudo-men`: *"Roll 1D4 times on the Random Unusual Abilities and Oddities
  table"*, a repeated result rerolled - 19 rows by its own note, 21 bands in its
  stored body, where Third Eye is three of them. Its note: *"Not stored as
  mechanics: the frontmatter has no random-table construct, and a fixed choose
  count would state a number the book rolls."* The whole table is body prose.
- `amphib`: seven Appearance rows, each setting the P.B. dice (3D6, 3D4, 2D6,
  2D4, 1D6). The group exists and rolls; every row but the first says *"P.B. is
  3D4: re-roll it by hand, the sheet rolls 3D6."*
- `oni-of-the-one-hundred`: its Legs table *"sets the Spd attribute"*, and the
  class stores the 6D6 that four of the eight results print.

**A decision this argues past.** The comment above `ABILITY_GRANTS` in
`js/parser.js` (read 2026-10-04) says: *"a chosen ability that could restate
attribute_dice or starting_money is not an ability, it is a second class
wearing one's name."* <!-- claim-ok: quoting the comment this finding argues past -->
That was written for the Godling's eleven powers, which are bonuses. A table
row that prints *"P.B. 2D4"* is not adding to the roll, it is the roll, and
ruling 10 names `attribute_dice` on an option outright. `starting_money` stays
out.

**An earlier finding on this subject was declined, and this does not reopen
it.** `F78` (text in `BOOK-INGEST-AUDIT.closed.md` under its own heading, read
2026-10-04) asked for a home for Nightbane's nineteen creation tables and was
declined on Nate's word on 2026-09-16; its note says tables that grant bonuses
are ability choice groups, and lists as residue a percentile range as data,
three-level nesting, and "roll twice and combine". The Morphus tables have
since been built as their own catalog (migration 068). This proposal stays on
the path that note endorsed - an ability choice group - and takes one piece of
that residue on Nate's later ruling 10: a table rolled more than once. The
range stays in the option's name, and nesting stays out. F78's note ends
*"Short of that, this is settled and should not be re-proposed"*; <!-- claim-ok: quoting the decision this finding argues past -->
ruling 10 is the later word, and it is for classes outside Nightbane.

**A roller of this kind already exists for one catalog.** `js/morphus.js`
(read 2026-10-04) rolls the Morphus tables several times and rerolls an entry
already held, keyed to `second_form` and the `traits` rows of migration 068,
which store routing between tables as data. It does not reach an ability
group, so this is the second roller, for the other mechanism.

**Proposal:**

1. **`rolls` on a pick group, in place of `choose`.** `{ rolls: 2, from: [...] }`
   or `{ rolls: "1d4", from: [...] }`. The options must be named for bands that
   cover 1-100 (a parse error otherwise: a table with a hole cannot be rolled
   N times). The group holds at most N picks, or at most the dice's maximum,
   each option once.
2. **The Roll button rolls the whole table**: the count first when it is dice,
   then that many d100s, rerolling any roll that lands only on a result already
   taken, and replaces what the group held. The rolls and the count stay on
   screen. Picking by hand still works, up to the same limit, because the
   books allow a G.M.-approved choice.
3. **The server counts a `rolls` group at its maximum** in the existing
   `ability_count` rule and refuses a second take of one row. It does not
   check that the count was really rolled: there is no column for the roll,
   and the picks are the record.
4. **An option may carry `attribute_dice`**, a map like the class's, which
   restates the class's dice for the attributes it names while the option is
   held. Folded by `applyAbilities`; the wizard re-rolls an attribute whose
   dice a pick changes, as it does for a variant.
5. A `choose` group is unchanged, the Roll d100 button on a pick-one group
   included.

**Posture:** a capability, opt-in per class; nothing that exists changes; no
new violation beyond the count and repeat rules a `choose` group already has;
no class is edited here except smoke fixtures - the tables are the close-out's
package C2. **Evidence for the proposal:** the gaps are measured as above. That
attributes are rolled from the composed class after the ability pick, and that
the server's attribute ceiling reads the composed class, was read from
`app.js` (`rollAttribute(S.cls?.attribute_dice...)`) and
`validate-character.js` (`cls.attribute_dice?.[attr]`), not exercised.

**Not proposed:** a per-band cap (*"at most one from 87-00"*, Pseudo-Men) stays
a note on the group; a result that is another roll on a sub-table stays prose
in its row, since an ability option cannot hold a sub-choice.

**Confidence:** high on the gaps. Medium on the cost until the build walks the
places that read `choose` (`abilityGroupCounts`, `takeAbility`, the validator's
`ability_count`, the NPC generator) and the attribute re-roll on a changed pick.

**Ongoing cost:** every reader of a group's limit has to ask one helper
rather than read `choose`; one more key on an ability option.

**Taken, 2026-10-04 (branch `pal/audit/book-ingest-audit-f120-roll-tables`).**
Posture said back: a capability, opt-in per class; nothing that exists
changes; no new violation beyond the count and repeat rules a `choose` group
already has; no class edited. Written and taken in one session on Nate's
standing word for the close-out. The premise auditor checked eighteen
premises; twelve held, and its six disagreements are corrected in the text
above (the Pseudo-Men row count, the Morphus wording, F78's closing words) or
shaped the build:

- **Every reader of a group's limit reads `choose` directly** - the wizard's
  own group filter, the picker, `takeAbility`, the Race-step gate, the
  validator's count, the NPC generator, the sheet's G.M. dropdown. So `rolls`
  does not re-plumb them: **the parser fills `choose` with the most the group
  can hold** (the number, or the dice's ceiling), and a class that states both
  must make them agree.
- **That alone would have blocked the Race step**: its gate summed `choose`, so
  a Pseudo-Man who rolled 2 on 1D4 could not go on until four rows were held.
  The gate now counts per group and asks `abilityGroupOwed`, which for a dice
  count is the least the dice can come up. The rolled count is stored nowhere;
  the picks are the record.
- **A changed pick does not recompose**, so nothing cleared an attribute whose
  dice a row had set. `confirmRace` now captures the composed dice, recomposes
  and clears the attributes that moved, as a variant change does. A stage
  change after creation (`variant.js`) still proposes re-rolls from the
  variant alone, and under `supersedes_race` a held row's dice win over the
  "whichever is higher" merge; both are stated in `docs/leveling.md`.
- **The server refuses a repeated row only where the row is defined**, so the
  parser requires a definition for every row of a `rolls` group.

Built: `abilityRollLimit`, `abilityGroupOwed` and `rollAbilityTable` in
`js/parser.js`, with `abilityRollBands` now answering for a `rolls` group;
`attribute_dice` on an ability option, folded by `applyAbilities`; the
wizard's **Roll the table** button and its log; the NPC generator rolls such a
table instead of shuffling it. A band that prints two results is left to the
player, as a pick-one roll leaves it, and landing on it again counts as a
repeat. Thirty-two smoke checks, eleven of which were seen to fail across two
rounds of injected faults.

Measured 2026-10-04, `--remote` (auditor's census through this tree's parser):
725 published classes, none unparsable; `abilityRollBands` is non-null for 35
groups on 24 classes, as before; no group carries `rolls` and no option
carries `attribute_dice`, so nothing that exists changes.

Seen in the running wizard, on a port of this tree's own, against a fixture
class applied to this tree's local D1 only and deleted afterwards: the heading
and the gate (*"Choose 1 more power to continue"* on a 1D4 table), six rolls
of the table with their logs, P.B. rolled on a held row's 2D4 over 25 rolls
(2 to 8), a `-1d4` reduction from another row rolled and shown, and P.B.
cleared back to the class's 3D6 when the row was dropped and the race
confirmed again, Spd untouched. The Browser pane was hidden, so that is the
DOM's text and not a screenshot.

**For the data that follows (package C2):** the Pseudo-Men body lists 21
bands where its note says 19 rows, and several rows carry a nested Oddity
sub-roll, which stays prose in the row. `audit-citations --remote F120`: 0.

### F121 - low - the Draconid magician's P.P.E. needs no new mechanism, only the yield its race was told not to take

Phase World printed 36 gives the Draconid *"P.P.E.: 1D6x10 unless they use
magic"*, and a magician Draconid *"all the powers of a ley line walker plus a
bonus of 1D6x10 P.P.E."* The class (`draconid`, production, `--remote`,
2026-10-04) stores the first as a phrase in `ppe_base` and the
Magician-or-Psychic branch as one prose ability. The close-out plan filed this
as a code package: *an ability's pool bonus applied on top of the
occupation's base, without `yields_to_occupation`*, because
`apps/character-creator/docs/race-and-occupation.md` (the paragraph under *A
race may yield its P.P.E. or money to an occupation*, read 2026-10-04) names
`draconid` among the races that must not carry that key, as one that *"prints
its own mage figure"*.

**Measured 2026-10-04**, production's `draconid`, `ley-line-walker` and
`mind-melter` through `parseClassMarkdown`, `combineClasses` and
`applyAbilities`, with the race's `ppe_base` set to `1d6x10`:

| build | composed `ppe_base` | pool bonus |
|---|---|---|
| today's rules, Magician option carrying `pools: { ppe: "1d6x10" }`, paired with the Ley Line Walker | the race's `1d6x10` | `ppe: 1d6x10` |
| the same, with `yields_to_occupation: { ppe_base: [magic] }` on the race | the Ley Line Walker's `3d6x10+20 plus P.E. ...` | `ppe: 1d6x10` |
| Psychic option carrying `pools: { isp: "1d4x10" }`, paired with the Mind Melter (`occ_group: psychic`), with the yield | the race's `1d6x10` | `isp: 1d4x10` |
| unpaired and holding neither option, with the yield | the race's `1d6x10` | none |

The first row is wrong by the book and the other three are the book's
figures. So the "own mage figure" the exclusion protects is the yield plus a
pool bonus on the ability option, both of which exist. A yield alone would
have lost the 1D6x10, which is what the exclusion was right about.

**The decision this adjusts is `F111`'s, in this file.** Its text and its
outcome note (read 2026-10-04, under `### F111`) list `draconid` beside
`godling` and `true-inca` as races that print their own mage figure, which
is why the general rule was declined and why the race-side key was not given
to them. That reasoning holds for a yield alone and for the other two races;
this changes it for one race, with the bonus that makes its figure come out.

**Proposal:** lift the exclusion for `draconid`, by Nate's word (asked
2026-10-04 with both options; he chose this one over building an option-level
key). Correct the doc sentence that names it. No code. The class edit - the
yield, a clean `ppe_base`, a pick-one Magician/Psychic group with
`occ_options` - is the close-out's package C1, which also adds `draconid` to
the yielders regression pins by name. **Posture:** documentation only; no
class is edited here. **Evidence for the proposal:** measured as above.
**Confidence:** high on the arithmetic; medium on the class shape until C1
reads the page for whether the magician takes the Ley Line Walker's skills or
only its powers. **Ongoing cost:** none beyond one more pinned yielder.

**Taken, 2026-10-04 (branch `pal/audit/book-ingest-audit-f121-draconid-yield`).**
Posture said back: documentation only; no class is edited here; no code. The
premise auditor re-ran the measurement and all four rows reproduced. It
checked eleven premises and disagreed with five, none of which moves the
posture; each is answered here or in the doc:

- **The yield reaches every magic occupation, not one.** 69 are legal for a
  Draconid in production, 71 with variants; all move, and thirteen can land
  below 1D6x10 at a low P.E. (auditor's census, `--remote`, 2026-10-04,
  `poolFormulaBounds` at P.E. 7, 17 and 27). The doc now says so, and says
  that `occ_options` on a required pick is what narrows the wizard's
  occupation picker to the two the book names. So the *Ongoing cost* above is
  understated: regression's every-legal-pairing loop will walk all 69.
- **A paired Draconid levels on the Ley Line Walker's experience table**,
  where its page says it uses its own either way: `xp_table` is
  occupation-first in a pairing. **This is not fixed and not filed as a
  finding**: it is recorded in the doc and in the close-out's status notes for
  package C1 to state in the class's `extraction_notes`, and for Nate to rule
  on if he wants a race to keep its ladder. The same pairing takes the
  occupation's related-skill count and money.
- **Five places named `draconid` this way, and two are corrected here.** The
  doc's yield section is rewritten. Its other mention, under *It is opt-in per
  occupation*, and the comment in `js/parser.js` beside `overrides_race`
  both describe what the declined GENERAL rule would have broken on
  2026-09-27, which is still true, and are left as the record. The
  instruction in `class-import`'s `reference/frontmatter.md` ("Never on a
  race whose book ... prints its own mage figure") is the one a taker would
  obey; a skill file is edited from the main checkout, so it is corrected in
  the close-out's skills PR and not here.
- **The paragraph was already stale on its count**: it said four carriers
  where production has six. `aardan-tek` and `arac` are added to its table
  from the pages regression's own comment cites.
- The fourth row of the table measured a Draconid holding no option; it says
  so now.

Nate's word was given in the session, 2026-10-04, to a question that put both
options with the measurement; it is not in any file but this one.
`node scripts/audit-citations.mjs --remote F121`: 0.

### F122 - low - a race cannot keep its own experience table in a pairing, and the Draconid's page says it does

Since 2026-09-17 an occupation's `xp_table` wins a pairing whenever it states
one (`apps/character-creator/js/parser.js`, the line
`if (occ.xp_table != null) out.xp_table = occ.xp_table;` in `combineClasses`,
read 2026-10-04), on Nate's call that day: a race's ladder is for the race
played alone. That is right for Nightbane, which it was decided for.

Phase World's Draconid prints the opposite for itself. Its Other Powers
paragraph (cache `p036.txt`, read 2026-10-04) gives a magician *"all the powers
of a ley line walker"* and a psychic those of a mind melter, and ends: *"In
either case, use the draconid's experience points table presented in this
book."* The same paragraph and the class's own R.C.C. skill list show the book
grants powers, not O.C.C. skills; the class is still to be written as a
pairing with the Ley Line Walker or the Mind Melter, because only a pairing
carries that occupation's P.P.E. formula and its own abilities (read
2026-10-04; `F121` left the shape open, and the read is recorded in the
close-out's status notes, not in a menu). Paired, it levels on the
occupation's ladder: production's `ley-line-walker` and `mind-melter` both
store 2,241 at level two against the Draconid's 2,201 (`--remote`,
2026-10-04).

**Proposal:** a race-side flag, `keeps_xp_table: true`, read by
`combineClasses`: a race that states it, and states an `xp_table`, keeps its
own ladder when paired with an occupation that states one. The parser refuses
it on an O.C.C. and warns on a race with no `xp_table`. A superseding
occupation (`supersedes_race`) still wins, because the character has stopped
being its race. Regression's invariant *"paired with an O.C.C. that states a
ladder, the occupation's wins"* exempts the carriers, and pins them by name as
it pins the yielders. **Posture:** a capability, opt-in per race; the rule for
every other race is unchanged; no class is edited here - `draconid` takes the
flag in the close-out's package C1. Nate's word, 2026-10-04 (recommendation 1
of sixteen, accepted). **Evidence for the proposal:** the page line was read
off the cache, not a render; production holds no class with the key
(`--remote`, 2026-10-04, `instr(markdown, 'keeps_xp_table')`: 0).

**Confidence:** high. **Ongoing cost:** one more race-side opt-in beside
`yields_to_occupation` and `pairing_skills`, and one more pinned list.

**Taken, 2026-10-04 (branch `pal/audit/book-ingest-audit-f122-keeps-xp-table`).**
Posture said back: a capability, opt-in per race; the rule for every other
race is unchanged; no class is edited here. The premise auditor checked
fourteen premises; twelve held and two were attributions, corrected in the
text above. It confirmed there is one decision point (`combineClasses`, called
only from `composeClass`, with nothing after it touching `xp_table`), that a
variant restating the ladder needs no handling because `applyVariant` runs on
both halves first, and that production's `draconid` stores a ladder today.

Built: the flag in `combineClasses` and its validation in `js/parser.js`;
`keeps_xp_table` in `class-check`'s known keys; six smoke checks under
*Starting XP*, two of which were seen to fail with the two code lines
reverted; regression's pairing invariant exempts a carrier and holds it to the
opposite, and pins the carriers by name - an empty list today, which
`draconid` joins with its data. Three places that stated the old rule as
absolute now name the exception (two parser comments, `docs/leveling.md`).

Not done here: `class-import`'s `reference/frontmatter.md` still says a race's
ladder applies only when it is played alone; a skill file is edited from the
main checkout, in the close-out's skills PR. The flag is not a variant
override. Whether another race prints the same instruction was sampled, not
settled: the auditor matched four phrases across live race notes and read
eight contexts, finding only `draconid`.
`node scripts/audit-citations.mjs --remote F122`: 0.

### F123 - low - the Diabolist's wards have no catalog home, and a held spell from a tradition is headed "Spells" on the sheet whatever it is

Palladium Fantasy's Diabolist casts no spells; its magic is ward symbols
(cache `p121.txt`-`p135.txt`, read 2026-10-04; the symbols themselves run
`p128`-`p135`): ten kinds listed under *Ward
Symbols & Descriptions* - alarms, area affect, colors, conditions, inflict,
numbers, permanence, power, protection, trigger - each energised for one
P.P.E. (five for power, twenty for permanence). The class page says the
Diabolist *"knows all currently known power words"*: the symbols are learned
in the apprenticeship, not picked. Production's `diabolist` (`--remote`,
2026-10-04) carries no `magic` block; its note says *"there is no ward
catalog, so the mechanics are recorded as special abilities rather than faked
into the spell list"*.

Nate's ruling 9 on the 2026-10-03 retrospective: **the symbol catalog shown on
the sheet, no builder UI** for composing ward phrases. The plan left one thing
to this finding: a table of their own, or a spell tradition.

**An earlier scope decision this moves past.** `apps/character-creator/CLASS-AUDIT.md`
(its schema-limits paragraph and the re-verification beneath it, read
2026-10-04) records that *"the Diabolist's ward system"* <!-- claim-ok: quoting the scope decision this finding moves past -->
remains out of scope, and calls that a decision rather than a capability
check. Ruling 9 is the later word, and it takes the catalog half only: what a
ward phrase does when its symbols are combined stays with the G.M.

**A spell tradition, `ward`.** Measured 2026-10-04, `--remote`: `spells`
already holds 21 traditions beside 422 general invocations - warlock 231,
circle 64, bone 59, cloud 58, ocean 41, living-fire 39, shaman 34, tattoo 32
and thirteen more. `circle` and `tattoo` are the precedent for things nobody
casts. A row has what a symbol needs (name, P.P.E. cost, range, duration,
saving throw, area of effect, description, source); there is no general note
column, so a symbol's power words and components live in its description. The codex folds a tradition under
its own heading and splits it into families by name prefix
(`apps/character-creator/js/traditions.js`, read 2026-10-04), so `Alarm:
Silent`, `Condition: Agony` come out as the book's kinds with no code -
provided EVERY row carries a `Kind: ` prefix, since one bare name collapses
the split. A table would be a tenth catalog across the nine places
`schema-change` lists, for about 34 rows one class reads (22 conditions, 4
alarms, 2 protections and 6 single symbols, counted off the cache by the
premise audit).

**What the tradition does not get for free is the sheet.** A held power is
headed by kind and level - *"Spells - Level 3"*
(`apps/character-sheet/sheet.js`, the `group` expression in the power rows,
read 2026-10-04). `spells.level` is `NOT NULL DEFAULT 0`, so a Diabolist
granted the symbols would have them under *"Spells - Level 0"*, on a class
whose page says it cannot learn spell magic. Eight traditions in production
are stored wholly at level 0 and read that way today: circle, cloud, tattoo,
nazca, demonic-curse, african-ceremonial, spellsong and african-witch
(`--remote`, 2026-10-04).

**Proposal:** (1) the tradition gets its label, `ward` -> *Ward Symbols*, in
`js/traditions.js`. (2) The sheet reads each held spell's tradition off
the spell catalog it already loads, by name, and heads a held spell that has
one by the tradition's label - *"Ward Symbols"*, *"Warlock Elemental - Level
3"*, the level shown only where it is above 0 - with general invocations
still under *"Spells"*, and the tradition groups after them. (3) Docs. The Diabolist is then granted the
symbols by name through an ordinary `magic` block (`spells: [...]`), which is
data: the 32 rows and the class edit are the close-out's package C3.
**Posture:** no schema change, no new key; a display change on the sheet for
every character holding a tradition spell, which is a heading and an order,
not a number; no class or catalog row is edited here. **Evidence for the
proposal:** the census and the sheet's heading are measured as above; that a
class granted spells by name with no picks shows them in the wizard and on
the sheet without further work was read from `powersPayload` and the power
rows, and is to be exercised in the build with a local fixture.

**Confidence:** high that a tradition holds the rows; medium on the sheet
until the fixture is looked at. **Ongoing cost:** the sheet loads one more small script; a tradition added
later gets its heading with no further work.

**Taken, 2026-10-04 (branch `pal/audit/book-ingest-audit-f123-ward-tradition`).**
Posture said back: no schema change, no new key; a display change on the sheet
for every character holding a tradition spell, which is a heading and an
order, not a number; no class or catalog row is edited here. The premise
auditor checked sixteen premises; nine held and seven did not, and the text
above carries its corrections. Two changed what was built:

- **The sheet already had each spell's tradition.** The catalogs endpoint
  sends `tradition` on every spell row and the sheet keeps that catalog, so
  the proposed endpoint map was not needed and is not built. The cost is that
  a held spell since renamed in the catalog is not found by name and stays
  under *"Spells"*; the description lookup, which resolves redirects on the
  server, is unchanged.
- **The sheet did not load `js/traditions.js`.** It does now.

Built: `ward: 'Ward Symbols'`, `heldGroup` and `heldOrder` in
`js/traditions.js`; `spellTradition` and the two call sites in the sheet's
power rows; the script tag. Eleven smoke checks, five seen to fail with four
faults injected. The stored index every handler uses (`usePower(i)`) is
untouched by the new order, as the auditor confirmed.

Seen on the running sheet, on a port of this tree's own, against a character
made through the API in this tree's local D1 and deleted afterwards, holding
eleven real catalog spells: the headings read *Spells - Level 1*, *Spells -
Level 4*, *Circle*, *Magic Tattoos*, *Warlock Elemental - Level 1*, *Warlock
Elemental - Level 3*, each once, rows together, no console error. The Browser
pane was hidden, so that is the DOM's text and not a screenshot; print uses
the same heading element and was not rendered.

**Not done, by scope** (ruling 9 is the sheet): the wizard's Powers and Review
steps head a class's granted list *"Spells"*, the codex counts a fold as *"N
spells"*, and the *use* button deducts a ward's P.P.E. like any spell's.

**For the data that follows (package C3):** about 34 rows, every one named
`Kind: Name`; the catalogue runs cache `p128`-`p135`, past the range the plan
gave; power words and components go in `description`. The `diabolist` takes
`magic: { type: ..., spells: [...], spells_per_level: 0 }` - without the
`spells_per_level: 0` the sheet's level-up panel says the class does not record
how many spells it learns - and its note about there being no ward catalog
goes stale then. No class cites this finding
(`node scripts/audit-citations.mjs --remote F123`: 0).

**2026-10-19 (branch `pal/fix/tradition-headings-wizard-codex`):** two of the
three left by scope above are done; the *use* button's deduction stays out
(Nate, 2026-10-12). The wizard's Powers step heads a granted list by its
tradition when every spell in it shares one (*Ward Symbols - 34 known*), and
Review gives each tradition its own list under its label, general spells first
under *Spells*, in the sheet's order. Neither prints *level 0* / *L0* for a
tradition stored wholly at level 0: nine in production (`--remote`, 2026-10-19),
derived from the catalog by `SpellTraditions.unleveled`, never listed. The codex
counts a ward fold, and each family in it, in *symbols*; every other tradition
keeps *spells*. Seen on a local server with the Diabolist and the Shifter, whose
headings and rows did not move. Display only, no D1 change.

### F124 - low - three more SQL generators were rebuilt in a session scratchpad, the pattern F112 closed for one table family

`F112` (this file, taken 2026-09-27) tracked the creatures-and-notables
generator as `scripts/bestiary-sql.mjs`, because every book had rewritten it in
a scratchpad and re-decided what the last had settled. The retrospective of
2026-10-03 did the same again for three other shapes (reported by the
close-out's ledger note in memory, `book-imports-ledger.md`, the
*Retrospective 2026-10-03* paragraph, item 4): vehicles with their locations
and weapons, flat spell and gear rows, and whole-markdown class fixes. The
scripts they produced are in the repo - `~084-rue-and-pantheons-machines.sql`,
`~085-iron-juggernauts-and-cyborg-bodies.sql`,
`~088-xiticix-australia-warlords-gear.sql`,
`~089-underseas-percentile-groups.sql`, `~090-percentile-groups-six-classes.sql`,
`~091-temporal-magic-and-circles.sql` under `apps/character-creator/db/`, read
2026-10-04 - and the generators are not. A search of the session scratchpads
on this machine on 2026-10-04 found earlier sessions' `veh-gen.mjs` and
`gear-gen.mjs` but not the ones that wrote those six files.

**Proposal** (Nate's word, 2026-10-04, recommendation 7 of sixteen: rebuild
them from the scripts they produced, each with a self-test, and do not hunt
for the originals): three opt-in generators beside `bestiary-sql.mjs`, sharing
one small library.

- `scripts/vessel-sql.mjs`: `vehicles` rows with `locations` and `weapons`
  lists, written as `vehicles`, `vehicle_locations` and `vehicle_weapons`.
- `scripts/rows-sql.mjs`: flat rows for `spells`, `gear`, `skills`,
  `psionic_powers` and `enchantments`, keyed on each table's portable identity.
- `scripts/class-fix-sql.mjs`: a class's markdown replaced whole, guarded on a
  sentence of the old text and its exact stored length, with `--remote` to
  read that length from production.

Each refuses what it cannot write - a key that is not a column, a missing
required value, a value outside a CHECK list, a duplicate identity, a row with
no `source_book`, any non-ASCII character, and for a class fix markdown that
does not parse - reports every refusal in one pass and writes nothing; emits
`INSERT OR IGNORE` (or the guarded `UPDATE`), read-backs of its own rows, and
the `data_script_runs` line; never overwrites a file; and has `--self-test`.
**Posture:** opt-in tooling. No check requires a data script to come from one,
and no existing script is regenerated. Smoke runs the three self-tests.
**Evidence for the proposal:** the six scripts' statement forms were read
2026-10-04; the round trip is in the outcome note.

**Confidence:** high. **Ongoing cost:** three scripts and a library that must
follow the schema. They read columns from `db/schema.sql`, so an ordinary new
column needs no change here; a column whose DEFAULT is an expression, or whose
CHECK runs past one line, makes the reader refuse until it is taught that
shape. `bestiary-sql.mjs` keeps its own copy of two helpers.

**Taken, 2026-10-04 (branch `pal/audit/book-ingest-audit-f124-row-generators`).**
Posture said back: opt-in tooling; no check requires a data script to come
from one; no existing script is regenerated; smoke runs the three self-tests.
**Filed and taken in one PR**, which `audit-menu` says not to do; Nate's word
for the close-out is to write each finding and build it in the same session,
with the premise auditor in between, and that is what happened here - except
that the generators were written while another audit was running, so the
auditor reviewed finished code rather than a proposal. It found nothing wrong
with the finding's premises and eleven things wrong with the code, all fixed
before the first commit:

- **`rows-sql` would have written `source = 'seed'`** on a row that stated no
  `source`, because the library fills a missing value from the schema's
  default. `scripts/source-coverage.mjs` counts a book's rows by
  `source = 'import'`. A row with none is now written `import`.
- **`class-fix-sql` could not reproduce three of the thirteen UPDATEs** it was
  written to track: `~089` guards dolphin, killer-whale and sperm-whale on the
  ABSENCE of `special_abilities:`. `guard_absent` is the second guard form.
- **The read-back split guarded the wrong limit.** `d1-apply` sends every
  trailing SELECT as one command, capped near 7,900 escaped characters, and
  past it the apply lands and the assertions go unevaluated. Each generator
  now refuses a script over that budget and says to split the input.
- **The column reader guessed at shapes it could not read.** An expression
  DEFAULT or a CHECK continued onto a second line now stops it with a message,
  and smoke compares its column count with each real table's CREATE.
- Smaller: the overwrite refusal was tested nowhere (it is now, against a real
  data script that is the same bytes afterwards); `--remote` did not check
  that production lacks the proof; a `--title` with a newline would have put
  text outside the comment; the closing message told the reader to run
  `class-check` on a script it does not read.

**The round trip, measured by the auditor and re-run after the fixes**
(2026-10-04; each script built into a fresh SQLite from `db/schema.sql`, its
rows read back out as JSON, regenerated, and the VALUES lines compared in
place): `~084` 10 vehicles, 85 locations, 54 weapons, 0 differing; `~085`
16 / 79 / 71, 0; `~088` 136 gear rows, 0; `~091` 89 spells, 0. Ten of the
thirteen class UPDATEs in `~089` and `~090` come out byte-identical; the three
that do not are the absence-guarded ones, which were compared before
`guard_absent` existed and are covered since by the self-test rather than by
a second round trip. The generated scripts differ from the originals in batch
size and in the read-backs' labels, nothing else.

Built: `scripts/sql-gen-lib.mjs`, `scripts/vessel-sql.mjs`,
`scripts/rows-sql.mjs`, `scripts/class-fix-sql.mjs`; one smoke section;
`docs/operations.md` and the README's file map. `F112`'s own note says its
self-test is run by hand and no suite calls it; these three are run by smoke,
which is this finding's posture and a departure from that precedent.
`book-survey` and `class-import` still point only at `bestiary-sql.mjs`; a
skill file is edited from the main checkout, in the close-out's second skills
pass. A fourth rebuild of the class-fix generator, dated today, sits in
another session's scratchpad - the pattern this closes was still running.

### F125 - medium - an occupation's pick group is never offered when the occupation is paired with a race

The wizard's ability picker is on the Race step and reads the class in the
race slot: `abilityGroups(S.rcc)`, `abilityGroupCounts(S.rcc, ...)`,
`abilityGroupIndexFor(S.rcc, ...)`, `abilityDef`, `takeAbility`,
`rollAbilityGroup` and the Race-step gate are all keyed on `S.rcc`
(`apps/character-creator/app.js`, read 2026-10-04). Played alone, an O.C.C. is
in that slot and its groups are offered. Taken on the Occupation step beside
a race, it is in `S.occ`, and nothing offers its groups: the character is
saved without the pick, and nothing asks for it afterwards - the server's
`ability_count` is a ceiling, not a floor.

**Measured 2026-10-04, `--remote`**, the 725 published classes through the
real parser: **42 occupations carry a pick group, and 38 of them are legal
beside at least one race** - `ley-line-walker` beside 243, `operator` 252,
`freelancer` 250, `spirit-warrior` 249, `gypsy-gifted` 236. 41 are Rifts, one
is Palladium Fantasy.

**This was recorded once and deliberately left unfiled.** `F52`'s closing note
(text in `BOOK-INGEST-AUDIT.closed.md` under its own heading, read 2026-10-04)
found six ability entries on two occupations out of reach this way, called it
*"an ability-PICKING limitation"*, <!-- claim-ok: quoting the note this finding files past -->
and ends with Nate's decision of 2026-09-10 that it stay unfiled. That note
counted occupations whose abilities carry DICE (two then; ten today, same
measure); the 38 above counts every occupation with a pick group, a wider
thing. Three of the close-out's mechanics (F116,
F120, F121) put more on a pick group, and Nate kept this package when shown
the plan (2026-10-04) and again as recommendation 8.

**Proposal:** offer an occupation's pick groups on the **Occupation** step,
under the occupation picker, when the occupation is paired with a race. The
Race-step picker is not moved and not changed for a class played alone. The
occupation's groups get the same panel - `+`/`-`, the note, the Roll button,
the per-group count - and the same rules: a pick that changes a pool clears
the rolled pools, a pick that restates an attribute's dice clears that
attribute (attributes are rolled BEFORE this step), the occupation's own dice
bonuses are re-rolled with its picks applied, and changing the occupation
drops the picks that belonged to the one before. The Occupation step does not
let the player go on while a group it offers is owed a pick. **Posture:** the
wizard only; no server change (the server already composes both halves, banks
and counts their picks); no class is edited. **Evidence for the proposal:**
the gap is measured as above; that the server composes an occupation's groups
is read from `combineClasses` (`js/parser.js`, the `special_abilities`
concatenation) and from F116's regression fixture, an O.C.C. whose group the
server counted; the wizard's handlers were read, not yet exercised with an
occupation's group.

**Confidence:** high on the gap; medium on the cost until the build finds
every handler that assumes the race slot. **Ongoing cost:** the picker's
handlers take a side (race or occupation) from then on.

**Taken, 2026-10-04 (branch `pal/audit/book-ingest-audit-f125-occupation-pick-groups`).**
Posture said back: the wizard only; the Race-step picker is not moved; no
server change; no class edited. The premise auditor checked fourteen premises;
the numbers held (42 occupations with a pick group, 38 pairable, `--remote`).
What it changed:

- **Two sentences of this finding were wrong and are corrected above**: the
  server does not count a missing pick as unspent (`ability_count` is a
  ceiling), and the two-then-38-now comparison measured different things.
- **Nothing recomposed on a pick, and the occupation's dice were rolled without
  its picks.** This step comes after the attributes are rolled. A pick from an
  occupation's group now rebuilds the class, re-rolls the occupation's own dice
  bonuses with its picks applied, clears the rolled pools and clears any
  attribute whose dice the pick restated (`occAbilitiesChanged`).
- **The rail's forward jump walked past the Occupation step's gate.**
  `stepBlocker` had no case for the step, which was already true of the two
  blockers it had before this one. It asks `occBlocker` now.
- **An occupation released by a dropped ability kept its picks.**
  `removeAbility` clears the slot without going through `pickOcc`; both now
  call one `dropOccAbilityPicks`.
- **A change of stage did not re-roll the occupation's dice**; `pickOccVariant`
  does now, as `pickOcc` does.

Built in `apps/character-creator/app.js`: every picker handler takes a side
and reads its class through `abilityClass(side)`; the Occupation step draws
`abilityPicker('occ')` under the occupation picker once one is chosen;
`occBlocker` holds the step while a group is owed; changing or clearing the
occupation drops the picks that were its own, unless the race offers the name.
`docs/wizard-and-sheet.md` has the section.

Eighteen smoke checks, seven seen to fail under injected faults; three older
source pins moved with the refactor (F98's two, and F71's count of
`clearRolledPools()` call sites, nine to ten). Seen on the running wizard, on
a port of this tree's own, against production's classes in this tree's local
D1: an Elf taking Ley Line Walker was offered the Walker's pick on the
Occupation step and held there until it was made; M.E. then read its bonus
from the pairing; changing the occupation dropped the pick; clearing it
removed the picker. DOM text, not a screenshot - the Browser pane was hidden.

**Not handled.** One pairing offers the SAME names on both sides:
`dragon-hatchling-kumo-mi` with `mystic-ninja`, six arts each. `abilities` is
one flat list, so a pick there counts in both pickers and the occupation's own
is not separately offered - the character has one pick where the server allows
two, which is what it had before. The close-out's package C4 edits both
classes and is the place to settle it. The "Related skills" preview on the
Occupation step does not read picks. A later-level pick (F116) from an
occupation's group is banked and spent by the server as before; this finding
is the creation pick only.

### F126 - low - a dice bonus inside `saves.other` is accepted by the parser and shown nowhere

`validateSaveOther` (`apps/character-creator/js/parser.js`, read 2026-10-04)
accepts an entry's `bonus` as a number or a dice expression. Nothing rolls
the dice: `rollDiceBonusesOf` (`apps/character-creator/app.js`) rolls the keyed
combat and save groups, `derive.js` skips the key `other` when it folds rolled
bonuses, and the sheet's `otherSaves` (`apps/character-sheet/sheet.js`) keeps
only entries whose bonus is a finite number. So *"+1D4 to save vs disease"*,
written the way the parser allows, parses clean and never reaches the sheet.

**Measured 2026-10-04, `--remote`**, the 725 published classes through the
real parser, reading the class, its `at_level` blocks, its abilities and its
variants: 41 classes carry a `saves.other` entry and **none carries a dice
one**. Nothing is wrong on any sheet today.

**Proposal:** make the parser say what the rest does - a dice `bonus` in
`saves.other` becomes a warning that it will not be shown, and
`class-import`'s frontmatter reference says to write the roll in the label
until it is. Rolling and storing it is the larger alternative and waits for a
class that needs it. **Posture:** a warning only; no class changes.
**Evidence for the proposal:** the three readers above were read, not
exercised with a dice entry. Seen while building F119, and filed rather than
fixed in passing on Nate's word (2026-10-04, recommendation 14).

**Confidence:** high. **Ongoing cost:** none.

**Taken, 2026-10-12 (branch `pal/fix/book-ingest-audit-f126-dice-save`)**, as
written, and the posture held: a warning only, no class changed, nothing
rolled or stored. `validateSaveOther` now warns on a dice `bonus`, and the
message opens with the entry's path, so `scripts/class-check.mjs` prints it
with a line number (run 2026-10-12 on a scratch draft: `(line 11)`, the
`other:` key above the entry). The frontmatter reference gained the sentence.
The premise was reproduced before the change, by calling `validateBonuses`
with `{ label: 'vs disease', bonus: '1d4' }` (2026-10-12): no error and no
warning. Two cases in `test/checks/skill-rules.mjs` pin it, each seen to fail.

One correction to the heading. A totem's `saves.other` bonus IS printed, in
the wizard's totem summary, which writes the bonus verbatim
(`apps/character-creator/app.js:3347`, read 2026-10-12). That is totems only
and the wizard only; the sheet still drops it, so the warning says "on the
sheet". The count, re-measured at planning (2026-10-12, `--remote`, reported
by the plan's row brief and not re-run in this branch): 763 live classes, 42
with a `saves.other` entry, none with dice. So the warning fires on no
shipped class today. Where the placement was decided: Nate, 2026-10-12, the
parser, and not `class-check` beside its undrawn-key warning.

## Filed 2026-10-05: what the retrospective close-out left open

The book retrospective of 2026-10-03 was closed out on 2026-10-05 in three
phases (PRs #1658 to #1694). Each phase kept a list of what it met and could
not finish. `F127` to `F144` are those lists, filed so nothing lives only in
a session's notes. **None is taken by this PR, and none was built.**

**Where the evidence comes from.** Unless a finding says "read 2026-10-05",
its claims are **reported by** the three phase sessions' status notes (Phase
A, B and C of the close-out, kept in the machine's memory directory, not in
this repo) and by Phase C's claim-sweep working notes, and were **not
re-measured** when filed. A taker re-measures; that is what `/take` is for.

**`F138` to `F144` are not code.** This file's preamble says it holds code
changes only and that data ships with its book. These seven are data and
decisions that span books whose import sessions are over, so no book session
is left to carry them. They are filed here, on the menu the close-out used,
and each says "data only" or "a decision" in its posture.

### F127 - low - a pick group gives the same count at every level it lists

`at_levels` (`F116`) makes a `special_abilities` choice group pick `choose`
options at each listed level. A book that grants several at creation and one
more at later levels, from the same list, has no shape: the count is one
number for the group, and one option name cannot sit in two groups, because
`abilityGroupIndexFor` returns the first group that names it
(`apps/character-creator/js/parser.js` lines 2486-2496, read 2026-10-05).

Three China 2 classes keep Body Hardening by hand for this: `fu-yao-da-chia`
(four, then one at levels 3, 6, 9, 12, 15), `demon-and-dead-slaver` (two,
then one at 4, 8, 12) and `goblin-wrangler` (two, then one at 3, 6, 9, 12,
15). Reported by the Phase C status note, 2026-10-05.

**Proposal:** let an `at_levels` entry carry its own count -
`at_levels: [{ level: 1, count: 4 }, 3, 6, 9]`, a bare number meaning
`choose` as today - and convert the three classes. **Posture:** opt-in; a
group that states bare numbers behaves as it does now. **Evidence:** the
function was read, not exercised; the three class shapes are reported, not
re-read from the book.

**Confidence:** medium until the three pages are re-read. **Ongoing cost:**
one more shape in the pick-group validator and in the sheet's banked panel.

**Mechanic built, 2026-10-13 (branch
`pal/feat/book-ingest-audit-f127-level-counts`); the finding stays open.** An
`at_levels` entry may be `{ level, count }` beside bare numbers, read by one
function, `abilityGroupLevelCounts` in `apps/character-creator/js/parser.js`,
which `abilityGroupLevels`, `abilityGroupAllowance` and `abilityLevelGrants`
go through. Posture as proposed: opt-in, and a group of bare numbers gives the
numbers it gave before (pinned in smoke). The validator takes exactly `level`
and `count`, both whole and 1 or more, and still requires `choose`. Measured
2026-10-13 on this branch: `abilityGroupAllowance` on
`{choose: 4, at_levels: [1, 3, 6]}` at level 3 returned 8 before and after;
`{choose: 1, at_levels: [{level: 1, count: 4}, 3, 6]}` returns 4 at level 1
and 5 at level 3, where the unbuilt parser refused the class and returned 1.
The sheet's banked panel needed no change: `abilityPickRows`
(`apps/character-sheet/sheet.js` line 3566, read 2026-10-13) draws one select
per unit of a grant's stored `count`. That was read, and the grant of two was
driven through the endpoints in regression; the panel was not looked at in a
browser. The wizard's picker was driven in one, 2026-10-13, on a local
fixture: "choose 4", four taken, a fifth refused. Two sentences of the wizard
are not updated. Under a group whose level 1 states a count the picker adds
"And again at levels 3, 6, on the sheet"
(`apps/character-creator/app.js` line 1772, read 2026-10-13), which can be
read as four more where the later levels give one; the three classes will
show it. And the "chosen later" panel (`apps/character-creator/app.js` line
1710, read 2026-10-13) prints `choose` for every later level, which is wrong
only for a group with no level-1 pick whose later level states a count, a
shape no class uses. **The three classes are not converted
here**; that is the next pull request, and this finding closes with it.

**Taken, 2026-10-13 (branch `pal/data/book-ingest-audit-f127-china-classes`);
the finding is closed.** The three classes are converted by
`apps/character-creator/db/~184-book-ingest-audit-f127-china-classes.sql`,
applied to production before the merge. Posture as proposed: opt-in, and only
these three groups state a count. Each schedule was re-read 2026-10-13 in the
China 2 OCR cache, which answers the "reported, not re-read" in the evidence
line: printed 79 (cache page 80) four to start and one at levels 3, 6, 9, 12
and 15; printed 84 (cache page 85) two to start and one at 4, 8 and 12;
printed 90 (cache page 91) Vital Breath, two more to start and one at 3, 6,
9, 12 and 15. All three agree with what the classes recorded, so no figure
moved; the pages were read as OCR text and not rendered. Printed 92-94 set no
schedule of their own. Measured 2026-10-13 on production's markdown through
`abilityGroupAllowance`: `fu-yao-da-chia` allowed 4 at level 1 and 4 at
level 3 before the apply, and 4 and 5 after, 9 at level 15;
`demon-and-dead-slaver` 2 at level 1, 3 at level 4, 5 at level 12;
`goblin-wrangler` 2 at level 1, 3 at level 3, 7 at level 15, beside its
untouched Vital Breath group. `abilityLevelGrants` gives one grant of one at
each later level of each class. In each class the group's note and two
`extraction_notes` passages said the later picks were made by hand and cited
`F116` for the limit; those sentences are replaced and the notes cite this
finding. `node scripts/audit-citations.mjs --remote F116` listed 23 classes
before and 20 after, the three gone. No saved character held any of the
three (the plan's query of 2026-10-12, not re-run here), so nothing was
back-filled. Not done: the wizard sentence at
`apps/character-creator/app.js` line 1772 is unchanged, so under "choose 4"
these three classes print "And again at levels 3, 6, 9, 12, 15, on the
sheet", where the later levels give one each; each group's own note, printed
with it, states the schedule in full.

### F128 - low - a chosen option cannot SET a pool's base, only add to one

A pool bonus adds to a base the class states. `rollPoolFormula`
(`apps/character-creator/js/dice.js` lines 269-272, read 2026-10-05) returns
null when the base is null, so a bonus on a class with no `mdc_base` adds to
nothing and shows nothing. Phase C met it on its own two new classes:
`phase-world-alien`, whose "Base M.D.C." table rows decide whether the alien
is an M.D.C. being at all, and `gene-splicer-mutant`. The second was worked
around with `mdc_base: "0"`, which is right only for a class that is always
M.D.C.; the first tells the player to apply it by hand.

**Proposal:** let an ability option carry a pool base (`mdc_base`,
`sdc_base`, `hp_base`), the way `F120` let one carry `attribute_dice`, so an
S.D.C.-or-M.D.C. choice can be a pick. **Posture:** opt-in key; no class
changes until one is converted. **Evidence:** the function was read
2026-10-05; the two classes are reported by the Phase C status note.

**Confidence:** high on the mechanism, low on how many classes need it:
nobody has counted. A census of classes whose notes say an option "makes the
character M.D.C." would raise it. **Ongoing cost:** composition gains a
second place a pool base can come from.

**The mechanic is built, 2026-10-13 (branch
`pal/feat/book-ingest-audit-f128-option-base`); the finding stays open.** No
class changes here: `phase-world-alien` and `gene-splicer-mutant` convert in
the next PR, and this note is not the outcome note. Posture said back: an
opt-in key, and no class moved. What was built, and where it departs from the
proposal:

- An ability option may state `mdc_base`, `sdc_base` and `hit_points_base`.
  **The third key is `hit_points_base`, not the proposal's `hp_base`** (Nate,
  2026-10-12), so the option's key is the class's.
- Two more rulings of the same day: an option that states `mdc_base` makes the
  character an M.D.C. being exactly as a class stating it does, and an
  option's base replaces a base the class states.
- The base is folded by `composeClass`, on each half before the race and the
  occupation are combined, through `applyAbilityPoolBases` in
  `apps/character-creator/js/parser.js`. It is not a line in `applyAbilities`,
  which runs after the core hit points and S.D.C. have been filled in; folded
  there, the option's M.D.C. arrived beside both (run 2026-10-13: the smoke
  section fails six checks with the fold moved to that point).
- Reproduced before the change, 2026-10-13: production's `phase-world-alien`,
  read with a `--remote` SELECT and parsed by the real parser, with "Damage
  Capacity (71-80): M.D.C. Being" held, composed to no `mdc_base` and
  `rollPoolFormula` returned null.
- Not built, and said so in `frontmatter.md`: a base on an option picked at a
  later level (`at_levels`) re-rolls nothing, like the other three shapes that
  section lists. Reasoned from reading the pick path, not run.

**Taken, 2026-10-13 (branch `pal/data/book-ingest-audit-f128-two-classes`).**
The two classes are converted by
`apps/character-creator/db/~183-book-ingest-audit-f128-option-pool-bases.sql`,
applied `--remote` before the merge. Posture said back: an opt-in key, and
these two classes are the only ones moved. Every figure below was measured
2026-10-13 by parsing the markdown with the real parser and composing it
through `composeClass`, production's stored text first and the corrected text
second.

- `phase-world-alien`: the four M.D.C. rows of Step Two state `mdc_base` on
  the option, per-level gain in the same formula. Before, with any of the four
  held, the composed class had no `mdc_base` and `rollPoolFormula` returned
  null; after, 61-70 rolls inside 15-20 at P.E. 14, 71-80 inside 10-60, 81-90
  inside 30-180 and 91-00 inside 200-1200, and a level-up proposes the row's
  per-level dice (1D6, 2D4, 2D6, 1D4x10). A race given one of those rows is an
  M.D.C. being with no hit points and no S.D.C., so the S.D.C. bonuses of
  Steps Three to Five no longer land anywhere for it; the class already told
  the builder to move those to M.D.C. by hand, and still does.
- **What the finding had wrong about `gene-splicer-mutant`:** its
  `mdc_base: "0"` was a working workaround, not a broken one. Each Body row's
  bounds are the same before and after (Sea Turtle 30-180, Sea Lion or Walrus
  200-800, Sea Turtle with Too Big 50-260). The thirteen Body rows that print
  an M.D.C. now state it as `mdc_base`, which is the page's own shape, and no
  number moves.
- **The class-level zero stays, and that departs from the plan's wording.** It
  is printed nowhere, but the Body table's last row (96-00 Other) prints no
  M.D.C. at all, and without a base that creature would be given core hit
  points and S.D.C. on a page that calls every one of them a mega-damage
  creature. A held Body row replaces the zero; it stands only for Other.
- Not converted: the two S.D.C. rows of Phase World's Step Two (41-50 and
  51-60). They are pool bonuses on the S.D.C. every character has and they
  roll. The page prints them as flatly as the M.D.C. bases and does not say
  whether they replace or add to S.D.C. determined normally, so making them
  `sdc_base` would be a ruling, not a transcription.
- Not re-read off a render: no figure changed, each was already stored, and
  each agrees with the cached page text (Phase World p104-p105, Underseas
  p039, read 2026-10-13).

### F129 - medium - a race cannot trim what a paired occupation brings

A pairing takes the occupation whole: its O.C.C. skills, its related and
secondary counts, its equipment and its money. A race can keep things of its
OWN across a pairing (`F111`'s `overrides_race` and `yields_to_occupation`,
`F114`'s `pairing_skills`, `F122`'s `keeps_xp_table`), but nothing lets it
take LESS of the occupation. Cases the close-out met:

- `draconid` (Phase World printed 36): the page grants a Ley Line Walker's or
  Mind Melter's POWERS; the pairing also brings that occupation's skills,
  related count, equipment and money. Nate's decision of 2026-10-05: the
  pairing stands and the over-grant is said in the pick's note (`~172`).
- Noli Bushman (Canada printed 138): a Wilderness Scout or Vagabond Noli gets
  three related and three secondary skills, by hand today.
- `nmbyr-gorilla-man` (D-Bees): related and secondary picks halved for the
  race.

**Proposal:** one race-side key naming what a pairing takes from the
occupation - whether its O.C.C. skills, its equipment and its money come
across, and a cap or factor on its related and secondary counts. Decide its
exact shape at take time, from these three pages. **Posture:** opt-in on the
race; a race that says nothing pairs as it does now. **Evidence:** reported
by the Phase A and Phase C status notes; the Draconid ruling is Nate's.

**Confidence:** medium. The three cases want three different trims, and a
key general enough for all three may be more than any one needs.
**Ongoing cost:** `combineClasses` gains a branch every pairing passes
through; it is the function `F111`, `F114` and `F122` already each added to.

**Mechanic built, 2026-10-13 (branch
`pal/feat/book-ingest-audit-f129-pairing-counts`). The finding stays open:**
no class carries the key yet, and `nmbyr-gorilla-man` and `noli-bushman`
convert in the next PR.

- **The key's final shape**, one race-side key, one line:
  `pairing_counts: [{ related?: { factor | cap }, secondary?: { factor | cap }, occupations?: [<occupation id>] }]`.
  Each entry names one or both lists; each list carries `factor` (0 to 1) or
  `cap` (a whole number, zero or more), never both; an entry without
  `occupations` reaches every occupation. Every entry that reaches the
  occupation applies, in the order written.
- **Posture, said back:** opt-in on the race; a race that says nothing pairs
  as it does now, and the suite holds that by object identity, not by count.
- **Narrower than the proposal, on Nate's rulings of 2026-10-12.** The counts
  only: nothing here decides whether the occupation's O.C.C. skills, equipment
  or money come across, so `draconid` stays as ruled 2026-10-05 and nothing
  was built for it. A halved odd count rounds down. Creation counts only: the
  picks an occupation gains at later levels are not trimmed.
- **Decided while building, not in the rulings:** a `factor` above 1 is
  refused, because the key only takes picks away; a cap does not create a list
  the occupation does not state; a superseding occupation is not trimmed; the
  trim comes before a major psychic's halving, so both apply.
- **Measured 2026-10-13, `--remote`, read-only**, through the parser and
  `combineClasses` before the change: `nmbyr-gorilla-man` and `noli-bushman`
  paired with `aerojock` each composed to its 9 related and 4 secondary,
  unchanged; with `wilderness-scout`, 2 and 4; with `vagabond`, 5 related, and
  that class states no `secondary_skills` at all. So for the Noli a cap of
  three cannot raise the Wilderness Scout's two related or give the Vagabond
  secondary picks. Whether Canada printed 138 means *at most* three or
  *exactly* three is the next PR's to read off the page.
- **The server was proved, not assumed**: `validateCharacter` reads its
  allowances off the composed class and refuses a fourth related pick to a
  halved six with no edit there (`test/checks/race-and-occupation.mjs`).
- **Not done:** the wizard's occupation picker prints the occupation's own
  counts off the unpaired class (`apps/character-creator/app.js:1586-1587` and
  `:1653-1654`, read 2026-10-13), so it still shows the whole count for a race
  that trims it. Dropped from this PR, which changes no page. It is a display
  line: the Skills step reads the composed class (`app.js:3619-3625`, read
  2026-10-13 and not run in a browser), and the server was run as above.

**The floors yield to a trimmed count, 2026-10-13 (branch
`pal/fix/pairing-counts-minimums-yield`). The finding stays open:** the two
classes convert in row 29b's PR.

- **What was wrong.** A trimmed count can fall below the total of the
  occupation's `minimums`, and `relatedFloorStatus` then called every build
  unreachable. Run 2026-10-13 on a fixture pair, six related halved to three
  against floors of two Espionage and two Military: two Espionage and one
  Military gave `owed 1, remaining 0, unreachable true`, the server refused the
  save with `related_minimum`, and the NPC generator took four related picks of
  three.
- **What a trimmed count does to the minimums now** (Nate's ruling,
  2026-10-13): the count stays what the book prints, and every pick goes to a
  required category until the picks run out. Below the floors' total a build is
  refused only for a wasted pick: one outside every floor, or one more in a
  floor already full while another stands short. At or above the total the old
  test runs unchanged, and the suite puts every build of the fixtures to both.
  Not taken: halving each minimum, or stopping the count at the minimums' sum.
- **Posture:** this enforces, as the floors always did; it refuses less than
  before and nothing new. No data script on `main` carries `pairing_counts`
  (`grep -c "^pairing_counts:"` over `apps/character-creator/db/*.sql`, 0
  files, 2026-10-13; production was not asked), so no stored character should
  be judged differently.
- **The later levels.** The floors are counted over every related pick, so a
  pair whose allowance reaches the floors' total at a later level owes them
  whole again, and the NPC generator spends the picks gained there on a floor
  still short.
- **Floors that share a category** need fewer picks than their counts add up
  to, so below the total the fewest picks that meet them is worked out, not
  summed. No data script states such floors (70 `minimums` blocks under
  `apps/character-creator/db/`, 18 with more than one floor, none sharing a
  category; scanned 2026-10-13).
- **Not changed:** the class-file error for minimums above the class's own
  count, which judges one file; the wizard's occupation picker; the wording of
  the server's `related_minimum` message, which still names the short floors.

**Taken, 2026-10-13 (branch `pal/data/book-ingest-audit-f129-noli-nmbyr`).
The finding is closed:** the two races carry the key (`~186`), applied
`--remote` before the merge.

- **Posture, said back:** opt-in on the race; a race that says nothing pairs
  as it does now. Two races opted in, each because its page prints the cut.
- **`draconid` was left as Nate ruled on 2026-10-05**: the pairing stands and
  the over-grant is said in the pick's note. Nothing here touches it.
- **`nmbyr-gorilla-man`**, D-Bees of North America printed 144, read off a
  render 2026-10-13: *"Any Men of Arms or Adventurer O.C.C., however reduce the
  selection of O.C.C. Related Skills and Secondary Skills by half."* Stored as
  `factor: 0.5` on each list with no `occupations`.
- **`noli-bushman`**, the same book printed 145, read off a render the same
  day: *"Cowboy, Wilderness Scout (any) or Vagabond ... In the case of the
  latter two, reduce the number of O.C.C. Related and Secondary Skill
  selections to three each."* Stored as `cap: 3` on each list for
  `wilderness-scout` and `vagabond`. `vagabond-peasant` also matches the name
  on production and is a Palladium Fantasy class, so it is not named.
- **The reading the mechanic note left to this PR: "reduce ... to three" is
  AT MOST three (Nate's ruling, 2026-10-13; not taken: exactly three).**
  Canada printed 138 (cache p139, read off a render 2026-10-13) uses the same
  verb for its Noli Cowboy and Noli Scout: *"except reduce the number of
  O.C.C. Related and Secondary Skill selections to three each"*. Neither page
  says a Noli gains picks, so a cap is what was stored: a Noli Wilderness
  Scout has 2 related and 3 secondary, and a Noli Vagabond has 3 related and
  no secondary picks, because production's `vagabond` states no
  `secondary_skills` block.
- **The halved count falls below five occupations' floors, and the floors
  yield** (Nate's ruling, 2026-10-13, built on branch
  `pal/fix/pairing-counts-minimums-yield`, the note above). Measured
  2026-10-13 on production's markdown, related count against the total of
  the occupation's `minimums`: `bounty-hunter` 7 to 3 against 4,
  `geofront-military-specialist` 9 to 4 against 5, `roadganger` 8 to 4
  against 5, `samas-samurai-pilot` 7 to 3 against 4,
  `special-operations-soldier-australia` 9 to 4 against 6. This script was
  held back until that branch merged.
- **Measured 2026-10-13, through `parseClassMarkdown` and `combineClasses` on
  production's markdown, related/secondary, before and after:** Noli with
  `wilderness-scout` 2/4 to 2/3, with `vagabond` 5/none to 3/none, with
  `cowboy` 5/4 unchanged; N'mbyr with `coalition-grunt` 7/5 to 3/2, with
  `merc-soldier` 4/2 to 2/1, with `cowboy` 5/4 to 2/2.
- **Three sentences made false were rewritten in the same script**: each
  class's restriction line that ended "by hand", and the Noli's GM Notes line
  that left the cut to the G.M. and player. `node scripts/audit-citations.mjs
  --remote F129`, run 2026-10-13 before the apply, listed no live class citing
  this finding; both classes cite it now, for the decision and not the
  mechanism. `apps/character-creator/docs/race-and-occupation.md` said no race
  carried the key yet and now names the two.
- **The wizard's occupation picker**, which the mechanic note left showing
  the occupation's untrimmed counts, was settled on branch
  `pal/fix/occupation-picker-trimmed-counts` (merged 2026-10-13, ahead of
  this script).

### F130 - low - per-level and conditional values that no key holds, on eight D-Bees classes

Seven classes from D-Bees of North America carry a value that changes with
level and has no home: a radius by level (`amana`), S.D.C. per level
(`arac`), uses per day by level (`squilb`), one new spoken language per level
(`vernulian`), a skill pick limited to a category at a level
(`mraghiile-tree-man`), abilities at levels past 15 (`forest-warden`) and a
per-level duration (`chasseur-vert`). `nmbyr-gorilla-man` adds two more: a
Horror Factor that applies only while enraged, and an `only` list with one
member excluded (the Crazy). Several of these notes cite `F116`, which is
about picks at set levels and does not cover them (the Phase C sweep's
"wrong pointer" list, 2026-10-05).

**Proposal:** do not build a key per case. Give each class's ability a
`progression` (`F117`: display text by character level, shown on the sheet)
for what scales by level, leave the two conditional values as prose, and
correct the citations to this finding. **Posture:** data only, display only;
no mechanic. **Evidence:** reported by the Phase C status note; the eight
pages were not re-read for this filing.

**Confidence:** medium. `progression` was built for a fifteen-level power and
has not been tried on a radius or a count. **Ongoing cost:** none beyond the
rows. If a later book needs one of these to be computed, that is a new
finding.

**Taken in part, 2026-10-13 (branch `pal/data/book-ingest-audit-f130-stepped`).
The finding stays open: the linear per-level values follow in the next pull
request.** Posture as proposed: data only, display only, no mechanic. One
data script, `~187-book-ingest-audit-f130-stepped.sql`, applied `--remote`
before the merge, replaces five classes whole.

- **Stepped values, now an ability `progression`** (each step read off the
  OCR cache on 2026-10-13, cache page = printed + 1): `amana`'s Aura of Life
  radius at levels 2, 4, 8, 12 and 16 (cache p021); `squilb`'s Hidden
  Strength uses per day at 2, 5, 8 and 12 (cache p200); `forest-warden`'s
  attacks per melee at 18, 22 and 30 (cache p094). Each line carries a
  running total, which is a sum of the printed steps and not a printed
  figure. A `progression` takes a level past 15, so the Amana's level 16
  step and the Forest Warden's three are stored for the first time.
- **Skill picks at levels, citation only** (Nate's ruling of 2026-10-12:
  the picks keep their place and are not moved into a `progression`):
  `vernulian`'s languages, `mraghiile-tree-man`'s category picks and
  `forest-warden`'s related picks at 16 and 20. Their notes now cite this
  finding and say the picks are made by hand.
- **Citations:** all five notes cited `F116` and now cite `F130`.
  `node scripts/audit-citations.mjs --remote F116`, run 2026-10-13 before
  the apply, listed 20 classes citing `F116` with these five among them, and
  flagged `forest-warden` and `mraghiile-tree-man` as limit passages.
- **Not touched, and still owed:** `arac` (S.D.C. per level) and
  `chasseur-vert` (a per-level duration), which are linear. `squilb`'s
  Hidden Strength duration (2 minutes, +1 minute per level, cache p200) is
  linear too and is left as ability text. `nmbyr-gorilla-man` cites no
  finding and gets no edit: its stored `horror_factor: 10` is kept by
  Nate's ruling of 2026-10-12, and its halved skills were `F129`.
- **What the confidence line asked for:** `progression` was tried on a
  radius and a count. The sheet draws both under "Special abilities" for a
  local level 4 Amana (the pull request records the measure).

**Taken, 2026-10-13 (branch `pal/data/book-ingest-audit-f130-linear`). This
closes the finding.** Posture as proposed: data only, display only, no
mechanic. One data script, `~188-book-ingest-audit-f130-linear.sql`, applied
`--remote` before the merge, replaces two classes whole and changes one
sentence of `extraction_notes` in each. No frontmatter key moved.

- **Narrower than the proposal, on purpose.** The proposal gives every value
  that scales by level a `progression`. The two linear ones did not get one:
  they stay prose and only their citation moved, `F116` to this finding.
- **`arac`, +5 S.D.C. per level from level two** (OCR cache p027, line 42,
  read 2026-10-13). Nate's ruling of 2026-10-13: it stays `level_progression`
  prose, with no `sdc_base` term and no `progression`. The earlier ruling of
  2026-10-12, a real pool term once `F133` landed, was withdrawn after it was
  measured through the parser on production's markdown on 2026-10-13: the
  class states no `sdc_base` today, the key merges race-first, and stating
  one replaced the occupation's own S.D.C. at level 1 in every pairing.
- **`chasseur-vert`, water for two days per level and the uprooting
  threshold of P.E. +1 per level** (OCR cache p048, lines 78 and 132, read
  2026-10-13). The page prints a formula for each and no table, so there are
  no lines for a `progression` to hold. Both stay in their abilities' text.
- **`vernulian` gets no edit.** Its languages were the first half's, and its
  `mdc_base` and `isp_base` already carry their per-level terms (production's
  markdown, read 2026-10-13).
- **Dropped, not filed:** `squilb`'s Hidden Strength duration (2 minutes, +1
  minute per level), which the first half named. It is a formula with no
  printed table, the same case as `chasseur-vert`, and stays ability text.
- **Citations:** `node scripts/audit-citations.mjs --remote F116`, run
  2026-10-13 before the apply, listed 15 classes citing `F116`, with `arac`
  and `chasseur-vert` among them and `arac` among its limit passages. The
  pull request records the run after the apply.

### F131 - low - an ability option cannot grant a skill

`ABILITY_GRANTS` is `['bonuses', 'psionics', 'magic', 'super_abilities',
'talents']` (`apps/character-creator/js/parser.js` line 2415, read
2026-10-05). A table whose result is a skill stays prose: the family and
background tables of the Palladium Fantasy Knight, Squire and Noble, and the
natural Prowl several mutant tables hand out.

**This reverses a decision this menu made on purpose.** `F24` kept a
`skills` block off abilities deliberately - the comment where its key was built
(`apps/character-creator/js/parser.js` lines 2885-2893, read 2026-10-05) calls
an ability carrying a whole `skills` block "the same power by another name"
as a variant - and gave abilities `related_skills_count` instead. `F50` (a gear choice that grants a
skill) is held for the same reason. An options table in `BOOK-INGEST-AUDIT.closed.md`
(line 7256, read 2026-10-05) turned down "let a chosen ability ... grant a skill" as reversing `F24`.

**Proposal:** `skills_additional` on an ability option - the key a variant
has carried since `F31` - limited to ADDING named skills, never removing or
re-pricing one. The argument past `F24`: since `F120` an option is rolled
from a table, and a table result that is a skill is now the common case
rather than one class's oddity. **Posture:** opt-in key; recommend taking it
only if `F24`'s reasoning is read first and still disagreed with.
**Evidence:** the grant list was read 2026-10-05; the class cases are
reported by the Phase C status note.

**Confidence:** low that it should be built at all. **Ongoing cost:** a
skill can then arrive by a third route (class, variant, ability), and the
three-carries rule for a new skills block applies: `combineClasses`, the
sheet, and fail-closed matching.

**Declined by Nate, 2026-10-11 (branch `pal/audit/book-ingest-audit-f131-f141-f142`).**
Nothing is built: an ability option grants no skill, and a table result that is
a skill stays prose. The standing decisions this finding names stand as they
were: `F24` (no `skills` block on an ability) and `F50` (a gear choice that
grants a skill, held). The finding's own cross-reference was checked on
2026-10-14 and holds: `BOOK-INGEST-AUDIT.closed.md` line 7256 is option B of
the options table it quotes, the code option that would let a chosen ability
grant a skill. **Posture recorded:** the finding proposed an opt-in key, and the
decision is to add none. The finding stays in this file with this note.

### F132 - low - `class-fix-sql.mjs` refuses a class whose markdown is not pure ASCII

`scripts/class-fix-sql.mjs` (lines 45 and 74-75, read 2026-10-05) refuses any
character outside printable ASCII in the markdown it is given. `class-check`
does not: it splices an em dash as `char(8212)` when it emits an add script.
So a published class that names a skill spelled with one - `psi-x-alien`
names `Chemistry` followed by an em dash and `Analytical` - cannot be
corrected through the tracked generator, and the Phase C sweep left its false
sentence standing for that reason.

**Proposal:** splice non-ASCII characters as `char(N)` in `class-fix-sql.mjs`
the way `class-check`'s emitter does, with a `--self-test` case. **Posture:**
tooling only. **Evidence:** the two lines were read; the splice in
`class-check` is reported by the `class-import` skill, not re-read here.

**Confidence:** high. **Ongoing cost:** none.

**Taken, 2026-10-12 (branch `pal/fix/book-ingest-audit-f132-char-splice`).**
Posture said back: tooling only. No class and no catalog row was changed, and
nothing was applied to production.

- **What was built.** `splicedLiteral` in `scripts/sql-gen-lib.mjs`, used by
  `renderScript` in `scripts/class-fix-sql.mjs` for the markdown and for
  nothing else. A `guard`, a `guard_absent` and a `proof` are still refused
  when they hold a character outside printable ASCII, and the markdown is
  still refused a CR or any other control character. The splice in
  `scripts/class-check.mjs` (its inline `literal`, lines 862-874, read
  2026-10-12) is left as it is and not shared.
- **Measured, 2026-10-12.** The self-test's case was inverted and seen to
  fail before the change (`node scripts/class-fix-sql.mjs --self-test`).
  Production holds 24 live classes with a non-ASCII character, all 24 with
  U+2014 and one with U+2013 as well (`scripts/q.mjs --remote`, a `GLOB` over
  `imported_classes.markdown` where `deleted_at IS NULL`). End to end:
  `ngr-medical-officer` was read from production (7378 characters, two
  U+2014), given one marker line, generated with `--remote` lengths and
  applied `--local` only; the stored markdown came back byte-identical to
  the input file, and production was read again and was unchanged.
- **Found while building, and not in the proposal: a flat splice fails on a
  long class.** Local D1 refused a single chain of 599 pieces with
  `Expression tree is too large (maximum depth 100)` and accepted the same
  string joined in parenthesised groups of sixteen (`d1-query-lib` against
  `--local`, 2026-10-12). So `splicedLiteral` groups, which `class-check`'s
  emitter does not: an add script for a class with about fifty or more
  non-ASCII characters would be refused by D1 at apply time. Not fixed here,
  and not filed: the most any live class holds is twelve (`combat-cyborg`
  and `crazy`, `scripts/q.mjs --remote`, 2026-10-12), so this is dropped
  unless it bites.
- **Also changed:** `old_length` is counted in characters, the way SQLite's
  `length()` counts, where it was UTF-16 units. The two differ only above
  U+FFFF, which the markdown could not hold before this.
- **Correction to the finding.** Its `psi-x-alien` example is stale.
  `apps/character-creator/db/~171-closeout-claim-sweep-part-2.sql` replaced
  that class whole on 2026-10-05; its `extraction_notes` (line 629, read
  2026-10-12) records the analytical chemistry skill as left out and "added
  by hand", and production's row holds no non-ASCII character today (the
  query above). This finding unblocks giving it the skill and does not do it.
- **Citations.** `node scripts/audit-citations.mjs --remote F132`,
  2026-10-12: no live class cites it. A grep of the tree for the number found
  this heading alone. The memory directory was not searched.

### F133 - high - a fixed per-level pool gain is not added on level-up

`perLevelDiceOf` (`apps/character-creator/js/leveling.js` lines 83-87, read
2026-10-05) matches a DICE expression before "per level". A base written
"+10 per level" has no dice, so nothing is added when the character levels.
Reported on `tattooed-man` and `t-monster-man` `ppe_base` (Phase C status
note, 2026-10-05).

**Proposal:** measure first - run every published class's pool bases through
`perLevelDiceOf` and list the ones with a "per level" the function does not
capture - then let the match take a bare number. **Posture:** a fix to
level-up, which CHANGES what existing characters gain from their next level
on; say so in the PR, and do not back-fill past levels. **Evidence:** the
regular expression was read; the census has not been run.

**Confidence:** high on the two classes, unknown on the total.
**Ongoing cost:** none.

**Adjusted 2026-10-12 (branch `pal/fix/book-ingest-audit-f133-bare-number`):
re-rated from low to high by Nate, and the bare-number shape is read. The
finding stays open** for its other two phrasings, each a later branch.

- **The census was run** on production on 2026-10-12 (one `SELECT` of
  `imported_classes` where `deleted_at IS NULL`, each row through
  `parseClassMarkdown`, every string-valued key ending `_base` at any depth
  through `perLevelDiceOf`). 763 live classes, all parsed; 1,414 pool-base
  strings, 795 of which mention a level. **249 strings on 193 classes were not
  read.** 96 of those, on 77 classes, put a bare number immediately before
  "per level" or "/level", and those 96 are read now. 153 strings on 118
  classes are still not read: "per additional level", "for each additional
  level", an amount with a word between it and "per level", and the two that
  say there is no gain (`loak`, `murder-wraith`), which are correct as null.
  The same rows before and after: 1,318 strings read to the same answer, none
  read differently, 96 newly read.
- **The premise was short by a wide margin.** The finding named two classes;
  the shape it describes was on 77, and the wider problem on 193.
- **Posture, said back:** a fix to level-up that changes what an existing
  character gains from its NEXT level on, with nothing back-filled for the
  levels it already climbed. Nate ruled on 2026-10-12 that the server's pool
  range widens at its maximum only, so `perLevelBounds` in `js/leveling.js`
  takes the maximum from the new reading and the minimum from the reading as
  it stood, and a character levelled before this draws no
  `pool_out_of_range` warning. A second form's hit points keep the old
  reading; the census found no bare number in one.
- **Not decided here:** five classes say "starting at level one"
  (`mind-mage`, `psi-healer`, `psi-mystic`, `psychic-sensitive`,
  `quorian-oneiromancer`). Whether level 1 itself gains is outside this
  finding, and this branch adds nothing at level 1.

**Adjusted 2026-10-12 (branch `pal/fix/book-ingest-audit-f133-additional-level`):
"per additional level" and "for each additional level" are read, dice or a
bare number. The finding stays open** for its last phrasing, a later branch.

- **The census was run again** on production on 2026-10-12, the same way (one
  `SELECT` of `imported_classes` where `deleted_at IS NULL`, 763 classes, all
  parsed, 1,414 pool-base strings). Before this branch 153 strings on 118
  classes were not read. **100 of them, on 79 classes, are read now**: 65 dice
  and 35 a bare number. 1,314 strings read to the same answer and none reads
  differently. **53 strings on 39 classes are still not read**: an amount with
  a word between it and the phrase ("2d6 more per level", "+10 M.D.C. per
  level", "+10 points per level", "+1d6 I.S.P. per level"), `necromancer`'s
  "2d6 more per additional level", the two that say there is no gain, and
  `true-inca`'s `mdc_base`, which adds an attribute per level and stays by
  hand (Nate's ruling, 2026-10-12).
- **One thing the phrasing needed that its name does not say.** No live class
  writes "for each additional level" straight after the amount: all eight name
  the pool first ("+10 I.S.P. for each additional level", `mind-melter` among
  them), and so do two "per additional level" strings. So a pool's own
  abbreviation (I.S.P., P.P.E., M.D.C., S.D.C.) may sit between the amount and
  these two phrasings, and only these. Ten of the 100 are read that way. A
  word of any other kind, and any word before a plain "per level", is still
  the last phrasing's.
- **Posture, said back:** as above. A character gains from its NEXT level only
  and nothing is back-filled. This phrasing is mostly dice, and the server's
  pool range still widens at its maximum only: the minimum is taken from the
  reading as it stood before this finding, which was not widened, so the
  per-level minimum moved on none of the 1,414 strings. A second form's hit
  points keep the old reading; the census found this phrasing in none.

**Taken, 2026-10-12 (branch `pal/fix/book-ingest-audit-f133-filler-words`).**
The last phrasing is read: an amount with a word between it and the phrase.
With the two branches above, this closes the finding.

- **The census was run a third time** on production on 2026-10-12, the same
  way (one `SELECT` of `imported_classes` where `deleted_at IS NULL`, 763
  classes, all parsed, 1,414 pool-base strings, 795 mentioning a level).
  Before this branch 53 strings on 39 classes were not read. **50 of them, on
  36 classes, are read now**: 32 dice and 18 a bare number. 1,364 strings read
  to the same answer and none reads differently. **Three strings are still
  not read, and all three are right as they are:**
  - `loak`, `psionics.isp_base`: "no gain per level".
  - `murder-wraith`, `hit_points_base`: "Neither pool ever rises again".
  - `true-inca`, `mdc_base`: "plus P.E. attribute number per additional level
    of experience". It adds an attribute per level, which this function has
    no way to return, and it stays by hand (Nate's ruling, 2026-10-12).
- **The gap is a closed list of words**, read off the 50 strings and not
  guessed: "more" (25), "M.D.C." (12), "I.S.P." (6), "points" (5) and "M.D."
  (2, standing for M.D.C.). "P.P.E.", "S.D.C." and "hit points" are on the list
  as well, for the pools no live class happens to write this way. One or two
  of them may sit between the amount and "per level", "/level", or either
  "additional level" phrasing. Any other word leaves the string unread, which
  is what keeps "no gain per level" and "10 P.E. per level" from being taken
  as a gain. Where two amounts come before the phrase the nearest one is the
  gain: `crocodillian`'s "3D4x10 + 1D6+1 I.S.P. per level" gains 1D6+1.
- **One thing the census decided that the proposal could not have.** Five
  dragons write "2D4x10 +10 points per level": a roll, then a new term. Read
  as one dice expression with a modifier it would have gained 2D4x10+10 a
  level. So in this reading a sign with a space before it and none after it
  starts a new amount, and those five gain 10 (15 for `kukulcan-dragon`).
- **Posture, said back:** as above. A character gains from its NEXT level only
  and nothing is back-filled; the server's pool range widens at its maximum
  only. All 50 newly read strings have a per-level minimum of nothing, so no
  floor rose on any of the 1,414. A second form's hit points keep the old
  reading; the census found this phrasing in none.
- **Still not decided, and not part of this finding:** the five classes that
  say "starting at level one", named under the first branch above. Level 1
  itself gains nothing on any of the three branches.
- **Read, not run:** ten of the 50 are on a variant or a chosen ability
  (`variants[0].ppe_base` on five dragons, `special_abilities[n].psionics.isp_base`
  on `crocodillian` and `gifted-one-russian`). The function reads them now.
  Whether a level-up reaches a pool held there was not driven for this branch.

**Residue taken, 2026-11-09 (branch `pal/data/book-ingest-audit-f133-level-one`).**
The five classes left "not decided" above are decided, as the plan driver's
reading, taken on Nate's authorisation of 2026-11-09, in his words: "take
recommendations on all items in 2026-10-03 retrospective so that we can
complete it, start new sessions as needed, merge when green."

- **The reading:** "+N per level of experience starting at level one" means a
  first-level character already holds one increment. The data is corrected
  and no code moves: the flat increment is folded into the level-one roll and
  the per-level phrase stays as written. `mind-mage` now reads `3d6x10+12`,
  `psi-healer` `2d6x10+10`, and `psi-mystic`, `psychic-sensitive` and
  `quorian-oneiromancer` `2d4x10+10`, each still followed by its "+N per
  level of experience starting at level one". Each class's `extraction_notes`
  gains one sentence citing this note.
- **Measured** on 2026-11-09 against production's markdown for the five
  (read `--remote`), through `parseClassMarkdown`, `poolFormulaBounds`,
  `rollPoolFormula` (20,000 rolls, M.E. 10), `perLevelDiceOf` and
  `perLevelBounds`. Before: `psi-healer` rolled 30-130 at level one, so the
  +10 was outside it. After: 40-140. All five parse; each level-one range
  moves up by its increment at both ends (12 for `mind-mage`, 10 for the
  rest), and `perLevelDiceOf` and `perLevelBounds` return the same answer for
  the old and new string on all five, so level two on is unchanged. The
  parser and the dice grammar take a flat term after `x10` as written, so no
  live class's shape had to be borrowed.
- **Posture, said back:** data only. A NEW character's level-one I.S.P. rises
  by the increment; a saved character is not back-filled. Unlike the three
  branches above, this raises the server's level-one MINIMUM as well as its
  maximum, because the roll itself moved. `validate-character.js` (header,
  lines 18-21, read 2026-11-09) refuses an out-of-range pool only on create by
  a non-GM and warns otherwise, so a saved character below the new floor could
  draw a `pool_out_of_range` warning. None does: one saved character is on
  these classes (`psi-healer`, level 5, `isp_max` 64, M.E. 14, `--remote`
  2026-11-09), and 64 lies inside both the old range (34-174) and the new one
  (44-184). The row is untouched.

### F134 - low - nobody has driven the sheet's banked-pick panel on a band-named `at_levels` group

`F116` banks a later-level pick and spends it from the sheet's banked panel.
`F120` and the Roll d100 button read a percentile band out of an option's
name. Phase C wrote classes that combine the two (an `at_levels` group whose
options are named for bands, the insanity tables among them) and recorded
that whether the banked panel offers a Roll button for such a group "was
never driven".

**Proposal:** drive it once in a browser with a throwaway local character
(`verify-ui`), and either record that it works or file what is missing.
**Posture:** verification only; no change expected. **Evidence:** reported
by the Phase C status note; not looked at for this filing.

**Confidence:** n/a - this is a gap in what was checked. **Ongoing cost:**
none.

**Taken, 2026-10-12 (branch `pal/audit/book-ingest-audit-f134-banked-roll`).**
Posture said back: verification only, and no code changed. This note is the
whole pull request. **Driven once, and the banked panel offers no Roll
control for a band-named group. The pick itself works by hand.**

What was driven, on a local server from this branch's tree against local D1
(nothing on production was clicked): a throwaway `lyvorrk` character, whose
one `at_levels` group is `[2, 4, 6, 8, 10, 12, 14]` over ten options named
`Insanity (01-10): …` to `Insanity (91-00): …`. It was given 2,500 XP and
taken through the sheet's own level-up dialog to level 2.

- **The level-up dialog shows no ability pick at all.** At 1 to 2 it held no
  `<select>` and two buttons, `Confirm level-up` and `Not now`
  (`document.querySelectorAll('[id^="lu-power-"]')` gave 0). That is `F116`
  as built: the pick is never offered there and always banks. Confirming
  banked one `pending_power_picks` row, `kind: ability`, level 2, slot 0,
  `count` 1, `from` of 10, read back from `GET characters/<id>/power-picks`.
- **The banked panel is one `<select>` and nothing to roll with.** After
  `Choose now`: `document.querySelectorAll('[id^="claim-power-ability-"]')`
  gave 1 element, `claim-power-ability-2-0-0`, holding the blank option and
  all ten banded names, each with its description as a tooltip. The panel's
  only buttons were `Learn these` and `Later`. `find` for "Roll" on the page
  returned the save-roll buttons and the insanity descriptions, and nothing
  inside the panel. Seen in a desktop-width screenshot as well as in the DOM;
  not looked at at tablet or phone width, since nothing was changed.
- **The table is one the wizard would roll.** `abilityRollBands` from
  `apps/character-creator/js/parser.js`, run in node on this group the same
  day, returned ten bands, and `abilityRollMatches` put 37 on `(31-40)` and
  100 on `(91-00)`. So the gap is the sheet's alone: the group qualifies, and
  the panel never asks.

Why, by reading on 2026-10-12: `abilityPickRows`
(`apps/character-sheet/sheet.js:3557-3576`, reached from `:3500`) emits
`<select>` rows only, and `grep -n "abilityRoll\|rollAbility"
apps/character-sheet/sheet.js` prints nothing. The wizard's button is
`apps/character-creator/app.js:1755-1756`, driven by `rollAbilityGroup` at
`:1799-1819`.

What it costs a player: the book says to roll these, the banked row's own
note says so on the panel, and the sheet leaves the d100 to be rolled
elsewhere and matched to a band by eye. Nothing is lost or stored wrong.
Reach, reported by this row's planning check of production on 2026-10-12 and
not re-run here: 17 `at_levels` groups in 10 classes, of which nine groups in
six classes are band-named with full 01-00 coverage (`african-witch`,
`dewtani` x4, `keeper-of-the-desert`, `lyvorrk`, `necromancer`,
`wired-gunslinger`). Only `lyvorrk` was driven.

**No finding is filed for the missing control**, which is a departure from
the proposal's "file what is missing" and is deliberate: Nate said on
2026-10-11 that he is avoiding new menu entries. A Roll d100 button on the
banked panel is his to queue or to decline. This note is where it is
recorded.

### F135 - low - a pick from a named list cannot give each option its own bonus

RUE printed 154 gives the Psi-Stalker one Pilot skill: Tanks and APCs at
+10% OR Hovercycles at +15%. A skill choice group carries one `bonus` for
the whole group, so `psi-stalker` stores the pick as any Pilot skill at +10%
(Phase A status note, 2026-10-04).

**Proposal:** let a `from` entry in a skill choice group be an object with
its own bonus - `from: [{ name: "...", bonus: 10 }, { name: "...", bonus:
15 }]` - a bare string taking the group's. **Posture:** opt-in.
**Evidence:** reported, not re-read from RUE; how many other classes have
the shape is not measured.

**Confidence:** medium. **Ongoing cost:** one more accepted shape in a skill
group, and `categoryAllows`-style helpers must not assume strings.

**Mechanic built, 2026-10-13 (branch
`pal/feat/book-ingest-audit-f135-from-bonus`). The finding stays open:**
`psi-stalker` still stores the pick as any Pilot skill at +10% and converts
in the next PR, so the parser is deployed before a class uses the shape.
Posture as proposed, **opt-in**: a `from` option is a name or `{ name, bonus
}`, the option's bonus replaces the group's for that pick, and a list of
plain names is handed back untouched (`skillGroupForPick` returns the same
object, pinned in `test/checks/skill-rules.mjs`, section *A choice-group
option with its own bonus*).

What the object form did before this, run 2026-10-13 against `c2a1089b` with
a two-option fixture: it **passed** validation; the server's choice-group
count compared the option as `[object Object]`, so a character holding the
pick drew *"Looks short of 1 from Pilot: Tanks & APCs / [object Object]
(counted 0)"*; and the NPC generator stored the object itself as the skill's
name at 0%. The wizard offered the option by name and saved it at the
group's bonus. All three are fixed, and the validator now refuses an option
with no name, a non-numeric option bonus, and an option bonus beside a group
`base`.

One premise did not hold: `class-check` printed the option's name before
this change (run 2026-10-13 from the main checkout at `c2a1089b`, `--remote`,
same fixture), because it reads names through
`functions/api/character-creator/_lib/catalog.js:26`. The `String(f)` in
`scripts/class-check-lib.mjs:588` flattens `equipment_starting`, whose
options the parser requires to be strings, so that file is unchanged.

Not done here: the wizard's option row prints no per-option bonus (the
group's `note` is where a player reads it); a language taken through its
Other row takes the group's bonus, not an Other option's own; and how many
other classes print the shape is still not measured.

**Taken, 2026-10-13 (branch `pal/data/book-ingest-audit-f135-psi-stalker`).**
Posture as proposed, **opt-in**: one class uses the shape, and no other class
was converted. `psi-stalker`'s Pilot group is now a `from` list of the two
skills, each with its own bonus, written by
`apps/character-creator/db/~185-book-ingest-audit-f135-psi-stalker.sql`, a
script that is applied to production before its PR merges (`ship-pr`).

The evidence line said "reported, not re-read", so the page was read first
(2026-10-13, the OCR cache's page 157, which carries printed 154): *"Pilot:
Tanks & APCs (+10%) or Hovercycles (+15%)"*. The page and the class's stored
note agree, so no figure moved on the page's account.

Measured 2026-10-13 through `parseClassMarkdown`, `skillGroupForPick` and
`classSkillNumbers`, with the two catalog rows read `--remote` (Military:
Tanks & APCs, base 36; Hovercycles, Skycycles & Rocket Bikes, base 70).
Production's stored class, before: a category group over all of Pilot, Tanks
& APCs at 46% and Hovercycles at 80%. The markdown the script writes: a list
of those two names, 46% and 85%.

`wild-psi-stalker` and `mutant-psi-stalker` were read from production the
same day: neither states `copy_of`, and neither prints this choice, so both
are untouched. `node scripts/audit-citations.mjs --remote F135` named no live
class citing this finding before the change; `psi-stalker` now cites it, for
the decision and not the mechanism.

Still not done, and not filed: the three items the note above lists.

### F136 - low - a related-skill category bonus written only in a note is invisible until someone sweeps for it

Phase A's package A13 found 64 classes where a related-skill category's
printed bonus lived only in the entry's `note`: 179 entries gained a `bonus`
key and 53 scoped ones a second entry (PR #1685). `categoryBonus` reads only
the `bonus` key, so each of those had been applying nothing. Nothing stops
the next import doing the same.

**Proposal:** a `class-check` WARNING on a `categories` entry whose `note`
carries a bare "+N%" and which states no `bonus`. **Posture:** warn only, no
exit code, the posture `class-check` gives its other advisory sections.
**Evidence:** the A13 counts are reported by the Phase A status note; the
warning's false-positive rate is not measured - thirty entries were left in
A13 "with a reason each", and those would warn.

**Confidence:** medium until the thirty are run through a prototype.
**Ongoing cost:** a warning that fires on the thirty forever unless they are
given an explicit opt-out.

**Taken, 2026-10-12 (branch `pal/fix/book-ingest-audit-f136-note-bonus`).**
Posture as proposed: a WARNING, no exit code. `noteOnlyCategoryBonuses` in
`scripts/class-check-lib.mjs` finds a `categories` entry, in
`occ_related_skills`, `secondary_skills` or `skill_programs`, whose `note`
carries a signed percentage and which states no `bonus`; `class-check` prints
one warning per entry, with its line. One thing was added to the proposal, on
Nate's ruling of 2026-10-12: **an entry is silent when another entry of the
same name in the same list states a `bonus`**, the two-entry shape F109 gave
a category that pays a bonus for part of itself. Not taken: nothing silencing
it, and an explicit opt-out marker on the entry.

Measured 2026-10-12 with that predicate over production's live classes
(`imported_classes --remote`, published and not deleted: 763 classes, 5,391
category objects): **30 entries in 16 classes warn.** With no sibling rule it
would be 63 entries in 41 classes, so the rule quiets 33. A prototype at
planning counted 29 with the rule and the same 63 without; the one entry
between 29 and 30 was not traced, and the rule was not tuned to the number.
Of the 30, `diabolist` (7) and `necromancer` (7) are real misses, to be fixed
as data and not in this PR. The other 16 are the "with a reason each" kind
the proposal expected: a note explaining why no category bonus is stored, or
a bonus scoped to skills by a phrase and no `only` list. They warn on a
re-check of those classes until each gains a sibling entry or its note is
reworded. No class was changed here.

**Data, 2026-10-14 (branch `pal/data/book-ingest-audit-f136-note-bonuses`).**
The fourteen `diabolist` and `necromancer` entries above were this finding's
real misses and are now data, done with F138's rows (Nate's ruling,
2026-10-12). Reproduced first: `class-check --remote` on production's stored
markdown of each class (2026-10-14) printed seven note-only warnings apiece,
and none after the change. Each figure was read off a render of the cited page
(Palladium Fantasy printed 120, Africa printed 104), through
`class-fix-sql.mjs` as `~195-book-ingest-audit-f136-note-bonuses.sql`, applied
`--remote` before the merge. Five of the fourteen were not a bare percentage
and are scoped entries, the F109 shape: the Diabolist's Espionage (Forgery +10,
Intelligence +5), Rogue (Locate Secret Compartments and Streetwise +10) and
Wilderness (Carpentry +5), and the Necromancer's Technical (+10 on lore,
literacy, language or writing) and Medical (First Aid only, +5). The real
`categoryAllows`/`categoryBonus` run over every production skill row with the
old and new markdown (2026-10-14, `--remote`) left each class's admitted skill
set unchanged. **Posture recorded:** data only; the warning is untouched.

### F137 - low - the `circle` and `temporal` traditions have no label of their own

`LABELS` in `apps/character-creator/js/traditions.js` (lines 25-41, read
2026-10-05) names its traditions and neither of these, so the sheet and
the codex head them with the title-cased slug: "Circle", "Temporal". The
neighbours read "Bone Magic", "Ward Symbols".

**Proposal:** add `circle: 'Circles'` and `temporal: 'Temporal Magic'`.
**Posture:** two lines of display text. **Evidence:** the table was read
2026-10-05.

**Confidence:** high. **Ongoing cost:** none.

**Taken, 2026-10-12 (branch `pal/fix/book-ingest-audit-f137-labels`)**, as
written: the two lines, display text only, no new gate beyond one smoke check
that was seen to fail before the fix. Reproduced first by loading the module
the way the smoke suite does (2026-10-12): `label('circle')` returned the
title-cased slug and so did `label('temporal')`. Two things this finding did
not carry. The smoke suite's fallback assertion used `temporal` as its
unlabelled slug and would have gone red, so it now uses `necromancy`, which
keeps the title-casing pinned. And `apps/character-creator/docs/wizard-and-sheet.md`
line 331 (read 2026-10-12) gave the old heading as an example; it now gives
the new one. The seven other traditions with no label are untouched.

### F138 - low - a key exists, and about thirty classes still carry the value as prose

Data only. The close-out's final claim sweep (Phase C, 2026-10-05) judged
988 limit-stating sentences in production class markdown and corrected the
ones where only the sentence was wrong (PR #1693). These are the ones where
the sentence is false of the APP and true of the class's DATA: the key
exists and the class does not use it. Each needs its page read before a data
script; none was re-checked for this filing.

- **Scoped or negative category bonus** (the `F109` shape, a second entry
  `{ name, only: [...], bonus }`): `titan-juicer` Prowl -5%;
  `trapper-woodsman` Whittling and Breed Dogs +15%; `huntsman-trapper`
  Whittling +15%; `travelling-story-teller` Technical +15% on languages;
  `trimadore` +10% on Demolitions and Trap skills; `sohei-warrior-monk`
  Streetwise +8%, Concealment +6%, languages +10%; `mystic-ninja` languages
  +10%; `psi-druid` Concealment +5%; `ectohunter` +15% on language or
  computer skills; `dolphin`, `killer-whale` and `humpback-whale` Radio:
  Basic -10% (no live class carries a negative one, so the first of these
  also proves the shape).
- **Cross-category `only`** (`F9`): `gypsy-wizard-thief` Wilderness Survival;
  `saloon-bum` Pick Pockets +10%; `professional-gambler` Sing, whose "add by
  hand" note would double-count a bonus that already applies.
- **Other keys:** `outback-mutie` and `phreaker-military-grunt` serpent Spd
  1D6+6 (`attribute_dice` on an option); `mutant-psi-stalker` Perception +4;
  `pseudo-men` Automatic Dodge +3 on band 01-10; `russian-fire-sorcerer` +4
  vs magic fumes (`saves.other`); `russian-mystic-kuznya` +1D6+12 P.S.;
  `dragon-juicer` +1D4 initiative stored as a flat 2; the three Lyn-Srial
  classes' Horror Factor; `gifted-one-russian` master band
  `related_skills_count: 0`; `roane-piper` psionics table as a banded group;
  `witch` Sixth Sense; the Summoner's Deciphering Circles percentage and
  circle strength, which A7 left unstored.

**Proposal:** one data PR per book, each class read off a render, through
`class-fix-sql.mjs`. **Posture:** data only. **Evidence:** reported by the
Phase C claim sweep's notes; the count "about thirty" is this list counted by
hand on 2026-10-05, not a query.

**Confidence:** medium per item: the sweep's verifier judged the app side,
and the page side is unread. **Ongoing cost:** none.

**Partly taken, 2026-10-14 (branch `pal/data/book-ingest-audit-f138-scoped-a`).**
The finding stays open: this is the first of five data PRs on it, split by
book. Converted here, each figure read off a render of its cited page, through
`class-fix-sql.mjs` as `~189-book-ingest-audit-f138-scoped-a.sql`, applied
`--remote` before the merge: `huntsman-trapper` (Whittling & Sculpting +15),
`travelling-story-teller` (Language rows +15), `ectohunter` (Language and
Computer rows +15), `sohei-warrior-monk` (Streetwise +8, Concealment +6,
Language rows +10), `mystic-ninja` (Language rows +10), and `dolphin`,
`killer-whale` and `humpback-whale` (Radio: Basic -10). Each is a second entry
for the same category carrying `only` or `only_prefix` and its own `bonus`.
**Correction to the premise:** the scoped negative shape was already live
before this PR; production's `dolphin` stored
`{ name: "Science", only: ["Mathematics: Basic"], bonus: -10 }` when read on
2026-10-14 (`imported_classes`, `--remote`), so the first cetacean proved
nothing new. **Posture recorded:** data only.

**Partly taken, 2026-10-14 (branch `pal/data/book-ingest-audit-f138-scoped-b`).**
The finding stays open: this is the second of five data PRs on it. Converted
here, each figure read off a render of its cited page, through
`class-fix-sql.mjs` as `~190-book-ingest-audit-f138-scoped-b.sql`, applied
`--remote` before the merge: `saloon-bum` (Pick Pockets +10, New West printed
122), `professional-gambler` (Sing +15 in place of Communications' +10, New
West printed 119), `titan-juicer` (Prowl -5, Juicer Uprising printed 34),
`trapper-woodsman` (Whittling & Sculpting and Breed Dogs +15, Canada printed
90), `trimadore` (the three Demolitions and two Trap rows +10, D-Bees of North
America printed 207), `psi-druid` (Concealment +5, Psyscape printed 62) and
`gypsy-wizard-thief` (Wilderness Survival +10 from the Espionage line, Triax
printed 182). The cross-category three (Pick Pockets, Sing, Wilderness
Survival) are a name added to an `only` list on the category the book prints,
which `categoryBonus` pays under `F9`; the rest are a second, scoped entry for
the same category. **Posture recorded:** data only.

**Partly taken, 2026-10-14 (branch `pal/data/book-ingest-audit-f138-sperm-whale`).**
The finding stays open: this is the third of its data PRs. `sperm-whale` is a
fourth cetacean the list above did not name; row 32a found it. Production's
row stored `{ name: "Communications", only: ["Radio: Basic", "Sing"] }` with no
bonus when read on 2026-10-14 (`imported_classes`, `--remote`), and its
related-skills note said the -10% was left off so as not to reach Sing. Underseas
printed 88, read off a render, gives Communication: Radio: Basic only (-10%) and
grants Sing under Domestic. Now two entries, Sing with no bonus and Radio: Basic
at -10, the shape `humpback-whale` carries, through `class-fix-sql.mjs` as
`~191-book-ingest-audit-f138-sperm-whale.sql`, applied `--remote` before the
merge; the note sentence was rewritten to match. **Posture recorded:** data only.

**Corrected, 2026-10-14 (branch `pal/data/book-ingest-audit-f138-32a-readings`).**
The finding stays open. Nate overruled three readings `~189` stored, and
`~192-book-ingest-audit-f138-32a-readings.sql` (through `class-fix-sql.mjs`,
applied `--remote` before the merge) replaces them on five classes. First, a
"language skills" bonus now reaches every `Language:` and `Literacy:` row in
whichever category the catalog files it, and not `Language Dialects`: the
Technical entry takes `only_prefix: ["Language:", "Literacy:"]`, and where the
class already grants all of Communications a second Communications entry takes
the `Literacy:` rows and `Language: Dolphin/Whale` (`travelling-story-teller`,
`mystic-ninja`, `ectohunter`). `sohei-warrior-monk` is granted no
Communications, so it gets no Communications entry. `Language: All (magical)`
is left out because the catalog files it as an innate ability, not a learned
language. Second, `ectohunter`'s computer bonus reaches `Computer Repair` too,
through a scoped Electrical entry; `Computer Hacking` is Rogue, which its book
limits to Streetwise, so it gets no entry. Third, `huntsman-trapper`'s
Whittling entry is gone: Technical's +10 covers it, and the printed +15% is
prose in its notes. The real `categoryAllows`/`categoryBonus` run over
production's markdown before and after (2026-10-14, `--remote`) left every
class's admitted skill set unchanged. **Posture recorded:** data only.

**Partly taken, 2026-10-14 (branch `pal/data/book-ingest-audit-f138-other-keys`).**
The finding stays open: this is the *Other keys* bullet. Converted here, each
figure read off a render of its cited page, through `class-fix-sql.mjs` as
`~193-book-ingest-audit-f138-other-keys.sql`, applied `--remote` before the
merge: `dragon-juicer` (+1D4 initiative as the dice string `"1d4"`, which the
wizard rolls once at creation, Juicer Uprising printed 47); `outback-mutie` and
`phreaker-military-grunt` (the Serpent option's Spd 1D6+6 as `attribute_dice`
on the option, Australia printed 129); `mutant-psi-stalker` (Perception +4,
RUE printed 153); `pseudo-men` (Automatic Dodge +3 on band 01-10, Madhaven
printed 72); `russian-fire-sorcerer` (+4 vs magic fumes as `saves.other`,
Mystic Russia printed 109); `russian-mystic-kuznya` (+1D6+12 P.S. as an
attribute dice bonus, printed 120); `gifted-one-russian` (`related_skills_count:
0` on both Master gifts, printed 151); `roane-piper` (the psionics percentile as
a banded pick group with `psionics_allowed: false`, D-Bees of North America
printed 172). Left as prose: the `witch`'s Sixth Sense, because the book gives
it no psychic tier, and the Awe Factor on `lyn-srial`, `lyn-srial-cloudweaver`
and `lyn-srial-sky-knight` (Nate's ruling, 2026-10-12, not `horror_factor`);
on those four only the sentence giving a false reason was rewritten. The
`summoner`'s Deciphering Circles skill and circle strength rule stay unstored:
the catalog holds no Deciphering Circles row (`skills`, `--remote`,
2026-10-14), and adding one moves the Palladium Fantasy survey pin, which this
PR does not. **Posture recorded:** data only.

**Partly taken, 2026-10-14 (branch `pal/data/book-ingest-audit-f138-nine-more`).**
The finding stays open. Nine classes are added to its list: `grey-seer`,
`pirate`, `sailor`, `felinoid`, `idie-fisherman`, `kill-hound`,
`monkey-boy-tech`, `psi-ghost` and `geofront-assault-geo-borg`, found by a
planning sweep on 2026-10-12 that was not exhaustive (Nate's ruling that day
put them in this finding's work). Seven are converted here, each figure read
off a render of its cited page, through `class-fix-sql.mjs` as
`~194-book-ingest-audit-f138-nine-more.sql`, applied `--remote` before the
merge: `grey-seer` (Technical +15 to Art, Language and Lore, Federation of
Magic printed 91), `pirate` and `sailor` (Technical +10 to lores and
languages, South America printed 48 and 47), `idie-fisherman` (Language +10
from its Communications line, D-Bees of North America printed 105),
`kill-hound` (Streetwise +10, Lone Star printed 45), `monkey-boy-tech`
(Cryptography +15, Forgery +10, Computer Hacking +10 and language skills +15,
printed 85) and `psi-ghost` (Locksmith +10, Psyscape printed 65). Each is a
second, scoped entry for its category. The language bonuses follow the
2026-10-14 ruling recorded above (every `Language:` and `Literacy:` row, in
whichever category the catalog files it); the Grey Seer's Lore bonus reaches
the two Lore rows the catalog files under Cowboy by the same reading. Two are
left as prose: `felinoid`'s +10% is to Climbing and Acrobatics taken from an
occupation, and no key adds a race's percentage to an occupation's skill;
`geofront-assault-geo-borg`'s Rogue +10% belongs to one of two skill
packages, and no key scopes a bonus to a package. The real
`categoryAllows`/`categoryBonus` run over production's markdown and the new
markdown (2026-10-14, `--remote`) left every class's admitted skill set
unchanged. **Posture recorded:** data only.

**Partly taken, 2026-10-14 (branch `pal/data/book-ingest-audit-f136-note-bonuses`).**
The finding stays open. F136's fourteen real misses on `diabolist` and
`necromancer` were done with this finding's rows, as Nate ruled on
2026-10-12; the record is under F136. The Necromancer's "+10% on lore,
literacy, language or writing" follows the 2026-10-14 language ruling above,
with its Lore rows and Creative Writing added to the scoped Technical entry.
**Posture recorded:** data only.

**Partly taken, 2026-10-14 (branch `pal/data/book-ingest-audit-f138-bare-literacy`).**
The finding stays open. Nate ruled on 2026-10-14 that the catalog's bare `Literacy` row (Technical) counts as literacy for these bonuses and `Calligraphy` does not, so the scoped Technical entry of `travelling-story-teller`, `sohei-warrior-monk`, `mystic-ninja`, `ectohunter`, `grey-seer`, `pirate`, `sailor`, `monkey-boy-tech` and `necromancer` gains the exact name `Literacy` in its `only` list, through `class-fix-sql.mjs` as `~196-book-ingest-audit-f138-bare-literacy.sql`, applied `--remote` before the merge; the real `categoryBonus` over production's markdown (2026-10-14) moved `Literacy` to equal `Language: Other` on all nine and left `Calligraphy` unchanged. **Posture recorded:** data only.

**Partly taken, 2026-10-20 (branch `pal/data/book-ingest-audit-f138-sweep-a`).** The finding stays open. A census of published classes on 2026-10-20 found 14 with a prose literacy/language/lore bonus not applied; `nb-package-warlord` was left out by Nate, and the rest are fixed in two scripts. This is the first, `~241-book-ingest-audit-f138-sweep-a.sql` through `class-fix-sql.mjs`, applied `--remote` before the merge, each figure read off a render of its cited page: `spacer` (Phase World printed 39) and `naruni-repo-bot` (printed 48), +10 on language skills; `yamabushi-mountain-priest` (Japan printed 64) and `demon-queller` (printed 66), +10 on language skills; `african-witch` (Africa printed 74), +10 on lore, literacy, language and writing; `fu-yao-da-chia` (China 2 printed 83), +15 on Lore; `wai-chia-wu-shih` (China 2 printed 54), Lore +10 where the category's +5 stays. Each is a second, scoped Technical entry in the shape the 2026-10-14 rulings above set; the African Witch also gains the scoped Communications entry. The real `categoryBonus`/`categoryAllows` run over production's markdown and the new markdown (2026-10-20, `--remote`) moved only those rows' bonus and left every class's admitted skill set unchanged. **Posture recorded:** data only.

**Partly taken, 2026-10-20 (branch `pal/data/book-ingest-audit-f138-sweep-b`).** The second script of the 2026-10-20 census, which closes it: `~242-book-ingest-audit-f138-sweep-b.sql` through `class-fix-sql.mjs`, applied `--remote` before the merge, each figure read off a render of its cited page: `faerie-bot` (D-Bees of North America printed 78), Technical +10 on Lore; `glitter-boy` (RUE printed 70), Technical +5 on Lore; `shifter` (RUE printed 126), +10 on the Language rows in Technical and Communications; `wilderness-scout` (RUE printed 99), +10 on the Language rows and Technical +15 on Lore, found when the census was split; `wild-psi-stalker` (RUE printed 155), +5 on its Communications only-line; `body-fixer` (RUE printed 87), +5 on every skill its Communications line lists, with Communications left Any; and `bruutasaur` (D-Bees printed 39), its two Literacy rows at the printed -10 in place of +5, with its subtract-15 restriction line removed. On the first four only the language, lore or literacy half is stored (Nate, 2026-10-20). The real `categoryBonus`/`categoryAllows` over production's markdown and the new markdown (2026-10-20, `--remote` catalog) moved only those rows' bonus and left every class's admitted skill set unchanged. **Posture recorded:** data only.

**Closed, 2026-10-21 (branch `pal/audit/book-ingest-audit-f138-close`).** Documentation only; no data moves. The three partial takings above (2026-10-14 bare literacy, and the 2026-10-20 census's sweeps a and b) were each applied `--remote` and merged, and every class the census listed has its disposition recorded in those notes, with `nb-package-warlord` left out by Nate. The sweep-b note said the second script closes the census and no note closed the finding, so this one does. Posture as proposed: data only, no new check. `node scripts/audit-citations.mjs --remote F138`, run 2026-10-21, lists the classes citing the finding; each cites it as the decision recorded when its sweep ran (stored, or not stored), which stays true with the finding closed.

**Residue taken, 2026-11-09 (branch `pal/data/book-ingest-audit-f138-summoner-circles`).** On Nate's authorisation of 2026-11-09 to take the recommendations of the 2026-10-03 retrospective, the one item the *Other keys* note above left unstored is stored. Palladium Fantasy printed 135-136, read off renders of PDF pages 137-138 on 2026-11-09, prints Deciphering Circles as an O.C.C. ability at Base Skill 20% +4% per level, filed under no skill category, and the circle strength rule as a base save of 16 against the Summoner's circles, +1 at levels seven and fourteen. Before this PR `skills` held no row whose name contains "Decipher" (`q.mjs --remote`, 2026-11-09). `~271-book-ingest-audit-f138-summoner-skill.sql` (through `rows-sql.mjs`) adds `Deciphering Circles` under Technical, the category the catalog files Recognize Magic under from the same book, systems `["palladium-fantasy"]`, 20 +4; `~272-book-ingest-audit-f138-summoner-circles.sql` (through `class-fix-sql.mjs`) grants it to `summoner` as a fixed O.C.C. skill at 20 +4, stores the circle strength rule as a `special_abilities` entry (no key models a circle save, and the page gives it as a rule, not a bonus to the character), and rewrites the class's "not stored" sentence. Both applied `--remote` before the merge, the skill first. The Palladium Fantasy survey's skills pin rises by one. **Posture recorded:** data only.

### F139 - low - the catalog holds the row, and the class does not grant it

Data only. A class note says an item has no catalog row, or simply leaves it
out, and the row exists. From the Phase A and Phase C status notes; not
re-queried for this filing.

- belt and boots: `bogatyr-hero-knight`, `cossack`,
  `reaver-mechanized-cavalryman`, `reaver-soldier`, `russian-explorer`,
  `russian-villager` (also shovel and staff);
- `born-mystic` riding horse; `adna-nomad` sidearm choice, utensil kit,
  horse; `cyber-samurai` motorcycle; `loronoid` camera and translator;
- `travelling-story-teller` cleaver, frying pan, kettle, pot, bowl, belt,
  boots; `totem-warrior` spear, bow, hooded cloak, rope, rations;
  `paradox-shaman` hooded cloak and seven more;
- T-40 suits for the four Gypsy classes, and their bandanna (the row is a
  Heroes Unlimited one - whether another system's row should be granted is
  a judgement the sweep left open);
- `sack-medium` for `symbiotic-warrior`, `apok`, `monk` and
  `wormwood-priest-of-light`; Japan's robots and power armor for
  `samas-samurai-pilot`, `robot-pilot-japan` and `glitter-force-trooper`;
  `blood-lizard` for the Blood Riders; Warlords of Russia's mundane kit for
  nine classes; tear gas and plasma grenades for `ngr-power-armor-commando`.

One item has no row at all: the Vernulian Serpent Power Armor (D-Bees), a
vessel, not gear.

**Proposal:** one data PR per book granting the rows, and one vessel row for
the Serpent Power Armor. Decide once, first, whether a row tagged for another
game system may be granted to a Rifts class (the bandanna, blackjack, belt
and boots cases): recommend no, and import a Rifts row where the book prices
one. **Posture:** data only. **Evidence:** reported; each row's existence is
the sweep verifier's query of 2026-10-05, not repeated here.

**Confidence:** medium. **Ongoing cost:** none.

**Taken in part, 2026-10-14 (branch `pal/data/book-ingest-audit-f139-russia-kit`):
the Warlords of Russia kit and the Born Mystic's horse.** Ruled first, by Nate
on 2026-10-12: a gear row tagged for another game is not granted to a Rifts
class, and the class's sentence says "no Rifts row" instead; re-tagging such a
row to `both` was not taken. Unspecified Warlords "boots" is
`work-boots-rifts`. Data only, as proposed. One data script replaces eleven
classes' markdown whole: `bogatyr-hero-knight`, `cossack`,
`reaver-mechanized-cavalryman`, `reaver-soldier`, `russian-explorer`,
`russian-villager`, `ectohunter`, `huntsman-trapper`,
`travelling-story-teller` and `soldati` (Warlords of Russia, each kit read
off its printed Standard Equipment paragraph in the text-layer cache, cache
p061, p065, p066, p070, p071, p073, p077, p080, p081, p089), and
`born-mystic` (Mystic Russia, cache p110). Granted wherever the class's
notes or GM Notes named an item as missing and a `rifts` or `both` row exists
(each slug confirmed by a `--remote` SELECT on `gear`, 2026-10-14): the boots,
the bedroll, the cloak or cape, the note pad, the cooking utensils
(`utensil-kit-rifts`), the riding horse (Cossack, Born Mystic), and the
first-aid kit, bandages, clothing, skinning knife, flint, tinted goggles,
water skin and pencils where printed. Soldati's Palladium Fantasy `bedroll`
was swapped for `bedroll-rifts` under the same ruling. Not granted, and the
sentence now says so: the belt, the shovel, the tinder box, the meat cleaver,
the frying pan, the pot, the kettle and the bowl (their only rows are other
games'), and the items with no row at all. The Reaver Mechanized
Cavalryman's starting vehicle stays prose: its vehicles have `vehicles` rows
and no `gear` row points at one (`vehicle_slug`, queried `--remote`
2026-10-14). The rest of this finding's list (the other books' classes, the
Gypsy T-40 suits, the Serpent Power Armor) is untouched here and stays open.

**Taken in part, 2026-10-15 (branch `pal/data/book-ingest-audit-f139-plain-grants`):
the grants that needed no further ruling.** Data only, as proposed, under the
2026-10-12 ruling above. Two data scripts replace fourteen classes' markdown
whole, each slug and its `system` confirmed by a `--remote` SELECT on `gear`
(2026-10-15), each kit read off its printed Standard Equipment paragraph in the
OCR cache. Granted: `sack-medium` in place of the small sack for
`symbiotic-warrior`, `apok`, `monk` (1D4) and `wormwood-priest-of-light`
(Wormwood cache p054, p059, p062, p064); the seven `t-40-urban-*` rows as more
options of the light M.D.C. body armor choice for the four Gypsy classes,
because the book prints "light mega-damage body armor or T-40" (Triax cache
p180, p182, p184, p185); 1D4 each of `triax-tear-gas-grenade` and
`triax-plasma-grenade` for `ngr-power-armor-commando` (cache p164);
`utensil-kit-rifts` and `riding-horse` for `adna-nomad` (D-Bees cache p013,
the horse noted as the book's Horsemanship-only option); three motorcycles
added to `cyber-samurai`'s transportation choice (Japan cache p083);
`hooded-cloak`, `rope-per-20-feet-6-m` (three, for 50 feet), `food-rations`
and `wooden-spear` for `totem-warrior` (Spirit West cache p045); and a hooded
cloak or robe choice, the rope and the rations for `paradox-shaman` (cache
p066). Not granted, and why: the Loronoid's camera and translator, because
the book says only that the character "may also acquire" them (cache p128),
so its note now says that instead; the Paradox Shaman's spear, which its
printed kit does not list; and the Bandito Arms robot horse for `adna-nomad`
and `cyber-samurai`, which has four `vehicles` rows and no `gear` row pointing
at any of them (`vehicle_slug`, queried `--remote` 2026-10-15), so it stays
prose for the pointer rows of the rest of this finding. This finding stays open.

**Taken in part, 2026-10-15 (branch `pal/data/book-ingest-audit-f139-vessels`):
the Serpent Power Armor and the Japan machines.**
Data only, as proposed. The Vernulian Serpent Power Armor is a `vehicles` row
now, `vernulian-serpent-power-armor`, written by `scripts/vessel-sql.mjs` from
D-Bees printed 212 (cache p213, read off a 200 dpi render): main body 300 and
four more locations, flight to 300 feet at 400 mph, no weapons, price or
weight, because the book prints none. Four `gear` rows of the shape the
`at-c*` rows took (a slug equal to the vessel's, carrying `vehicle_slug`) were
added, by `scripts/rows-sql.mjs`, for that armor, `at-samurai-samas-pa-10a`,
`usa-g10a1-point-glitter-boy` and `usa-g10a2-hawkeye-glitter-boy` (each vessel
row read with a `--remote` SELECT on 2026-10-15, none had a pointer). Granted:
the Samurai SAMAS to `samas-samurai-pilot`; a choose-one of the three Glitter
Boys the Republic fields (with the existing `glitter-boy-power-armor` pointer)
to `glitter-force-trooper`, since its book names no model. **The Serpent
armor is not granted to `vernulian`** (Nate, 2026-10-15): the book makes it
military use only, as it does the military force field collar, which the class
already does not grant, so the class names the armor in its GM Notes as
military issue and points at the catalog row. Not taken: granting both, or
granting the armor alone with a note that a refugee drops it. Each class's
note now says what is granted. Held, by Nate's ruling of
2026-10-12: `robot-pilot-japan`'s machines stay prose, and the Blood Rider
mounts (`blood-rider`, `master-blood-rider`) are held, because `blood-lizard`
is a `creatures` row and no carrier grants a creature as a mount. Not done here,
and left to a pull request of its own: the Bandito Arms robot horse for
`adna-nomad` and `cyber-samurai` (four `vehicles` rows, no pointer; see the
note above). This finding stays open.

**Taken in part, 2026-10-15 (branch `pal/data/book-ingest-audit-f139-robot-horse`):
the Bandito Arms robot horse.**
Data only, as proposed. Four `gear` rows of the shape the note above describes
(a slug equal to the vessel's, carrying `vehicle_slug`) were added by
`scripts/rows-sql.mjs` for `rh-1001a-appaloosa-light-robot-horse`,
`rh-1002b-mustang-medium-robot-horse`, `rh-1003c-arabian-robot-horse` and
`rh-1004d-war-horse-heavy-robot-horse` (New West p.196-200; a `--remote` SELECT
on `gear` for `vehicle_slug LIKE 'rh-100%'` returned nothing on 2026-10-15
before the apply). Neither class's printed page names a model (D-Bees cache
p013: "a living or robot horse"; Japan cache p083: "a robot version of a
horse"), so by Nate's ruling of 2026-10-15 each class offers all four:
`adna-nomad`'s `riding-horse` line became a choose-one of the living horse and
the four robot horses, still noted as Horsemanship-only, and `cyber-samurai`'s
transportation choice gained the four. The mule and the M.D.C. riding animal
stay prose for `adna-nomad`, as does the samurai's "similar open vehicle".
Each class's note now says what is granted. This finding stays open for what
the notes above hold.

**Closed, 2026-10-15 (branch `pal/audit/book-ingest-audit-f139-close`), by
Nate's ruling of that day, with two items held and not done.** The finding's
data shipped as the four notes above record, each data only, as proposed:
branches `pal/data/book-ingest-audit-f139-russia-kit`,
`pal/data/book-ingest-audit-f139-plain-grants`,
`pal/data/book-ingest-audit-f139-vessels` and
`pal/data/book-ingest-audit-f139-robot-horse` (PRs #1819, #1820, #1821 and
#1822, each merged and applied to production). Nate chose to close the finding
with these named rather than keep it open for them:

- **`robot-pilot-japan`'s issued machines stay prose**, by his ruling of
  2026-10-12. Held, not done: the class grants none of them.
- **The Blood Rider mounts are held** (`blood-rider`, `master-blood-rider`).
  `blood-lizard` is a `creatures` row, and no frontmatter carrier grants a
  creature as a mount. Held, not done.

Two smaller residues this PR found and did not act on, recorded so the closure
does not hide them: `adna-nomad`'s energy sidearm of choice is not granted,
and its class note says it has no catalog row, because the book prints a
choice and names no weapon (class markdown read with a `--remote` SELECT on
`imported_classes`, 2026-10-15); and `paradox-shaman` was granted the cloak,
the rope and the rations, which is less than the filing's "hooded cloak and
seven more"; the 2026-10-15 note above says why the spear was not, and the
rest of that count was not re-checked here (not measured). No class note citing this finding
says it is open (the same SELECT over the 22 live classes
`audit-citations.mjs --remote F139` lists, 2026-10-15), so none was corrected.
Posture as proposed: data only, and this PR is documentation only.

**Residue taken, 2026-11-09 (branch `pal/data/book-ingest-audit-f139-paradox-raider`):
the Paradox Shaman's printed kit.** Taken on Nate's word of 2026-11-09 to take
the 2026-10-03 retrospective's recommendations. Data only, as proposed, under
the 2026-10-12 ruling. The Standard Equipment paragraph of Spirit West printed
65 (cache p066, read off a 150 dpi render on 2026-11-09) was listed item by
item and each item looked up with a `--remote` SELECT on `gear` (2026-11-09).
Granted, each a `rifts` or `both` row: the musical instrument, the hand axe,
the flint, the mallet (`hammer-and-mallet`, the only Rifts row that holds
one), 3D4 wooden stakes, and a choose-one of the three silver cross rows (the
book names no size). Three items the class already granted were Palladium
Fantasy rows (`bedroll`, `blanket-light`, `water-skin`), and were swapped for
`bedroll-rifts`, `blanket-light-rifts` and the two Rifts water skins, as
Soldati's bedroll was in the first note above. The class body now says "no
Rifts row" for the ceremonial garments, the headdress or animal skin, the
moccasins and the silver-plated tomahawk, and leaves the two S.D.C. weapons of
choice as the open choice the book prints. The item-by-item table is in the
pull request body. `adna-nomad`'s sidearm needs nothing, as the closing note
says. One data script, `~273-book-ingest-audit-f139-paradox-raider.sql`,
applied `--remote` before the merge.

### F140 - low - class sentences the close-out sweep could not settle

Data and decisions. The same sweep left 36 sentences unsettled - neither
shown true nor shown false - and a handful it could settle only by asking.
Phase C's status note carries examples, not the list; the list below is
copied from that session's working notes on 2026-10-05 so it outlives them.

- **Unsettled, by class** (the number is the sentence's index in that
  sweep's slices, kept only to show how many each class has): `amphib` (3),
  `apok`, `cyber-samurai`, `anti-monster`, `bounty-hunter`, `cyberoid`,
  `druid`, `gypsy-seer` and `gypsy-gifted` leaf armour, `huntsman-trapper`,
  `ectohunter`, `flooper`, `fingertooth-carpetbagger`, `enlightened-demon`
  (a count of about 45 against 39 plus 23), `lyvorrk` (2),
  `mraghiile-tree-man`, `noble`, `norse-giant`, `priest-of-darkness` (2),
  `pneuma-biform-dolphin` (combat form against `second_form`),
  `phreaker-military-grunt`, `shaper`, `russian-villager`, `psi-druid` (herb
  rows: 67 held against "about thirty"), `war-knight` (2: a 2% Master
  psionic variant whose pieces exist), `worldly-sasquatch` (-5%),
  `vintex-warrior`, `trapper-woodsman` fur cloak; and the Palladium Fantasy
  classes naming `W.P. Siege`, for which a Rifts-only row now exists.
- **Needs a ruling:** `malvoren` "Electrical Generation" against the
  catalog's `Electricity Generation`; `layer-of-laws` grants 16 of 30 Lore
  rows where its note says every one; `norse-giant` table row 96-00
  (`master` tier) and row 01-05 (M.D.C. as prose); `blind-mystic`'s closed
  list against the book's "usually prefers".

**Proposal:** one read-only pass with each page rendered, sorting every
entry into "true, leave", "false, fix the sentence" or "move to `F138` or
`F139`", then the data PRs that follow. **Posture:** data only; four items
are decisions for Nate. **Evidence:** reported by the Phase C sweep's notes;
nothing here was re-read.

**Confidence:** low by construction - these are the ones nobody could
settle. **Ongoing cost:** none.

**Taken in part, 2026-10-15 (branch `pal/data/book-ingest-audit-f140-four-rulings`):
the four rulings.** The finding stays open: the unsettled sentences are
three later PRs, one per group of books. Nate ruled on the four on
2026-10-12, and each line below was read off a 200 dpi render of the printed
page before anything was written. Posture as proposed: data only.

- `malvoren` (D-Bees of North America, printed 142): the page's "Electrical:
  Electrical Generation and Robot Electronics only" names the catalog's
  `Electricity Generation`. Its related-skill `only` list now names both, and
  the restriction and note saying the skill had no catalog row are gone.
  Through the real parser on 2026-10-15, `categoryAllows` admitted
  `Electricity Generation` for the stored version's list `false` and the
  new one's `true`. Not taken: a new skill row.
- `layer-of-laws` (Mystic Russia, printed 153): the page prints "Knows all
  Lores (three favorites are +10%)". The grant stays at sixteen Lore rows;
  production held 28 rows tagged `rifts` named `Lore:` (`q.mjs --remote`,
  2026-10-15). Five sentences, in a skill note, two restrictions, the
  extraction note and the GM notes, said every Lore row was granted; each now
  says sixteen, by this ruling. Not taken: granting all of them, or only the
  plausible ones.
- `norse-giant` (Pantheons of the Megaverse, printed 163): row 96-00 names
  no tier, and `psionics: { type: "master" }` stays. Row 01-05 ("An
  additional 1D6x1000 M.D.C. (or 2D4x100 S.D.C.)") now carries
  `bonuses: { pools: { mdc: "1d6x1000" } }`, the shape row 41-45 uses, with
  the S.D.C. alternative left in its description as 41-45's is. Through the
  real parser the bonus's bounds are 1,000 to 6,000, and the M.D.C. pool
  with it 1,200 to 7,200 against 200 to 1,200 without. The class's other
  doubtful sentence was its extraction note's "eight non-Coalition men of
  arms": its `only` list names seven (`combat-cyborg`, `crazy`,
  `cyber-knight`, `glitter-boy`, `headhunter-techno-warrior`,
  `merc-soldier`, `robot-pilot`), and the note now says seven.
- `blind-mystic` (China 2, printed 73): the page says the mystic "usually
  prefers" a deceptive power and names Bok Pai, Mien-Ch'uan, Tien-Hsueh and
  Xian Pu. The closed choice of those four stays: they are the book's four
  examples, kept closed by this ruling. No sentence on the class misstates
  the page (its extraction note already says "usually prefers"), so the
  class is not edited. Not taken: opening it to every Mystic Martial Art
  Power.

One data script, `~205-book-ingest-audit-f140-four-rulings.sql`, applied
`--remote` before the merge.

**Taken in part, 2026-10-15 (branch `pal/data/book-ingest-audit-f140-dbees`):
the D-Bees of North America classes.** The finding stays open: two more
groups of books follow. The seven classes this finding lists from D-Bees of
North America (`fingertooth-carpetbagger`, `flooper`, `lyvorrk`,
`mraghiile-tree-man`, `shaper`, `vintex-warrior`, `worldly-sasquatch`) were
read from production's stored markdown on 2026-10-15, every candidate tested
against a 170 dpi render of the page it cites (printed 86, 89, 133, 176, 184
and 215), against production's catalog (`gear`, `skills`, `psionic_powers`
and `imported_classes` by name, `--remote`, 2026-10-15) and against
`js/parser.js`. **34 sentences sorted: 13 false, 21 true, none unsettled.**
The table, one line a sentence, is in the pull request body. Posture as
proposed: data only.

- False, and corrected: a race cannot cancel an occupation's secondary picks
  (`fingertooth-carpetbagger`; it is a restriction line, not applied, on
  Nate's ruling of 2026-10-15); no row for the pencil refills (one
  `mechanical-pencil-lead-24-in-a-pack` is now granted, the printed 1D4x10 in
  its note), for alcohol or for hard candies (Palladium Fantasy rows only);
  no row for a jacket (`flooper`) or a bag of hats (`shaper`), where the
  Rifts rows are specific kinds and nothing is granted; no row for scarves,
  candy, honey, tea or teacups (`shaper`), chalk (`vintex-warrior`) or shorts
  (`worldly-sasquatch`), each "no Rifts row"; `lyvorrk`'s four reptile
  powers all lacking rows (Psionic Empathy with Reptiles has one, not
  granted) and two sentences saying the picker keeps every R.C.C. list (it
  takes the occupation's Related and Secondary Skills and carries the R.C.C.
  skills); `vintex-warrior`'s one-category Area of Specialty being
  unenforceable (a `skills.mos` draft with one option per category read
  `ready` under `class-check --remote`; the class is not reshaped).
- `mraghiile-tree-man` holds no false sentence and is not edited.

One data script, `~206-book-ingest-audit-f140-dbees.sql`, written by
`scripts/class-fix-sql.mjs`, applied `--remote` before the merge.

**Taken in part, 2026-10-15 (branch `pal/data/book-ingest-audit-f140-pf`):
the four Palladium Fantasy classes.** The finding stays open: two more
groups of books follow. `druid`, `noble`, `priest-of-darkness` and
`priest-of-light` were read from production's stored markdown on
2026-10-15, every candidate tested against the core book's text layer
(printed 52, 60, 64 to 67, 70, 75 to 78, 96, 97 and 99), with a 110 dpi render
read for printed 67 and 99, the two pages a correction's figures came from;
against production's `gear` and `skills` by name
(`q.mjs --remote`, 2026-10-15), `js/class-keys.js` and
`reference/frontmatter.md`. **35 sentences sorted: 14 false, 21 true, none
unsettled.** The table, one line a sentence, is in the pull request body.
Posture as proposed: data only.

- False, and corrected: the Siege half of the druid's and the dark priest's
  W.P. note and the dark priest's extraction note (the one Siege row,
  `W.P. Siege Weapons`, is tagged Rifts; Large Axes has no row at all); the
  druid's stone axe as the catalog's only stone weapon (true of the
  Palladium Fantasy rows only); the noble's family skills blamed on the
  schema (a rolled table is a shape the format holds, F116 and F120; the
  Knight class stores no family tables either), its weapon list as the whole
  catalog (`hand-axe` and `knife-skinning` are now on it, both tagged `both`;
  the four named artifact weapons stay off) and its GM note's uniqueness
  claim (printed 99: the Vagabond/Peasant also has no minimums and no
  bonuses); the Priest of Light's related note (Heraldry and Interrogation
  Techniques are Palladium Fantasy rows; three of the five barred W.P.s are
  rows) and four lines of its second extraction note (soft leather is a
  catalog row, now granted; `race_restrictions` exists; the success ratios
  sit in `natural_abilities`; `secondary_skills` takes a schedule in the
  reference; the church's share was in no body section). Its two
  `extraction_notes` keys are now one, by Nate's ruling of 2026-10-15, and
  its `W.P. Siege` except entry stays.

One data script, `~207-book-ingest-audit-f140-pf.sql`, written by
`scripts/class-fix-sql.mjs`, applied `--remote` before the merge.

**Taken in part, 2026-10-15 (branch `pal/data/book-ingest-audit-f140-russia`):
the four Warlords of Russia classes.** The finding stays open: more groups of
books follow. `ectohunter`, `huntsman-trapper`, `russian-villager` and
`war-knight` were read from production's stored markdown on 2026-10-15,
every figure tested against a 170 dpi render of the page it cites (printed
61 to 64, 66 to 69, 71 and 72, and 91 to 94), and every row
against production's catalog by name (`--remote`, 2026-10-15). **41
sentences sorted: 7 false, 34 true, none unsettled.** The table, one line a
sentence, is in the pull request body. Posture as proposed: data only.

- False, and corrected: the Ectohunter's Pilot note leaving Air Assault Armor
  available (it is excepted) and its Language: All (magical) "left at +10"
  (the row is tagged Palladium Fantasy and Nightbane, so a Rifts build is
  never offered it); the Huntsman's tinder box, frying pan and belt having
  only Palladium Fantasy rows (the frying pan has Heroes Unlimited and
  Nightbane rows too; still no Rifts row) and its GM note that the sheet does
  not roll the 20% tracking (that is the Track & Trap Animals skill, which the
  sheet rolls); the villager's "one choice group carries one bonus" (true of
  a category group only, F135); the War-Knight's Lore pick as "every other
  Lore row" (it named 17 rows; it is now the Ectohunter's Technical and
  Cowboy `Lore:` category pick) and its Pilot note leaving "the Space rows"
  available (three craft rows are excepted; Antigrav Suit and Contragravity
  Pak are not).
- Left for Nate: the War-Knight's gloves (`gloves`, tagged `both`) and cape
  (`cape-or-cloak-long`) are not granted, the F139 shape; modelling the 2%
  Master psionic variant; the Geomancy & Ley Lines lore, whose nearest rows
  are Rifts China's and Nightbane's.

One data script, `~208-book-ingest-audit-f140-russia.sql`, written by
`scripts/class-fix-sql.mjs`, applied `--remote` before the merge.

**Taken in part, 2026-10-15 (branch `pal/data/book-ingest-audit-f140-china-2`):
the China 2 Enlightened Demon.** The finding stays open: more groups of books
follow. `enlightened-demon` was read from production's stored markdown on
2026-10-15, every figure in a candidate tested against a 150 dpi render of
printed 98 to 101, every row against production's catalog by name
(`--remote`, 2026-10-15), and every claim about the app against
`js/hand-to-hand.js`, `js/parser.js` and `reference/frontmatter.md`. **21
sentences sorted: 3 false, 18 true, none unsettled.** The table, one line a
sentence, is in the pull request body. Posture as proposed: data only.

- False, and corrected: the extraction note's Hand to Hand line (the class
  stores `hand_to_hand: { costs: {} }`, which `handToHandCost()` read as not
  offered for all seven styles through the real module on 2026-10-15) and the
  GM note's "free at any level" (the wizard offers none; the sheet refuses one
  outside Show all skills); and the extraction note's count of rows citing
  China 1, where production held 86 on 2026-10-15 (39 creatures, 24 spells,
  23 notable NPCs), now the seven Lesser Demon creature slugs and a pointer
  to the china-1 survey's Rows line.
- True, and left: the Demon Form not modelled; Human Form I.S.P., the Chi
  weapon W.P., Meditation and the Tai Chi option's two skills recorded by
  hand (an ability cannot add a skill, `pools` in `at_level` is not applied,
  and a later pick's `psionics` I.S.P. base is not handled); no rows for the
  Unique Demonic Powers, Torment, the neck pouch or the hairbrush; and the
  `progression` tables as display only.
- Left for Nate: whether the seven 5th-level styles should be sold at 0 with
  a "5th level" condition (shown, not enforced), and the Lore pick's missing
  `Lore: Sea Creatures`.

One data script, `~209-book-ingest-audit-f140-china-2.sql`, written by
`scripts/class-fix-sql.mjs`, applied `--remote` before the merge.

**Taken in part, 2026-10-15 (branch `pal/data/book-ingest-audit-f140-triax-canada`):
two Triax classes and one Canada class.** The finding stays open: more groups
of books follow. `gypsy-seer`, `gypsy-gifted` and `trapper-woodsman` were read
from production's stored markdown on 2026-10-15, every candidate tested
against a 170 dpi render of the page it cites (Triax printed 183 to 185,
Canada printed 90), every row against production's catalog by name
(`--remote`, 2026-10-15), and every claim about the app against
`apps/character-sheet/sheet.js`, `js/leveling.js` and `js/parser.js`. **38
sentences sorted: 10 false, 2 changed with a grant, 26 true, none
unsettled.** The table, one line a sentence, is in the pull request body.
Posture as proposed: data only.

- False, and corrected: both gypsies' Millennium Tree leaf armour as a row
  the catalog does not hold (`millennium-leaf-body-armor`, Rifts Japan,
  tagged `rifts`, is now one more option of each light M.D.C. body armor
  choice, as printed 184 and 185 list it; each body sentence calling it a
  further alternative went with the grant); both gypsies' "no bandanna"
  (Heroes Unlimited and Nightbane rows exist; each now says no Rifts row);
  four sentences on The Gifted saying the gift is rolled and not chosen, and
  that nothing rolls a table at creation (printed 184 says to randomly roll
  or select one, and the wizard draws a Roll d100 button for the band-named
  group, read through the real parser's `abilityRollBands` on 2026-10-15);
  and the Trapper-Woodsman's cooking utensils and fur cloak or long coat as
  having no row, in its GM note and its extraction note (`utensil-kit-rifts`
  and `cape-or-cloak-long`, both `rifts`, are now granted, as the
  Huntsman-Trapper's are).
- True, and left: Spell Strength as no sheet field; the catalog bases of 25
  and 35 under the seer's and The Gifted's flat percentages; horsemanship
  filed as its own category; Falconry filed under Military; no skill row for
  the Trapper's two special abilities; the "one Super power or two lesser"
  ladders storing the Super slot only; magic sickness as no sheet save; the
  seventeen Healing rows (production held twenty on 2026-10-15, the other
  three tagged Heroes Unlimited or Nightbane).
- Left for Nate: both gypsies grant the `scarf` row, tagged
  `palladium-fantasy`, the shape the 2026-10-12 ruling says is not granted
  to a Rifts class; not changed here.

One data script, `~210-book-ingest-audit-f140-triax-canada.sql`, written by
`scripts/class-fix-sql.mjs`, applied `--remote` before the merge.

**Taken in part, 2026-10-15 (branch `pal/data/book-ingest-audit-f140-underseas`):
two Underseas classes.** The finding stays open: more groups of books follow.
`amphib` and `pneuma-biform-dolphin` were read from production's stored
markdown on 2026-10-15, every figure in a candidate tested against a 130 dpi
render of the page it cites (printed 51 to 53, 80 and 98 to 100), and every
claim about the app against `app.js` (`stepApplies`), `js/parser.js`
(`combineClasses`, `pairingCounts`, `second_form`), `js/psionics.js`,
`apps/character-sheet/sheet.js` and `reference/frontmatter.md`. The amphib
was composed with `tritonian-sea-wolf` and `tritonian-scientist` through the
real parser on 2026-10-15: each occupation's skills came whole (15 and 10
O.C.C. skills, related 8 and 14, secondary 6 and 8, none cut). **43
sentences sorted: 6 false, 37 true, none unsettled.** The table, one line a
sentence, is in the pull request body. Posture as proposed: data only.

- False, and corrected: the amphib's skills restriction and extraction note
  saying nothing could pair it with a second O.C.C. and that the player picks
  one by hand (the wizard's Occupation step offers every Rifts O.C.C. to an
  R.C.C. and brings its skills; only the reduction by three is by hand, since
  `pairing_counts`, F129, cuts by a factor or a cap); its underwater-bonus
  restriction blaming the sheet (the sheet has a conditional-bonus list, fed
  only by a skill's `applies_when`; it is a class bonus that has no
  conditional form); the dolphin's "2 more" attacks via magic or psionics
  (printed 52 gives two attacks a round when attacking that way); and the
  dolphin's extraction note leaving `psionics_allowed` unset and open (it has
  been `false` since F118, 2026-10-05).
- True, and left: the dolphin's combat-form bonuses not stored, the three
  "record I.S.P. by hand" lines (printed 80 gives no formula and no option
  carries `isp_base`), the master tier's uncounted lesser category, the
  77/11/9/3 psionic odds, the stored 3 attacks as the dolphin form's; the
  amphib's 40% with gills, its seven appearance rows' figures and every
  "no swimming-speed field" line.
- Left for Nate: modelling the dolphin's combat form as a `second_form`,
  which would be the first outside the Nightbane; and its `mdc_base` and
  `ppe_base`, which omit printed 52's "P.E. plus".

One data script, `~211-book-ingest-audit-f140-underseas.sql`, written by
`scripts/class-fix-sql.mjs`, applied `--remote` before the merge.

**Taken in part, 2026-10-15 (branch `pal/data/book-ingest-audit-f140-australia`):
the Australia class.** The finding stays open: more groups of books follow.
`phreaker-military-grunt` was read from production's stored markdown on
2026-10-15, every figure in a candidate tested against a 130 dpi render of the
page it cites (printed 128 to 132), every row against production's catalog by
name (`--remote`, 2026-10-15), and every claim about the app against
`js/parser.js` (`ABILITY_POOL_BASES`, `abilityRollMatches`, the skill `base`
check), `js/compose.js` (`withCorePools`), `app.js` (the pool rolls) and
`reference/frontmatter.md`. **48 sentences sorted: 6 false, 1 changed with a
grant, 41 true, none unsettled.** The table, one line a sentence, is in the
pull request body. Posture as proposed: data only.

- False, and corrected: the Tanker's M.D.C. as entered by hand because the
  class states no base, in its option, the extraction note (twice) and the GM
  notes (an option has stated a pool's base since F128; the Tanker option now
  carries `mdc_base: "P.E. + 4d4x10, +2d6 per level"`, and through the real
  `composeClass` on 2026-10-15 the Tanker pick rolled an M.D.C. pool where the
  stored version rolled none); and the full brimmed hat as having no catalog
  row (`hat-large-brim-rifts`, tagged `rifts`, is now granted, and the GM
  note's kit list lost it with the grant). The plain jacket and the
  entrenching tool now say no Rifts row, which is true.
- True, and left: the 3D4 on the English percentage (a skill `base` is a
  number); natural A.R. and natural prowl (no class A.R. key; an option grants
  no skill, F131 declined); hit points (only) as M.D.C. on four results (the
  conversion flag takes S.D.C. too, and an option's base is a separate roll);
  the Nate's P.P.E. (an option may state no P.P.E. base); the four master
  results with no I.S.P. pool; the band splits rolled by the player; the
  seventeen Healing rows (production held seventeen with no game tag on
  2026-10-15); and every figure on printed 128 to 132.
- Left for Nate: the Tanker keeps the hit points the class states beside its
  new M.D.C., as F128's rulings say an option's base does; printed 130 names
  no hit points for it.

One data script, `~212-book-ingest-audit-f140-australia.sql`, written by
`scripts/class-fix-sql.mjs`, applied `--remote` before the merge.

**Taken in part, 2026-10-15 (branch `pal/data/book-ingest-audit-f140-south-america`):
the South America class.** The finding stays open: more groups of books
follow. `anti-monster` was read from production's stored markdown on
2026-10-15, every figure in a candidate tested against a 110 dpi render of
the pages it cites (printed 34, 36 and 37; printed 35 is art), every row
against production's catalog by name (`--remote`, 2026-10-15), and every
claim about the app against `js/parser.js` (`bandsOf`), `js/class-keys.js`,
`test/regression.mjs` (the I.S.P./P.P.E. twin check) and the creator's
free-text Insanity field. **18 sentences sorted: 2 false, 16 true, none
unsettled.** The table, one line a sentence, is in the pull request body.
Posture as proposed: data only.

- False, and corrected: the armour choice's note saying the book names no
  armour (printed 37 names Heavy Infantry Armor, 420 M.D.C., as a cyborg
  armour it may wear; no gear row holds it, so nothing is granted and the
  note now says so); and the 2026-10-05 extraction note saying a character
  with no obsession leaves the pick empty (`~161` gave the group an unbanded
  Obsession: None option, which the group note already described).
- True, and left: the two other equipment "without enumerating" notes; the
  random obsession table rolled by hand and not stored (no table or class
  holds it on production, 2026-10-15); the potions and later-cybernetics
  restrictions; the 50% and 90%; the cyborg armour's missing row; cybernetics
  as prose (no class key); Paramedic's double cost unenforced; the Roll button
  never landing on Obsession: None; every figure on printed 34 to 37.
- Left for Nate: whether the catalog's existing cyborg armour rows (WB8's
  light and heavy infantry plates, CA-6C) should join the armour choice the
  book opens to "any suit of cyborg armor".

One data script, `~213-book-ingest-audit-f140-south-america.sql`, written by
`scripts/class-fix-sql.mjs`, applied `--remote` before the merge.

**Taken in part, 2026-10-16 (branch `pal/data/book-ingest-audit-f140-japan`):
the two Japan classes.** The finding stays open: two more groups follow.
`cyberoid` and `cyber-samurai` were read from production's stored markdown on
2026-10-16, every candidate tested against Japan's text layer (printed 78 to
80, 82, 99 and 109 to 113), a 110 dpi render of printed 80 (the page with
corrupt glyphs), and production's `gear` and `skills` by name (`--remote`,
2026-10-16). The table, one line a sentence, is in the pull request body.
Posture as proposed: data only.

- False, and corrected: the cyberoid's Laws citation spanning printed 99 to
  100 (the laws are all on printed 99); its "two catalog motorcycles" (three
  Rifts rows exist, and `road-boss-motorcycle` is now offered); its implant
  choice leaving out Underseas, which printed 109 allows beside the Rifts RPG
  and Triax (the Underseas gills and depth gauge, tagged `rifts`, are now
  offered; Underseas' sonar and echo-location are bionics and stay off); the
  cyber-samurai's bionics having no key to grant them (by Nate's ruling of
  2026-10-16 the four bionic features are now a choose-4 over Japan's fifteen
  bionics rows, printed 111 to 113, and the five implants a choose-5 over the
  pool printed 109 allows); and its armour choice leaving out
  `cyber-samurai-armor`, the book's first armour, now offered first.
- True, and left: the Rifts RPG implants and bionic features having no rows;
  the XP tables and money figures; the blackmail sentence; the 4.2 meg disks
  and a Language: American having no row; no Samurai Archery row; the True
  Samurai references, the 10% and 15% sword sentence and pp. 239-243.

One data script, `~214-book-ingest-audit-f140-japan.sql`, written by
`scripts/class-fix-sql.mjs`, applied `--remote` before the merge.

**Taken in part, 2026-10-16 (branch `pal/data/book-ingest-audit-f140-ww-psyscape`):
Wormwood's apok and Psyscape's psi-druid.** The finding stays open: one more
group follows. Both were read from production's stored markdown on
2026-10-16, every candidate tested against a 110 dpi render of the page it
cites (Wormwood printed 57 and 59, Psyscape printed 61 and 62), Psyscape's
text layer for printed 157, production's `gear` and `skills` by name
(`--remote`, 2026-10-16), and `js/parser.js` (`entryAdmits`,
`realCategoryEntry`). **42 sentences sorted: 5 false, 1 changed with a grant,
36 true, none unsettled.** The table, one line a sentence, is in the pull
request body. Posture as proposed: data only.

- False, and corrected: the apok's Technical note, three sentences saying its
  +20% on languages and literacy could not be stored because Literacy is a
  Communications skill and every reachable language was already granted
  (production filed 38 `Language:` rows and 4 `Literacy` rows under
  Technical on 2026-10-16; the +20% is now a second Technical entry with
  `only_prefix: ["Language:", "Literacy"]`, and through the real parser and
  `composeClass` on 2026-10-16 `Language: Spanish` and `Literacy: Chinese`
  took +20% where the stored version gave +10%, and `Computer Operation`
  kept +10%); the psi-druid's count of herb rows (production held 67, all
  tagged `rifts`, on 2026-10-16; none is granted, since the page names no
  herb); and its "no schema field" for alignment, attributes and race
  (`race_restrictions` and `attribute_minimums` exist; printed 62 sets
  neither).
- Changed with a grant: the psi-druid's ski rows "not listed"; printed 62's
  "snowshoes or skis" is now a choice of `skis-cross-country` and
  `skis-downhill`, both `rifts`. Snowshoes have no row.
- Granted by Nate's ruling of 2026-10-16, with no sentence to correct: the
  apok's printed 59 weapons (a choice of the three Rifts silver cross rows,
  1D6 `wooden-stake`, `hammer-and-mallet`, two `knife-silver-plated` for the
  two silver plated daggers, and 1D4+1 `knife`), and printed 57's +2 to save
  vs poison as `toxins_poisons: 2`. Its sword is not granted: the plain
  sword rows are Palladium Fantasy, Heroes Unlimited and Nightbane. Its 1D4
  small pouches have no Rifts row.
- True, and left: the apok's 27 of 37 prayers, the cache sizes of printed 56
  and 58, supernatural P.S. as unmodelled, the mask that cannot be forcibly
  removed and every figure on printed 52 and 57; the psi-druid's W.P. note
  (the `skills` table marks no proficiency ancient or modern), its
  Horsemanship filing, its situational +10%, the sewing kit and arrows, the
  ability percentages, its fifteen skill bases and every figure on printed
  61, 62 and 157.

One data script, `~215-book-ingest-audit-f140-ww-psyscape.sql`, written by
`scripts/class-fix-sql.mjs`, applied `--remote` before the merge.

**Taken, and closed, 2026-10-16 (branch `pal/data/book-ingest-audit-f140-new-west`):
New West's bounty-hunter, the last class on the list.** `bounty-hunter` was
read from production's stored markdown on 2026-10-16, every figure in a
candidate tested against New West's text layer for printed 87 to 90 (the
sort was begun on renders by the stopped row 37d4), and every gear row by
slug and tag against production (`--remote`, 2026-10-16). **19 sentences
sorted: 2 false, 1 changed with a grant, 16 true, none unsettled.** The
table, one line a sentence, is in the pull request body. Posture as
proposed: data only.

- False, and corrected: the extraction note's "only the catalog rows that
  exist" for Standard Equipment (by Nate's ruling of 2026-10-16 every printed
  item with a `rifts` or `both` row is now granted: the three sets of
  clothes, tinted goggles or sunglasses, the IRMSS kit, the infrared
  distancing binoculars in place of the plain ones, the translator, tracer
  bugs, the pocket scrambler, two 2 M.D.C. handcuffs, cord, sacks, a choice
  of Vibro-Blade, Neural Mace or Electro-Stunner, a choice of New West's
  five conventional revolvers, the silver bullets, grenades, passive
  nightvision and the vehicle choice); and its fourth special-equipment
  package as having no catalog shape (the four RH-100x robot horses are now
  a choice, by the same ruling).
- Changed with a grant: "the whole choice is recorded here rather than
  half-modelled"; the note now says which packages are recorded only.
- True, and left: every bounty figure and the one-third collection problem
  (printed 87 and 88), the alignments, player notes, money, cybernetics and
  skill lines, the four packages' contents and the second package's skill
  grant, which `equipment_starting` cannot carry (F131).

One data script, `~216-book-ingest-audit-f140-new-west.sql`, written by
`scripts/class-fix-sql.mjs`, applied `--remote` before the merge.

**F140 is closed by this note.** Every class it named has been read and
sorted. The four rulings are recorded above; the sentence totals, from each
note above, and for Japan from a tally of its pull request's table on
2026-10-16 (its note gives no count):

| row | sentences | false | changed with a grant | true | unsettled |
|---|---|---|---|---|---|
| D-Bees of North America (7 classes) | 34 | 13 | 0 | 21 | 0 |
| Palladium Fantasy (4) | 35 | 14 | 0 | 21 | 0 |
| Warlords of Russia (4) | 41 | 7 | 0 | 34 | 0 |
| China 2 (1) | 21 | 3 | 0 | 18 | 0 |
| Triax and Canada (3) | 38 | 10 | 2 | 26 | 0 |
| Underseas (2) | 43 | 6 | 0 | 37 | 0 |
| Australia (1) | 48 | 6 | 1 | 41 | 0 |
| South America (1) | 18 | 2 | 0 | 16 | 0 |
| Japan (2) | 25 | 6 | 0 | 19 | 0 |
| Wormwood and Psyscape (2) | 42 | 5 | 1 | 36 | 0 |
| New West (1) | 19 | 2 | 1 | 16 | 0 |
| **all 28 classes** | **364** | **74** | **5** | **285** | **0** |

By outcome: 285 true and left, 74 false and corrected, 5 changed with a
grant, none that could not be settled. What no row could settle by itself
went to Nate and is named under each row's note above, not re-listed here:
the War-Knight's gloves, cape and Master variant; the Enlightened Demon's
5th-level styles and Sea Creatures lore; the gypsies' `scarf`; the dolphin's
combat form and pool bases; the Tanker's hit points; anti-monster's cyborg
armour rows; and, from this row, whether the robot horse should stand in
the special-equipment pick for a character who takes another package.

**Two of those granted, 2026-10-20 (branch `pal/data/book-ingest-audit-f140-gloves-cape-lore`), by Nate's ruling of 2026-10-19:** `war-knight` now starts with `cape-or-cloak-long` and `gloves` (printed 93, read off a 150 dpi render of cache p094), and `enlightened-demon`'s "Lore: Choose any two" pick (printed 100, cache p101 render) now lists `Lore: Sea Creatures`; production's markdown was read with `q.mjs --remote` before the change, and every other item left for Nate above stays left. Data only, in `~239-book-ingest-audit-f140-gloves-cape-lore.sql`, applied `--remote` before the merge.

**Residue taken, 2026-11-09 (branch `pal/data/book-ingest-audit-f140-leftovers`):** the items left for Nate above, decided on his authorisation of 2026-11-09 to take the recommendations on every item of the 2026-10-03 retrospective; each ruling below is the plan driver's reading taken on that authorisation. Each class's markdown was read `--remote` on 2026-11-09 and each page off a 110 dpi render. Posture: data only.

- `gypsy-seer` and `gypsy-gifted`: the two `scarf` granted to each are removed, and each class says "no Rifts row" for its bandanna and scarf (Triax printed 184 and 185 print one of each; `gear.scarf` is tagged `palladium-fantasy` and the two bandanna rows `heroes-unlimited` and `nightbane`, `q.mjs --remote` 2026-11-09), by the 2026-10-12 ruling under F139.
- `pneuma-biform-dolphin`: `mdc_base` and `ppe_base` now carry printed 52's P.E. term and per-level gain (`P.E. + 2d6x10, +2d6 per level`, `P.E. + 3d6x10, +3d6 per level`), the shape `horune-pirate` stores; `poolFormulaBounds` gave 29-129 M.D.C. at P.E. 9 and 44-144 at P.E. 24 where the stored base gave 20-120 at both (2026-11-09). The restriction that carried the gains is gone with them.
- `pneuma-biform-dolphin`'s combat form stays prose and is not a `second_form`, which would be the first outside the Nightbane.
- `anti-monster`: the armour choice now offers the nine `rifts` cyborg armour rows after its four medium and heavy suits (South America printed 37: "any suit of cyborg armor"); its note says the catalog's Heavy Infantry row is Japan's 240 M.D.C. suit and no row holds the 420 M.D.C. one the page names.
- `war-knight`'s Geomancy & Ley Lines lore stays ungranted: the near row, `Lore: Geomancy or Lines of Power`, is tagged `nightbane`, so the same ruling applies. Production's one `rifts` geomancy row, `Lore: Feng Shui/Geomancy` (`q.mjs --remote` 2026-11-09), is China's feng shui lore and is not offered in its place (a reading, not measured).
- `enlightened-demon`'s seven 5th-level styles stay unsold; `hand_to_hand: { costs: {} }` stands, since a condition shown and not enforced would mislead.
- `phreaker-military-grunt`'s Tanker keeps `hit_points_base: "P.E. + 1d6 per level"` beside its option's `mdc_base`, as F128's rulings have an option's base do.
- `bounty-hunter`'s robot horse stays in the special-equipment pick as stored on 2026-10-16.

The War-Knight's Master psionic variant is not taken here. One data script, `~269-book-ingest-audit-f140-leftovers.sql`, written by `scripts/class-fix-sql.mjs --remote`, applied `--remote` before the merge.

**Residue taken, 2026-11-09 (branch `pal/data/book-ingest-audit-f140-war-knight-psi`):** the War-Knight's Master psionic variant, the last item the Warlords of Russia note above left for Nate, decided on his authorisation of 2026-11-09 ("take recommendations on all items in 2026-10-03 retrospective so that we can complete it, start new sessions as needed, merge when green"); the ruling below is the plan driver's reading on that authorisation. `war-knight`, `mind-melter`, `roane-piper` and `gifted-one-russian` were read `--remote` on 2026-11-09, and printed 92's psionics sentence off a 200 dpi render of cache p093. Posture: data only.

- `war-knight` states `psionics_allowed: false` and a pick group `Psionics (01-82): None`, `(83-94): Minor`, `(95-98): Major`, `(99-00): Master`, the F118 shape `roane-piper` took under F138. The page prints 12%, 4% and 2% and no bands; the bands are those percentages in the book's order (a reading).
- Minor and Major carry the standard tiers' blocks (`PSIONIC_TIER_RULES` in `js/psionics.js`, read 2026-11-09): Minor two powers, Major six from the three categories, each with its tier's I.S.P.
- Master carries production's `mind-melter` block: type `master`, its four automatic powers, three picks each from Healing, Physical and Sensitive, and one Super pick for the Mind Melter's three, halved and rounded down, as `powers_starting_groups`. Its I.S.P. is stored as `3d6x9 + M.E.`, `+9` per level: a tenth off the dice and the gain, the M.E. term left whole, because a pool formula takes no percentage. `poolFormulaBounds` at M.E. 10 gives 37-172 against the Mind Melter's 40-190 (2026-11-09). The option carries `related_skills_count: 0`, the key `gifted-one-russian` carries for the same sentence.
- Not enforced, and said in the option's description: the related picks the class schedules at levels 3, 6, 9 and 12 (the key moves the starting count only), the one-category rule on a Minor's two powers, and the Mind Melter's level 2 and later selections.

One data script, `~270-book-ingest-audit-f140-war-knight-psi.sql`, written by `scripts/class-fix-sql.mjs --remote`, applied `--remote` before the merge.

### F141 - medium - D-Bees of North America changes the SHAPE of several races, and the catalog kept the old shape

A decision. Under the ruling of 2026-10-04 that the newest printing wins, 34
held classes took D-Bees' figures (Phase A, PRs #1667, #1668, #1671, #1672).
For several of them D-Bees prints a different KIND of class: the held class
is an R.C.C. with its own skill program and experience ladder, and D-Bees
prints a race that takes an O.C.C. and uses that O.C.C.'s table, equipment
and money. Named by Phase A: `quick-flex-alien`, `vanguard-brawler`,
`kremin-cyborg`, `centaur`; it expected more. Phase A took every figure
D-Bees states and KEPT the held shape, saying so in each class's notes.

**Proposal:** decide whether these convert. Converting removes the skill
program and ladder (expressible with `pairing_skills` and
`yields_to_occupation`, whose carriers `regression` pins by name) and changes
how a character already saved on the class is built. Recommend: list every
one of the 34 whose shape differs first, count saved characters on each, and
convert only where there are none. **Posture:** a decision, then data.
**Evidence:** reported by the Phase A status note; the full list of
shape-changed classes has not been made.

**Confidence:** n/a until the list exists. **Ongoing cost:** none.

**Held by Nate, 2026-10-11 (branch `pal/audit/book-ingest-audit-f131-f141-f142`).**
The catalog keeps the held shape: no class converts from an R.C.C. to a race
that takes an O.C.C., and no data follows. **Posture recorded:** a decision, and
the decision is to keep what Phase A kept. Held is not closed, so the finding
stays in this file with this note.

**Partly taken, 2026-11-09 (branch `pal/data/book-ingest-audit-f141-quick-flex`).**
Nate, 2026-11-09: "take recommendations on all items in 2026-10-03
retrospective so that we can complete it, start new sessions as needed, merge
when green". Under it the Proposal's recommendation is the ruling: list every
one of the 34 whose shape differs, count saved characters on each, convert
only where there are none. **Posture recorded:** a decision, then data; the
decision is now to convert.

The census is the planner's measurement of 2026-11-09, production, every one
of the 34 reprinted classes' markdown read for `xp_table`, `occ_restrictions`,
`equipment_starting`, `starting_money` and its shape sentence. ELEVEN already
have no `xp_table` and take an occupation (`aardan-tek`, `centaur`,
`cyber-horsemen-of-ixion`, `fennodi`, `grackle-tooth`, `greot-hunter`,
`mastadonoid`, `nmbyr-gorilla-man`, `noli-bushman`, `tirrvol-sword-fist`,
`yeno`). EIGHTEEN keep an `xp_table` and their notes record no shape change
(the seven Psyscape races, `true-sasquatch`, `worldly-sasquatch`, `tokanii`,
`simvan-monster-rider`, `psi-x-alien`, `cactus-people`, `lyn-srial`,
`lyn-srial-sky-knight`, `blind-warrior-women`, `horune-pirate`,
`pogtalian-dragon-slayer`). FOUR keep the held R.C.C. shape where D-Bees
prints a race with an O.C.C.: `quick-flex-alien`, `vanguard-brawler`,
`trimadore`, `kremin-cyborg`. `faerie-bot` is undecided. Saved characters:
`SELECT class_id, occ_class_id, count(*) FROM characters GROUP BY 1, 2`
returned six rows, none on any of the 34, so every shape-changed class
converts.

This branch converts the first, `quick-flex-alien` (data script
`apps/character-creator/db/~265-book-ingest-audit-f141-quick-flex.sql`). Read off a
render of D-Bees printed 169 on 2026-11-09: R.C.C. skills in addition to the
O.C.C.'s, the chosen O.C.C.'s experience table, Standard Equipment and Money
as per O.C.C. The class lost its `xp_table`, `starting_money`,
`equipment_starting`, related and secondary skills, hand to hand block and the
Quick-Flex Rogue skill program; Coalition War Campaign's Rogue program and its
ladder (printed 224) are in the class's `extraction_notes`. It kept the five
R.C.C. skills and two languages D-Bees prints. No `yields_to_occupation`,
`pairing_skills` or `pairing_counts`: the page prints no cut and no figure that
gives way. Measured with `parseClassMarkdown` and `combineClasses` against
production's `city-rat`, `gunfighter` and `songjuicer` on 2026-11-09: before,
every pairing took the race's 1D6x100 credits and its seven equipment entries
on top of the occupation's, and a City Rat gained six secondary skills; after,
money, equipment and related and secondary counts are the occupation's alone,
and the five R.C.C. skills survive the union. The `occ_restrictions` ids were
each looked up on production the same day: the eight full-conversion cyborg
O.C.C.s the `except` list lacked (four Dragon-Borgs, three Geo-Borgs, the
Luftwaffe Cyborg Combat Pilot) were offered before and are refused now.
`vanguard-brawler`, `trimadore`, `kremin-cyborg` and `faerie-bot` are later
work; the finding stays open until they are done.

**Partly taken, 2026-11-09 (branch `pal/data/book-ingest-audit-f141-vanguard`).**
Under the same authorisation and posture (a decision, then data; the decision
is to convert), this branch converts the second, `vanguard-brawler` (data
script `apps/character-creator/db/~266-book-ingest-audit-f141-vanguard.sql`).
Saved characters on the class: none, per the census above. D-Bees printed 209,
read off the book's OCR text cache on 2026-11-09: R.C.C. skills Climbing
(+20%), Boxing, Roadwise (+20%) and Streetwise (+20%) regardless of the chosen
O.C.C., the Hand to Hand upgrade for ONE O.C.C. Related Skill, the chosen
O.C.C.'s experience table, Standard Equipment and Money as per O.C.C. The class
lost its `xp_table`, `starting_money`, `equipment_starting`, related and
secondary skills and the rest of Coalition War Campaign's Thug R.C.C. program,
which with its ladder (printed 224) is now in the class's `extraction_notes`;
Boxing is granted outright, as D-Bees prints, where the Thug list's Boxing or
Wrestling pick was kept before. The `hand_to_hand` price list stays as the
page prints it; in a pairing the occupation's list governs (Nate, 2026-10-12),
and a restriction line says so. No `yields_to_occupation`, `pairing_skills` or
`pairing_counts`: the page prints no cut. Measured with `parseClassMarkdown`,
`occAllowedForRace` and `combineClasses` against production's `city-rat`,
`gunfighter` and `maxi-killer` on 2026-11-09: before, every pairing took the
race's 1D4x1000 credits and seven equipment entries on top of the
occupation's, and a City Rat gained five secondary skills; after, money,
equipment and related and secondary counts are the occupation's alone, and the
four R.C.C. skills survive the union. Every `occ_restrictions` id was looked
up on production the same day: `ninja-juicer`, `ultra-crazy` and `ninja-crazy`,
offered before, are refused now. `trimadore`, `kremin-cyborg` and `faerie-bot`
remain; the finding stays open.

**Partly taken, 2026-11-09 (branch `pal/docs/book-ingest-audit-f141-trimadore`).**
Under the same authorisation and posture, `trimadore` does NOT convert: both
books print an R.C.C., and the census above sorted it with the shape-changed
four by mistake. D-Bees printed 207-208 (OCR text cache p208-p209, read
2026-11-09) heads a Trimadore Mechanic R.C.C. with its own R.C.C. skills, five
R.C.C. Related Skills plus two at levels 3, 6, 9 and 12, four secondary skills
plus one at 4, 8 and 12, Standard Equipment for the Trimadore Mechanic and
2D6x1,000 credits, and says the Mechanic uses the Operator's experience table.
Its Available O.C.C.s line is optional and an alternative ("Instead of
selecting the Trimadore Mechanic"), with the O.C.C.'s table, equipment and
money then governing. Coalition War Campaign printed 208-209 (cache p209-p210,
read the same day) prints the same R.C.C. with the same optional O.C.C. line.
That is the shape production's class carries (`--remote` 2026-11-09:
`xp_table` the Operator ladder, its own skill program, `equipment_starting`,
`starting_money` 2d6x1000, an `occ_restrictions` only-list of the optional
O.C.C.s, and a first restriction saying the two are alternatives), so no data
script and no class edit; the Demolitions and Trap entry stored under F138
stays as it is. The shape-changed classes the census names are three, not
four. `kremin-cyborg` and `faerie-bot` remain; the finding stays open.

**Partly taken, 2026-11-09 (branch `pal/data/book-ingest-audit-f141-kremin`).**
Under the same authorisation and posture (a decision, then data; the decision
is to convert), this branch converts the third shape-changed class,
`kremin-cyborg` (data script
`apps/character-creator/db/~267-book-ingest-audit-f141-kremin.sql`). Saved
characters on the class: none, per the census above. D-Bees printed 113 (OCR
text cache p114, read 2026-11-09) heads the entry Optional Player Character or
NPC, lists Available O.C.C.s (just about any Adventurer or Scholar O.C.C. or a
basic soldier or law enforcement O.C.C.; Combat Cyborg, Headhunter and
military O.C.C.s rare; magic and psionics out of the question), says to use
the experience table of the chosen O.C.C., and prints the R.C.C. skills as in
addition to the O.C.C.'s. The class lost its `xp_table` (the 'Borg ladder),
the CS Technical Officer program Coalition War Campaign printed 210 pointed
to, its seven-way MOS and its related and secondary skills; all of it is in
the class's `extraction_notes`. It kept the six R.C.C. skills D-Bees prints and
gained `occ_restrictions` excepting the magic, psychic and clergy groups. **One
departure from the converted shape, read off the page:** D-Bees prints the
Kremin's own Standard Equipment ("in addition to the standard bionic systems")
and 1D4x1000 credits for player characters, where it prints "As per O.C.C."
for both on the Krak entry beside it (printed 111, cache p112). So the class
keeps `equipment_starting` and `starting_money`: in a pairing the race's gear
joins the occupation's and the race's money governs (`CLASS_MERGE` in
`apps/character-creator/js/class-keys.js` lines 196-205, read 2026-11-09). No
`yields_to_occupation`, `pairing_skills` or `pairing_counts`: the page prints
no cut. Measured with `parseClassMarkdown`, `occAllowedForRace` and
`combineClasses` against production's `operator`, `cyber-doc`,
`rogue-scholar`, `combat-cyborg`, `ley-line-walker`, `mind-melter` and
`rifts-priest` on 2026-11-09: before, every pairing offered the MOS, a Cyber-Doc
gained three secondary skills, a Rifts Priest levelled on the 'Borg ladder,
and all seven were allowed; after, no MOS and no race secondary skills, the
ladder is always the occupation's, the six R.C.C. skills survive every union,
and the Ley Line Walker, Mind Melter and Rifts Priest are refused. `faerie-bot`
remains; the finding stays open.

**Taken, 2026-11-09 (branch `pal/docs/book-ingest-audit-f141-faerie-bot`).**
This note closes F141. **Posture recorded:** a decision, then data, under
Nate's authorisation of 2026-11-09 quoted above; the decision is to convert
every class whose book prints a race that takes an O.C.C. and on which no
character is saved, and to keep every class whose books print an R.C.C.

`faerie-bot` does NOT convert: both books print an R.C.C. D-Bees printed 78
(read off a render of PDF page 79 on 2026-11-09, and the OCR text cache p077-p080
for printed 76-79) prints R.C.C. Skills ("use these skills only", plus the
Magical and Creation abilities of the TW O.C.C.), two R.C.C. Related Skills at
levels 1, 4, 8 and 12, two Secondary Skills at levels 3, 5, 8, 11 and 14, the
Techno-Wizard's experience table, and its own Standard Equipment (printed 79).
Its Available O.C.C.s line reads that all are effectively a Techno-Wizard/
Scientist or TW Explorer/Operator and points back to the R.C.C.: it names what
the race resembles, not an occupation it takes. Canada printed 149-151 (OCR
text cache p150-p152, read the same day) prints R.C.C. Skills/Instincts, R.C.C.
Bonuses and the vehicle as Standard Equipment, and no Available O.C.C.s line.
Production's class carries that shape (`--remote` 2026-11-09: `xp_table` the
Techno-Wizard ladder from 0, 2301, 4601; `equipment_starting`; no
`occ_restrictions`; a restriction reading "Available O.C.C.s: none" with the
Techno-Wizard sentence), so no data script and no class edit. The `creatures`
row of the same name, moved under F143, is untouched.

The outcome across the finding: three classes converted (`quick-flex-alien`,
`~265`; `vanguard-brawler`, `~266`; `kremin-cyborg`, `~267`, keeping its own
equipment and money because D-Bees prints them), and two recorded as an R.C.C.
in both books (`trimadore`, D-Bees and Coalition War Campaign; `faerie-bot`,
D-Bees and Canada). `centaur`, which Phase A named, was among the eleven the
census found already taking an occupation. Saved characters, re-run
`--remote` on 2026-11-09 after the three conversions:
`SELECT class_id, occ_class_id, count(*) FROM characters GROUP BY 1, 2`
returned six rows (`adna-nomad`/`spacer`, `chiang-ku-dragon`/`psi-healer`,
`creature:blind-warrior-women`, `demigod`/`bandit`, `nb-nightbane-sorcerer`,
`notable:abdul-ra`), none on any of the 34; the `creature:` row is a creature
id, not the `blind-warrior-women` class. `node scripts/audit-citations.mjs
--remote F141` on 2026-11-09: three of 773 live classes cite F141
(`kremin-cyborg`, `quick-flex-alien`, `vanguard-brawler`), each a conversion
note written by its own branch above; `faerie-bot` cites nothing, so no class
note needs correcting.

### F142 - low - three rows where "newest printing wins" and the books' own account disagree

A decision. Phase A applied the year rule and recorded three places where it
is not obviously right, leaving each as held:

- `pa-06a-deaths-head-samas` and `fassar-20-30-skelebot` are held from
  Coalition War Campaign (1996). RUE (2005) prints lower M.D.C. and damage
  for both under a "Circa 100 to 104 P.A." heading, while Coalition War
  Campaign calls its machines the improved models. The year rule says RUE;
  the books say Coalition War Campaign describes the later machine.
- The `centaurs` creature: Conversion Book One revised (2002) prints the
  older-looking block, and Canada (1999) calls its own an update. The rule
  was applied as ruled; only what Conversion Book One does not state was
  taken from Canada.
- `ostrosaurus`: New West and Lone Star are both 1997 and disagree on five
  figures; left on New West, the fuller entry.

**Proposal:** rule on each, and say whether the rule needs a second clause:
"the newest printing wins unless the newer book says it describes an earlier
model". **Posture:** a decision; at most three data rows follow.
**Evidence:** reported by the Phase A status note; the pages were not
re-read for this filing.

**Confidence:** n/a. **Ongoing cost:** a second clause is one more thing an
import has to check.

**Held by Nate, 2026-10-11 (branch `pal/audit/book-ingest-audit-f131-f141-f142`).**
All three rows stay as held: `pa-06a-deaths-head-samas` and
`fassar-20-30-skelebot` on Coalition War Campaign, the `centaurs` creature as
Phase A left it, and `ostrosaurus` on New West. No data row changes, and no
second clause is added to the year rule. **Posture recorded:** a decision, with
none of the three data rows following. Held is not closed, so the finding stays
in this file with this note.

**Taken, 2026-11-09 (branch `pal/audit/book-ingest-audit-f142-year-clause`).**
On 2026-11-09 Nate wrote: "take recommendations on all items in 2026-10-03
retrospective so that we can complete it, start new sessions as needed, merge
when green". Under it each held finding's recorded recommendation is his
ruling. This finding records no per-row recommendation, so the ruling below is
the plan driver's reading, taken on that authorisation. **Posture said back:**
a decision; none of the three data rows this finding names changes here.

- **The clause.** The year rule (Nate, 2026-10-04: the newest printing that
  states a figure wins) gains the second clause the proposal offered: *unless
  the newer book says it describes an earlier model*. This note is the only
  place it is written.
- `pa-06a-deaths-head-samas` and `fassar-20-30-skelebot` **stay** on Coalition
  War Campaign: RUE prints them under its "Circa 100 to 104 P.A." heading, an
  earlier model by its own account, so the clause bites.
- `ostrosaurus` **stays** on New West: New West and Lone Star are both 1997,
  the clause does not bite, and the fuller entry stands.
- The `centaurs` creature's Canada-against-Conversion-Book-One question is
  **moot**: D-Bees of North America (`"published": 2007` in
  `scripts/books.json`, line 234, read 2026-11-09) is the newest printing of
  the Centaur and describes no earlier model. So the two Conversion Book One
  creature rows F143's last note holds with this finding, `centaurs` and
  `cyber-horsemen-of-ixion`, move to D-Bees of North America in the plan's
  rows 2 and 3, recorded under F143's heading, not this one. Production before
  this note (`node scripts/q.mjs --remote`, 2026-11-09): `centaurs` cites Rifts
  Conversion Book One p.136-138, `cyber-horsemen-of-ixion` p.138-139, and
  `ostrosaurus` Rifts World Book 14: New West p.153-155.
- `node scripts/audit-citations.mjs --remote F142` (2026-11-09): 0 of 773 live
  classes cite F142, so no class note needs correcting.

**This closes F142.** The section is not stubbed, because F143's text still
names it.

### F143 - low - the creature rows of the reprinted D-Bees races still carry their original book's figures

Data only. Phase A updated 34 held CLASSES to D-Bees (`F141`) and added 72
new playable-race `creatures` rows (PR #1675). The creature rows that
already stood for those 34 reprinted races were not touched: a race's class
now follows D-Bees and its creature row follows the older book.

**Proposal:** update the 34 creature rows from the same D-Bees pages, with
the original's figure kept in a note, and move each row's `source_book`.
The two surveys' `Rows citing this book` lines move with them. **Posture:**
data only. **Evidence:** reported by the Phase A status note, which raised
it as "NOT done and worth raising"; the count 34 is A3's class count and has
not been checked against `creatures`.

**Confidence:** medium until a query lists which of the 34 have a creature
row at all. **Ongoing cost:** none.

**Partly taken, 2026-10-16 (branch `pal/data/book-ingest-audit-f143-canada-small`).**
Canada part 1 of 4: `~218-book-ingest-audit-f143-canada-small.sql` moves the
`creatures` rows `aardan-tek`, `grackle-tooth`, `greot-hunter`, `mastadonoid`
and `noli-bushman` to their D-Bees pages (9-11, 97-98, 98-100, 134-135,
144-146), each with Canada's replaced figures kept in its `description`.
Before the apply all five cited Canada on production
(`q.mjs --remote`, 2026-10-16). Posture as proposed: data only. The finding
stays open for the other Canada races and the rest of the 34.

**Partly taken, 2026-10-16 (branch `pal/data/book-ingest-audit-f143-canada-faerie-bot`).**
Canada part 2 of 4: `~219-book-ingest-audit-f143-canada-faerie-bot.sql` moves
the `creatures` row `faerie-bot` to D-Bees printed 76-79, with Canada's
replaced figures (printed 149-151) kept in its `description`. Before the
apply it cited Canada on production (`q.mjs --remote`, 2026-10-16). Posture
as proposed: data only. The finding stays open for the other Canada races
and the rest of the 34.

**Partly taken, 2026-10-16 (branch `pal/data/book-ingest-audit-f143-canada-sasquatch`).**
Canada part 3 of 4: `~220-book-ingest-audit-f143-canada-sasquatch.sql` moves
the `creatures` row `true-sasquatch` to D-Bees printed 173-176, with Canada's
replaced figures (printed 162-165) kept in its `description`. Its
`combat.attacks` is the adult male's 4, the female's 3 and the youngster's 2
in `bonuses_note` (Nate, 2026-10-16). Before the apply it cited Canada on
production (`q.mjs --remote`, 2026-10-16). Posture as proposed: data only.
The finding stays open for the other Canada races and the rest of the 34.

**Partly taken, 2026-10-16 (branch `pal/data/book-ingest-audit-f143-canada-yeno`).**
Canada part 4 of 4: `~221-book-ingest-audit-f143-canada-yeno.sql` moves the
`creatures` row `yeno` to D-Bees printed 215-217, with Canada's replaced
figures (printed 139-140) kept in its `description`. Its body is now S.D.C.
(`hp` 1D6+PE, `sdc` 5D6+30, `mdc` NULL) and the force field's 2D4x10+P.E.
(+3D6 per level) is in `pools_note` (Nate, 2026-10-16). Before the apply it
cited Canada on production (`q.mjs --remote`, 2026-10-16). Posture as
proposed: data only. The finding stays open for the rest of the 34.

**Partly taken, 2026-10-16 (branch `pal/data/book-ingest-audit-f143-psyscape-cwc`).**
Coalition War Campaign part 1 of 3:
`~222-book-ingest-audit-f143-cwc-nmbyr-tirrvol.sql` moves the `creatures`
rows `nmbyr-gorilla-man` and `tirrvol-sword-fist` to D-Bees printed 143-144
and 201-203, each with Coalition War Campaign's replaced figures (printed
202-203 and 203-205) kept in its `description`. The N'mbyr's `combat` goes
from NULL to D-Bees' racial bonuses (+1 strike, +1 parry, +2 pull punch, +4
damage); the Tirrvol's loses Coalition War Campaign's +1 parry, which D-Bees'
complete Bonuses line drops. Their five `stat_attacks` rows are unchanged.
Before the apply both cited Coalition War Campaign on production
(`q.mjs --remote`, 2026-10-16). Posture as proposed: data only. The finding
stays open for the rest of the 34.

**Partly taken, 2026-10-16 (branch `pal/data/book-ingest-audit-f143-cwc-trim-vanguard`).**
Coalition War Campaign part 2 of 3:
`~223-book-ingest-audit-f143-cwc-trim-vanguard.sql` moves the `creatures`
rows `trimadore` and `vanguard-brawler` to D-Bees printed 206-208 and
208-210, each with Coalition War Campaign's replaced figures (printed 208-209
and 206-208) kept in its `description`. The Vanguard Brawler keeps its Thug
R.C.C. skill and occupation lines, with D-Bees' race-plus-O.C.C. form in
`description` (Nate, 2026-10-16); its `combat` gains D-Bees' +1 to disarm.
The Trimadore's `combat` does not change. Neither row has `stat_attacks`
rows. Before the apply both cited Coalition War Campaign on production
(`q.mjs --remote`, 2026-10-16). Posture as proposed: data only. The finding
stays open for the rest of the 34.

**Partly taken, 2026-10-16 (branch `pal/data/book-ingest-audit-f143-cwc-kremin-quick`).**
Coalition War Campaign part 3 of 3:
`~224-book-ingest-audit-f143-cwc-kremin-quick.sql` moves the `creatures`
rows `kremin-cyborg` and `quick-flex-alien` to D-Bees printed 111-114 and
168-170, each with Coalition War Campaign's replaced figures (printed 209-211
and 205-206) kept in its `description`. Both keep their R.C.C. skill and
occupation lines, with D-Bees' race-plus-O.C.C. form in `description` (Nate,
2026-10-16). The Kremin row takes D-Bees' explorer bionic line (P.S. 2D6+24,
Spd 4D6+108), with the civilian line in `description`, and its `combat` goes
from NULL to +2 disarm, +1 entangle, +3 pull punch; the Quick-Flex Alien's
`combat` gains +1 strike, +2 parry and +3 automatic dodge. The Kremin's five
`stat_attacks` rows are unchanged. Before the apply both cited Coalition War
Campaign on production (`q.mjs --remote`, 2026-10-16). Posture as proposed:
data only. The finding stays open for the rest of the 34.

**Partly taken, 2026-10-17 (branch `pal/data/book-ingest-audit-f143-psy-amorph`).**
Psyscape part 1 of 7: `~225-book-ingest-audit-f143-psy-amorph.sql` moves the
`creatures` row `amorph` to D-Bees printed 21-25, with Psyscape's replaced
figures (printed 117-120) kept in its `description`. Psyscape's one
S.D.C./Hit Points pool becomes D-Bees' Hit Points 2D6x10+P.E. and S.D.C.
1D6x10+8, P.P.E. 2D6 becomes 2D6+6, and `combat` goes from NULL to four
attacks and +2 automatic dodge. Both books print the Amorph as an R.C.C., so
`F141` does not arise. It has no `stat_attacks` rows. Before the apply it
cited Psyscape on production (`q.mjs --remote`, 2026-10-17). Posture as
proposed: data only. The finding stays open for the rest of the 34.

**Partly taken, 2026-10-17 (branch `pal/data/book-ingest-audit-f143-psy-darkhound`).**
Psyscape part 2 of 7: `~226-book-ingest-audit-f143-psy-darkhound.sql` moves
the `creatures` row `darkhound` to D-Bees printed 54-58, with Psyscape's
replaced figures (printed 94-98) kept in its `description`. The body, the
attributes and Horror Factor 11 are the same in both books and do not move;
`combat` goes from five attacks to D-Bees' four and gains +3 Perception and
+1 dodge, and the psionics gain Meditation. Both books print the Darkhound as
an R.C.C., so `F141` does not arise. Its two `stat_attacks` rows match D-Bees
and are unchanged. Before the apply it cited Psyscape on production
(`q.mjs --remote`, 2026-10-17). Posture as proposed: data only. The finding
stays open for the rest of the 34.

**Partly taken, 2026-10-17 (branch `pal/data/book-ingest-audit-f143-psy-dragonmage`).**
Psyscape part 3 of 7: `~227-book-ingest-audit-f143-psy-dragonmage.sql` moves
the `creatures` row `demon-dragonmage` to D-Bees printed 58-61, with
Psyscape's replaced figures (printed 120-123) kept in its `description`. The
body, the attributes, the psionics and Horror Factor 10 are the same in both
books and do not move, and `combat` stays NULL. The row takes D-Bees'
alignment percentages, its ability ladder past 10th level (to 30th), +2
Perception at 12th, the holy-weapon vulnerability, the related and secondary
skill schedules, life span, habitat, allies, enemies, money and experience
levels. Both books print the Demon-Dragonmage as an R.C.C., so `F141` does
not arise. Its two `stat_attacks` rows match D-Bees and are unchanged.
Before the apply it cited Psyscape on production (`q.mjs --remote`,
2026-10-17). Posture as proposed: data only. The finding stays open for the
rest of the 34.

**Partly taken, 2026-10-17 (branch `pal/data/book-ingest-audit-f143-psy-lanotaur`).**
Psyscape part 4 of 7: `~228-book-ingest-audit-f143-psy-lanotaur.sql` moves
the `creatures` row `lanotaur-hunter` to D-Bees printed 115-117, with
Psyscape's replaced figures (printed 123-126) kept in its `description`. The
body (M.D.C., P.P.E., I.S.P.), Horror Factor 12 and size are the same in both
books and do not move. P.B. goes from 2D6 to 2D6+2, only P.S. and P.E. stay
Supernatural, and `combat` keeps its eight attacks while its +7 dodge becomes
D-Bees' +7 automatic dodge and it gains +2 entangle. The row takes D-Bees'
alignment percentages, R.C.C., related and secondary skills, life span,
habitat, allies, enemies, equipment, money and experience levels, and the
spell and psionic costs D-Bees adds. The Natural Abilities line loses the
swim, climb, prowl and track percentages, which D-Bees grants as skills
instead. Both books print the Lanotaur as an R.C.C., so `F141` does not
arise. Its five `stat_attacks` rows match D-Bees and are unchanged. Before
the apply it cited Psyscape on production (`q.mjs --remote`, 2026-10-17).
Posture as proposed: data only. The finding stays open for the rest of the
34.

**Partly taken, 2026-10-17 (branch `pal/data/book-ingest-audit-f143-psy-psi-goblin`).**
Psyscape part 5 of 7: `~229-book-ingest-audit-f143-psy-psi-goblin.sql` moves
the `creatures` row `psi-goblin` to D-Bees printed 164-166, the class's own
range, with Psyscape's replaced figures (printed 128-130) kept in its
`description`. M.D.C., Horror Factor 11, size and the seven attribute dice
D-Bees prints are the same in both books and do not move; D-Bees prints no
P.B., Hit Points or S.D.C., so those stay Psyscape's. I.S.P. becomes
1D6x10+10 plus M.E., weight 40.5 to 54 kg, and `combat` gains +1 Perception.
D-Bees prints P.P.E. two ways on printed 165 (3D4x10+38 in the stat block,
3D4x10 plus P.E. in the Magic paragraph); `ppe` stores the stat block's, as
the class does, and `pools_note` names both. The seven spells lose
Psyscape's three uses a day and take D-Bees' P.P.E. costs. The row takes
D-Bees' life span, skills, habitat, allies, enemies, equipment, money,
experience levels and slave value. Both books print the Psi-Goblin as an
R.C.C., so `F141` does not arise. Its four `stat_attacks` rows match D-Bees
and are unchanged. Before the apply it cited Psyscape on production
(`q.mjs --remote`, 2026-10-17). Posture as proposed: data only. The finding
stays open for the rest of the 34.

**Partly taken, 2026-10-17 (branch `pal/data/book-ingest-audit-f143-psy-yhabbayar`).**
Psyscape part 6 of 7: `~230-book-ingest-audit-f143-psy-yhabbayar.sql` moves
the `creatures` row `yhabbayar` to D-Bees printed 217-220, the class's own
range, with Psyscape's replaced figures (printed 130-135) kept in its
`description`. M.D.C., Hit Points, S.D.C., I.S.P., P.P.E., size and seven of
the eight attribute dice are the same in both books and do not move. P.B.
becomes 2D6+2, weight 40.5 to 54 kg, the life span 6D6x10+140 years, and
`combat` gains +1 Perception. The row takes D-Bees' +2 vs illusions, its
attacks and damage lines, its skill list and secondary-skill schedule, one
Physical and one Super-Psionic power a level, allies, enemies, equipment,
money, experience and slave value. D-Bees' New Spells paragraph restates
Psyscape's without the sentence on Techno-Wizard devices and scrolls, so
`magic` drops it. The habitat keeps Psyscape's figure of some 10,000, which
D-Bees does not restate. Both books print the Yhabbayar as an R.C.C., so
`F141` does not arise; the row has no `stat_attacks`. Before the apply it
cited Psyscape on production (`q.mjs --remote`, 2026-10-17). Posture as
proposed: data only. The finding stays open for the rest of the 34.

**Partly taken, 2026-10-18 (branch `pal/data/book-ingest-audit-f143-psy-zenith`).**
Psyscape part 7 of 7: `~231-book-ingest-audit-f143-psy-zenith.sql` moves the
`creatures` row `zenith-moon-warper` to D-Bees printed 221-223, the class's
own range, with Psyscape's replaced figures (printed 138-140) kept in its
`description`. M.D.C., Hit Points, S.D.C., I.S.P., P.P.E., Horror Factor 10,
size, weight and seven of the eight attribute dice are the same in both books
and do not move. M.A. becomes 1D6+20, `ar` takes D-Bees' Natural A.R. 10 for
S.D.C. environments, and the life span becomes 5D6+70 years. The row takes
D-Bees' alignment split, facial and skin-tone shapechanging, Appraise Goods,
related and secondary skill schedules, spell and power costs, allies,
enemies, equipment, money, experience table and slave value. D-Bees restates
three of Psyscape's lines without an item, so the row drops it: the 98% on
the native-tongue line, "(objects)" after Teleport: Lesser, and Free Quebec's
extermination list from the enemies line. Psyscape's save vs psionics stays,
since D-Bees prints none. Both books print the Zenith Moon Warper as an
R.C.C., so `F141` does not arise; the row has no `stat_attacks`. Before the
apply it cited Psyscape on production (`q.mjs --remote`, 2026-10-18). Posture
as proposed: data only. The finding stays open for the rest of the 34.

**Partly taken, 2026-10-18 (branch `pal/data/book-ingest-audit-f143-four-books`).**
New West, 38c part 1 of 3: `~232-book-ingest-audit-f143-new-west.sql` moves
three `creatures` rows to D-Bees, each with New West's replaced figures kept
in its `description`: `cactus-people` (New West printed 127, D-Bees 41-44),
`fennodi` (New West 128-130, D-Bees 83-85) and `lyn-srial` (New West 133-136,
D-Bees 127-130). The Lyn-Srial row keeps its three variants: D-Bees reprints
the average Golden One and the Sky-Knight but refers back to New West for the
Cloudweaver, so the Cloudweaver lines stay New West's, and the row cites
D-Bees 127-130 where the class cites 127-129, because the Sky-Knight's
weapon proficiencies and experience level are on printed 130. It takes
D-Bees' alignment split, life span and birth figures, habitat, allies,
enemies, vulnerabilities, Perception bonus, Hand to Hand: Basic as an R.C.C.
skill, experience tables and slave value, and the Sky-Knight's +2D6+6 M.D.C.
and plain +3 disarm. Its Awe Factor (1D4+9 against 9+1D4) and `combat` keep
their stored values. Cactus People `combat` goes from two attacks to +1 roll
with impact, and Fennodi from two attacks to three; Fennodi drops Saloon Bum,
Saddle Tramps, Sky-Knights and the Whisker Coyote pet by the line rule. Each
row keeps its shape (`F141`), and no `stat_attacks` row changes. Before the apply all three cited New West on
production (`q.mjs --remote`, 2026-10-18). Posture as proposed: data only. The
finding stays open for the rest of the 34.

**Partly taken, 2026-10-18 (branch `pal/data/book-ingest-audit-f143-atlantis-underseas`).**
Atlantis and Underseas, 38c part 2 of 3:
`~233-book-ingest-audit-f143-atlantis-underseas.sql` moves two `creatures`
rows to D-Bees, each with its original book's replaced figures kept in its
`description`: `blind-warrior-women` (Atlantis printed 50-51, D-Bees 15-18)
and `horune-pirate` (Underseas printed 164-165, D-Bees 100-103). The Blind
Warrior Women's `combat` goes from six attacks to D-Bees' eight and gains +3
Perception and +3 disarm; by the line rule it drops Hand to Hand: Martial
Arts, smoke and smell from the storms line, and the psionic and magical
compensation for blindness. Its habitat and allies stay Atlantis', since
D-Bees prints neither line, and its three `stat_attacks` rows still carry
Atlantis' karate damage, unchanged. The Horune Pirate's `combat` gains +1
Perception; its habitat, allies and enemies take D-Bees' lines over those the
row had carried from Underseas printed 163, and its three `stat_attacks` rows
match D-Bees. Each row keeps its shape (`F141`). Before the apply both cited
their original books on production (`q.mjs --remote`, 2026-10-18). Posture
as proposed: data only. The finding stays open for the rest of the 34.

**Taken, 2026-10-18 (branch `pal/data/book-ingest-audit-f143-south-america`), the
finding's last queued row; the two rows held under `F142` stay open.**
South America, 38c part 3 of 3: `~234-book-ingest-audit-f143-south-america.sql`
moves the `creatures` row `pogtalian-dragon-slayer` to D-Bees printed 156-159,
the class's own range, with South America's replaced figures (printed
135-136) kept in its `description`. Attributes, S.D.C., size, weight and the
bite are the same in both books; Horror Factor 12 stays South America's, since
D-Bees prints none. Hit Points take D-Bees' 2D6 per level, M.D.C. adds the
P.E. attribute number, P.P.E. goes from NULL to 2D6x10, and `combat` keeps its
five attacks, +3 initiative, +1 parry and +2 dodge and gains +2 Perception, +2
strike and +2 pull punch. By the line rule the row drops South America's
supersensitive hearing (D-Bees' complete Bonuses line names none), the
Cibola clauses of its alignment and Pilot, Pilot Related and Rogue lines, and
the Supernatural mark on every attribute but P.S. and P.E. Its one `stat_attacks` row matches
D-Bees and is unchanged, and the row keeps its shape (`F141`). Before the
apply it cited South America on production (`q.mjs --remote`, 2026-10-18).

**What the finding did, across its rows.** 27 `creatures` rows now follow
D-Bees, each with its older book's replaced figures in its `description`:
eight from Canada (`~218` to `~221`), six from Coalition War Campaign (`~222`
to `~224`), seven from Psyscape (`~225` to `~231`), three from New West
(`~232`), two from Atlantis and Underseas (`~233`) and this one (`~234`).
The proposal's 34 was the class count (`F141`), not a row count, and the
rest of it was settled without a script, as Nate ruled on 2026-10-12:
`tokanii` and `simvan-monster-rider` already cited D-Bees, and
`lyn-srial-sky-knight` and `worldly-sasquatch` have no creature row and
need none. **Not done, and not dropped:** the `centaurs` and
`cyber-horsemen-of-ixion` rows (Conversion Book One) are held with `F142`
and are not moved here by the year rule (Nate, 2026-10-12). That remainder
already has a number, so nothing new is filed (`audit-menu` → *A deferral is
work*). `F142` is held, and held is not closed, so this finding stays in this
file with that remainder open under `F142` rather than moving to
`BOOK-INGEST-AUDIT.closed.md`. Posture as proposed: data only.

**Partly taken, 2026-11-09 (branch `pal/data/book-ingest-audit-f143-centaurs`).**
The Conversion Book One remainder, part 1 of 2, released by `F142`'s second
clause: `~263-book-ingest-audit-f143-centaurs.sql` moves the `creatures` row
`centaurs` to D-Bees printed 44-45, the class's own range, with Conversion
Book One's replaced figures (printed 136-138) kept in its `description`.
P.S., P.P., P.E. and Spd take D-Bees' 3D6+6, 3D6+6, 3D6+12 and 6D6x2,
S.D.C. goes from 25 to 50, the life span from 90 years to 4D6+66, and the
size down a foot; Hit Points, P.P.E. 4D6, Horror Factor 10 and weight are
the same in both books and do not move. `combat` loses its three attacks
(D-Bees' line is "as per Hand to Hand"), +2 parry and +3 dodge, and takes
+2 initiative, +1 Perception, +1 strike, +4 damage, +2 pull punch and +2
roll; the dodge when running goes to `bonuses_note` as conditional. By the
line rule the allies drop Fennodi, Psi-Ponies and the Colorado Baronies and
the enemies take D-Bees' line whole. The three items the row had taken from
Canada (swim, W.P. Bow and Arrow, equipment) D-Bees restates, so nothing on
the row cites Canada now. Its two `stat_attacks` rows match D-Bees and are
unchanged, and the row keeps its shape (`F141`). Before the apply it cited
Conversion Book One on production (`q.mjs --remote`, 2026-11-09). Posture as
proposed: data only. The finding stays open for `cyber-horsemen-of-ixion`.

**Taken, 2026-11-09 (branch `pal/data/book-ingest-audit-f143-cyber-horsemen`), the
finding's last row: nothing of it is held any more, and the finding is closed.**
The Conversion Book One remainder, part 2 of 2:
`~264-book-ingest-audit-f143-cyber-horsemen.sql` moves the `creatures` row
`cyber-horsemen-of-ixion` to D-Bees printed 51-54, the class's own range,
with Conversion Book One's replaced figures (printed 138-139) kept in its
`description`. Every attribute roll, S.D.C. 40, P.P.E. 3D6, Horror Factor 12,
size, weight and habitat are the same in both books and do not move. Hit
Points go from P.E. +1D6 to P.E. x2 +1D6 per level, the life span from 150
years (some to 220) to 6D6+140, the alignment takes D-Bees' percentages, and
the M.D.C. by location gains hands, arms, head and the upper bionic body,
front legs going from 100 to 110 and the upper body armor from 130 to 90
additional. Psionics go from standard to none and magic from by O.C.C. to
none but items and Lore. `combat` keeps +3 initiative, +1 parry, +1 disarm,
+3 pull punch and +1 roll; its +3 dodge is "when running" in both books and
goes to `bonuses_note` as conditional, as `~263` read the Centaur. By the
line rule the skills drop the two languages of choice and Spear and gain
Dowsing, and the allies drop Reid's Rangers and gain other Centaurs and
Psi-Ponies. The six `stat_attacks` rows are unchanged: D-Bees prints no
per-attack damage, only "as per bionic P.S." with +1D6 M.D. from rear kicks,
which `natural_abilities` carries. The row keeps its shape (`F141`). Before
the apply it cited Conversion Book One on production (`q.mjs --remote`,
2026-11-09). Posture as proposed: data only.

### F144 - low - about 35 held rows whose Book of Magic figures differ from the older book they cite

Data only. Phase A's package A6 ran a real diff of the Book of Magic chapter
by chapter and imported 226 rows (PR #1678). The diff also surfaced about 35
rows the catalog already held under an older book where the Book of Magic
(2001) prints a different figure. They were not changed.

**Proposal:** apply the year rule row by row - the Book of Magic is newer
than most of the world books it compiles and older than RUE - reading each
figure off a render of both books. **Posture:** data only. **Evidence:**
reported by the Phase A status note; "about 35" is its figure, and the list
itself was in that session's working files, which may be gone. A taker
should expect to re-run the diff.

**Confidence:** low on the count. **Ongoing cost:** none.

**Partly taken, 2026-10-19 (branch `pal/data/book-ingest-audit-f144-ley-streaker`).**
The finding stays open: this is row 39a of the outstanding-work plan, the
first of three pull requests on it, and the outcome note is the third's.
Posture as proposed: data only. `~235-book-ingest-audit-f144-ley-streaker.sql`
moves the `vehicles` row `tw-ley-streaker` from Federation of Magic printed 122
(1997) to Rifts Book of Magic printed 337 (2001, cache p338): Main Body 150
where it held 220, no movement off a ley line where it held about 60 mph for
four hours, range unlimited along ley lines, and an Electro-Blaster as its
first `vehicle_weapons` row (1D4x10 M.D., 2,000 feet, rate of fire equal to the
attacks per melee round, payload unlimited), every figure read off a 150 dpi
render of cache p338. By Nate's ruling of 2026-10-19 the location row
`Wings (2; main body)` moves to 150 with the 220 kept in its `mdc_note`;
Federation of Magic's replaced figures are kept in the row's `description`,
since `vehicles` has no notes column. `tw-battle-streaker` is not changed.
Applied `--remote` before the merge. The list of about 35 is not rebuilt, by
Nate's ruling of 2026-10-12.

**Partly taken, 2026-10-19 (branch `pal/data/book-ingest-audit-f144-new-west-guns`).**
Row 39b of the outstanding-work plan, the second of three pull requests on
this finding; the finding stays open and the outcome note is the third's.
Posture as proposed: data only. `~236-book-ingest-audit-f144-new-west-guns.sql`
moves six `gear` rows from Rifts World Book 14: New West (1998) to Rifts Book
of Magic (2001), each guarded on the New West citation and cost it replaces.
Production re-read `--remote` on 2026-10-19 before the edit showed all six
citing New West with the figures below; the readings are the 150 dpi renders
of both books from row 39's first run, 2026-10-18.

| row | New West | Book of Magic |
|---|---|---|
| `tw-snare-gun` | printed 217: 45,000 credits; 200 ft; two nets, two more for 10 P.P.E. or 20 I.S.P. | printed 326: 175,000 plus 40,000 per clip; 600 ft; Stormspire's 8 nets per clip, others two, 12 P.P.E. or 24 I.S.P. per two |
| `tw-thundergun` | printed 215: 60,000+; 500 ft; six bullets for 15 P.P.E. or 30 I.S.P. | printed 324: 70,000; 200 ft; 10 P.P.E. or 20 I.S.P. |
| `tw-spitfire-revolver` | printed 215: 60,000+; 200 ft | printed 324: 65,000; 500 ft |
| `tw-super-six-carbine` | printed 215: 75,000+ | printed 326: 80,000 |
| `tw-eagle-eye-marksman-rifle` | printed 216: 75,000+ | printed 325: 80,000 |
| `tw-hellfire-shotgun` | printed 217: 65,000+ | printed 325: 60,000; prints no weight, so 5 lbs stays |

New West's cost is kept in `cost_note` and its range, payload or recharge in
`description`, each with its page, since `gear` has no notes column. The
Spitfire's and the Thundergun's ranges look swapped in the Book of Magic and
are taken as printed, by Nate's ruling of 2026-10-19. Metric roundings alone
are not taken. Applied `--remote` before the merge.

**Taken, and closed, 2026-10-19 (branch `pal/data/book-ingest-audit-f144-four-gear`),
the finding's last queued row.** Row 39c of the outstanding-work plan, the
third of three pull requests on this finding. Posture as proposed: data only.
`~237-book-ingest-audit-f144-four-gear.sql` moves four `gear` rows to Rifts
Book of Magic (2001), each guarded on the citation and the figure it
replaces, with the older figure kept in `cost_note` or `description` with its
page. Production re-read `--remote` on 2026-10-19 before the edit showed all
four citing the older book with the figures below; the readings are the
150 dpi renders of both books from row 39's first run, 2026-10-18.

| row | older book | Book of Magic |
|---|---|---|
| `talisman-of-armor` | Atlantis printed 154 (1992): 20,000,000 credits; no weight | printed 316: 10,000,000 credits; 1 lb |
| `tw-fireburst-rifle` | Federation of Magic printed 115 (1997): 125,000 for the rifle | printed 325: 150,000; 40,000 per clip stands |
| `tw-force-cannon` | Federation of Magic printed 115: 1D6x10+10 M.D. per shot | printed 325: 1D6x10 M.D. per shot, 3D6 M.D. at a ley line |
| `manoan-fireball-rifle` | South America printed 92 (1994): 20,000 credits flat; 24 shots with a TW-Cell | printed 313: 20,000-35,000 credits (`cost` stays 20000); adds 15 P.P.E. per individual blast |

The Force Cannon's ley-line figure is taken as printed, by Nate's ruling of
2026-10-19, though it looks carried over from another rifle's line; the pull
request records the doubt. Applied `--remote` before the merge.

**What the finding did, across its rows.** The proposal's list of about 35
did not survive the session that wrote it, and `scripts/catalog-diff.mjs`
cannot rebuild it without entries parsed from the book, so by Nate's ruling
of 2026-10-12 the rows that could still be named were taken and no more.
Fifteen held rows were read, every figure off renders of both books
(2026-10-18). Eleven changed: `tw-ley-streaker` (`~235`, PR #1859), the six
New West guns (`~236`, PR #1860) and the four rows above (`~237`). Four
were dropped because the Book of Magic prints the same figure as the book
they cite: `tw-flamethrower` (Book of Magic printed 328 agrees with Psyscape
printed 156), `staff-of-eylor` (printed 265-266 agrees with Atlantis printed
122, 10 to 40 million), `kilairgh-automaton` (printed 343 agrees with
Federation of Magic printed 110-111 but for a metric rounding, 128 against
128.7 km), and `dragoncila` (printed 275 prices only the Dragoncila
injector, 3 million credits, a different item from the row). **Dropped, not
deferred:** the other twenty or so of the 35 were never identified and are
not being looked for, by the same ruling, so nothing new is filed
(`audit-menu` → *A deferral is work*). **F144 is closed by this note.**

### F145 - low - the sheet's banked-pick panel offers no Roll d100 for a band-named group

A later-level ability pick banks (`F116`) and is spent from the character
sheet's banked panel. When the group's options are named for percentile bands
(`Insanity (01-10): …` to `Insanity (91-00): …`), the creator's wizard offers a
Roll d100 button that picks the band for the player, and the sheet's panel
offers only a `<select>`, so the player rolls elsewhere and matches the band
by eye. `F134`'s outcome note (2026-10-12) drove this on a throwaway `lyvorrk`
character, recorded the gap, and filed nothing, because Nate was then avoiding
new menu entries, though `F134`'s own proposal said "file what is missing".
This filing is that step: on 2026-11-09 Nate authorised taking the
recommendations on every item of the 2026-10-03 retrospective ("take
recommendations on all items in 2026-10-03 retrospective so that we can
complete it, start new sessions as needed, merge when green"), and this is the
recommendation `F134` left untaken. Nothing is lost or stored wrong; the gap is
a convenience the wizard has and the sheet does not.

**Proposal:** on the banked panel's ability rows, draw a Roll d100 control
when `abilityRollBands` returns bands for the grant's `from` list. A roll fills
that row's `<select>` with the option whose band it lands in; where the book
prints two results for one band, the roll narrows the choice to those two and
leaves it to the player, the wizard's rule. The wizard's `rollAbilityGroup` is
the model. **Posture:** a display-side convenience, no new gate; the pick is
still confirmed with `Learn these`, and nothing is written until it is.
**Evidence:** `F134`'s drive of 2026-10-12 (the panel held one `<select>`,
`claim-power-ability-2-0-0`, and the buttons `Learn these` and `Later`); and,
read 2026-11-09 on `origin/main` at `c4695d7e`: `abilityPickRows` at
`apps/character-sheet/sheet.js:3684-3703` emits one `<select>` per unit of the
grant's `count` and nothing to roll with; `grep -n "abilityRoll\|rollAbility"
apps/character-sheet/sheet.js` prints nothing;
the wizard's button is `apps/character-creator/app.js:2029-2030`
(`abilityRollBands(g)`), its handler `rollAbilityGroup` at `app.js:2073-2103`;
the three helpers are defined in `apps/character-creator/js/abilities.js`
(`abilityRollBands` line 174, `abilityRollMatches` line 200,
`rollAbilityTable` line 343) and re-exported by `js/parser.js:10-12`, which
`app.js:29` imports. The sheet was not driven for this filing.

**Confidence:** high on the gap, read and driven. What raises it for the
proposal is a drive of the control on the banked panel, desktop and phone
width (`verify-ui`). **Ongoing cost:** one more control the sheet draws and
keeps in step with the wizard's band rule.

**Reach**, reported by `F134`'s note from its planning check of production on
2026-10-12 and not re-run here: nine band-named `at_levels` groups in six
classes (`african-witch`, `dewtani` x4, `keeper-of-the-desert`, `lyvorrk`,
`necromancer`, `wired-gunslinger`).

**Taken, 2026-11-09 (branch `pal/feat/book-ingest-audit-f145-banked-roll`).**
Posture said back: a display-side convenience and no new gate. The roll saves
nothing; the pick is still confirmed with `Learn these`, whose request is
unchanged, and the level-up dialog is untouched (`F134`'s ruling that the
banked pick is spent only from this panel stands).

Premises re-read 2026-11-09 on this branch's base `3033e6c3` before any
edit, and none had moved: `abilityPickRows` at
`apps/character-sheet/sheet.js:3684-3703`, `grep -n "abilityRoll\|rollAbility"
apps/character-sheet/sheet.js` printed nothing, the wizard's button at
`apps/character-creator/app.js:2029-2030` and `rollAbilityGroup` at
`:2073`, the helpers at `apps/character-creator/js/abilities.js:174` and
`:200`, re-exported by `js/parser.js:10-12`.

What changed. The sheet is a classic script and reaches `js/parser.js` only
through the page's bridge (`apps/character-sheet/index.html:72-78`), so the
same import now also publishes `abilityRollBands` and `abilityRollMatches` as
`globalThis.abilityRoll`; nothing new is imported. `abilityPickRows` draws a
`🎲 Roll d100` button beside each owed row when the grant's whole `from` list,
held names included, forms a table as a choose-1 group (one roll is one pick).
Its handler `rollBankedAbility` rolls with the page's `diceRoll.evalDice`,
sets that row's `<select>` to the band's option and prints the roll beside
it. Where the book prints two results for the band, or the result is one the
character already holds, it clears the select and says so, leaving the choice
to the player as `rollAbilityGroup` does.

Checked by a smoke section, `The banked ability panel rolls a band-named list
(BOOK-INGEST-AUDIT F145)`, which runs the sheet's own functions: one button per
owed row on a band-named grant, none on a plain list or on a band list with a
hole, and the handler's three outcomes. Seen red once with the band rule
broken upstream in `bankedAbilityBands` (4 of its 7 checks failed). Driven
2026-11-09 on a local server from this branch's tree against this tree's
local D1, nothing on production clicked: a throwaway `lyvorrk` character,
2,500 XP, the sheet's level-up to 2, `Choose now`. The panel held one
`<select>` (`claim-power-ability-2-0-0`) and the buttons `🎲 Roll d100`,
`Learn these` and `Later`. Three rolls read back 11, 72 and 37, and each time
the select's value was the matching band (`(11-20)`, `(71-80)`, `(31-40)`).
The banked row was still pending afterwards and the character's abilities
were still empty, so the roll wrote nothing. Screenshotted at the pane's
desktop width (852px), not at tablet or phone width. The character and its
campaign were then deleted. No class note cites this finding
(`node scripts/audit-citations.mjs --remote F145`, 2026-11-09: 0 of 773 live
classes).

### F146 - low - the True Bio-Borg's creation tables are pick groups whose budgets, caps and per-level gains stay prose

Splynn Dimensional Market builds the True Bio-Borg R.C.C. (printed 157-161)
from a chosen orientation, a Determination table that says how many picks go
to each of five augmentation tables, and those five tables. Nate ruled on
2026-11-18 that the class is imported with the tables as groups where the
frontmatter expresses them and the gap filed here, with no schema change and
no code. `add-true-bio-borg-class.sql` (branch
`pal/data/splynn-class-true-bio-borg`) is that import; this is the gap. What
the frontmatter could not hold, each with its printed page, read from the
script's own lines on this branch, 2026-11-19:

1. **The six orientations (printed 158-159)** are a pick-one group (line 99),
   but what each grants is description only (lines 93-98): A four
   Espionage/Wilderness/Rogue skills at +10%, B and C three Physical or W.P.
   skills at +10%, B Boxing or a free Hand to Hand upgrade, C Performance or
   Dance, D Wrestling and -5% to other skills, F no secondary skills. An
   ability option cannot grant a skill or a restricted related pick: `F131`
   proposed that and was **declined by Nate on 2026-10-11** (its outcome note,
   under `### F131`), keeping `F24`'s reason. This item is recorded as reach
   for that decision, not a re-proposal of it.
2. **The Determination table (printed 159)** is a pick-one band group with a
   roll button (line 112), but each band says how many picks go to each of
   the five tables ("once on each table", "two on Table 1, one on Table 3",
   and so on), and nothing enforces it: each table is a separate group
   (lines 127, 138, 146, 161, 180).
3. **Each augmentation table (printed 159-160)** is `choose: 3`, the most any
   band sends to one table. The cap of a dozen implants or features in all,
   the G.M.'s 1-3 extra rolls, the roll-again rows and the incompatibilities
   (Wings against Heaven's Wings) are notes. And the wizard holds every
   group to its full count before it continues: driven 2026-11-19 on a
   local server from this branch, the True Bio-Borg's race step read
   `Choose 17 more powers to continue` (one orientation, one band, three on
   each of five tables) before any pick, and was driven past it with all 17
   made. Inferred, not driven: a band that sends one pick to a table still
   asks for three, because the count is the group's and no band changes it.
4. **The two M.D.C. Transformations (Table 1, printed 159-160)** store an
   option `mdc_base` of 75 and 120 (lines 116-117), and the printed +1D6
   M.D.C. per level is prose, added by hand. Measured 2026-11-19, the cause
   is the pool grammar and not the option: an option base replaces the class
   base whole (`applyAbilityPoolBases`, `apps/character-creator/js/abilities.js:457-474`),
   and a scratch probe of `buildProposal` on a class so composed, with
   `mdc_base: "75 + 1D6 per level"`, proposed an M.D.C. gain (80 to 89 over
   two levels). But `poolFormulaBounds` and `rollPoolFormula`
   (`apps/character-creator/js/dice.js:296`) return null for
   `"75 + 1D6 per level"`, `"75 plus 1D6 per level"` and `"70+1d6 per level"`
   while reading `"1D6x10 plus 1D6 per level"`, so `class-check --remote`
   refuses a bare-number base with a per-level gain (2 errors, `is not a
   formula the pools read`, on a trial edit of the two lines, reverted).
5. **Caps and alternatives.** The Guardian's I.Q. maximum of 10 and its Spd
   halved to a maximum of 12 (printed 158-159), and the Mega-Damage-creature
   alternatives to the S.D.C. bonuses, +4D6+4 M.D.C. full and +2D6+2 partial
   (printed 161), are prose: `bonuses:` apply unconditionally.
6. **The Freak's three "other" skills (printed 158-159)** are read as three
   more R.C.C. related skills (`related_skills_count` 7), an approximation.
7. **The Para-Juicer (Orientation F, printed 158-159)** has no row in this
   book or in production and stays prose.

**Proposal:** one mechanism covers items 2 and 3 and nothing else here: let a
pick-one option carry a `sends` map (`{ "Table 1": 2, "Table 3": 1 }`) that
sets the `choose` count of the named groups for this character, with an
overall cap (`max_total: 12`) on the class. Item 4 is a smaller, separate
change: teach `dice.js`'s pool reader a bare number followed by a per-level
gain (`75 + 1D6 per level` rolls 75 at level 1), which the class grammar
then carries for a class and an option alike; the two lines become
`"75 + 1D6 per level"` and `"120 + 1D6 per level"` by a `fix-` script once
it lands. Items 1, 5, 6 and 7 are recorded and proposed
nothing: 1 is `F131`'s declined subject, 5 is conditional and stays prose by
the class-data rule, 6 is a reading, and 7 is a class the book does not
print. **Posture:** proposal only; opt-in keys, no new gate; this PR changes
no schema and no code. Recommend declining items 2-3 until a second class
needs a table that budgets another table's picks, since one class carries
the whole cost; item 4 is worth taking if another class or option prints a fixed
base with a per-level gain. **Evidence:** the seven items are row 33's
readings, recorded in the class's `extraction_notes` (line 183) and checked
with `class-check --remote` (`ready - 0 errors, 0 warnings`, 2026-11-18);
item 4's mechanism, the line numbers and the `dice.js` reading were run or
read 2026-11-19. Whether another class needs `sends`, or prints a fixed base
with a per-level gain, is **not measured**.

**Confidence:** high on the seven gaps, which are the script's own notes;
low on the reach of the proposal, until someone searches production's class
markdown for a table that budgets another table. **Ongoing cost:** one more
key the parser, the wizard and the sheet keep in step, for one class today,
and one more shape the pool reader accepts.

### F147 - low - Sovietski's random tables, enclaves and setting chapters have no catalog table, and two class roll tables ride as prose

Rifts World Book 36: Sovietski closed out on 2026-11-22 (branch
`pal/docs/sovietski-close-out`) with every stat block it prints held:
production read that day with `q.mjs --remote` holds vehicles 29, gear 106,
skills 7 and creatures 4 citing `Rifts World Book 36`, and 11 published
classes, as the survey's ledger sums. Nate ruled on 2026-11-22, on the plan's
recommendation, that what follows is left out and filed here, and that
importing these tables is not taken. What the book prints and the catalog
does not hold, each page confirmed against the text-layer cache
(`.cache/books/sovietski/txt/`, cache page = printed folio for printed 38-177,
read 2026-11-22):

1. **The underground bunker tables (printed 43-50).** Seven random tables for
   a found bunker: size, components, secondary function, accommodations,
   vehicles, condition and occupants (the survey's *Inventory* row, counted
   2026-11-22). A G.M. tool for generating a location, not a character or a
   catalog item.
2. **The seven religious enclaves (printed 53-56).** Setting lore, each a
   described community; no stat block (the survey's *Zero, and checked* list,
   2026-11-22).
3. **The Dead Zone Effect Table (printed 56-60, heading at cache `p056` line
   91).** A percentile table (roll or pick) for the nature of a Dead Zone, a
   stretch of land where life will not grow, rolled when a patrol finds one;
   an encounter-time table, not a creation-time one.
4. **The Sovietski Small Talk Table (printed 62, heading at cache `p062` line
   10).** A roll table of conversation topics for role-play.
5. **The Mad Doctor Table (printed 110-111; the item at cache `p110` line
   100, the bands on `p111`).** A percentile quirk the Vedmak Cyber-Doc rolls
   at levels 3, 6, 8, 10 and 13. Held as prose: the `Mad Doctor` ability in
   `apps/character-creator/db/add-sovietski-vedmak-cyber-doc-class.sql`
   (lines 101-102) carries every band, and the class's GM notes (line 190)
   the levels. Nothing rolls it.
6. **The Soldier's Motivation/Origins (printed 102, cache `p102` line 56).**
   An optional table of why a recruit serves beyond the draft, some results
   carrying a bonus (+1 initiative and an extra W.P. for a born fighter).
   Held as prose in the Infantry Soldier's GM notes,
   `apps/character-creator/db/~402-sovietski-soldier-wb36.sql` lines 305-309
   (the script's header says so at line 25). The bonuses are not applied.
7. **The prose chapters**: history, government, foreign relations, cities and
   towns, life in the Sovietski and the Army chapter (printed 8-43, 51-63 and
   79-86; the survey's *Inventory*), with the ranks table at 86. No catalog
   table holds setting text.

The Experience Tables (printed 224) are not a gap: each of the twelve ladders
is stored on its class.

**Related decision, named so it is not re-proposed by accident:** items 5
and 6 are creation- or level-time roll tables, the subject of this menu's
`F78`, **declined by Nate on 2026-09-16** (its outcome note, read 2026-11-22
from `git show c530a474799d9621ce1b9433dfa6ef1721d0b666:BOOK-INGEST-AUDIT.closed.md`
under `### F78`). That note records that the app already carries roll tables
of this shape (`BACKGROUND_TABLES` in `js/rules.js`, `PSIONIC_TABLE` in
`js/psionics.js`) and that a table which grants can be an ability choice
group. Neither item is proposed past that decision here.

**Proposal:** none to build. Record the seven items so the book's gaps are
numbered rather than left in a survey, and decline the finding unless a
G.M.-side random-table feature is wanted for its own sake (items 1, 3 and 4
are the only ones that would use one; 2 and 7 are lore). If item 6's bonuses
are ever wanted on the sheet, the route is the one `F78`'s note names: a
pick-one ability group on `sovietski-soldier`, a data change, not code.
**Posture:** proposal only; documentation only; no schema, no data, no code,
no new gate. **Evidence:** the pages and line numbers above were read off the
cache and the two class scripts on this branch, 2026-11-22; the counts are
`q.mjs --remote`, 2026-11-22. Whether any other book prints a bunker- or
location-generator table is **not measured**.

**Confidence:** high on the seven gaps, which are the survey's own inventory
re-read against the cache; low on whether anything should be built, which is
a product decision. **Ongoing cost:** none while declined; a random-table
feature would be a new table, a roller and a G.M. page kept for tables most
books do not print.

**A second book, added 2026-12-22 (branch
`pal/data/dead-reign-graveyard-earth-gear`):** Dead Reign Sourcebook 5:
Graveyard Earth is almost entirely G.M. random tables, and none is imported:
48 percentile tables (10 campaign setting, printed 8-9; 13 encounter, 25-31;
16 safe haven, 32-44; 8 travel, 45-53; 1 for US troops, 62-63) plus a Beggars
sub-table (47), counted in the survey's *Inventory*
(`apps/character-creator/docs/surveys/dead-reign-graveyard-earth.md`). All
are encounter- or setting-time tables of the item 1, 3 and 4 kind, none
creation-time, so `F78`'s decision does not reach them. The book's one stat
line, the claw hammer, is the only row it adds. This weakens the "most books
do not print" cost line above for the Dead Reign sourcebooks; whether the
other Dead Reign books print as many is **not measured**. Proposal unchanged.

### F148 - low - `psionic_powers` cannot express a prerequisite or a permanent I.S.P. cost

Rifts Dimension Book 3: Phase World Sourcebook prints 16 Oni Ninja Techniques
(printed 21-23), stored as `psionic_powers` rows in category `Special` by
`apps/character-creator/db/add-phase-world-sourcebook-ninja-techniques.sql`
(branch `pal/data/phase-world-sourcebook-classes`). Two things the book prints
have no column:

1. **Prerequisites.** Eleven of the 16 name one or two other techniques (or
   the Prowl skill) that must be learned first: Aura of Defense needs Inner
   Strength, Combat: Death Strike needs Combat: Dragon Leap Kick and Aura of
   Defense, and so on down a chain. The `psionic_powers` `CREATE` in
   `db/schema.sql` (lines 1072-1100, read 2026-12-01) carries name, category,
   `isp`, `isp_note`, `variant_note`, provenance, range, duration, saving
   throw, description and `min_tier`; nothing names another power. Each
   prerequisite is stored as a `Prerequisite:` sentence at the end of the row's
   description, so the wizard offers a technique whose prerequisite the
   character lacks.
2. **Permanent I.S.P. costs.** Automatic Dodge (5) and Body Hardening (15) cost
   I.S.P. lost for good when learned and nothing to use; Aura of Defense costs
   10 lost for good plus 10 per minute. `isp` is the per-use cost the sheet's
   use button spends (the column comment at line 1077-1079), so the two
   no-use-cost techniques store 0, Aura of Defense stores 10, and the permanent
   loss is carried in `isp_note` only. Nothing subtracts it from the
   character's I.S.P. pool.

Combat: Death Strike spends all I.S.P. and needs 30 held; it stores 30, the
minimum, which the existing `isp_note` convention already covers.

**Proposal:** none to build now; Nate ruled on 2026-11-30 to file the gap and
not to build the columns in the importing PR. If it is built, the shape would
be a `prerequisites` JSON list of power names and an `isp_permanent` integer on
`psionic_powers` (`schema-change`: five places), with the wizard refusing a pick
whose prerequisites are not held and the pool reduced by the permanent cost at
pick time. **Posture:** documentation only; no schema, no data, no code, no
new gate. **Evidence:** the 16 rows and their descriptions, read off the
script above and its renders of printed 21-23 on 2026-12-01; the column list
read from `db/schema.sql` the same day. How many other books' psionic or
martial-art powers print prerequisites (China 2's Chi-Gung is the likeliest)
is **not measured**.

**Confidence:** high that the two values have no column (read from the
schema); medium on whether other books would use them until someone greps
the held descriptions for `Prerequisite`. **Ongoing cost:** while declined,
none; built, two columns every psionic import fills and a pick-time check in
the wizard and in `validate-character.js`.

### F149 - low - star fighter elite training is one generic row, so a class granting it in two fighter types holds one

Rifts Dimension Book 6: The Three Galaxies prints for the FWC Air/Space Corps
(printed 80) "Select two Star Fighter Elites" beside "Select one Robot Combat
Elite". Elite training in Rifts is learned for one machine at a time. The
catalog holds robot elite training both ways, a generic `Robot Combat Elite`
and per-model `Robot Combat Elite: <model>` rows (eleven, from the Glitter Boy
to the X-500 Forager), but fighter elite training only as the generic
`Fighter Combat: Elite` (Phase World p.151). A `--remote` query on 2026-12-04,
`SELECT name FROM skills WHERE name LIKE '%Elite%'`, returned no
`Fighter Combat: Elite: <fighter>` row. So
`apps/character-creator/db/add-fwc-air-space-corps-class.sql` (branch
`pal/data/three-galaxies-classes-1`) grants the generic row once, with a note
asking the player to name the two fighter types on the sheet. The row's
`level_bonuses` apply while flying any space fighter (its note, read the same
day), so the character gets the elite bonuses in every fighter rather than in
the two the book trains, and the sheet does not say which two were chosen.

**Proposal:** add per-fighter elite rows only when a book names the fighter
types an elite is for, in the shape of the per-model robot rows
(`Fighter Combat: Elite: <fighter>`, each copying the generic row's
`level_bonuses`), and let a class that grants "two of choice" grant a pick of
two from them. The Three Galaxies names three Draygon fighters (Star Hawk,
Dragon's Fang, Nova Bomber, printed 80) that would be the first rows.
**Posture:** documentation only until taken; no schema, no code, no gate.
**Evidence:** the query above and the render of printed 80, 2026-12-04;
whether any other held class grants fighter elite in more than one type is
**not measured** (four other classes grant the generic row, by a grep of
`apps/character-creator/db/` for `name: "Fighter Combat: Elite"` the same day).

**Confidence:** high that no per-fighter row exists (the query); medium that
the generic row's scope matters at the table, since a pilot flies one fighter
at a time. **Ongoing cost:** while declined, none; taken, three or more catalog
rows per book that names fighter types, and a pick group on each class that
grants elite training by type.

### F150 - low - a creature built from random body, feet, head and power tables has no shape, so the Taursis is one row with its tables as prose

Rifts Dimension Book 10: Hades - Pits of Hell prints the Taursis (printed
44-47) as a base stat block plus four tables rolled or picked per individual:
BODY (eight animal bodies, each adding Spd, P.S. and most adding M.D.C. and
attacks), FEET (ten options, most a damage or kick bonus), HEAD (twelve
options, most a bite and a sense) and POWERS (two rolls on a twenty-entry
list, from fire breath to Master Psionic). The `creatures` table holds one
row per kind with fixed attribute dice, M.D.C., attacks and Horror Factor;
nothing composes a base row with chosen parts. So
`apps/character-creator/db/~449-hades-creatures-1.sql` (branch
`pal/data/hades-creatures-1`) stores the base figures in their columns, says
in `pools_note` that the tables add to them, and summarises all four tables
in the row's `description`. A G.M. reading the bestiary gets the base demon
and has to apply the parts by hand; the row's `combat`, `mdc` and
`stat_attacks` describe a Taursis with no body, feet, head or powers.

The same book prints two more add-on templates the survey's *Schema gaps*
names (`apps/character-creator/docs/surveys/hades.md`): customized
Netherbeasts and the Brass Guard II training package (both left out, survey
*Deliberately left*).

**Related decision, named so it is not re-proposed by accident:** the plan
importing this book carries Nate's standing ruling of 2026-12-03 that G.M.
random generators are out, and `F78` (creation-time roll tables) was
declined on 2026-09-16 (see `F147`'s account of it). A per-individual creature
template sits between the two: it is a G.M. tool, but its results are stat
changes to a catalog row, not setting colour.

**Proposal:** none to build now. If wanted, the shape would be a
`creature_parts` catalog (owner creature slug, table name, option name, and
the adds as a JSON bonus block in the shape `validateBonuses()` already reads)
with the bestiary page offering a roll or a pick per table; `schema-change`
counts a new table at nine places. **Posture:** documentation only; no
schema, no data, no code, no new gate. **Evidence:** the Taursis row in the
script above, read 2026-12-04; the table contents come from the row-5 drafts
checked against renders of printed 44-47 (the branch's commit `129596e9`).
How many other held books print a creature built from parts is **not
measured**.

**Confidence:** high that the catalog has no place for the parts (one row
per kind, read off the script's column list); low on whether it is worth
building, a product decision. **Ongoing cost:** while declined, none; built,
a new catalog table and a bestiary roller kept for a handful of creatures.

### F151 - low - customized Netherbeasts are a pick-by-budget template on two creature rows, and no table holds it

Rifts Dimension Book 10: Hades - Pits of Hell prints, on printed 99-101, the
rules a Demon Lord uses to reshape a Desert Howler or a Serpent Lion into a
war mount: two picks from an *Attributes and Physical Augmentation* list (a
Demon Lord's own mount gets three), four from a *Combat Advantage* list (six
for a Demon Lord's own), and, for Demon Lords only, a new head and body from a
list of thirteen animal looks. Several options cost two or three picks, and
each may be taken once. Most options are fixed adds to a row's own columns
(+11 Supernatural P.S., +1D6x10+55 M.D.C., +1 to +3 attacks, +2 to strike);
the rest are new attacks (claws, horns, tails) or a natural ability (wings,
tentacles, imperviousness to fire). The Pit Viper and Infernal Mastodon cannot
take it.

`apps/character-creator/db/~450-hades-creatures-2.sql` (branch
`pal/data/hades-creatures-2`) stores both animals as the wild, unmodified
beast the book says is met in the wild, says in each row's `pools_note` that
a customized mount adds to its figures, and names the tables and their pages
in its `description` without storing them. A G.M. building a Duke's mount
reads the book for the options.

It differs from `F150`'s Taursis in two ways that matter to any shape built
for either: the choices are a budget of picks with costs rather than one roll
per table, and the same template applies to two rows rather than belonging to
one. A `creature_parts` catalog as `F150` sketches would need an owner list
(or a template id two creatures point at) and a cost per option to hold this.

**Related decision, named so it is not re-proposed by accident:** `F150`
records Nate's standing ruling of 2026-12-03 that G.M. random generators are
out and `F78`'s decline of 2026-09-16; this template is not random, but it is
a G.M. build tool of the same family.

**Proposal:** none to build now; read with `F150` if either is ever taken.
**Posture:** documentation only; no schema, no data, no code, no new gate.
**Evidence:** printed 99-101 read off renders, 2026-12-04; the two rows in the
script above. How many other books print a template applied to several
creature rows is **not measured**.

**Confidence:** high that no table holds it (the `creatures` columns are one
row per kind with fixed figures); low on whether it is worth building.
**Ongoing cost:** while declined, none.

### F152 - low - a skill or psionic pick group whose size is a die roll has no shape, and the Shock Dragon's troop types roll its mutation table a different number of times

Rifts Dimension Book 11: Dyval - Hell Unleashed prints the Shock Dragon
(printed 39-42) with three counts the class keys cannot hold:

- **1D4+1 skills of choice** (Domestic, Espionage, Military, Rogue or
  Technical, +10%). A skill pick group's `choose` must be a number
  (`js/parser.js` refuses dice there), so
  `apps/character-creator/db/add-shock-dragon-class.sql` (branch
  `pal/data/dyval-classes`) offers 2, the lowest roll, and its note tells the
  player to roll and add the rest by hand.
- **1D6+1 psionic powers** on the Psionics mutation. `powers_starting_groups`
  reads `count` as a number (`js/leveling.js` sums it), so the
  script offers 7, the most the roll gives, and its note says the picker
  cannot enforce the roll. One group offers the floor and the other the
  ceiling, so neither direction is safe by default.
- **Mutations rolled twice, once or three times by troop type.** The table is
  a `rolls: 2` group (`F120`'s shape) stated once for the class, so the Magic
  Wielder's one and the Elite's three are a note. Whether a variant could
  override the group's `rolls` was **not checked**.

`F120` gave ability groups a dice count (`rolls` with `abilityRollLimit` and
`abilityGroupOwed`); skill groups and `powers_starting_groups` did not get it.

**Widened 2026-12-05 to a class's super ability count.** Rifts Dimension Book
15: Heroes of the Megaverse prints the Empowered Super Being (printed 25-33)
with two more rolled counts:

- **2, 3 or 4 super abilities**, rolled on percentile (printed 31: 01-30 two,
  31-70 three, 71-00 four). `super_abilities.abilities_starting` takes one
  number, so `apps/character-creator/db/add-empowered-super-being-class.sql`
  (branch `pal/data/heroes-of-the-megaverse-class`) offers 2, the lowest, and
  its `abilities_starting_groups` note tells the player to roll and add the
  rest by hand (ruling DB15, 2026-12-03; the option not taken was 3 or 4).
- **Every skill specialty count is a die roll** (1D4, 1D4+1 to 1D4+4), the
  same shape as the Shock Dragon's skills above; each group offers the lowest
  roll with the roll in its note.

The same `rolls`-style count would cover `abilities_starting` if built.

**Proposal:** none to build now. If wanted, the same `rolls`-style dice count
on a skill group and on a `powers_starting_groups` entry, read by the picker
the way `abilityGroupOwed` reads an ability group, and a per-variant `rolls`
if a variant cannot already override one. **Posture:** documentation only; no schema, no
data, no code, no new gate. **Evidence:** the Shock Dragon script above,
2026-12-05; the number checks read off `js/parser.js` and `js/leveling.js`
the same day. How many
other held classes print a rolled pick count is **not measured**.

**Confidence:** high that both keys take a fixed number only; low on whether it
is worth building. **Ongoing cost:** while declined, a note per class that the
player reads.

### F153 - low - a super ability's granted skills, bonuses and M.D.C. are prose, so a character who takes one gets none of them on the sheet

Rifts Dimension Book 15: Heroes of the Megaverse prints most of its 101 Random
Super Abilities as packages of numbers: Animal Powers (printed 34) gives each
animal type attribute adds, combat bonuses, an S.D.C. or M.D.C. add and
skills at a set percentage (Predatory Felines: Climbing, Gymnastics and Prowl
at 84% +1% per level); others on printed 34-43 add M.D.C., attacks per melee
or saving throws the same way.

`super_abilities` (`db/schema.sql`) has text columns only: `range`,
`duration`, `damage`, `saving_throw`, `description` and `variant_note`. So
`apps/character-creator/db/~476-heroes-of-the-megaverse-abilities-1.sql`
(branch `pal/data/heroes-of-the-megaverse-abilities-1`) stores each package
in `description`, and its header says so. `js/derive.js` reads nothing from a
super ability row (no match for `super_abilit` there, 2026-12-05), so a
character holding one shows its text and adds none of its numbers. A class
that wants an ability's numbers applied carries them itself, as an ability
option's `bonuses` (`F131` records that an ability option cannot grant a
skill either).

Many held rows from Heroes Unlimited share the shape; the survey records the
same gap (`apps/character-creator/docs/surveys/heroes-of-the-megaverse.md` ->
*Schema gaps*).

**Proposal:** none to build now. If wanted, a JSON column on
`super_abilities` in the `bonuses` shape the class keys already use, read by
`js/derive.js` for each held ability, with a per-option form for an entry
like Animal Powers whose figures depend on a choice. **Posture:**
documentation only; no schema, no data, no code, no new gate.
**Evidence:** the schema and `js/derive.js` read 2026-12-05; the script
above. How many held rows print numbers the sheet would add is **not
measured**.

**Confidence:** high that no column holds the numbers and derive reads none;
low on whether it is worth building. **Ongoing cost:** while declined, the
player adds an ability's numbers by hand from its text.

**Widened 2026-12-22 to a third system.** Dead Reign Sourcebook 7: In the
Face of Death (printed 132-139) gives its Masked Lunatic 19 super abilities,
which are packages of attribute, S.D.C., combat and skill bonuses with
penalties. `apps/character-creator/db/~756-dead-reign-in-the-face-of-death-super-abilities.sql`
(branch `pal/data/dead-reign-in-the-face-of-death-powers`) stores each package
in `description`. Two of its shapes are not in the proposal above: bonuses that
apply only during a rage or surge, and a printed rule (132) that a character
with several abilities takes the highest of duplicate bonuses while S.D.C.,
attribute bonuses, attacks and penalties add up.

### F154 - low - a super ability's granted spells, psionics and P.P.E. or I.S.P. pool are prose, so a character who takes one can cast none of them

Rifts Dimension Book 15: Heroes of the Megaverse, printed 53-60, has the
Magic and Psychic super abilities each grant a list of named spells or
psionic powers with their costs, and a P.P.E. or I.S.P. base (the Psychic
entries print `I.S.P.: M.E. attribute number x8` and the like; Magic: Death
lists every Metamorphosis spell invocation plus named spells with P.P.E.).

`super_abilities` has text columns only (`F153`), so
`apps/character-creator/db/~478-heroes-of-the-megaverse-abilities-3.sql`
(branch `pal/data/heroes-of-the-megaverse-abilities-3`) stores each list and
pool in `description`, and its header says so. The spells and psionics are
rows the catalogs already hold, but nothing links a held super ability to
them, so a character holding Psychic Healer shows the list as text, gets none
of the powers in its psionics and no I.S.P. `F153` is the same gap for skills,
bonuses and M.D.C.; this one is separate because the app does carry spells,
psionics and the two pools for a class, so the shape to copy exists.

**Proposal:** none to build now. If wanted, decide it with `F153`: the same
JSON column could carry a spell and psionic grant list and a pool formula,
read where a class's grants are read. **Posture:** documentation only; no
schema, no data, no code, no new gate. **Evidence:** the script above, its
header's *STAT COLUMNS* paragraph; `F153`'s reading of the schema and
`js/derive.js`, not re-run. How many of the batch's 35 rows grant spells or
psionics is **not counted**.

**Confidence:** high that the rows hold the grants as text only; low on
whether it is worth building. **Ongoing cost:** while declined, the player
adds the powers and the pool by hand from the ability's text.

### F155 - low - a super ability that grants more super abilities is prose, so a character who takes one gets no extra pick

Rifts Dimension Book 15: Heroes of the Megaverse, printed 70, ends its 101
Random Super Abilities with three results built on the rest of the table:
Raw Power (99%) gives Energy Expulsion plus one more power of choice from the
table and the abilities of Number 101; Multiple Powers (100%) gives a Flight
power plus one more of choice and Number 101; Universal Being (101%) is a
bundle added to either.

`apps/character-creator/db/~479-heroes-of-the-megaverse-abilities-4.sql`
(branch `pal/data/heroes-of-the-megaverse-abilities-4`) stores each as its
own row with the grants in `description`, as the book prints them. How many
super abilities a character picks comes from the class alone
(`super_abilities.abilities_starting`, read by `js/leveling.js`); nothing reads
a held ability row for more picks or for a named companion ability, so a
character who takes Raw Power is offered no Energy Expulsion, no extra pick
and no Universal Being. `F153` and `F154` are the same text-only gap for
numbers and for spells and psionics; this one is separate because what is
granted is a pick from the same table, the shape a class's
`super_abilities` block already has.

**Proposal:** none to build now. If wanted, decide it with `F153`: the same
JSON column could carry a named ability list and an added pick count, read
where a class's `super_abilities` block is read. **Posture:** documentation
only; no schema, no data, no code, no new gate. **Evidence:** the script
above; `js/leveling.js` and `js/combine.js` grepped for `super_abilities`,
2026-12-05. Whether any held row outside this book grants further abilities
is **not measured**.

**Confidence:** high that the picks come from the class only; low on whether
it is worth building. **Ongoing cost:** while declined, the player adds the
named abilities and the extra pick by hand from the ability's text.

### F156 - low - a notable NPC the book stats twice, as a Hero Avatar and as the living hero, keeps one set and the other is prose

Rifts Dimension Book 15: Heroes of the Megaverse, printed 71-83, stats each
of its Heroes of the Megaverse as a Hero Avatar of the Book of Heroes, at a
lower level, and gives the living hero's level, M.D.C., P.P.E. and attacks
beside it (the Devil Sax Man is a 7th level Avatar and a 10th level Devilkin
with 155 M.D.C. in life; the Ghoul Queen a 10th level Avatar with 1,890
M.D.C. and a 20th level goddess with 5,732).

`notable_npcs` holds one person's fixed numbers once (migration 072), so
`apps/character-creator/db/~481-heroes-of-the-megaverse-npcs-1.sql` (branch
`pal/data/heroes-of-the-megaverse-gear-npcs-1`) stores the Avatar, the form
the book's stat block is written for, and puts the living hero's figures in
`bonuses_note`, as its header says. A G.M. who copies the Ghoul Queen into a
campaign (`campaigns/:id/npcs/from-notable`) gets the Avatar's sheet; the
living goddess has to be typed in by hand. Characters carry a second body
(`characters.second_form`, migration 069, `F74`), but that is a class's
second form, not a second stat block for a catalog row.

**Proposal:** none to build now. If more books print two states of one NPC,
a second row per state (`-avatar` and `-living` slugs) needs no schema and is
the cheaper shape; decide it before the book's later NPC batches if wanted.
**Posture:** documentation only; no schema, no data, no code, no new gate.
**Evidence:** the script above and `db/schema.sql`'s `notable_npcs` block,
read 2026-12-05. How many held NPCs from other books print two states is
**not measured**.

**Confidence:** high that the second set is prose only; low on whether it is
worth building. **Ongoing cost:** while declined, a G.M. wanting the living
hero edits the copied character by hand from `bonuses_note`.

### F157 - low - a language pick cannot be frozen, so the Rifts Wild Vampire's three languages rise with level where the book holds them at second level

Rifts World Book 1: Vampire Kingdoms, printed 16, limits the Wild Vampire's
retained skills to two ancient W.P.s, one modern W.P., one piloting skill and
three languages (not literacy), all frozen at second level proficiency with no
skill bonuses, ever.

`regression.mjs` refuses any `Language: Other` group carrying `base` or
`per_level: 0` (*"and none is frozen at a flat percentage"*, written for the
Cyber-Doc's misread `+20%`), so
`apps/character-creator/db/add-rifts-wild-vampire-class.sql` (branch
`pal/data/vampire-kingdoms-vampire-classes`) stores the languages as
`{ choose: 3, from: ["Language: Other"], bonus: 5 }`: right at second level,
then rising +5% a level against the book. The W.P. and piloting groups do
carry `per_level: 0`, but nothing can say *at second level*, so their
second-level proficiency is a note and they sit at first level. The class's
`extraction_notes` record both.

**Proposal:** none to build now. If wanted, a group key naming the level a
pick is frozen at (`frozen_at: 2`) would serve both shapes, and the regression
check would then accept a language frozen by that key while still refusing a
flat `base`. **Posture:** documentation only; no schema, no data, no code, no
new gate. **Evidence:** the script above and `test/regression.mjs`'s language
check, read 2026-12-06. Whether other held classes print a skill frozen at a
level above first is **not measured**.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a player holds the three languages at the
second-level figure by hand.

**A second instance, 2026-12-06** (branch `pal/data/vampire-kingdoms-new-classes`):
the Ti-Xibalban, printed 162 of the same book, holds four human languages at
70% and says a duplicate's skills never increase.
`apps/character-creator/db/add-ti-xibalban-class.sql` stores them as
`{ choose: 4, from: ["Language: Other"], bonus: 20 }`: right at first level,
then rising with level against the book. Its other skills carry
`per_level: 0` as printed; only the language pick cannot.

### F158 - low - an MOS option carries skills only, so a special training's attribute requirements, extra issue and higher pay are prose

Rifts Sourcebook 4: Coalition Navy, printed 34-37, gives the CS Naval
Infantryman two special trainings, Naval Infantry RPA and Reconnaissance
Landing Team Commando. Each prints its own attribute requirements, its own
extra issue of equipment, and pay of 2100 credits a month against the
enlisted man's 1850.

`validateMos` in `apps/character-creator/js/parser.js` and `applyMos` in
`js/compose.js` (read 2026-12-10) read an option's `id`, `name` and `skills`
only, so
`apps/character-creator/db/add-cs-naval-infantryman-class.sql` (branch
`pal/data/coalition-navy-infantry-commando-classes`) stores the trainings as
`skills.mos` options, puts each one's attribute requirements in the note on
its Sensory Equipment entry,
keeps `starting_money` at the enlisted 1850, and carries the extra issue and
the higher pay in a special ability and GM Notes. Its `extraction_notes`
record all three. A character who takes the RPA training is not checked
against its requirements and starts with the enlisted man's money and kit.

**Proposal:** none to build now. If wanted, an option could carry
`attribute_minimums` (the shape `bonuses` already validates),
`equipment_starting` and `starting_money`, folded by `applyMos` the way a
variant's overrides are. **Posture:** documentation only; no schema, no data,
no code, no new gate. **Evidence:** the two functions and the script above,
read 2026-12-10. How many held MOS classes print a per-specialty requirement,
issue or pay is **not measured**.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a G.M. checks the training's requirements
and hands out its issue and pay by hand.

### F159 - low - a creature whose M.D.C. and P.P.E. are a share of another creature's has no shape, so the Shadow Dragon's pools are NULL

Rifts Coalition Wars: Siege on Tolkeen 3 - Sorcerers' Revenge, printed
109-112, makes a Shadow Dragon from a living dragon's own essence: its
M.D.C. and P.P.E. are each 20% of its creator's, the creator loses that
share while it is loose, and the book prints only typical ranges with no
dice (M.D.C. about 950-1100 and P.P.E. about 280-400 for an ancient
dragon's shadow).

`creatures.mdc` and `creatures.ppe` hold a roll formula that
`creatureFormulaGaps` in `apps/character-creator/js/creature-roll.js`
(read 2026-12-16) must parse, and a dice-less range such as `950-1100`
reads as a subtraction. So
`apps/character-creator/db/~545-siege-on-tolkeen-3-shadow-dragon.sql`
(branch `pal/data/siege-on-tolkeen-3-shadow-dragon`) stores both as NULL
and puts the 20% rule and the ranges in `pools_note`, as its header says. A
G.M. who rolls one gets no M.D.C. or P.P.E., and nothing links the row to the
creator whose pools it takes.

**Proposal:** none to build now. If wanted, the cheaper half is a pool
formula that accepts a plain range (`950-1100`, rolled as a uniform pick);
the share of another creature's pool would need a link column and is not
worth it for one row. **Posture:** documentation only; no schema, no data, no
code, no new gate. **Evidence:** the function and the script above, read
2026-12-16. How many held creatures print a pool as a dice-less range is
**not measured**.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a G.M. sets the shadow's M.D.C. and P.P.E.
by hand from `pools_note`.

### F160 - low - a suit of armor bought at a price within its band, or with priced options, has no shape, so every suit holds its cheapest build

Rifts Coalition Wars: Siege on Tolkeen 4 - Cyber-Knights, printed 110-112,
prints every Cyber-Knight suit's main body M.D.C. as a band tied to its price
band (the low price buys the low figure, the high price the high one), and
lists nine priced special features on 110-111 that modify a suit: extra
M.D.C. for a location at a price, main body M.D.C. at a price per point up to
the suit's printed maximum, ornamentation priced as a share of the suit, and
built-in optics priced as the item plus a fitting charge.

A `gear` row has one `mdc` and one `cost` (`db/schema.sql`, read
2026-12-16), and the sheet's inventory line in
`apps/character-sheet/sheet.js` (`itemCost` and the stat list above it, read
2026-12-16) shows `item_mdc` as one figure and the cost with a `+` when a
`cost_note` is present. So
`apps/character-creator/db/~546-siege-on-tolkeen-4-armor.sql` (branch
`pal/data/siege-on-tolkeen-4-armor`) stores the LOW end of both bands, puts
both ends and the link between them in `cost_note`, and names the feature
list in each environmental suit's description without importing it. A
character who pays the top price sees the bottom M.D.C., and an option bought
for a suit has nowhere to go.

**Proposal:** none to build now. If wanted, the cheaper half is an inventory
line's own M.D.C. override, the way a vessel already keeps `mdc_current`; a
priced option attached to a row would need a link table and is not worth it
for one book's list. **Posture:** documentation only; no schema, no data, no
code, no new gate. **Evidence:** the schema, the sheet and the script above,
read 2026-12-16. How many held armor rows print a banded M.D.C. or priced
options is **not measured**.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a G.M. reads the band and the options off
the description and sets the suit's M.D.C. by hand.

### F161 - low - an armor's mobility penalties are prose, and so is the rule that doubles them for some wearers

The same book's suits each print climb, prowl, swim and acrobatics
penalties, and three of them (Modern-Looking Medium Composite Plate,
Traditional-Looking Heavy Plate & Banded Metal, Modern-Looking Heavy
Composite Plate; printed 111-112) print them for Cyber-Knights, Juicers and
Crazies and double them for anyone else.

`gear` has no penalty column (`db/schema.sql`, read 2026-12-16) and the
sheet applies no armor penalty to a skill (`apps/character-sheet/sheet.js`
holds no penalty logic, searched 2026-12-16). So `~546-siege-on-tolkeen-4-armor.sql`
carries every penalty, and the doubling, in the suit's description. A
character in the suit shows unpenalised Prowl and Climb.

**Proposal:** none to build now. A penalty column would be the start, and
the per-wearer doubling would need the wearer's class read at render, which
is not worth it for three rows. **Posture:** documentation only; no schema,
no data, no code, no new gate. **Evidence:** the schema and the sheet above,
read 2026-12-16. How many held armor rows print a mobility penalty is **not
measured**.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a player applies the suit's penalties by
hand from its description.

### F162 - low - a notable NPC's worn armor has no shape, so a copied Cyber-Knight fights with no armor M.D.C. to spend

Rifts Coalition Wars: Siege on Tolkeen 4 - Cyber-Knights, printed 77-84,
gives each of its four knights a mortal S.D.C. body and two layers of
armor: the Cyber-Armor implanted under the skin (A.R. 16 or 17, M.D.C. by
five locations, a main body of 54 to 87) and a suit of Techno-Wizard plate
over it (180 or 300 M.D.C., its own A.R.). Lord Coake's Psi-Pony, Wild Wind,
is printed inline in his block with her own attributes, pools and attacks.

`notable_npcs` (migration 072, `db/schema.sql`, read 2026-12-16) has one
`mdc` and one `ar` for the person and no armor column, and
`campaigns/[id]/npcs/from-notable.js` (read 2026-12-16) copies a row into
`characters` with `armor` set to `[]` and `mdc_max` from that one `mdc`. So
`apps/character-creator/db/~547-siege-on-tolkeen-4-knights.sql` (branch
`pal/data/siege-on-tolkeen-4-knights`) follows the Sir Winslow Thorpe row:
`mdc` NULL, the Cyber-Armor's A.R. in `ar` and its locations in
`cybernetics`, the TW plate in `weapons_and_equipment`, and Wild Wind's whole
block in the same field. A G.M. who copies Lord Coake into a campaign gets a
character with 94 Hit Points and 72 S.D.C., no M.D.C. pool and no armor line,
and tracks 387 points of armor from the notes; the pony cannot be copied at
all.

**Proposal:** none to build now. If wanted, the cheaper half is to seed the
copy's `armor` array from a new `notable_npcs.armor` JSON column (name, A.R.,
M.D.C.), which the sheet already draws for a player character; a companion
would be a second `notable_npcs` row linked by slug in `allies`, which needs
no schema. **Posture:** documentation only; no schema, no data, no code, no
new gate. **Evidence:** the schema, the endpoint and the script above, read
2026-12-16. How many held notable NPCs carry worn armor in prose is **not
measured**.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a G.M. adds the knight's armor to the
copied character by hand from its notes.

### F163 - low - a notable NPC's commanded followers have no shape, so Elderroc's eight Stone Golems and four elementals are a line of prose in his allies

Rifts Coalition Wars: Siege on Tolkeen 5 - Shadows of Evil, printed 55-56,
puts Elderroc of the Earth in command of two Major Earth Elementals, a Plant
Elemental, two Mud Mounds and eight Stone Golems, and prints the Golems' own
figures once, in one line of his block (Horror Factor, M.D.C., I.Q.,
Supernatural P.S., P.P., Spd, attacks and damage). Blue Stone and Pure Spring
(56-59) each command Water Elementals, named in their blocks.

`notable_npcs` (migration 072, `db/schema.sql`, read 2026-12-16) has no
follower column and no link to a `creatures` row, and the catalog holds no
Rifts Stone Golem (the survey's creature diff, 2026-12-14). So
`apps/character-creator/db/~548-siege-on-tolkeen-5-boulder-ridge.sql`
(branch `pal/data/siege-on-tolkeen-5-boulder-ridge`) carries the whole
retinue, and the Golems' figures, in Elderroc's `allies`, by the plan ruling
of 2026-12-15. A G.M. who runs the ridge reads thirteen combatants off one
paragraph. The same batch's worn Techno-Wizard armor (Blue Stone, Pure
Spring, Fireheart) is `F162`'s shape, and Kravenmaw's Shadow Dragons are
`F159`'s; neither is filed again here.

**Proposal:** none to build now. If wanted, a `followers` JSON on
`notable_npcs` (count, name, optional creature slug, optional one-line
figures) would let a G.M. tool list the retinue; a follower with full figures
is better as its own `creatures` row. **Posture:** documentation only; no
schema, no data, no code, no new gate. **Evidence:** the schema and the
script above, read 2026-12-16. How many held notable NPCs name commanded
followers in prose is **not measured**.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a G.M. builds the retinue by hand from the
allies note.

### F164 - low - one stat block for two characters has no shape, so the Twins copy into a campaign as one combatant

Rifts Coalition Wars: Siege on Tolkeen 5 - Shadows of Evil, printed 85-86,
gives the White Knights' Hack and Slash one stat block: two brothers with the
same figures and the same kit, who fight together.

`notable_npcs` (migration 072, `db/schema.sql`) has one row per character
and no count, and `campaigns/[id]/npcs/from-notable.js` (read 2026-12-16)
writes one `characters` row per call, keyed by `slug`, with an optional
`name`. So `apps/character-creator/db/~549-siege-on-tolkeen-5-white-knights.sql`
(branch `pal/data/siege-on-tolkeen-5-white-knights`) carries them as one row,
`the-twins-hack-and-slash`, by the plan ruling of 2026-12-15 (not taken: two
rows with the same figures). A G.M. who copies the row gets one combatant;
the second brother is a second copy, renamed by hand. Lady White's implanted
cyber-armor and the lieutenants' worn armor in the same batch are `F162`'s
shape, and are not filed again here.

**Proposal:** none to build now. If wanted, a `count` on `notable_npcs`,
read by `from-notable.js` to write that many characters with numbered names,
would cover any printed pair or squad. **Posture:** documentation only; no
schema, no data, no code, no new gate. **Evidence:** the schema, the endpoint
and the script above, read 2026-12-16. How many held notable NPCs are one
block for several characters is **not measured**.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a G.M. copies the row twice and renames one.

### F165 - low - an intelligent weapon's own I.Q., alignment and regeneration have no shape, so Yuko's personality and its M.D.C. recovery are prose

Rifts Coalition Wars: Siege on Tolkeen 5 - Shadows of Evil, printed 76, gives
Lady White's katana Yuko a name, an I.Q., an alignment, a bond with its
bearer, a saving-throw bonus it grants, and M.D.C. that regenerates by the
hour. The Staff of Eylor's note in the same book (82) is the same shape.

`gear` (`db/schema.sql`, read 2026-12-16) holds `mdc` and `description` and
no column for a weapon's I.Q., alignment, a regeneration rate or a bonus it
grants its wielder. So
`apps/character-creator/db/~551-siege-on-tolkeen-5-magic-items.sql` (branch
`pal/data/siege-on-tolkeen-5-magic-items`) stores 1700 in `mdc` and the rest
in `description`; the sheet never applies the +1 to saves. Production holds
17 `magic` gear rows named a Rune Sword or Rune Weapon or whose description
carries an I.Q. (`q.mjs --remote`, 2026-12-16), so the shape is not this
book's alone; how many of those 17 are intelligent weapons was **not read**
row by row.

**Proposal:** none to build now. If wanted, an `intelligence` JSON on `gear`
(I.Q., alignment, regeneration per hour, wielder bonuses) read by the sheet
when the item is carried. **Posture:** documentation only; no schema, no
data, no code, no new gate. **Evidence:** the schema, the script and the
count above, read 2026-12-16.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a player adds the wielder's bonus by hand.

### F166 - low - an item with several powers, each with its own uses per day, has no shape, so the Necklace of Protection's six-a-day field is prose

Rifts Coalition Wars: Siege on Tolkeen 5 - Shadows of Evil, printed 89, gives
The Seeker's Magical Necklace of Protection four powers, one per gem: a
120 M.D.C. body field six times per 24 hours, flight and swimming (two gems
each, each once per 24 hours) and poison immunity (one gem, uses not
printed), several running at once.

`gear` (`db/schema.sql`, read 2026-12-16) has one `payload` text and one
`mdc` for the whole item, and nothing counts a use. So
`apps/character-creator/db/~551-siege-on-tolkeen-5-magic-items.sql` (branch
`pal/data/siege-on-tolkeen-5-magic-items`) puts 120 in `mdc`, the uses in
`payload` as text and the four powers in `description`. Production holds 61
`magic` gear rows whose description says per 24 hours, times per day or
times a day (`q.mjs --remote`, 2026-12-16); how many of them carry more than
one separately counted power was **not read**.

**Proposal:** none to build now. If wanted, a `powers` JSON on `gear` (name,
uses per period, duration, figures) with a per-character use counter in
inventory, reset on rest, would let the sheet track charges. **Posture:**
documentation only; no schema, no data, no code, no new gate. **Evidence:**
the schema, the script and the count above, read 2026-12-16.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a player tracks each gem's uses on paper.

### F167 - low - two vessels that fly docked as one unit have no link, so the TW Volcan Wing and Saucer are two unrelated rows and their docked figures are prose

Rifts Coalition Wars: Siege on Tolkeen 6 - Final Siege, printed 53-56, prints
the TW Volcan Wing and the Volcan Flying Saucer as one machine in two halves:
each has its own crew, `M.D.C. by Location` block and weapon list, and they
fly joined or apart. Docked, the pair moves at half the Wing's speed, uses the
Wing's bonuses and has both halves' weapons; the Saucer's Bomb Shield and
Deflector Field cover the Wing only while docked, and the Wing's
Vulcanization Mode raises a docked Saucer's weapon ranges by half. The book
gives the creation cost and spells once, for the pair.

`vehicles` (`db/schema.sql`, read 2026-12-16) has no column naming another
vessel, and `vehicle_locations` and `vehicle_weapons` hang off one slug each.
So `apps/character-creator/db/~553-siege-on-tolkeen-6-tolkeen-weapons.sql`
(branch `pal/data/siege-on-tolkeen-6-tolkeen-weapons`) writes two rows,
`tw-volcan-wing` and `tw-volcan-flying-saucer`, each naming the other in its
`description`, with the docked speed, the shared defenses and the creation
cost as prose. A character who owns the pair holds two unrelated vessels, and
nothing shows the docked unit's combined weapons or halved speed. The Book of
Magic Millipede Iron Juggernaut's detachable rear fighters, a weapon that is
itself a vessel, are the nearest held shape (survey, 2026-12-14) and were not
re-read here. How many held vessels dock or combine is **not measured**.

The same batch's Portable Bunker, an emplacement with no locomotion, is filed
as `vehicle_class` `other` with `None` in `speed_ground`, and is not filed as
a finding: `vehicle_class` is free text by design (its schema comment says so)
and production already holds five `other` rows and several book-worded
classes (`q.mjs --remote`, 2026-12-16), so the row loses nothing.

**Proposal:** none to build now. If wanted, a `docks_with` slug on `vehicles`
plus a `docked_note` the vessel view shows beside both halves would let the
sheet list the pair together. **Posture:** documentation only; no schema, no
data, no code, no new gate. **Evidence:** the schema, the script and the
count above, read 2026-12-16.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a G.M. reads the docked figures off the two
descriptions.

### F168 - low - a worn item that grants its wearer spells, a P.P.E. pool and bonuses has no shape, so the Quicksilver Mask's 177 spells and the Dynamo Armor's nine are prose

Rifts Coalition Wars: Siege on Tolkeen 6 - Final Siege prints two worn items
whose main job is to make the wearer a caster. Dynamo Armor (printed 65-66)
gives a 333 P.P.E. pool, a ley line draw of 10 P.P.E. per melee round, nine
spells cast at the wearer's level, +2 to save vs magic and +4 vs possession
and mind control, and five defects, two of them counted by a die roll of uses.
The Quicksilver Mask (printed 112-114) gives its own 250 P.P.E. store
regenerating 10 an hour, 177 spells of levels 1 to 8 cast at 8th level, a
false alignment, save bonuses, a P.B. bonus and 1D6x10+60 M.D.C.

`gear` (`db/schema.sql`, read 2026-12-16) has `mdc`, `payload` and
`description`, and no column for spells granted, a P.P.E. pool or a bonus to
the wearer. So `apps/character-creator/db/~561-siege-on-tolkeen-6-dynamo-quicksilver.sql`
(branch `pal/data/siege-on-tolkeen-6-dynamo-quicksilver`) puts the Armor's 300
main-body M.D.C. in `mdc`, both pools in `payload` as text, and every spell,
bonus and defect in `description`. A character carrying either item gets no
spell on the sheet, no P.P.E. and no save bonus. F154 records the same gap for
a super ability, F165 for an intelligent weapon's wielder bonus and F161 for
an armor's mobility penalties; none covers an item granting spells.
Production holds 8 `gear` rows (4 `magic`, 3 `weapon`, 1 `gear`) whose
description names P.P.E. and says spells, spell knowledge or can cast
(`q.mjs --remote`, 2026-12-16, a pattern count); how many of them grant the
bearer spells was **not read** row by row.

**Proposal:** none to build now. If wanted, a `grants` JSON on `gear` (spell
names resolved against `spells`, a P.P.E. pool and its recovery, save and
attribute bonuses) that the sheet applies while the item is carried, the
shape F154 proposes for super abilities. **Posture:** documentation only; no
schema, no data, no code, no new gate. **Evidence:** the schema, the script
and the count above, read 2026-12-16.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a player copies the item's spells and
bonuses onto the sheet by hand.

### F169 - low - a creature pool that grows with experience level has no shape, so the Lost One's I.S.P. is its level-one figure

Rifts Mercenaries, printed 50, prints the Lost One race's I.S.P. as 1D4x100
plus 3D6 per level of experience, in the parentheses of The Dreamer's block,
which the book offers as an optional R.C.C. A Lost One's experience level is
the same as a Mind Melter's.

`creatures.isp` holds a roll formula that `creatureFormulaGaps` in
`apps/character-creator/js/creature-roll.js` (read 2026-12-17) must parse,
and its grammar is dice, numbers and attribute names: there is no level term.
So `apps/character-creator/db/~579-mercenaries-creatures.sql` (branch
`pal/data/mercenaries-creatures`) stores `1D4x100+3D6`, the level-one figure,
and says in `pools_note` that 3D6 more comes each level. The row is
`playable`, so a G.M. who rolls a higher-level Lost One gets a level-one
pool. How many held creature rows carry a per-level pool in `pools_note` is
**not measured**.

**Proposal:** none to build now. If wanted, a level term in the creature
formula grammar (`3D6xL`, rolled once per level above the first) and a level
input where a creature is rolled. **Posture:** documentation only; no schema,
no data, no code, no new gate. **Evidence:** the function and the script
above, read 2026-12-17.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a G.M. adds the per-level I.S.P. by hand
from `pools_note`.

### F170 - low - a modified unit of a catalog vehicle has no link to its base row, so Old Glory names the Naruni Juggernaut only in its description

Rifts Merc Ops, printed 61-63, prints Old Glory, the Blue Dragoons' tank, as
a modified NE-J2 Juggernaut Heavy Hover Tank: the book gives its own
`M.D.C. by Location` block and weapon list, and says what changed from the
stock tank (main body 900 to 1100, turret 600 to 700, speed cut by 15%, the
bow rail gun and cupola laser battery replaced, missiles and a mine layer
added). The stock tank is held as `juggernaut-heavy-hover-tank` (Rifts
Mercenaries p.132-134; `q.mjs --remote`, 2026-12-17).

`vehicles` (`db/schema.sql`, read 2026-12-17) has no column naming another
vehicle as a base. So `apps/character-creator/db/~584-merc-ops-old-glory-chipwell.sql`
(branch `pal/data/merc-ops-old-glory-chipwell`) writes `old-glory` as a whole
row of its own, ruling 1 of the survey, and names the Juggernaut and every
change in its `description`. Nothing shows a reader of either row that the
other exists, and a later correction to the stock tank does not reach the
modified one. Production holds 19 `vehicles` rows whose description says
modified, souped or variant of (`q.mjs --remote`, 2026-12-17, a pattern
count); how many of them are a modified unit of another held row was **not
read** row by row.

The same batch's CAI-V50 wooden claws are 30 S.D.C. each on an M.D.C. suit,
stored as a NULL `mdc` with the figure in `mdc_note`. That is not filed:
the schema comment on `vehicle_locations.mdc` allows NULL (for a printed
formula), the note keeps the figure, and production already holds three
such S.D.C. locations on M.D.C. vehicles (`q.mjs --remote`, 2026-12-17), so
the row loses nothing a reader needs.

**Proposal:** none to build now. If wanted, a `base_slug` on `vehicles` that
the vessel view shows as a link both ways. **Posture:** documentation only;
no schema, no data, no code, no new gate. **Evidence:** the schema, the
script and the counts above, read 2026-12-17.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a reader finds the base tank by name.

### F171 - low - a body armor's M.D.C. by location has no shape, so a worn suit's helmet, arms and legs are prose and only its main body is tracked

Rifts Merc Ops, printed 153-155, prints MageFire's MA-2 TW Combat Mage Armor
and MA-7S Shining Swordsman as body armor (each Class line says so, ruling 4
of the survey) with an `M.D.C. by Location` list: head/helmet, each arm, each
leg and the main body, plus a magic Armor of Ithan layer of 50 M.D.C. that
exists only while the suit's feature is activated.

A `gear` row has one `mdc` (`db/schema.sql`, read 2026-12-17), and the
sheet's inventory line shows that one figure (`F160`). So
`apps/character-creator/db/~597-merc-ops-magefire-grenades-armor.sql`
(branch `pal/data/merc-ops-magefire-grenades-armor`) stores the main body in
`mdc` and every location, and the activated Ithan layer, in `description`. A
character whose helmet is shot away has nowhere to record it, and the
activated layer is a figure the player adds by hand. Production holds 525
`gear` rows of category `armor`; 95 carry `by location` in their description
and 13 name Armor of Ithan (`q.mjs --remote`, 2026-12-17, pattern counts).
How many more print locations in another wording was **not read**.
`vehicles` already has `vehicle_locations` (migration 048,
`docs/known-limitations.md`); body armor does not.

The batch's other gaps are filed already and not refiled: the price bands
of the Skorblades (5,000 to 20,000 credits), the Mystic Assault Glove (1 to
2 million) and the Death Ray Blaster (3 to 4 million) are `F160`'s shape,
the armors' mobility penalties are `F161`, and the TW armors' granted
spells are `F168`.

**Proposal:** none to build now. If wanted, an armor reuses the vessel
shape: location rows keyed on the gear slug, and an inventory line's own
current M.D.C. per location. **Posture:** documentation only; no schema, no
data, no code, no new gate. **Evidence:** the schema, the script and the
counts above, read 2026-12-17.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a player tracks location damage on paper
from the description.

### F172 - low - a pick group cannot be offered only to a character who chose one option of another pick, so the Pact Witch's Gift of Power abilities and major-pact bonus power are prose

Rifts Conversion Book 3: Dark Conversions, printed 172-173, gives a Witch a
pact (minor or major) and a gift (Power, Magic or Union). A Gift of Power
witch then picks FOUR abilities from eleven, and a major-pact witch picks ONE
bonus power from eight. Neither pick exists for a witch who took the other
option.

A `choose` group in `special_abilities` is always offered and always owed
(`reference/frontmatter.md` of `class-import`; `js/parser.js` grepped for a
condition key, `requires`, `only_if` or `when_chosen`, and has none,
2026-12-18). A chosen option's definition can carry `bonuses`, `magic` and
pools, which the Gift of Magic and the Gift of Union use, but not a pick group
of its own. So `apps/character-creator/db/add-pact-witch-class.sql` (branch
`pal/data/dark-conversions-witches`) lists the eleven and the eight in the
option's `description`, and its `extraction_notes` say why. A Gift of Power
witch's four abilities, and their numbers (an I.S.P. or P.P.E. pool, 200
M.D.C., +10 P.S. or P.P.), are added by hand. The Nightlands Witch in the same
batch picks only between two gifts that carry their numbers, so it is not
affected. How many held classes describe a pick inside a pick in prose was
**not measured**.

The batch's other gap is filed already and not refiled: Spell Strength has no
sheet field (`F140`'s close-out list).

**Proposal:** none to build now. If wanted, an option's definition could carry
its own `special_abilities` choose group, offered when that option is held, as
`F155` would for a super ability. **Posture:** documentation only; no schema,
no data, no code, no new gate. **Evidence:** the script, the parser grep and
the frontmatter reference above, read 2026-12-18.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a Pact Witch player records the four
abilities or the bonus power, and their numbers, by hand from the description.

### F173 - low - a robot's own attributes, attacks and combat bonuses have no shape in vehicles, so the Usurper's three robots fight from prose

Villains Unlimited, printed 206-209, prints the Usurper's Mark II Vanquisher,
Mark I Destroyer and H.D. Android as self-directed machines: each has its own
P.S., P.P. and Spd, an I.Q., a number of attacks per melee, bonuses to
initiative, strike, parry, dodge, damage and roll, a punch and kick damage
list, a critical strike range and a skill program at fixed percentages. The
same book's FVR-12B Battle-Bot and FSR-200 Sentry Robot (87-89) print the
same shape.

`vehicles` (`db/schema.sql`, read 2026-12-19) holds speed, size, S.D.C. or
M.D.C., A.R., cost and a `description`, and `vehicle_weapons` holds weapon
systems; nothing holds a machine's own attributes or combat figures, because
the vessel shape was built for a machine a pilot drives. So
`apps/character-creator/db/~651-villains-unlimited-vehicles-robots-b.sql`
(branch `pal/data/villains-unlimited-vehicles-robots-b`), like `~650-` before
it, writes every one of those figures into `description`. A G.M. running a
Vanquisher reads its attacks and bonuses out of a paragraph, and nothing can
roll its strike or count its attacks. Production holds 160 `vehicles` rows of
class `robot`, 2 of them Heroes Unlimited, and 31 of the 160 whose description says
`attacks per melee` (`q.mjs --remote`, 2026-12-19, a pattern count); how many
of the Rifts ones are autonomous rather than piloted was **not read**.

**Proposal:** none to build now. If wanted, an autonomous machine could be a
`notable_npcs` row linked to its vehicle row, using the stat block shape that
already carries attributes, attacks and `stat_attacks`. **Posture:**
documentation only; no schema, no data, no code, no new gate. **Evidence:**
the schema, the script and the counts above, read 2026-12-19.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a G.M. runs a robot from its description.

### F174 - low - a psionic power made of several separately costed abilities has one I.S.P. cost, so the sheet's use button spends Electrokinesis's lowest cost for all five

Aliens Unlimited, printed 22-23, prints Electrokinesis as five abilities, each
with its own I.S.P. cost, range and duration: Electrical Resistance 4,
Electrical Discharge 2, Electric Bolt 6, Manipulate Electrical Devices 6 and
Sense Electricity 2. A `psionic_powers` row has one `isp` integer (the per-use
cost the sheet's use button spends: `apps/character-sheet/sheet.js`,
`powerPool` and the buttons' `data-cost`, read 2026-12-19) and a free-text
`isp_note`. By Nate's ruling of 2026-12-18 the book's version went in as its own
row, `Electrokinesis (Aliens Unlimited)`, in
`apps/character-creator/db/~653-aliens-unlimited-psionics-skills.sql` (branch
`pal/data/aliens-unlimited-psionics-skills`), with the lowest cost, 2, in `isp`
and all five in `isp_note`. So pressing its use button for an Electric Bolt
takes 2 I.S.P. from the pool, not 6, and the player corrects the pool by hand.
How many held psionic rows carry more than one cost in `isp_note` was **not
measured**.

**Proposal:** none to build now. If wanted, a power's abilities could be a JSON
list of `{name, isp}` on `psionic_powers` (`schema-change`: five places), with
the sheet drawing one use button per ability. **Posture:** documentation only;
no schema, no data, no code, no new gate. **Evidence:** the script above, its
render of printed 22-23, and `sheet.js`, read 2026-12-19.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a player spending a costlier ability adjusts
the I.S.P. pool by hand.

### F175 - low - a playable alien race chosen under a Heroes Unlimited power category has no home but a creature row the creator does not read, so a player cannot build an Axolotl

Aliens Unlimited prints 87 alien races, each an optional player race: attribute
dice, hit points and S.D.C., natural abilities, and a power category the race
fixes or limits (the Cameroon has Shrink and Item Reduction and nothing else;
the Sorinam may take only Physical Training, Hardware, Bionics or Magic). Heroes
Unlimited builds a character from a race plus a power category, not from an
R.C.C. and an O.C.C., and the creator has no race step for that game. By Nate's
ruling of 2026-12-18 the races go in as `creatures` rows, `playable` 1,
`category` `alien`, with the power category written into `occ_note`; the first
batch is `apps/character-creator/db/~662-aliens-unlimited-races-amphibian.sql`
(branch `pal/data/aliens-unlimited-races-amphibian`, 7 races, printed 52-60).

What reads a creature row (grep of `apps/` and `functions/`, 2026-12-19): the
Codex (`functions/api/character-creator/codex.js`, and `apps/codex/codex.js`,
which only labels a row `playable`), the catalog editor
(`js/catalog-fields.js`, where `playable` is the checkbox "Optional player
race"), and the G.M.'s roll of creatures into a campaign
(`js/creature-roll.js`, `js/npc-sheets.js`). The character wizard reads
`imported_classes`, never `creatures`, and nothing reads `playable` as anything
but a label. So a player who wants an Axolotl hero gets no attribute dice, no
amphibian swimming or soak rule and no limit on power category from the app;
the G.M. reads them off the Codex. Production holds 3 `heroes-unlimited`
creature rows with `playable` 1 before this batch (and 276 `rifts`, 29
`palladium-fantasy`, 9 `nightbane`; `q.mjs --remote`, 2026-12-19); the Rifts
ones mostly also have an R.C.C. class, which was **not counted**.

**Proposal:** none to build now. If wanted, a Heroes Unlimited character could
take a race step that reads a `playable` creature row for attribute dice, pools
and natural abilities and an allowed-power-category list (a new column or a
parsed `occ_note`), ahead of the power category step. The option not taken by
the ruling was 87 R.C.C. classes, which the blocks cannot fill (no skills, no
O.C.C. pairing). **Posture:** documentation only; no schema, no data, no code,
no new gate. **Evidence:** the script and the grep above, read 2026-12-19.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, every Aliens Unlimited race is a G.M.'s
reference in the Codex, and a player builds an alien hero by hand.

### F176 - low - a weapon modification or special ammunition priced against the weapon it is bought for has no shape, so Aliens Unlimited's advanced weapon features and special rounds are not rows

Aliens Unlimited prints three kinds of priced add-on in its equipment section,
each meaning nothing without a weapon to fit it to:

- **Special ammunition** (printed 180): six kinds (exploding mercury tipped,
  exploding plastique tipped, hollow point, Glaser, armor piercing, microjet),
  each with a damage change and a price per 100 rounds that differs by weapon
  class (pistol, rifle, shotgun slug), and some with a jam or detonation
  chance on burst fire.
- **Advanced weapon features** (printed 181-182): six modifications, among
  them Weapon Balancing (its heading falls in a welded part of cache p182; ACE
  names it), Mercury Bead Recoil Diminishers (+1 to strike on bursts), Ammunition
  Caliber Expansion (-2 to strike unless a balancing feature is also fitted,
  20% burst jam), Additional Ammunition Capacity (four priced levels, belt
  feed among them) and the H&M Microcomps and HUD Feed targeting systems (+1 to
  +3 to strike by fire mode, each excluding every other feature but ACE).
  Unless an entry says otherwise, none may go on shotguns, machineguns,
  mini-guns, rail guns or plasma ejectors.
- **Gel pellet ammunition, fuel packs and plasma ejector fuel canisters**
  (printed 183): a refill priced by pistol or rifle, doubled for a backpack.

A `gear` row is one item with one `damage`, `cost` and `payload`
(`db/schema.sql`, read 2026-12-20), and a `character_items` line carries an
`enchantments` list and `ammo_current` but nothing that adds a bonus, a
damage change or a capacity to the carried weapon. As separate rows these
entries would have no damage or price of their own to store (the price
depends on the weapon class) and nothing to attach to; by Nate's ruling of
2026-12-18 they are left, with the gap filed here. The weapons themselves
shipped in `apps/character-creator/db/~675-aliens-unlimited-firearms.sql` and
`~676-aliens-unlimited-bows-incendiary-cold.sql` (branch
`pal/data/aliens-unlimited-bows-incendiary-cold`), and the refill prices
already printed in a weapon's own entry (the Dragon Pistol's and Rifle's) ride
in that row's `cost_note`. `F160` is the armor half of the same shape (priced
options on a suit); this book's armor special features, in a later batch, are
the same gap again.

**Proposal:** none to build now. If wanted, the shape that matches the
enchantments precedent is a `weapon_mods` catalog (name, allowed weapon
classes, price by class, bonuses in the block shape `validateBonuses()`
reads, exclusions) and a JSON list of mod slugs on the `character_items`
line, as `enchantments` is; `schema-change` counts a new table at nine
places. **Posture:** documentation only; no schema, no data, no code, no new
gate. **Evidence:** the schema and the two scripts above, and the cache text
of printed 180-183, read 2026-12-20. How many other held books print priced
weapon modifications or per-class special ammunition is **not measured**.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a player who buys a modification or special
rounds notes them on the inventory line and applies the bonus by hand.

### F177 - low - a vehicle location's own A.R. has no column, and a note beside a printed S.D.C. is never shown, so an Aliens Unlimited spacecraft turret's A.R. is invisible in the Codex and on the sheet

Aliens Unlimited's spacecraft packages (printed 203) put every weapon in a
light, medium or heavy armored turret, and each turret class prints its own
A.R. and S.D.C. (A.R. 12 and 100, A.R. 13 and 200, A.R. 15 and 300), apart
from the ship's own A.R. `vehicle_locations` has `location`, `mdc`,
`mdc_note` and `ordinal` and no A.R. (`db/schema.sql`, read 2026-12-20), so
`apps/character-creator/db/~684-aliens-unlimited-spacecraft.sql` (branch
`pal/data/aliens-unlimited-spacecraft`) stores the turret's S.D.C. in `mdc`
and its A.R. in `mdc_note`. Both readers show `mdc_note` only when `mdc` is
NULL: `locationsHtml` in `apps/codex/codex.js` and `vesselLocationHtml` in
`apps/character-sheet/sheet.js`, read 2026-12-20. A note beside a printed
number is therefore stored and never displayed. The batch works around it by
repeating each turret's A.R. in the ship's `description`. No earlier data
script puts an A.R. in a location's `mdc_note` (a grep of
`apps/character-creator/db/` for `'A.R. <n>` found only creature and magic
item rows, 2026-12-20), so this is the first row the gap touches.

**Proposal:** none to build now. The smaller fix is display only: show
`mdc_note` beside `mdc` when both are set, in the two functions above. The
larger is an `ar` column on `vehicle_locations` (`schema-change` counts a
column at five places), which `vessel-sql.mjs` would then write.
**Posture:** documentation only; no schema, no code, no new gate.
**Evidence:** the schema, the two functions and the data script above, read
2026-12-20. How many held books print a per-location A.R. for an S.D.C.
vehicle is **not measured**.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a location's A.R. has to be repeated in its
vehicle's description to be seen.

### F178 - medium - a skill tagged for other games is not offered to a Dead Reign character, so 17 of the 22 skills Dead Reign prints its own percentage for cannot be picked outside a class grant

`catalogFor` in `apps/character-creator/app.js` (read 2026-12-21) offers a
skill when its `skills.systems` is NULL, names the character's game, or a
class `only` list names it (`namedByOnly`). `ALSO_SEES` in
`apps/character-creator/js/class-keys.js` lets a Dead Reign character see
Heroes Unlimited and Nightbane gear and creatures, and its comment says it
does not reach skills. A `skill_system_bases` row for a game says that game
prints the skill, and nothing reads it as membership.

Production, `--remote` 2026-12-21: of 539 skills, 92 carry NULL `systems`, 11
name `dead-reign` (`~685-dead-reign-new-skills.sql`) and 436 name other games
only. Of the 22 skills given a `dead-reign` base in
`apps/character-creator/db/~686-dead-reign-skill-bases-a.sql` (branch
`pal/data/dead-reign-skill-bases-a`), 17 name other games only, among them
Automotive Mechanics, Basic Mechanics, Computer Repair, Radio: Basic and
Locksmith (`["rifts","nightbane","heroes-unlimited"]`); the other 5 are NULL.
The 61 Communication-to-Military names that equal the catalog base row and
got no row were not counted. So the Dead Reign skill list, which p.189 says is
the whole game's list, is offered only where a class grant names the skill;
an Elective or Secondary pick cannot reach it. The same holds for any game
added to `GAME_SYSTEMS` whose book reuses older skill names (Beyond the
Supernatural, Ninjas & Superspies, Splicers): **not measured**.

**Proposal:** none chosen. Three shapes: (a) a data script per book adding its
game to `skills.systems` for every skill its list prints (data only, but
hundreds of `UPDATE`s across books and a rule for who keeps the list); (b) a
skills entry in `ALSO_SEES`, which over-offers every HU and Nightbane skill the
book does not print; (c) `catalogFor` treating a `skill_system_bases` row for
the character's game as membership, which needs a row for the skills whose
figure equals the catalog's too. **Posture:** documentation only; no schema,
no data, no code, no new gate. **Evidence:** the two functions and the queries
above.

**Confidence:** high on the mechanism (read, and the `systems` values
queried); the picker was not driven in a browser, because no Dead Reign class
exists yet. **Ongoing cost:** while open, the Dead Reign bases shipped by this
book's skill rows reach a character only through a class that names the
skill.

**Taken, 2026-12-22 (branch `pal/audit/book-ingest-audit-f178-skill-tags`),
shape (a), and the Dead Reign half was already done.** This branch adds no data
script, because the work landed between the finding and the taking.
`~693-dead-reign-skill-tags.sql` (branch `pal/data/dead-reign-skill-tags`,
applied `--remote` 2026-12-22 03:51 UTC by `data_script_runs`) appended
`dead-reign` to every held skill on the book's list, the names equal to the
catalog's figures included. The posture above, documentation only, is what this
branch keeps to.

- **Corrected premises, `--remote` 2026-12-22.** The skills table holds 566
  rows: 92 with `systems` NULL and 177 naming `dead-reign`. Of the 51 skills
  with a `dead-reign` base, none is out of reach. A Dead Reign class exists only
  on the open branch `pal/data/dead-reign-endless-dead-packages`, not in
  production.
- **Checked against the book, not the script.** The list on p.192-195 was read
  again out of the cache and matched by name: 163 of its skills are tagged, 52
  are NULL, and one catalog row is neither, `No Hand to Hand Combat Skill`
  (`["rifts"]`). `~693` leaves that one out on purpose: it is the absence of a
  skill, and its row carries no bonus or note.
- **Driven in the picker.** A clean build of the repo gives production's counts
  (566, 177, 92), so a rebuild keeps the tag. With that branch's Wheelman and
  Trucker loaded locally, the secondary list offers 269 skills (177 + 92).
  Computer Repair and Locksmith can be taken as related picks, at Dead Reign's
  30% and 35%, and `W.P. Bola`, `W.P. Net` and the Nightbane geomancy lore,
  none of them on the Dead Reign list, are not offered.

**The other games have the same gap, and each has a queued row that closes it.**
Held skills on each book's own list, matched by name through its survey's
renames, `--remote` 2026-12-22:

| game | on the list and held | tagged | NULL | not offered | closed by |
|---|---|---|---|---|---|
| Splicers (p.187-188) | 145 | 36 | 51 | 58 | plan `sys-13-splicers` rows 3-6 (p.195-206) |
| Ninjas & Superspies (p.36) | 119 | 15 | 43 | 61 | plan `sys-14-ninjas-and-superspies` rows 3-4 |
| Beyond the Supernatural (p.30-31) | 108 | 25 | 48 | 35 | plan `sys-16-bts` rows 3-4 (p.37-42) |

Of the 79 skills with a `ninjas-and-superspies` base, 45 are not offered yet;
for the other two games it is none. Nothing is written here for the three,
because a second script would duplicate those rows. The rule for who keeps the
list is the one those plans already follow: the row that imports a book's skill
list tags the held ones.

### F179 - low - a creature that fights as a base type rolled on percentile has no shape, so a rolled Pretty Zombie copies into a campaign with no attacks and no combat bonuses

Dead Reign Sourcebook 1: Civilization Gone, printed 43, gives the Pretty
Zombie no attacks of its own: its attacks per melee, damage and bonuses are
those of a base type rolled on percentile, 01-70 Sloucher, 71-85 Fast Attack
Zombie, 86-00 Flesh-Eating Zombie, all three statted in the core Dead Reign
RPG.

`creatures.combat` is one JSON object and `stat_attacks` rows hang off one
`owner_slug`; nothing on a creature row names another creature or a d100
table of them. So `apps/character-creator/db/~687-dead-reign-civilization-gone-zombies.sql`
(branch `pal/data/dead-reign-civilization-gone-zombies`) stores the
Pretty Zombie with `combat` NULL and no `stat_attacks` rows, and puts the
d100 table in `bonuses_note`. `from-creature.js` in
`functions/api/character-creator/campaigns/[id]/npcs/` (read 2026-12-21)
writes `combat` as `{}` for a NULL and lists only the creature's own attacks,
so the copied N.P.C. has neither, and the table reaches the G.M. only as the
note's prose. The three base types are not held in production either
(no core Dead Reign zombie on 2026-12-21, per the script's header), so a link
would have nothing to point at yet. How many held creatures say "as its base
type" in a note is **not measured**.

**Proposal:** none to build now. If wanted, a `base_of` table (creature slug,
d100 range, base creature slug) read by `from-creature.js` to roll the base
and copy its `combat` and attacks, once the core zombies are held.
**Posture:** documentation only; no schema, no data, no code, no new gate.
**Evidence:** the script and the endpoint above, read 2026-12-21; reasoned
from the code, not driven in a browser.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a G.M. rolls the base type and copies its
attacks by hand.

### F180 - low - a creature whose percentile type table changes its attacks, bonuses and S.D.C. has no shape, so a copied Multi-Zombie fights as its base block whatever type was rolled

Dead Reign Sourcebook 3: Endless Dead, printed 10, rolls a Multi-Zombie's type
on percentile: six rows (Double, Triple, Octopus and Hydra Sloucher,
Multi-Crawler, Sloucher and Crawler Combo), each changing the block's attacks
per melee, its Perception, initiative, strike and entangle bonuses, its Horror
Factor and, for two of them, its Main Body S.D.C. The Fused Zombie (printed 9)
scales the same way by count: +1D4 attacks and +1 strike and entangle for each
body fused in past two.

`creatures.combat` is one JSON object and `stat_attacks` rows hang off one
`owner_slug`; no creature column holds a table of variants or a per-body
increment. So `apps/character-creator/db/~697-dead-reign-endless-dead-zombies-a.sql`
(branch `pal/data/dead-reign-endless-dead-zombies-a`) stores the Multi-Zombie
with `combat` `{"attacks":4}` and the six types as prose in `description`, and
the Fused Zombie at its two-body figures with the increment in `bonuses_note`.
`from-creature.js` in `functions/api/character-creator/campaigns/[id]/npcs/`
(read 2026-12-21) copies `combat` as stored, so a Hydra Sloucher copied into a
campaign fights with 4 attacks and none of its +2 initiative, +2 strike or
extra S.D.C. A neighbour of `F179` (a base type rolled on percentile), not the
same gap: there the creature has no combat of its own; here it has one, and the
roll modifies it. How many held creatures carry a type table in prose is **not
measured**.

**Proposal:** none to build now. If wanted, a `creature_variants` table
(creature slug, d100 range, name, a `combat` delta, an S.D.C. delta) read by
`from-creature.js` to roll the type and merge the delta, which could also carry
`F179`'s base-type link.
**Posture:** documentation only; no schema, no data, no code, no new gate.
**Evidence:** the script and the endpoint above, read 2026-12-21; reasoned
from the code, not driven in a browser.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a G.M. reads the rolled type off the
description and adjusts the copied N.P.C. by hand.

### F181 - low - a game's own sub-skill figures and physical-skill bonuses have no per-system home, so Beyond the Supernatural's Acrobatics and Gymnastics keep the Rifts figures

Beyond the Supernatural (1st edition), printed 36, gives Acrobatics and
Gymnastics no single percentage: each lists its abilities with a figure of
their own (Acrobatics reads Sense of Balance 60% +5%, Climb Rope 80% +2%,
Climbing 40% +4% among others, off the OCR cache p019; not render-checked),
plus attribute and combat bonuses. The held rows are base 30, per-level 5,
with the sub-skills as "varies" in `note` and the bonuses in `skills.bonuses`
(`--local`, 2026-12-22).

`skill_system_bases` (migration 061, F83; `db/schema.sql`) holds one `base`,
one `per_level` and a W.P.'s `level_bonuses` per skill and game, and its CHECK
refuses a row carrying only a `note`. It has no `bonuses` column, so a
physical skill whose bonuses differ in one game cannot say so. So
`apps/character-creator/db/~708-beyond-the-supernatural-skills-27-36.sql`
(branch `pal/data/beyond-the-supernatural-skills-27-36`) gives the two no
row, and a Beyond the Supernatural character taking either shows the Rifts
base 30% and the Rifts bonuses. Whether any other physical skill on printed
35-37 prints bonuses that differ from the held row is **not measured**: the
batch compared `base` and `per_level` only.

**Proposal:** none chosen. Either (a) a `bonuses` column on
`skill_system_bases`, with the sub-skills as a `note` that the CHECK admits
alone, or (b) leave the two at the Rifts figures and let a class note carry
the book's. **Posture:** documentation only; no schema, no data, no code, no
new gate. **Evidence:** the schema and the held rows above; the book's
figures from OCR, not a render.

**Confidence:** high on the mechanism; medium on the figures until a render.
**Ongoing cost:** while open, two skills show another game's figures to a
Beyond the Supernatural character.

### F182 - low - a skill whose combat progression applies only to a character with no Hand to Hand skill has no shape, so Parkour's level 1-10 fighting progression is prose

Dead Reign Sourcebook 7: In the Face of Death, printed 102-103, gives Parkour
a fighting progression of its own for a character who has no Hand to Hand
skill: one attack and 4 non-combat actions at level 1, more non-combat actions
at 3, 6 and 10, +1 attack at 8, with roll, dodge, strike and entangle bonuses
on the way. A character who has a Hand to Hand skill gets none of it; Parkour
then stacks with that style instead. Zombie Survival Training (103-106) adds
+1 melee attack against zombies only and +2 non-combat melee actions to evade.

`level_bonuses` (migration 025) applies every entry at or below the
character's level unconditionally (`levelGrants` in
`apps/character-creator/js/combine.js`, read 2026-12-22), and an entry with
`applies_when` is totalled for display by `skillConditionalBonuses` and never
summed. Nothing reads whether the character holds a Hand to Hand skill, and no
key counts non-combat actions. So
`apps/character-creator/db/~701-dead-reign-in-the-face-of-death-skills.sql`
(branch `pal/data/dead-reign-in-the-face-of-death-skills`) puts the whole
progression in each row's `note`, and a character who takes Parkour gets none
of it on the sheet. The dice bonuses beside it (+1D6 S.D.C., +1D6 Spd) are the
known skill-dice limit (`apps/character-creator/docs/catalog.md`), not this
finding. How many held skills print a no-Hand-to-Hand progression is **not
measured**.

**Proposal:** none to build now. If wanted, an `applies_when` value the
combiner understands, such as `no hand to hand`, whose entries derive.js sums
only when the character has no Hand to Hand skill, plus a non-combat actions
key. **Posture:** documentation only; no schema, no data, no code, no new gate.
**Evidence:** the two functions and the data script above, read 2026-12-22;
reasoned from the code, not driven in a browser (no Dead Reign class exists
to pick the skill through).

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a Parkour character without a Hand to Hand
skill reads the progression off the skill's note.

### F183 - low - a Morphus table reached by G.M. choice has no way into the generator, so Nightlands' Mineral and Plant Life tables are held and no character can take an entry from them

Nightbane World Book Two: Nightlands, printed 141-142, prints two new Morphus
tables, Mineral and Plant Life, and names no core roll that leads to either.
Nate ruled on 2026-12-20 that they are reached by G.M. choice only, never
rolled by default (the `nightbane-nightlands` survey, *Rulings*).
`apps/character-creator/db/~710-nightbane-nightlands-morphus.sql` (branch
`pal/data/nightbane-nightlands-talent-morphus`) holds their 18 rows with no
`routes` on any core row and the ruling in each intro row's `route_rule`.

`apps/character-creator/js/morphus.js` (read 2026-12-22) starts every Morphus
at `MORPHUS_START`, the Appearance table, and queues only the tables a resolved
row's `routes` names (`childrenOf`). `route_rule` is prose for people; nothing
in the generator reads it. So a table no row routes to is never offered, and
there is no step at which a player or G.M. can open one by choice. The rows
reach the Codex's catalog and nothing else. The same will hold for any later
table ruled reachable by G.M. choice.

**Extended 2026-12-24:** Nightbane Survival Guide (printed 69) lets a player
roll on its Aquatic Animal Form table in place of the core Animal Form table.
That is the player's choice, not the G.M.'s, and no core roll leads there
either. The table and the five it routes to, 42 rows in
`apps/character-creator/db/~821-nightbane-survival-guide-morphus-aquatic.sql`,
are held the same way. A step built for this finding has to offer a substitute
for a pending table as well as an extra one, and F217 has to be taken with it
or before it.

**Extended again 2026-12-24:** the same book's Biomechanical: Aquatic and
Biomechanical III tables (printed 82-85) are the player's or G.M.'s choice in
place of the core Biomechanical table (printed 69). Their 22 rows, in
`apps/character-creator/db/~832-nightbane-survival-guide-morphus-artificial.sql`,
are held the same way: a core result that calls for Biomechanical offers only
the core table.

**Extended again 2026-12-25:** the same book's Mineral II and Stigmata III
tables (printed 93-96) are the same choice in place of Nightlands' Mineral and
the core Stigmata tables (printed 69). Their 22 rows, in
`apps/character-creator/db/~863-nightbane-survival-guide-morphus-infernal.sql`,
are held the same way.

**Extended again 2026-12-25:** the same book's Unnatural Appendages & Limbs and
Unusual Facial Features II tables (printed 97-99) are the same choice in place
of the core Unnatural Limbs and Unusual Facial Features tables (printed 69).
Their 21 rows, in
`apps/character-creator/db/~881-nightbane-survival-guide-morphus-undead.sql`,
are held the same way.

**Extended again 2026-12-25:** the same book's Alien Shape Table II (printed
72-73) is the same choice in place of the core Alien Shape table (printed 69).
Its 13 rows, in
`apps/character-creator/db/~894-nightbane-survival-guide-morphus-alien.sql`,
are held the same way.

**Proposal:** none chosen. Two shapes: (a) an optional step after the queue
empties, offering any table whose intro row says G.M. choice, flagged in the
row (a column, `schema-change`) rather than parsed from `route_rule`; (b) a
G.M.-only "add a result from any table" control on the generator, reusing
`entriesFor` with no origin. **Posture:** documentation only; no schema, no
data, no code, no new gate. **Evidence:** the generator above and the
script's read-back `no row routes anywhere` (0, `--local` 2026-12-22); reasoned
from the code, not driven in a browser.

**Confidence:** high on the mechanism. **Ongoing cost:** while open, a G.M.
who wants a Mineral or Plant Life Morphus records it by hand outside the
generator.

### F184 - low - a skill whose percentage depends on how it was taken has one base, so Mystic China's Chinese Language & Literacy holds its O.C.C. stage for every character

Mystic China, printed 11, prints Chinese Language & Literacy in four stages:
Stage 1 at 40% +5% when taken as a secondary skill, Stage 2 at 55% +5% as an
O.C.C. skill or for a native speaker, Stages 3 and 4 at 60% +5% once a
qualifying lore skill is also held. A `skills` row has one `base` and one
`per_level`, and `skill_system_bases` varies them by game, not by how the
character took the skill. So
`apps/character-creator/db/~706-mystic-china-skills.sql` (branch
`pal/data/mystic-china-skills`) stores Stage 2 as the base and the other three
stages in the row's `note`. A character who takes it as a secondary skill is
shown 55% where the book gives 40%, and nothing advances a character to
Stage 3 or 4. How many other held skills print a secondary-skill or staged
figure is **not measured**.

**Proposal:** none to build now. If wanted, an optional per-row override keyed
on the grant kind (O.C.C., related, secondary), read where `skill-base.js`
resolves a base, with the stages beyond as a note.
**Posture:** documentation only; no schema, no data, no code, no new gate.
**Evidence:** the script above and `apps/character-creator/js/skill-base.js`,
read 2026-12-22; reasoned from the code, not driven in a browser.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a player taking it as a secondary skill
corrects the percentage by hand.

### F185 - low - a level bonus the player chooses among has no shape, so W.P. Weapon Improvisation's strike-or-parry and throw-or-entangle bonuses are notes the sheet never adds

Mystic China, printed 13, gives W.P. Weapon Improvisation a first-level bonus
of the player's choice (+1 to strike, parry, damage, entangle or throw) and,
at later levels, "+1 to strike or parry" and "+1 to throw or entangle". A
`level_bonuses` entry is either a fixed `combat` object under an
`applies_when` condition, which `skillConditionalBonuses` in
`apps/character-creator/js/combine.js` totals, or a `note`, which
`skillLevelNotes` lists as text; nothing records a choice. So
`apps/character-creator/db/~706-mystic-china-skills.sql` (branch
`pal/data/mystic-china-skills`) stores the fixed damage bonuses as
`combat` and every choice as a `note`, and the sheet totals only the damage.
Whether any other held W.P. prints a choice of bonus is **not measured**.

**Proposal:** none to build now. If wanted, a `choose` key on a level entry
(the options and the count) settled once per character and stored with its
skills, the way a banked pick is.
**Posture:** documentation only; no schema, no data, no code, no new gate.
**Evidence:** the script and `combine.js` above, read 2026-12-22; reasoned
from the code, not driven in a browser.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a player adds the chosen bonuses by hand.

### F186 - low - a situational G.M. rule (a terrain penalty, a mounted bonus, a climate's zombie mix) has no home, so ten of Graveyard Earth's small rules are left in the book

Dead Reign Sourcebook 5: Graveyard Earth closed out on 2026-12-22 (branch
`pal/data/dead-reign-graveyard-earth-gear`) with one row imported, the claw
hammer (`claw-hammer-dr`, printed 56). The survey's *Rules it adds or
changes* (`apps/character-creator/docs/surveys/dead-reign-graveyard-earth.md`)
lists eleven small rules the book adds to the core (its twelfth item, the
random tables, is `F147`); one is the hammer, and the other ten are situational G.M. rules with no column or table to hold
them:

1. Bug Boys and Worm Meat zombies are more common in hot, humid regions, and
   Sewer Crawlers and Floaters are found in swamps and rivers (printed 15).
2. Most zombies cannot swim; named types can (printed 41).
3. A sword or club blow to a zombie's head from horseback does +1D6 damage
   (printed 44).
4. Walking pace over uneven ground is about 4 mph (printed 46).
5. Each car problem carries a run time and a repair time (printed 47).
6. A bent airframe is -15% to piloting; repairs are gated on Basic Mechanics
   or Aircraft Mechanics (printed 49-50).
7. Pilot skill penalties by runway state, -10% to -70% (printed 50).
8. A burning vessel that explodes does 4D6x10 to every vessel within 2,000
   feet; a drifting container is -15% to piloting (printed 51).
9. Dropping from a tree onto a zombie: 1D20, 11 or higher knocks it down,
   with graded penalties for a bad landing (printed 55).
10. 1D4x10% of an aircraft's passengers survive a crash (printed 64).

None is a character's own bonus, so none belongs in a class's `bonuses`
(which apply unconditionally); none is a creature's or an item's stat. The
nearest held shapes are `special_abilities` prose on a class and a gear
row's `description`, and none of these rules belongs to either. Rule 3 is the
one a sheet could use, as a mounted-combat note, if the sheet ever gains one.
Whether other books' situational rules were dropped the same way is **not
measured**.

**Proposal:** none to build. Record the gap so a later session does not look
for a missing column, and decline unless a G.M. rules reference page is
wanted for its own sake. **Posture:** documentation only; no schema, no data,
no code, no new gate. **Evidence:** the survey's list, read 2026-12-22; the
pages were not re-read for this finding.

**Confidence:** high that nothing holds these; low on whether anything should.
**Ongoing cost:** none while declined; a G.M. reads them in the book.

### F187 - low - an organisation whose members add the same skills and bonuses to any O.C.C. has no shape, so the Dead Rat is one NPC row and a player cannot join the gang

Dead Reign Sourcebook 6: Hell Followed (printed 63-66) lets a character of
any O.C.C. be a Dead Rat, and gives every member the same additions: the
skills Radio: Basic, Chainsaw Combat, W.P. Blunt and Secret Sign Language, and
flat bonuses to Perception, initiative, disarm, bat and chainsaw damage and
saves vs Horror Factor. `combineClasses` in
`apps/character-creator/js/combine.js` joins one race with one occupation, and
nothing adds a third block over the pair. So
`apps/character-creator/db/~753-dead-reign-hell-followed-npcs-a.sql` (branch
`pal/data/dead-reign-hell-followed-npcs-a`) stores a generic `dead-rat` row in
`notable_npcs`: a G.M. can read what to add, and a player whose character joins
the gang gets none of it on the sheet unless it is entered by hand.

**Related decision, named so it is not re-proposed by accident:** the plan
importing this book took, on Nate's "yes to all recommendations" of
2026-12-20, the Dead Rat as a generic NPC and not as a class or a template.
`F150` is the creature half of the same gap, and names the Brass Guard II
training package of Rifts Dimension Book 10: Hades as another left-out add-on.

**Proposal:** none to build now. If wanted, the shape would be a small catalog
of memberships, each with skill grants and a `bonuses` block of the kind
`validateBonuses()` already reads, that a character holds beside its race and
occupation. **Posture:** documentation only; no schema, no data, no code, no
new gate. **Evidence:** cache pages of printed 64-66 read 2026-12-22, and the
composer's signature read the same day; no character was driven in a browser.
How many other held books print an add-on over any O.C.C. is **not
measured**.

**Confidence:** high that nothing holds it; low on whether it is worth
building, a product decision. **Ongoing cost:** while declined, none; built, a
new catalog and a step in composition, kept for a handful of organisations.

### F188 - low - a vehicle's own handling bonuses to its driver's skill have no shape, so Dead Reign's motorcycles keep theirs in the description and the sheet never adds them

Dead Reign (printed 122) gives each named motorcycle percentages that change
its rider's skill: the Suzuki Hayabusa +15% to high speed maneuvering, +5 to
stunt riding (-5% with a passenger) and +5% on stability rolls, the Kawasaki
Ninja 650R and Buell 1125R their own, and every bike -10% to the piloting
skill per 50 lbs over its cargo limit. `vehicles` (`db/schema.sql`, read
2026-12-22) has no bonus column; the only one in the vessel shape is
`vehicle_weapons.bonus`, which belongs to a weapon system. So
`apps/character-creator/db/~761-dead-reign-two-wheelers-a.sql` (branch
`pal/data/dead-reign-two-wheelers-a`) writes the figures into `description`,
and a player adds them by hand when rolling.

It is not one book's shape: 90 production `vehicles` rows from 87 distinct
`source_book` values, Rifts and Heroes Unlimited, have a description that
matches a percentage "to" something followed by "pilot" or "maneuver"
(`q.mjs --remote`, 2026-12-22, a loose pattern count; the rows were not read
one by one). `F173` is the neighbouring gap, a self-directed machine's own
attacks and combat bonuses; this one is a change to the driver's skill.

**Proposal:** none to build now. If wanted, the smaller shape is a printed
`handling` text column shown beside speed (`schema-change` counts a column at
five places); adding the figures to a skill is larger, because most apply only
to one kind of maneuver. **Posture:** documentation only; no schema, no code,
no new gate. **Evidence:** the schema, the data script and the count above,
read 2026-12-22; no character was driven in a browser.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a player reads a vehicle's handling bonuses
out of its description.

### F189 - medium - the Splicers Secondary list misses held skills filed under another name or category, so five skills the book allows are refused and one it bars is offered

`SECONDARY_SKILL_CATEGORIES.splicers` in
`apps/character-creator/js/categories.js` (line 287, read 2026-12-22) writes
printed 186's list of what can be self-taught in the catalog's category names.
`categoryAllows` compares a skill's own name and category with it, and the
catalog files some of these skills elsewhere. The real function was run over
the held and new skills of printed 195-202 on 2026-12-22, against a local D1
with this batch applied (branch `pal/data/splicers-skills-pp195-202`):

| skill in the catalog | catalog category | printed 186 | the app |
|---|---|---|---|
| `Cardsharp` | Rogue | allowed (Card Shark) | refused: the list names `Card Shark` |
| `Breaking/Taming Wild Horse` | Cowboy | allowed (Transportation) | refused: no `Cowboy` entry |
| `Trick Riding` | Cowboy | allowed (Transportation) | refused: no `Cowboy` entry |
| `Herding Cattle` | Cowboy | allowed (Wilderness, as Herding) | refused: no `Cowboy` entry |
| `Forced March` | Military | allowed (Physical) | refused: `Military` is an `only` list without it |
| `Ventriloquism` | Technical | barred (Rogue, not one of its four) | offered: `Technical` bars only its own four |

The wizard's picker, the level-up grants and the validator
(`functions/api/character-creator/_lib/validate-character.js`, rule
`secondary_category`, read the same day) all read this list, so they agree with
each other and are wrong together. The checks in
`apps/character-creator/test/checks/character-validation.mjs` (from line 665,
read the same day) use a hand-written sample that holds none of the six.
The 26 W.P.s of printed 203-206 were run the same way on 2026-12-22 (branch
`pal/data/splicers-skills-pp203-206`) and agree with printed 186: only the two
Bio-Weapons, Lance, Paired Weapons and Siege Weapons are refused. Skills
described outside printed 195-206 are **not measured**.

**Proposal:** in that constant, add `Cardsharp` to the Rogue `only`,
`Forced March` to the Military `only`, `Ventriloquism` to the Technical
`except`, and an entry `{ name: 'Cowboy', only: ['Breaking/Taming Wild
Horse', 'Herding Cattle', 'Trick Riding'] }`; add the six to the check's
sample. Run the same comparison over the whole printed 187-188 list first, once
the plan's skill batches are in, so it is corrected once. **Posture:** a
correction to an existing rule; no new gate, no schema, no data. **Evidence:**
the run above.

**Confidence:** high on the six, which were run; the picker was not driven in
a browser, because no Splicers class is held yet. **Ongoing cost:** none beyond
the list, which has to follow a catalog rename as it does now.

### F190 - low - a variant cannot offer an attribute bonus the player places, and no attribute roll reads its extra die on the total, so the kid O.C.C.s' age bands leave both to be rolled by hand

Dead Reign Sourcebook 7: In the Face of Death (printed 111-112) gives each
age band attribute dice and then extra ones the player places: at 13-15, +1 to
one mental and +1D4 to one physical attribute of choice; at 16-18, +1D4 to one
mental and +1D6 to two physical; at 19-21, +1D4 to two mental and +1D6 to two
physical; at 22-30, +1D4 to one mental and +1D4 to two physical. From 16 up, a
physical attribute whose result is 16 or higher rolls one more 1D6.
`apps/character-creator/db/add-rat-runner-class.sql`,
`add-urban-explorer-class.sql` and `add-zombie-nerd-class.sql` beside it
(branch `pal/data/dead-reign-in-the-face-of-death-kid-occs`) store the bands
as variants and carry these two rules in `restrictions`:

1. **The placed bonus.** A `bonuses.attributes` key must be a named attribute
   (`BONUS_ATTRS`, `apps/character-creator/js/parser.js`), so a
   variant cannot say "one of choice". A `special_abilities` pick group can
   offer options that each add dice to one attribute, but it belongs to the
   whole class: `VARIANT_OVERRIDES` does not list it, and the bands differ in
   how many picks they give and in which dice.
2. **The extra die.** `rollAttribute` in `apps/character-creator/js/dice.js`
   adds its exceptional die on the dice alone, at 12 on 2D6 and 16 on 3D6, as
   Palladium Fantasy p.14 prints it. This book reads the total: a 1D6+6 never
   earns the die in the app, and a 2D6+3 earns it only on a 12.

**The +30% experience for ages 18 and under (printed 111) is not a gap.** A
variant may state its own `xp_table` (`F108`), so the three young bands could
each carry a longer ladder. It is prose because Nate ruled on 2026-12-20 that
the kids' XP stays prose until the system plan decides it.

**Proposal:** none to build now. If wanted, a `choose` form under a
variant's `bonuses.attributes` (how many, from which attributes, what dice)
that the Attributes step asks for, and a per-variant flag that reads the exceptional
threshold on the total. **Posture:** documentation only; no schema, no data, no
code, no new gate. **Evidence:** printed 111-112 and `parser.js`, `dice.js`, and
`js/abilities.js`, read 2026-12-22; no character was driven in a browser. How many other held classes
print an attribute bonus of choice is **not measured**.

**Confidence:** high on both mechanisms, read from the code; low on whether it
is worth building. **Ongoing cost:** while declined, a player of a kid O.C.C.
rolls the extra dice by hand.

### F191 - low - how far a vehicle travels has no column, so nine Dead Reign machines keep their printed range in the description

Dead Reign (printed 125-126) prints a travel range for every automobile and
aircraft and each armored vehicle: 200 miles for the SUV, 680 for the commercial
helicopter, 410 for the LAV-25. `vehicles` (`db/schema.sql`, read
2026-12-22) has speed in three regimes, size, weight, crew and cost, and no
range; the `range` in the vessel shape is `vehicle_weapons.range`, a
weapon's. So `apps/character-creator/db/~763-dead-reign-cars-aircraft.sql`
(branch `pal/data/dead-reign-cars-aircraft`) writes it into `description`
on all nine of its rows.

It is not one book's shape: 305 production `vehicles` rows, 189 of them
Rifts, have a description that matches `range:` or `range` followed by
`mile` (`q.mjs --remote`, 2026-12-22, before this script was applied). That
is a loose pattern count: some of the matches will be a weapon's or a sensor's
range, and the rows were not read one by one. `F188` is the neighbouring gap,
handling bonuses kept in the same field.

**Proposal:** none to build now. If wanted, a printed `travel_range` text
column shown beside speed (`schema-change` counts a column at five places);
it would be taken best together with `F188`'s `handling` column, since both
touch the same places. **Posture:** documentation only; no schema, no code, no
new gate. **Evidence:** the schema, the data script and the count above, read
2026-12-22; no page was opened in a browser.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a player reads a vehicle's range out of its
description, and no list can be sorted or filtered by it.

### F192 - low - a notable NPC's S.D.C. by location has no rows, so Mr. I Am No More's hands, head and legs are prose where a zombie's are read from a table

Dead Reign Sourcebook 6: Hell Followed (printed 158) prints Mr. I Am No More's
S.D.C. for eight locations, in the form its zombies use.
`creature_locations` (`db/schema.sql`, migration 095) holds that list for a
creature, and its `creature_slug` references `creatures` alone. He is a named
individual and so a `notable_npcs` row (Nate's ruling of 2026-12-20), which
leaves the list no table:
`apps/character-creator/db/~768-dead-reign-hell-followed-npcs-c.sql` stores his
Main Body as `sdc` and the other seven in `bonuses_note`.

**What is lost is small.** `functions/api/character-creator/campaigns/[id]/npcs/from-notable.js`
copies `bonuses_note` into the campaign NPC's notes, and
`from-creature.js` beside it writes a creature's locations into the notes too,
because damage tracking per location was not taken (2026-12-20). So the G.M.
reads the same facts at the table either way. The difference is the Codex,
which draws a creature's locations as a list and his as a sentence.

**Proposal:** none to build now. If wanted, an `owner_kind` and `owner_slug`
pair on the locations table, as `stat_attacks` has. **Posture:** documentation
only; no schema, no data, no code, no new gate. **Evidence:** printed 158, the
schema and the two endpoints, read 2026-12-22; production the same day held 15
`notable_npcs` rows, all Rifts, whose notes, natural abilities or description
contain "by location" (`q.mjs --remote`). That is a text match: whether each
of the 15 carries a full list was **not checked**.

**Confidence:** high on the mechanism, read from the code; low on whether it is
worth building. **Ongoing cost:** while declined, each such NPC's list is
written into its notes by hand.

### F193 - low - a W.P. whose schedule differs by O.C.C. has one schedule per game, so a Splicers Technojacker is shown the general Modern Weapons bonuses

Splicers, printed 204, gives W.P. Modern Weapons (guns!) +1 to strike at levels
1, 5, 10 and 15, and at levels 1, 3, 6, 9, 12 and 15 for the Technojacker
O.C.C. A schedule lives in `skills.level_bonuses`, and
`skill_system_bases.level_bonuses` replaces it for one game
(`applySystemBases` in `apps/character-creator/js/skill-base.js`); neither is
keyed on the class. So
`apps/character-creator/db/~766-splicers-new-skills-c.sql` (branch
`pal/data/splicers-skills-pp203-206`) stores the general schedule and puts the
Technojacker's in the row's `note`. `skillConditionalBonuses` in
`apps/character-creator/js/combine.js` totals the stored one, so a
Technojacker's sheet will be +1 short at levels 3-4, 6-8 and 10-11, and +2
short at 9 and from 12 up.

`F184` is the neighbouring gap: a percentage that depends on how the skill was
taken. How many other held skills print a schedule for one class is **not
measured**.

**Proposal:** none to build now. If wanted, an optional schedule on the class's
own skill grant that replaces the row's, read where `applySystemBases` applies
the game's. A second skill row for the one class needs no code, but it would be
a second name for one printed skill.
**Posture:** documentation only; no schema, no data, no code, no new gate.
**Evidence:** printed 204, the script and the two functions above, read
2026-12-22; reasoned from the code, not driven in a browser, because no
Splicers class is held yet.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a Technojacker's player adds the difference
from the skill's note.

### F194 - low - a martial art form's power picks draw on one category list at every level, so five Mystic China forms cannot offer a category that opens later, and Chao Ta's katas and exercises share one pick

Mystic China's advancement tables change what a pick may be from level to level:
An Yin opens Chi Mastery at levels 6 and 10 only (printed 171), Han Yu at 15
only (184), Chao Ta opens Demon Hunter exercises at 12 and 15 (177), and Bak
Mei and Gui Long each add one Zenjoriki Power at 15 (174, 183). Chao Ta also
says which of its picks are Body Hardening and which are one of its own katas.

`martialPowerBuckets` in `apps/character-creator/js/martial-forms.js` gives
every bucket of a form the form's whole `power_categories`. A `power_picks`
entry written as `{ count, categories }` is half read: `picksAtLevel` takes its
`count`, and nothing takes its `categories`, though the class's
`extra_power_picks` honours the same shape. So
`apps/character-creator/db/~773-mystic-china-forms-a.sql` lists only what is
open at level 1, leaves the two level 15 Zenjoriki Powers out of `power_picks`,
and says the rest in each level's note.

**One category is open too wide.** Chao Ta may take its own three katas and no
other (175-177). A power row's `form` keeps another form's kata out, but
`powerRefusal` lets a `special_kata` row with no `form` through, so Chao Ta
will be offered Ninjas & Superspies' general katas once those rows exist.

**Two neighbours of the same gap.** A form cannot grant a power by name: Hsien
Hsia's five Zenjoriki Powers are fixed (184-185), and Gui Long knows the Sword
Chi Technique at level 1 (182). And a form cannot offer Mudra, which An Yin
picks at six levels (171); the ruling of 2026-12-20 files those as `spells`
rows, and a form's picks read `martial_art_powers` alone.

**Proposal:** let a form's `power_picks` entry carry `categories`, as
`extra_power_picks` does: one read in `martialPowerBuckets`, a line of help in
`catalog-fields.js`, a check, then the seven rows restated by a data script.
Where a level grants two kinds of pick, an entry would have to be a list. Named
grants and Mudra are left as notes unless wanted. **Posture:** documentation
only; no schema, no data, no code, no new gate. **Evidence:** the module and
the rows, read 2026-12-23; no character was built with one of these forms.

**Confidence:** high on the mechanism, read from the code; medium on the count
of forms, because this book's other seven new forms were **not checked**.
**Ongoing cost:** while declined, a pick the book allows outside the
level 1 categories is refused by the picker.

**Also in the core game, 2026-12-23.** The first three Ninjas & Superspies
forms (`apps/character-creator/db/~795-ninjas-and-superspies-forms-agent-aikido.sql`)
all meet this. Bok Pai opens Atemi at levels 4 and 9, Chi Mastery at 12 and one
Zenjoriki Power at 15 (printed 85-86); Ch'a Ch'uan opens Chi Mastery at 15 (87).
Those are in the level notes. Aikido is open too wide instead: it takes two
Atemi or Chi Mastery powers and one Zenjoriki Power at level 1 (85), and the
row offers three picks across all three categories.

Four of the next seven forms meet it too
(`apps/character-creator/db/~796-ninjas-and-superspies-forms-chi-hsuan.sql`,
printed 87-92). Chi Hsuan Men opens Chi Mastery at levels 7, 10 and 14; Ch'in-Na
opens Body Hardening at 4 and 12 and adds a Zenjoriki Power at 13; Fong Ngan
opens Chi Mastery at 14 and adds a Zenjoriki Power at 10 and 15; Hwarang-Do
opens Chi Mastery at 6 and 11 and adds a Zenjoriki Power at 9 and 13. Those are
in the level notes. Fu-Chiao Pai is a named grant instead: it receives
Karumi-Jutsu at level 1 and any Zenjoriki Power at 14, so its row lists
Zenjoriki and counts both, and every one of its picks is open too wide.
Ch'in-Na's level 1 is two Atemi and one Invisibility, which the row offers as
three picks across both.

Four of the seven after those meet it as well
(`apps/character-creator/db/~797-ninjas-and-superspies-forms-isshin.sql`,
printed 92-97). Isshin-Ryu opens Chi Mastery at levels 4, 9 and 13 and adds a
Zenjoriki Power at 15; Kyokushinkai opens Chi Mastery at 5, 9, 12 and 15 and
adds a Zenjoriki Power at 14; Mien-Ch'uan adds a Zenjoriki Power at 9 and 14,
and closes Body Hardening at 3 and 12, where the row still offers it. Lee Kwan
Choo is open too wide: one of its two level 1 picks, its level 7 pick and one of
its two at 15 are Zenjoriki and the rest are not, and the row offers every pick
across all three categories. Isshin-Ryu (Bassai) and Kyokushinkai (Tamashiwara)
each receive one power by name at level 1, counted among the picks.

Four of the next seven meet it too
(`apps/character-creator/db/~798-ninjas-and-superspies-forms-monkey.sql`,
printed 97-103). Monkey Style opens Chi Mastery at levels 4, 8 and 15 and the
ordinary Special Katas at 4 and 8. Its five Monkey Katas ride its own row and
are not power rows, so a further one cannot be taken with a pick. Ninjitsu adds
a Zenjoriki Power at 15, and its level 1 is two Invisibility and two from the
other three categories, which the row offers as four picks across all four.
Sankukai adds a Zenjoriki Power at 13. Snake Style is open too wide: two of its
three level 1 picks and those of 5 and 11 are Zenjoriki and the rest are not,
and the row offers every pick across all three categories.

Two of the seven after those are open too wide in the same way
(`apps/character-creator/db/~799-ninjas-and-superspies-forms-sumo.sql`,
printed 103-108). One of Tai-Chi Ch'uan's three level 1 picks and those of 9 and
15 are Zenjoriki, and so are one of Taido's three and those of 9 and 12; the
rest are not, and each row offers every pick across all three categories. Tae
Kwon Do and Thai Kick Boxing bar Weapon Katas from their level 1 pick, which is
a note.

Five of the last six meet it
(`apps/character-creator/db/~801-ninjas-and-superspies-forms-tien.sql`,
printed 108-113); Wu Shu T'sung does not. Wui Wing Chun opens Chi Mastery at
level 3 only and adds a Zenjoriki Power at 13. Xing Chiao opens Chi Mastery at 5
and 11. Yu-Sool adds a Zenjoriki Power at 15 and bars Weapon Katas from its
level 1 picks. Zanji opens Chi Mastery and Special Katas at 3, 7 and 11, where it
closes Martial Art Techniques, which the row still offers, and adds a Zenjoriki
Power at 15. Tien-Hsueh is open too wide: one of its four level 1 picks and
those of 5, 10 and 13 are Zenjoriki and the rest are not, and the row offers
every pick across all four categories.

**Three of Mystic China's next four forms meet it, 2026-12-23**
(`apps/character-creator/db/~802-mystic-china-forms-b.sql`, printed 185-194).
Liang Hsiung opens Martial Art Techniques at levels 12 and 15 only. Hsing-I
narrows after level 1 to Chi Mastery or a Chi Kata, so its row, which still
offers the other Special Katas, is open too wide; it adds a Zenjoriki Power at
15 and is granted Hua Chin by name. Shan Tung's two level 1 picks are one Chi
Mastery and one Technique, and the row offers two across both. Pao Chih does not
meet it.

### F195 - low - Chi doubled at a later level has no shape, so six Mystic China forms leave it as a note and chi_max does not move

Six of the seven forms in
`apps/character-creator/db/~773-mystic-china-forms-a.sql` print "Double
existing Chi" at one level (An Yin 13, Ba Gua 10, Bak Mei 8, Gui Long 10,
Han Yu 13) or two (Hsien Hsia 5 and 15); Chao Ta alone does not.
`chiMultiplierOf` in `apps/character-creator/js/leveling.js` reads one
`chi_multiplier` from a form's one-time `bonuses`, and `rollStartingChi` applies
it at creation. `chiGrowth` beside it moves `chi_max` on a level-up only for a
raised P.E. A level table entry has no key that either reads, so the doubling
is in the entry's `note`.

A `chi_multiplier` on the row would be wrong rather than partial: it would
double the Chi of a level 1 character.

**Proposal:** a `chi_multiplier` on a `level_bonuses` entry, applied to
`chi_max` by `buildProposal` when the form crosses that level, and at creation
for a character made above it. It needs one ruling first: whether two studied
forms that each double at a later level compound, since the N&S rule against
compounding (printed 16, as the comment on `chiMultiplierOf` records it) is
applied there to starting Chi. **Posture:** documentation only; no schema, no
data, no code, no new gate. **Evidence:** the three functions and the seven
rows, read 2026-12-23; no level-up was run.

**Confidence:** high on the mechanism; low on how many Ninjas & Superspies
core forms do the same, which was **not checked**. **Ongoing cost:** while
declined, the sheet shows the undoubled Chi maximum from that level on.

**Counted in the core game, 2026-12-23.** With all 37 Ninjas & Superspies forms
in, 16 carry the doubling as a level note, by a wording search of the rows;
five of them are in
`apps/character-creator/db/~801-ninjas-and-superspies-forms-tien.sql`
(Tien-Hsueh 4, 8 and 15; Wui Wing Chun 9 and 15; Xing Chiao 8 and 15; Yu-Sool 7
and 14; Zanji 9).

**Also in the core game, 2026-12-23.** Aikido and Bok Pai each print "Double
existing Chi" at level 10 (Ninjas & Superspies, printed 85 and 86); both are
notes in `apps/character-creator/db/~795-ninjas-and-superspies-forms-agent-aikido.sql`.
Four more print it (printed 93-97), notes again in
`apps/character-creator/db/~797-ninjas-and-superspies-forms-isshin.sql`:
Isshin-Ryu at level 14, Kyokushinkai at 13, Lee Kwan Choo at 4 and 12, and
Mien-Ch'uan at 4 and 10.
Two more (printed 98 and 103), in
`apps/character-creator/db/~798-ninjas-and-superspies-forms-monkey.sql`:
Monkey Style at level 12, and Snake Style at 4, 9 and 14 on top of the
`chi_multiplier` of 2 its row carries for level 1.
Three more (printed 103-106), in
`apps/character-creator/db/~799-ninjas-and-superspies-forms-sumo.sql`: Sumo at
level 10, Tai-Chi Ch'uan at 3, 7, 11 and 15, and Taido at 3, 8 and 13.
Two more from Mystic China (printed 185-193), in
`apps/character-creator/db/~802-mystic-china-forms-b.sql`: Hsing-I at level 10
and Pao Chih at 11.

**A flat pool gain at a later level is lost the same way.** That file also holds
Hsing-I's +5 S.D.C. at level 6 and Shan Tung's +10 Chi at 8 as notes, because
a level entry's pools are not read.

**Also on a class, 2026-12-26.** Mystic China's Demon Hunter (printed 42) doubles
its existing Chi at level 12 and takes no form, so the doubling is text in
`apps/character-creator/db/add-ns-demon-hunter-class.sql`. A key on a form's
level entry would not reach it; a class's `bonuses.at_level` would need one too.

**Three more classes gain pools later, 2026-12-26.** The Jian Shih, Nei Chia Wu
Shih and Wai Chia Wu Shih (Mystic China printed 44, 45 and 47) gain hit points,
S.D.C., Chi or P.P.E. at set levels, in dice except the Nei Chia's +5 Chi at 4, 8
and 12. The parser warns that a level step's pools are not applied, so all of
them are text in `apps/character-creator/db/add-ns-jian-shih-class.sql`,
`add-ns-nei-chia-wu-shih-class.sql` and `add-ns-wai-chia-wu-shih-class.sql`.

**A fifth class, 2026-12-26.** Mystic China's Fox Spirit (printed 55) adds 1D6 to its
Base Chi at levels 2, 4, 6, 8 and 12 and doubles its existing Chi at 14. Both are text
in `apps/character-creator/db/add-ns-fox-spirit-class.sql`.

**Two more, 2026-12-26.** Mystic China's Blind Mystic (printed 59) adds 2D6 to Chi at
levels 6 and 14, 1D6 to S.D.C. at 3, 7 and 15, and 1D6 to hit points at 9 and 15. Its
Fang Shih (printed 61) adds 2D6 to S.D.C. at 8 and 14, 1D6 to hit points at 10 and 14,
and 1D6 to P.P.E. at 8 and 15. All are text in
`apps/character-creator/db/add-ns-blind-mystic-class.sql` and
`apps/character-creator/db/add-ns-fang-shih-class.sql`.

**The last two, 2026-12-26.** Mystic China's Tao Shih (printed 63-64) adds 1D6 to
S.D.C. at levels 3, 7 and 13, 1D6 to hit points at 10, and 1D6 to P.P.E. at 3, 5, 9,
11, 13 and 15. Its Wu Shih (printed 67) adds 1D6 to Chi at 3, 6, 9, 12 and 14, 1D6 to
S.D.C. at 6, 10 and 13, 1D6 to hit points at 2, 8 and 10, and 1D6 to P.P.E. at 2, 4, 7,
11 and 15. All are text in `apps/character-creator/db/add-ns-tao-shih-class.sql` and
`apps/character-creator/db/add-ns-wu-shih-class.sql`.

### F196 - low - magic that raises a suit of armor's S.D.C. or A.R. cannot change the item it is on, so Nightlands' artifact armors have no S.D.C. figure

Nightbane World Book Two: Nightlands (printed 18) makes artifact armor out of
an ordinary suit: a magical A.R. by suit type, an extra 50 S.D.C. (Lesser) or
100 (Greater), and S.D.C. that comes back every 12 hours. It prints no total.
`apps/character-creator/db/~780-nightbane-nightlands-gear.sql` (branch
`pal/data/nightbane-nightlands-gear`) stores the A.R. in `ar`, leaves `sdc`
NULL on all six rows and writes the extra, the recovery rate and the core
suit's S.D.C. in `description`. Two of the six (double mail) have no core suit
to add to at all.

The nearest shape is `enchantments` with `applies_to` = `armor`, and it does
not reach either column. `enchantEffect` in `apps/character-sheet/sheet.js`
reads `combat`, `saves` and `attributes` from an enchantment's `bonuses` and
prints them under the item; nothing there adds to the suit's own figures.
Production's 11 armor enchantments all hold NULL `bonuses`
(`q.mjs --remote`, 2026-12-23), Palladium Fantasy's own `magic-sdc` and
`armor-rating-enhancement` among them, so the gap is not this book's alone.
`F165` is the regeneration half, for weapons.

**Proposal:** none to build now. If wanted, an `armor` group in an
enchantment's `bonuses` (`ar`, `sdc`) that the sheet adds to the worn suit,
with the artifact armors then held as enchantments on a core suit.
**Posture:** documentation only; no schema, no code, no new gate.
**Evidence:** printed 18, the sheet function and the count above, read
2026-12-23; no page was opened in a browser.

**Confidence:** high on the mechanism, read from the code; low on whether it is
worth building. **Ongoing cost:** while declined, a player adds the extra S.D.C.
to the ordinary suit's figure by hand.

### F197 - low - a generic NPC whose figures are printed as dice has no column for them, so Dead Reign's Retro-Savage and Death Priest join a campaign with no attributes and no pools

Dead Reign (printed 60-62 and 68-69) stats its two NPC-only O.C.C.s as types,
not people: level, S.D.C. and P.P.E. are dice, and so are the Death Priest's
eight attributes. `notable_npcs` (`db/schema.sql`) holds `level`, `hp`,
`sdc` and `ppe` as INTEGER, and `campaigns/:id/npcs/from-notable` copies
`attributes` onto the new sheet unrolled. So
`apps/character-creator/db/~783-dead-reign-villain-npcs.sql` (branch
`pal/data/dead-reign-villain-npcs`) leaves all of them NULL and writes the
dice in `bonuses_note`. A G.M. who adds a Death Priest gets a level 1 sheet
with empty attributes and pools, and the dice in its notes.

`creatures` is the table that holds formulas, and its route
(`from-creature`, through `js/creature-roll.js`) rolls them. It has no
column for level, race, O.C.C., equipment or money, which is most of what
these two entries print. The `dead-rat` row of `F187` has the same empty
columns; `F187` is about a player joining the gang, not about rolling an NPC.

**Proposal:** none to build now. If wanted, a `dice` JSON column on
`notable_npcs` (sheet key to formula) that `from-notable` rolls with the
roller `from-creature` already uses. **Posture:** documentation only; no
schema, no code, no new gate. **Evidence:** the schema and both routes, read
2026-12-23; no NPC was added to a campaign. How many other rows are types
with dice in a note was **not checked**.

**Confidence:** high on the mechanism, read from the code; low on whether it is
worth building. **Ongoing cost:** while declined, a G.M. rolls each one by hand
from its notes.

### F198 - medium - Dead Reign's Secondary skill list is not enforced, so the wizard offers 116 skills the book bars

Dead Reign (printed 191) says once, for every O.C.C., what may be taken as a
Secondary skill. The app reads such a list from one place,
`SECONDARY_SKILL_CATEGORIES` in `apps/character-creator/js/categories.js`, and
on 2026-12-23 that constant holds `splicers` only. The wizard's picker and the
validator (`functions/api/character-creator/_lib/validate-character.js`, rule
`secondary_category`) both ask it through `secondaryCategoriesFor`, get null
for `dead-reign`, and restrict nothing. The two classes of branch
`pal/data/dead-reign-hell-followed-occs-a` were driven in the wizard on
2026-12-23, and each was offered all 269 skills.

The Dead Reign classes write the list on themselves instead, as
`secondary_skills.categories`: 25 of the 28 held in production have one
(`q.mjs --remote`, 2026-12-23, a `categories:` within 700 characters of the
`secondary_skills:` key). Neither the picker nor that rule reads it. Running
the real `categoryAllows` with the Federal Emergency Manager's copy over
production's skills the same day: 269 offered, 153 on the list, 116 not, among
them `Medical Doctor`, `Computer Hacking`, `Jet Aircraft` and
`Hand to Hand: Assassin`.

**Proposal:** a `dead-reign` entry in that constant, taken from printed 191 in
the catalog's names, with a line in `SECONDARY_SKILL_NOTES` beside it, and a
sample in `apps/character-creator/test/checks/character-validation.mjs` as
Splicers has. Whether the 25 copies agree with each other is **not checked**;
compare them first, since a class whose book prints its own exception would need
more than a game-wide list. Barring the skills also makes the validator refuse
them on a character already saved with one; how many there are is **not
measured**. **Posture:** a rule the book prints, enforced as Splicers' is; no
schema, no data. **Evidence:** the constant, both readers and the runs above.

**Confidence:** high on the mechanism and the count. **Ongoing cost:** the list
follows a catalog rename, as `F189` says of Splicers'; while declined, a player
reads printed 191 for himself.

### F199 - low - a class cannot state an attack bonus that holds only while no Hand to Hand style is held, so Dead Reign's Naturalist is one attack short from level 3 while untrained

Hell Followed (printed 137) gives the Naturalist +1 melee attack while he has
no Hand to Hand skill. Dead Reign's own schedule for such a character
(`NO_STYLE_SCHEDULE` in `apps/character-creator/js/hand-to-hand.js`) is one
attack at level 1, two at 3 and three at 9, so he should fight at two, three
and four.

A class has two ways to say it, and neither fits. `bonuses.combat.attacks` is
added whether or not he has a style. `attacks_base` is a stated number, and
`sumBonusGroups` (`js/combine.js`) keeps the higher of the class's and the
schedule's. `apps/character-creator/db/add-dead-reign-naturalist-class.sql`
(branch `pal/data/dead-reign-hell-followed-occs-b`) states two, and says the
rest in the ability `Fights Without Training`. Run through those functions and
`derive.combat` on 2026-12-23, the class untrained shows 2, 2, 2, 2 and 3
attacks at levels 1, 2, 3, 6 and 9, and beside a style stating four it shows 4
at each: right at levels 1 and 2 and with a style, one short from 3 on.

`F182` is the same condition on a skill (Parkour). A shape for one should serve
both.

**Proposal:** none to build now. If wanted, a class block of combat bonuses that
`bonusesFromSkills` takes in the branch where it already takes
`noStyleBonuses`, since that branch knows no style is held and is handed the
class. **Posture:** documentation only; no schema, no data, no code, no new
gate. **Evidence:** the functions named and the run above; not driven in a
browser. How many other classes print such a bonus is **not measured**.

**Confidence:** high on the mechanism; low on whether it is worth building for
one class. **Ongoing cost:** while declined, an untrained Naturalist's player
adds one attack by hand from level 3, as the ability tells him.

### F200 - low - a class cannot add to the Trust/Intimidate or Charm/Impress percentage, so the One-Percenter's +15% and +10% are left to the player

Hell Followed (printed 143) gives the One-Percenter +15% to evoke
Trust/Intimidate and +10% to Charm/Impress, whatever his M.A. or P.B. The sheet
shows both percentages. `deriveBio` in `apps/character-creator/js/derive.js`
reads them off the attribute chart, and the exported `bio` beside it passes the
class's bonuses in only through `effective()`, which raises the attribute.
`saves`, just above it, also adds the class's own block with `addBonus`;
`bio` has no such step, so a class has nowhere to put a percentage.

`apps/character-creator/db/add-one-percenter-class.sql` (branch
`pal/data/dead-reign-hell-followed-occs-c`) says it in the ability `Trust and
Charm`. He is not the first: a wording search of production's live classes
(`q.mjs --remote`, 2026-12-23) found ten that give such a percentage in words.
`amorph`, `uteni`, `ng-sales-rep`, `sovietski-soldier`,
`sovietski-spetsnaz-intel`, `septumbran-witch-wolf` and `free-spirit` state it
flat, and `saloon-girl`, `phlebus` and `federal-emergency-manager` on a
condition. A search by wording can miss others.

**Proposal:** a `bonuses.bio` block with the two keys the sheet already draws,
`invoke_trust_pct` and `charm_impress_pct`, checked by `validateBonuses`,
summed where the other blocks are, added in `derive.bio` and named in `parts` so
the hover text accounts for it. Then one data script moves the flat ones, each
read against its own page first. Whether the total stops at the chart's 98% is
**not settled** by the page. **Posture:** a shape and its readers; no schema, no
new gate. **Evidence:** the functions and the search named above, read and not
driven in a browser.

**Confidence:** high on the mechanism; the count is a floor. **Ongoing cost:**
one more bonus block to carry; while declined, the player adds the figure by
hand, as the ability tells him.

### F201 - low - a martial art form cannot switch off attribute bonuses in combat, so Taido's fighter keeps the P.S. and P.P. bonuses its page bars

Ninjas & Superspies (printed 105) says no P.S., P.P. or Spd. bonus to damage,
strike, parry or dodge applies while fighting in Taido, however high the
attribute. `bonusesFromSkills` in `apps/character-creator/js/combine.js` folds
a held form's level table into the bonuses, and `derive.combat` in
`apps/character-creator/js/derive.js` adds them to `deriveCombat`, which reads
the attribute chart for every character. Nothing on a `martial_art_forms` row
reaches that step.

Run on the branch, with the shipped row at level 1 and every other attribute at
10: P.S. 20 shows +6 damage where P.S. 10 shows none, and P.P. 20 shows +3 to
strike, parry and dodge where P.P. 10 shows none. (The form's own +1 to each
attribute is in those figures.)

The row (`apps/character-creator/db/~799-ninjas-and-superspies-forms-sumo.sql`)
says it in the description.

**Proposal:** a flag in the form's `bonuses` JSON, such as
`ignores_attribute_combat_bonuses`, carried through by `bonusesFromSkills` and
read by `derive.combat` and by `parts` beside it, so the hover text agrees; then
one data script sets it on Taido. **Posture:** a shape and its readers; no
schema, no new gate. **Evidence:** the functions named and the run above; not
driven in a browser. A wording search of this book's form pages and of Mystic
China found the bar on no other form; a search by wording can miss one.

**Confidence:** high on the mechanism; low on whether one form is worth it.
**Ongoing cost:** while declined, a Taido fighter with a high P.S. or P.P. shows
bonuses the player has to take off by hand, as the description tells him.

### F202 - low - a skill pick group drops a skill already held, so a pick that would raise it cannot be taken, and Dead Reign's Soldier needs two variants for one choice

Dead Reign's Soldier (printed 82-84) holds Automobile as a Common skill at
its base. Two of its picks then offer Automobile again at a higher figure:
the O.C.C. skill *Automobile or Truck (+10%)*, and the Transportation
Specialist's *Automobile or Motorcycle (+5%)*.

The wizard's choice group (`apps/character-creator/app.js`, the
`alreadyHeld` filter) leaves out every option the character already holds, and
`functions/api/character-creator/_lib/validate-character.js` refuses a skill
listed twice (`duplicate_skill`). That is right for a pick that adds nothing;
here the pick is worth 10% or 5% on the held skill. So
`apps/character-creator/db/add-dead-reign-soldier-class.sql` (branch
`pal/data/dead-reign-mos`) stores the first as two variants, where the higher
base wins, and the second can only be taken as the motorcycle.

**Proposal:** none to build now. If wanted, a `raises_held: true` on a pick
group that keeps a held skill on offer when the group's figure is higher, and
replaces the held entry instead of adding a second. **Posture:** documentation
only; no schema, no code, no new gate. **Evidence:** the filter, the
validator and the script, read 2026-12-23; the wizard was not opened. How many
other classes print such a pick was **not checked**.

**Confidence:** high on the mechanism, read from the code; low on whether it is
worth building. **Ongoing cost:** while declined, such a class needs a variant
per option, or the player raises the skill by hand.

**A second case, 2026-12-25** (branch
`pal/data/dead-reign-fear-the-reaper-packages`; still open). Fear the Reaper
(printed 26) says a Road Reaper Specialization adds its bonus to a skill the
Reaper already has. Two specializations have two either/or lines each that offer
a held skill: Scout (Prowl or Wilderness Survival; Radio: Basic or Roadwise) and
Road Captain (Land Navigation or Wilderness Survival; Roadwise or Tailing).
`apps/character-creator/db/fix-dead-reign-reaper-specializations.sql` stores each
as four variants, so eight specializations are fourteen variants. A
`raises_held` pick would make them eight.

### F203 - low - a psychic power tagged for one game cannot be offered to a second, so Beyond the Supernatural's Induce Pain is refused to its own characters

**Taken, 2026-12-25 (branch `pal/feat/bts-psionic-reach`), by none of the three
options below.** A `psionic_system_costs` row for a game now offers it the power
as well as pricing it (`priced_in`, `apps/character-creator/js/psionic-costs.js`),
and `~849-beyond-the-supernatural-nightbane-psionics.sql` adds this game's three
rows at the held prices. The held rows keep their `nightbane` tag, so Rifts is
still not offered them. Checked by
`apps/character-creator/test/checks/psionic-reach.mjs`.

Beyond the Supernatural (1st edition), printed 77, describes Induce Pain at 2
I.S.P. per minute, the price and name of a row already held.
`psionic_powers.system` holds one game or none, and that row says `nightbane`.
The wizard's `inSystem` (`apps/character-creator/app.js`) and the `keep` filter
in `loadPowerCatalog`
(`functions/api/character-creator/_lib/power-picks.js`) both drop a row whose
game is neither the character's nor empty. `ALSO_SEES` in
`apps/character-creator/js/class-keys.js` lets this game see Nightbane's gear
and creatures, and its comment says powers are not included.

`loadPowerCatalog`, run 2026-12-23 with that row stubbed in: 1 power for
`nightbane`, 0 for `beyond-the-supernatural`. The name is UNIQUE, so a second
row under the same name is not possible, and a `psionic_system_costs` row
changes a price, not who is offered the power.

**Proposal:** none chosen. Either (a) `psionic_powers.system` becomes a list, as
`skills.systems` is; (b) powers read `ALSO_SEES`, which would also offer every
Heroes Unlimited and Nightbane power to three games; or (c) the tag is cleared,
which offers the power to every game, Rifts included. **Posture:** documentation
only; no schema, no data, no code, no new gate. **Evidence:** the two filters and
the run above; the wizard was not opened. The survey counts 3 Nightbane rows
among this book's powers. The other two are Divination (printed 86, 3 I.S.P.) and
Mediumship/Clairsentience (printed 87, 4 I.S.P.), both tagged `nightbane` at the
same prices in production, read 2026-12-23.

**Confidence:** high on the mechanism; low on which option is right.
**Ongoing cost:** while open, a Beyond the Supernatural character cannot pick a
power the book prints.

### F204 - low - a psychic power priced by the list it is taken from has one price, so Beyond the Supernatural's Suggestion (Hypnosis) costs a Healer 2 where the book says 4

Beyond the Supernatural (1st edition) prints Suggestion (Hypnosis) twice: 2
I.S.P. per idea on the Sensitive list (printed 90) and 4 on the Healer list
(printed 78). `psionic_powers.name` is UNIQUE and holds one `category` and one
`isp`, and `psionic_system_costs` is keyed on power and game. So
`apps/character-creator/db/~805-beyond-the-supernatural-suggestion.sql` (branch
`pal/data/beyond-the-supernatural-psionics-76-83`) files it as Sensitive at 2,
with the other price in `isp_note`. A class offered the Healer list by category
is not offered it at all, and one that names it pays 2.

Nightbane prints the same split, held as a note on its Hypnotic Suggestion
price (`apps/character-creator/db/zzzzzzzzzzzzzzzz-f102-per-system-wp-isp.sql`).
`F184` is the same shape for a skill. Death Trance is a third case: 1 as a
Physical power (printed 78) and 2 as a Sensitive one (printed 85), stored as 1
with both prices in `isp_note` by
`apps/character-creator/db/~807-beyond-the-supernatural-psionic-costs-84-91.sql`.

**Proposal:** none to build now. If wanted, a `category` in the key of
`psionic_system_costs`, empty for every row held today, read where a pick knows
which list it came from. **Posture:** documentation only; no schema, no data, no
code, no new gate. **Evidence:** the schema and the script, read 2026-12-23;
reasoned from the code, not driven in a browser.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a Healer's player reads the note and spends the
extra 2 by hand.

### F205 - low - a race cannot add or take a percentage on a named skill, so the Flint People's -30% to four skills is left to the player

Nightlands (Nightbane World Book Two, printed 101) gives the Flint People -30%
to swim, climb, acrobatics and gymnastics, whichever occupation teaches them. A
class can put a `base` or a `bonus` only on a skill or category it offers
itself. A variant's `skill_overrides` restates a skill its parent grants, and
`occ_skill_penalty` is one figure over all the O.C.C. skills
(`apps/character-creator/js/parser.js`). No key reaches a named skill that comes
from the other half of a pairing.

`apps/character-creator/db/add-nb-flint-people-class.sql` (branch
`pal/data/nightbane-nightlands-classes-a`) says it in `side_effects`. It is not
the first: a wording search of the racial `add-*-class.sql` scripts (2026-12-23)
shows the same shape in prose on `klied` and `nikari` (-20% to Swimming and
Prowl) and `aardan-tek` (-10% to swimming skills).
The search can miss others, and the scripts may
since have been corrected in production, which was **not read**. `F138` met the
bonus side, where `felinoid`'s +10% to Climbing and Acrobatics stayed prose for
the same reason.

**Proposal:** a class key listing `{ name, percent }`, applied once to a held
skill of that name where the wizard and the level-up settle its percentage, as
`withIqBonus` in `apps/character-creator/js/leveling.js` applies I.Q., and
recorded on the row so the sheet can explain the number. Then one data script
moves the flat ones, each read against its own page. **Posture:** a shape and its
readers; no schema, no new gate. **Evidence:** the functions and scripts named
above, read and not driven in a browser.

**Confidence:** high on the mechanism; the count is a floor. **Ongoing cost:**
one more key to carry through a pairing; while declined, the player subtracts
the figure by hand, as the class tells him.

### F206 - low - a modification fitted to an owned vehicle has no shape, so Endless Dead's vehicle armor, extras and mounted weapons are plain gear that changes nothing on the vehicle

Dead Reign Sourcebook 3: Endless Dead (printed 34-37) prints 25 things to fit to
a vehicle. Six armor grades add S.D.C. to each side covered, and all but the
lightest also set an A.R. and cut the top speed by 10% to 35%. Ten extras change range,
fuel, seating or a piloting penalty. Nine weapons mostly add to a ram.
`character_vehicles` (`db/schema.sql`, read 2026-12-23) holds an owned
vehicle's slug, names, current damage by location and notes, and nothing for a
fitted part. So
`apps/character-creator/db/~804-dead-reign-endless-dead-vehicle-gear.sql`
(branch `pal/data/dead-reign-endless-dead-vehicle-gear`) stores them as `gear`
rows. A character can carry one, and his vehicle's own figures stay as printed
in its catalog row.

`F176` is the same gap for a carried weapon and `F160` for a suit of armor.
`F170` is the neighbouring one, a catalog vehicle that is a modified unit of
another. How many other held books print parts to fit to a vehicle is **not
measured**.

**Proposal:** none to build now. If wanted, the shape that matches the
`enchantments` precedent is a JSON list of gear slugs on the
`character_vehicles` row, shown on the vehicle's card with each part's own
text. Adding up the A.R., S.D.C. and speed is larger, because the armor is
fitted per side and no vehicle row or location stands for a side. **Posture:** documentation only;
no schema, no code, no new gate. **Evidence:** the schema and the data script
named above, read 2026-12-23; no character was driven in a browser.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a player writes the fitted parts in the
vehicle's notes and works out the changed figures by hand.

### F207 - low - a martial art form's conditional bonuses and level notes never reach the sheet, so the Triad Assassin's pistol figures are only in its catalog row

Mystic China (printed 201-203) gives Triad Assassin Training no general strike
bonus. Every strike and damage figure belongs to one kind of attack with an
automatic pistol: an aimed shot, a burst, a simultaneous burst or a pistol whip.
A skill's `level_bonuses` entry says that with `applies_when`, and the sheet
shows it as a weapon bonus. A form's entry cannot.
`bonusesFromSkills` in `apps/character-creator/js/combine.js` skips a form entry
that carries `applies_when`, which is right for the combat block, and
`skillConditionalBonuses` and `skillLevelNotes` beside it are called only on the
character's skill rows, in
`functions/api/character-creator/characters/[id].js`. That route reads no
`martial_art_forms` row. So a held form's notes do not reach the sheet either,
and the form rows lean on their notes for critical strikes, death blows and
power picks.

Run on the branch with the shipped row: a level 1 entry of +4 to strike under
`applies_when` was added to a copy, and `combatPerForm` gave the same parry,
dodge, roll and attacks with no strike and nothing to say one was held back.
`skillConditionalBonuses`, handed the same form row, returned the +4 correctly,
so the reader works and is not called.

`apps/character-creator/db/~808-mystic-china-forms-c.sql` (branch
`pal/data/mystic-china-forms-shih-ba-ban-to-triad`) therefore puts each level's
pistol figures whole in that level's `note`. They could not be added up in any
case where the book lowers one (pistol whip falls from +2 at level 3 to +1 at 4).

**Proposal:** in the character route, load the rows the character's
`martial_arts` list names and return, per form at that form's own level
(`heldFormLevel`), what `skillLevelNotes` and `skillConditionalBonuses` make of
them, for the sheet to show under the form's name. **Posture:** two readers
called on more rows; no schema, no data, no new gate. **Evidence:** the functions
and the route named above, and the run; not driven in a browser.

**Confidence:** high on the mechanism. **Ongoing cost:** while declined, a player
reads a form's level notes off the catalog row or the book, not off the sheet.

### F208 - low - a class cannot cap its related skills across categories, so the Factory Worker's limit of two Rogue or Physical Electives is only a note

Dead Reign's Factory Worker (printed 91) picks six Electives, and one who grew
up in a tough city may take up to two of them from Rogue or Physical.
`skills.occ_related_skills` holds a count, a category list and `minimums`, a
floor over one category or a union of several. It has no matching ceiling:
`validateRelatedMinimums` and `relatedFloorStatus` in
`apps/character-creator/js/categories.js` read floors only, and
`functions/api/character-creator/_lib/validate-character.js` checks each related
skill against its category alone (`categoryAllows`), then the floors.

So `apps/character-creator/db/add-dead-reign-factory-worker-class.sql` (branch
`pal/data/dead-reign-occupations-b`) opens Rogue with the limit in its note, and
the picker lets all six Electives be Rogue skills.

**Proposal:** `maximums` beside `minimums`, the same `{ count, category }` or
`{ count, categories }` shape, refused by the server when passed and shown as a
running total by the picker; then one data script sets it on this class.
**Posture:** a new key and its readers; no schema. It would refuse a save, so
characters already built past a cap need a decision. **Evidence:** the functions
and the script named above, read 2026-12-24; the wizard was not opened. How many
other classes print such a cap was **not checked**.

**Confidence:** high on the mechanism, read from the code; low on whether one
class is worth it, since this cap also depends on a background the app does not
record. **Ongoing cost:** while declined, the player and the G.M. keep the limit
by hand from the note.

### F209 - low - a race variant's skill counts do not reach the paired occupation, so Dead Reign's Human Predators are still offered the Electives and Secondary skills their book takes away

In the Face of Death (printed 148-151) gives seven villain archetypes of the
Survivor a fixed skill list in place of the occupation's Elective and Secondary
skills. The Survivor is a race here and its occupation a separate class, so
`apps/character-creator/db/fix-dead-reign-survivor-human-predators.sql`
(branch `pal/data/dead-reign-in-the-face-of-death-villains`) stores the seven as
variants that add the list and set `related_skills_count: 0` and
`secondary_skills_count: 0`.

The added skills arrive and the two counts do nothing. `applyVariant`
(`apps/character-creator/js/parser.js`) moves a count only on a block the class
itself has, and the Survivor has neither; `combineClasses`
(`apps/character-creator/js/combine.js`) then takes both blocks from the
occupation. Run through `composeClass` on 2026-12-23 with the Con Artist, all
seven came out with 7 related and 5 secondary picks, the same as the plain
Survivor. `pairing_counts` does trim a pairing, but it is a class key and not in
`VARIANT_OVERRIDES`, so it would cut the plain Survivor too. A restriction on
the class tells the player to take none of those picks.

**Proposal:** add `pairing_counts` to `VARIANT_OVERRIDES`, with its validation
run on a variant's copy, then one data script giving the seven variants
`{ related: { cap: 0 }, secondary: { cap: 0 } }`. It trims creation counts only,
so an occupation's later `schedule` picks would still arrive. **Posture:** one
key on an existing list; no schema, no new gate. **Evidence:** the `composeClass`
run above; the wizard was not opened. How many other race variants want this was
**not checked**.

**Confidence:** high on the mechanism. **Ongoing cost:** while declined, the
player leaves the picks empty by hand, as the class tells him.

### F210 - low - a martial art power names one form and one level, so Dim Mak is offered to every Atemi form from level 7 and Tien-Hsueh is not granted it

Ninjas & Superspies (printed 116) opens Dim Mak to four forms only: automatic
for Tien-Hsueh, at level 7 for Chi Hsuan Men, 11 for Jujutsu and 12 for Ch'in-Na.
A `martial_art_powers` row holds one `form` and one `min_level`
(`db/schema.sql`), so
`apps/character-creator/db/~813-ninjas-and-superspies-powers-a.sql` leaves
`form` NULL, stores 7, and says the rest in the description.

Run 2026-12-24 with the shipped row's values and a Diabolic character:
`powerRefusal` in `apps/character-creator/js/martial-forms.js` allows it to an
Aikido bucket at level 7 and to a Jujutsu bucket at 7, both of which the book
refuses. `grantedMartialPowers` returns nothing for Tien-Hsueh, because
`isAutomaticPower` knows only Chi Mastery's three and a polarity of
`automatic`, which would grant it to every Atemi form. That form gains it at
level 2 (printed 108), which is in its row's level note.

F194 has the neighbouring gap, a form whose picks change category by level, and
names two forms that are granted a power by name.

**Proposal:** a JSON column on `martial_art_powers`, such as `form_levels`,
form name to `{ level, granted }`; `powerRefusal` refuses a form it does not
name or a level below that form's, `grantedMartialPowers` grants the marked
one, and one data script fills Dim Mak. **Posture:** one column and two readers;
it refuses picks now allowed, so held characters need checking first.
**Evidence:** the functions above and the run; not driven in a browser. The
book's other 28 powers were **not checked** for the same shape.

**Confidence:** high on the mechanism; low on whether one power is worth a
column. **Ongoing cost:** while declined, the G.M. keeps the form list by hand
from the description, and a Tien-Hsueh player writes Dim Mak in.

### F211 - low - Dim Mak is refused to every character who is not evil, and its page bars only the good alignments

Ninjas & Superspies (printed 117) says characters of good alignment never use
Dim Mak. The good alignments are Principled and Scrupulous (printed 18). The
selfish two, Unprincipled and Anarchist, are left open (117, read 2026-12-24).
`powerIsEvilOnly` in `apps/character-creator/js/martial-forms.js` matches Dim
Mak by name and calls it evil-only, whatever the row's `alignment` says.

Run 2026-12-24 with the shipped row's values, a Chi Hsuan Men bucket at level 7:
`powerRefusal` refuses Unprincipled and Anarchist with "is for an evil character
only", the same as Principled. The function's comment also gives p120 for Dim
Mak and p116 for the negative Chi powers; the rule for Dim Mak is on 117.
`apps/character-creator/test/checks/martial-arts.mjs` and
`apps/character-creator/test/regression.mjs` pin the evil-only reading.

**Proposal:** drop the name match and give a power two bars, evil only and not
good, read from the row's `alignment`, with the refusal worded for each; the
pinned checks move with it. **Posture:** it loosens one refusal; no schema, no
new gate. **Evidence:** the function and the run; not driven in a browser. The
choice is Nate's if the stricter rule was meant.

**Confidence:** high on the mechanism and on the page's words. **Ongoing cost:**
while declined, a selfish character cannot take a power the book leaves open to
him.

**Extended 2026-12-24:** Mystic China's Long-Distance Dim Mak (printed 152) has
the same bar, good alignments never, and fails the other way: nobody is refused.
Its row in `apps/character-creator/db/~846-mystic-china-powers-adv-atemi-chi.sql`
says "Never used by good alignments", which has no "evil" in it, and the name
match wants a name that starts with Dim Mak. Run 2026-12-24 with that row and an
Advanced Atemi bucket: `powerRefusal` allows Principled, Scrupulous, Anarchist
and Diabolic alike. The two bars proposed above would cover it.

### F212 - low - a martial art power has no bonuses column, so what Body Hardening adds never reaches the sheet

Ninjas & Superspies' seven Body Hardening Exercises (printed 117) are mostly
permanent bonuses: Stone Ox gives +2 P.E. and +25 S.D.C., Winter Training +2D6
S.D.C., +1D6 hit points and +1 P.E., Iron Hand +1 P.S., +5 S.D.C. and +2 damage
on hand strikes, and so on. `martial_art_powers` (`db/schema.sql`) has no
`bonuses` column, though `martial_art_forms` and `skills` have one, so
`apps/character-creator/db/~813-ninjas-and-superspies-powers-a.sql` states them
in each description.

A held power is stored in `characters.powers` as a name, form, category and Chi
cost (`martialPowersPayload` in `apps/character-creator/js/wizard-payload.js`),
so nothing downstream could add them either.

**Proposal:** a `bonuses` JSON column in the class `bonuses` shape, as
`martial_art_forms` has, folded in for each held power the way a held form's
are, then one data script for the seven rows. Iron Hand's hand-strike damage and
Kick Practice's kick bonuses hold only for those attacks and need a conditional
entry, which F207 found the sheet does not show for a form. Dice (2D6, 1D6)
would be rolled once. **Posture:** one column and its readers; no new gate.
**Evidence:** the schema and the function named, read 2026-12-24; not driven in
a browser. Whether later powers of this book or Mystic China's print permanent
bonuses was **not checked**.

**Confidence:** high on the mechanism, read from the code. **Ongoing cost:**
while declined, a player adds each exercise's bonuses to the sheet by hand.

**Extended 2026-12-25:** Mystic China's powers print them too. Six of its seven
Demon Hunter exercises (printed 156-157) do, among them Ao Dah Jong's +2 P.E.
and +15 S.D.C. and Demon Wrestling's +3 P.S., +1 P.E. and +6D6 S.D.C.; the
seventh, Resist Chi Influence, is a percentage save. The Sung Chi technique
(160) gives +5 to save vs horror factor while the character holds positive Chi.
All are in the descriptions of
`apps/character-creator/db/~852-mystic-china-powers-demon-kata-tech-zen.sql`,
so the one data script proposed above would fill those seven rows as well.

### F213 - low - a creature whose A.R. or Horror Factor is printed as dice has no column for them, so every Bontu copied into a campaign has the lowest of both

Aliens Unlimited Galaxy Guide (printed 125-126) rolls the Bontu's natural A.R.
as 2D4+7 and its Horror Factor as 1D6+6. `creatures.ar` and
`creatures.horror_factor` (`db/schema.sql`) are INTEGER, where the pools and
attributes beside them hold formulas. So
`apps/character-creator/db/~816-aliens-unlimited-galaxy-guide-riath-b.sql`
stores the low ends, 9 and 7, and puts the dice in `pools_note`.

`from-creature.js` in `functions/api/character-creator/campaigns/[id]/npcs/`
rolls the pools and attributes of each individual and writes `ar` and
`horror_factor` into its notes as stored. Six Bontu added at once all read
Natural A.R. 9 and Horror Factor 7, with the dice further down the same notes.

**Proposal:** none to build now. If wanted, let both columns hold a formula in
the grammar `apps/character-creator/js/creature-roll.js` already reads, and
roll them there with the pools. **Posture:** documentation only; no schema, no
data, no code, no new gate. **Evidence:** the schema, the script and the
endpoint above, read 2026-12-24; no Bontu was added to a campaign. How many
other held creatures print either figure as dice was **not checked**.

**Confidence:** high on the mechanism, read from the code; low on whether it is
worth building. **Ongoing cost:** while declined, a G.M. rolls the two figures
by hand from the notes.

### F214 - low - a spell priced by who casts it has one price, so Through the Glass Darkly's Mirror spells cost any caster but a Mirrormage half what the book says

Through the Glass Darkly (Nightbane World Book Three, printed 71) prints its 19
Mirror spells at the Mirrormage's price and charges any other caster double. The
book lets a Mystic learn them from 4th level (printed 12). `spells.ppe` holds one
number and no key of a class scales it. So
`apps/character-creator/db/~819-nightbane-through-the-glass-darkly-spells-d.sql`
stores the Mirrormage's price and puts the double in `ppe_note` (Nate,
2026-12-20).

A picked spell is saved with `cost` from `spells.ppe` and `cost_note` from
`ppe_note` (`apps/character-creator/js/wizard-payload.js` and
`functions/api/character-creator/_lib/power-picks.js`). The sheet's use button
takes `cost` off the pool, so a Mystic's Man in the Mirror spends 120 and not 240,
with the note beside it. No class can pick a Mirror spell from a level-gated list
until one names `mirror` in `magic.spell_traditions_allowed` (`F57`), and none
does yet. `F204` is the same shape for a psychic power priced by its list.

**Proposal:** none to build now. If wanted, a class key that multiplies the cost
of one tradition's spells, applied where the two files above write `cost`, and
set on `nb-mystic` when it is given the `mirror` tradition. **Posture:**
documentation only; no schema, no data, no code, no new gate. **Evidence:** the
page, the script and the code above, read 2026-12-24 and not driven in a browser.

**Confidence:** high on the mechanism, read from the code; low on whether it is
worth building. **Ongoing cost:** while declined, a player who is not a
Mirrormage reads the note and spends the other half by hand.

**Note, 2026-12-24 (still open):** two classes now reach the Mirror spells, by
name in a list and not through `magic.spell_traditions_allowed`: `nb-mirrormage`,
whose price the rows hold, and `nb-mystic` from 4th level, whose Intuitive Magic
ability states the double. The Mirrormage has the mirror image of this gap:
printed 21 gives him half P.P.E. on every spell, so the spells on his list that
are not Mirror magic are listed at twice what he pays, and an ability says so.

### F215 - low - Chi Mastery's three automatic abilities are granted with the category, not with a Chi Mastery pick, so a character who picks none of its skills still gets them

Ninjas & Superspies (printed 118) gives Chi Awareness, Chi Relaxation and Chi
Combat to a character who chooses any Chi Mastery skill, and calls those without
one totally vulnerable in Chi combat. The rows are in
`apps/character-creator/db/~820-ninjas-and-superspies-powers-b.sql` with the
polarity `automatic`.

`grantedMartialPowers` in `apps/character-creator/js/martial-forms.js` asks
only whether a held form opens the category. Run 2026-12-24 with Aikido's local
row and three level 1 picks, two Atemi and one Zenjoriki: it grants all three,
and `martialPowerFindings` accepts them with no violation and no warning.
`apps/character-creator/test/checks/martial-arts.mjs` pins the grant by
category.

**Proposal:** grant them only when a picked power is Chi Mastery's, at creation
and when a later level's pick is the first one, and move the pinned checks with
it. **Posture:** one function and its callers; no schema. It takes abilities
from characters who hold them now, so those need checking first. **Evidence:**
the function and the run above; not driven in a browser. Whether the claim of a
banked pick can add a granted power was **not checked**.

**Confidence:** high on the mechanism and on the page's words. **Ongoing cost:**
while declined, a character of a Chi Mastery form can defend against negative
Chi and regain Chi in an hour without having paid a pick for it.

### F216 - low - Weapon Kata is one power that names no weapon and can be held once, so a second weapon cannot be taken

Ninjas & Superspies (printed 123) makes a Weapon Kata good for one W.P. and one
martial art form, and gives the full W.P. for the weapon named. A character may
want one per weapon. It is one row in
`apps/character-creator/db/~820-ninjas-and-superspies-powers-b.sql`.

A pick is saved as a name, form, category and Chi cost
(`martialPowersPayload` in `apps/character-creator/js/wizard-payload.js`), so
the weapon is not recorded and its W.P. is not granted. Run 2026-12-24 with
Isshin-Ryu Karate's local row and Weapon Kata picked twice,
`martialPowerFindings` in `apps/character-creator/js/martial-forms.js` refuses
the second as `martial_power_duplicate`. The same run accepts it for Tae Kwon Do,
whose page bars it (printed 104); F194 records that bar as a note.

**Proposal:** none to build now. If wanted, a flag on `martial_art_powers` for a
power that takes a choice, the choice saved with the pick, and the duplicate
rule read on name and choice together. **Posture:** documentation only; no
schema, no data, no code, no new gate. **Evidence:** the page, the functions and
the run above; not driven in a browser.

**Confidence:** high on the mechanism; low on whether one power is worth a
column. **Ongoing cost:** while declined, the player writes the weapon and its
W.P. in by hand.

### F217 - low - the generator has no rule for the Aquatic Animal Form combinations, so once a character can reach them it would offer a combination inside a combination and add every animal's bonuses together

Nightbane Survival Guide (printed 75) has two combination entries on its
Aquatic Animal Form table. Both ignore and reroll 96% or higher. A combination
of two gives one animal's whole set of bonuses, chosen or rolled on 1D6. A
combination of three adds two chosen sets and drops the third. The rows are in
`apps/character-creator/db/~821-nightbane-survival-guide-morphus-aquatic.sql`
with the rule in `route_rule`, which the generator does not read.

`MORPHUS_RULES` in `apps/character-creator/js/morphus.js` has no entry for
either. Run 2026-12-24 with the repo's rows and one Appearance route pointed at
the table in memory: both combinations offer the 96-98 and 99-00 entries again,
and the finished Morphus keeps every animal's bonuses, with nothing in `omit`.
`rulesDisagreeWithRows` reports nothing, because it checks the rules against
the rows and not the rows for a missing rule. Nothing is wrong for a character
today: no row routes to the table (F183).

**Proposal:** two map entries with `children: { from: 96 }`, and a second kind
of combination beside `animalBonuses`: that one rolls 1D6 per bonus, as the core
table does, and this one keeps or drops an animal's whole set. **Posture:** one
module and the step that asks which set; no schema. **Evidence:** the page, the
module and the run above; not driven in a browser.

**Confidence:** high on the mechanism and on the page's words. **Ongoing cost:**
none until F183 is taken; after that, too many bonuses on every aquatic
combination.

### F218 - low - a Morphus entry has one set of bonuses, so three Dolphin/Whale entries that print a set per species give the sheet only what the two share

Nightbane Survival Guide (printed 76-77) prints separate bonuses for a dolphin
and for a whale under Full Cetacean, Were-Cetacean and Humanoid Dolphin or
Whale. A `morphus_characteristics` row has one `bonuses` block and one
`horror_factor`, and its `sub_choices` are labels that carry no numbers. So
`apps/character-creator/db/~821-nightbane-survival-guide-morphus-aquatic.sql`
stores the figures both species share and describes the rest by species. All
three lose their S.D.C. that way, and two lose their Horror Factor. The core
Insectoid rows treat hard and soft bodies the same way.

**Proposal:** none to build now. If wanted, a `bonuses` and a `horror_factor`
per sub-choice, read where `rollTraitResult` in
`apps/character-creator/js/second-form.js` rolls a result; the sub-choice would
then have to be made before the dice. **Posture:** documentation only; no
schema, no data, no code, no new gate. **Evidence:** the script, the table in
`db/schema.sql` and the generator, read 2026-12-24; reasoned from the code, not
run.

**Confidence:** high on the mechanism; low on whether it is worth a column.
**Ongoing cost:** while declined, the player adds the species' own figures by
hand.

### F219 - low - a Hand to Hand style is paid for in related skills only, so Dead Reign's Half-Living cannot buy the Martial Arts its book sells for one O.C.C. skill

Dead Reign's Half-Living (printed 71) has Hand to Hand: Expert, which "can be
changed to Martial Arts at the cost of one O.C.C. skill", and it has no Elective
skills at all. `skills.hand_to_hand.costs` is a price in related-skill picks
(`apps/character-creator/js/hand-to-hand.js`), and this class has none to spend.
With `costs: { martial_arts: 1 }`, as
`apps/character-creator/db/add-dead-reign-half-living-class.sql` (branch
`pal/data/dead-reign-classes-a`) stores it, `handToHandBlock` refuses the style
as `too_dear` on the related list and as `wrong_list` on the secondary list. The
player is told to settle the swap with the G.M. in a restriction line.

**Proposal:** none to build now. If wanted, a `pay_with: occ_skill` beside
`costs`, which lets the player name the granted O.C.C. skill to give up, drops it
from the character and grants the style; the server would have to accept the
missing grant. A variant per skill given up is the other way, and is about
twenty variants. **Posture:** documentation only; no schema, no code, no new
gate. **Evidence:** `handToHandBlock` run on this class, 2026-12-24, with the
answers above; the wizard was not opened. How many other classes print such a
price was **not checked**.

**Confidence:** high on the mechanism; low on whether one class is worth it.
**Ongoing cost:** while declined, the player and the G.M. make the swap by hand.

**Widened 2026-12-25 to prices in Secondary Skills.** Revised Ninjas &
Superspies sells Agent styles for Secondary Skills: the Private Eye (printed 51)
has Basic free, Expert for one and Martial Arts for two, and the Professional
Free Agent (printed 52) has Expert free and Martial Arts for one. These classes
grant no related skills to pay with.
`apps/character-creator/db/add-ns-private-eye-class.sql` and
`apps/character-creator/db/add-ns-professional-free-agent-class.sql` store each
style as a variant with that many fewer Secondary Skills, so the count is right
at creation. The style is then chosen with the variant and not in the skills
step. The proposal is unchanged.

**Widened again 2026-12-25, to a martial art form as the thing bought.** The
same book's Thief (printed 52) may give four Secondary Skills for one of four
martial art forms instead of an Agent style. `VARIANT_OVERRIDES`
(`apps/character-creator/js/parser.js`) does not hold `martial_arts`, so a
variant cannot carry the form, and a `martial_arts` block on the class would
offer a free form beside every Agent style.
`apps/character-creator/db/add-ns-thief-class.sql` stores the Agent styles and
names the swap in a restriction line, and a Thief who holds a form is refused
as `martial_arts_not_offered` (`martialArtsFindings`,
`apps/character-creator/js/martial-forms.js`, run on this class; the create
endpoint and the wizard were not). If wanted,
adding `martial_arts` to `VARIANT_OVERRIDES` would let a fourth variant carry
the forms at four Secondary Skills.

**Widened 2026-12-26, to a form given up for an Agent style.** Two more of that
book's classes meet the same missing key. The Cyborg Soldier (printed 55) may
give two Secondary Skills for one of four forms, which is the Thief's case. The
Commando Mercenary (printed 54) is the reverse: the Assassin (Agent) style is one
of the eleven choices in its list of forms, at no cost.
`apps/character-creator/db/add-ns-commando-mercenary-class.sql` stores the ten
forms and names the style in a restriction line, and
`apps/character-creator/db/add-ns-cyborg-soldier-class.sql` names its swap in
one. In the wizard a Commando who wants the style cannot go on without a form:
`martialBlocker` in `apps/character-creator/app.js` asks for a Primary while
one is open to the character (read, not run in a browser). The same change to
`VARIANT_OVERRIDES` would serve both, if a variant could also drop the block.

### F220 - low - an ability can restate the number of related skills but not of secondary skills, so Through the Glass Darkly's Acolyte who trades Secondary Skills for psychic powers is still offered all six

Through the Glass Darkly (Nightbane World Book Three, printed 14) lets an Acolyte
take one psychic power in place of one Secondary Skill at creation, up to all
six. `apps/character-creator/db/add-nb-acolyte-class.sql` stores the trade as a
pick-one group whose options carry the powers. An option can carry
`related_skills_count` (`F24`), which `apps/character-creator/js/abilities.js`
folds into the composed class. `grep secondary_skills_count` over
`apps/character-creator/js/`, 2026-12-24, finds that key only in `parser.js`, on
a class variant and never on an ability. So a character with six powers is still offered six Secondary Skills, and
each option's text tells the player how many to take. The same page lets a new
power replace a new related skill at levels 3, 6, 9 and 12; that is prose too.

**Proposal:** none to build now. If wanted, a `secondary_skills_count` on an
ability, folded beside `related_skills_count` in the same function, validated in
`apps/character-creator/js/parser.js`, and one `fix-` script that sets it on the
seven options. **Posture:** documentation only; no schema, no code, no new gate.
**Evidence:** the page and the code above, read 2026-12-24; the wizard was not
opened. How many other classes print such a trade was **not checked**.

**Confidence:** high on the mechanism, read from the code; low on whether one
class is worth it. **Ongoing cost:** while declined, the player leaves the traded
picks empty by hand.

### F221 - low - a Morphus route is all or nothing, so the Stuffed Animal's animal, taken at half its S.D.C., Spd and bonuses, is rolled by hand

Nightbane Survival Guide (printed 81-82) has a Stuffed Animal entry on its
Artificial Appearance table. The player rolls on any Animal Form table for the
kind of animal and keeps its abilities at half the S.D.C., Spd and bonuses, or
takes a classic Teddy Bear with no roll.
`apps/character-creator/db/~832-nightbane-survival-guide-morphus-artificial.sql`
stores no `routes` on the row and puts the rule in `route_rule`, which the
generator does not read.

`MORPHUS_RULES` in `apps/character-creator/js/morphus.js` can make a route
depend on a sub-choice (`routesOnlyWith`), so the Teddy Bear half has a shape.
Nothing there halves what a routed result gives: `animalBonuses` only chooses
which animal's bonuses apply. A plain route would add the animal's bonuses in
full. Nothing is wrong for a character today: no row routes to the table yet.

**Proposal:** none to build now. If wanted, two sub-choices on the row, a
`routes` to Animal Form, and a map entry with `routesOnlyWith` and a new
`halveChildren`, applied where `morphusResults` builds the stored results.
The book does not say how a half is rounded, so that needs a ruling.
**Posture:** documentation only; no schema, no data, no code, no new gate.
**Evidence:** the row and the module, read 2026-12-24; reasoned from the code,
not run.

**Confidence:** high on the mechanism; low on whether one entry is worth it.
**Ongoing cost:** while declined, the player rolls the animal by hand and adds
half of it.

### F222 - low - a martial art power cannot be marked as part of another, so Activate Negative Chi is offered as a pick of its own beside Control Negative Chi

Mystic China (printed 155) prints Activate Negative Chi as the first of three
uses of Control Negative Chi, with its own cost and damage, and its master list
(printed 149, read 2026-12-24) does not name it.
`apps/character-creator/db/~846-mystic-china-powers-adv-atemi-chi.sql` gives it
a row, category `advanced_chi_mastery`, so that the figures are held, and says
in the description that it is not a separate choice.

Run 2026-12-24 with the shipped rows, a Diabolic character and an Advanced Chi
Mastery bucket: `powerRefusal` in `apps/character-creator/js/martial-forms.js`
allows both. A player can spend a second pick on a use he already has, or take
the one use alone. A `martial_art_powers` row (`db/schema.sql`) has no column
naming a parent. The `automatic` polarity is not a substitute: it would grant
the use to every character whose form opens the category.

**Proposal:** a nullable `part_of` column holding the parent power's name;
`powerRefusal` refuses such a row and names the parent, and one data script
fills this one. The cheaper option is to drop the row, since the parent's
description could carry the cost and damage. **Posture:** one column and one
reader, or one data script; it refuses a pick now allowed. **Evidence:** the
function and the run; not driven in a browser. Whether the book's other 22 new
powers have the same shape was **not checked**.

**Confidence:** high on the mechanism; low on whether one power is worth a
column. **Ongoing cost:** while declined, only the row's description warns the
player off a wasted pick.

**Checked 2026-12-25:** none of the other 22 has the shape. Each is an entry of
its own on printed 156-163, so this stays one power.

### F223 - low - a creature whose Main Body is dice is rolled twice, so a Gorehound copied into a campaign has one M.D.C. pool and another in its notes

Splicers (printed 117) prints the Gorehound's main body as 4D10+180 plus its
P.E. The figure is stored twice, in `creatures.mdc` and in the Main Body row of
`creature_locations`
(`apps/character-creator/db/~844-splicers-war-mounts-pp109-118-locations.sql`).
`rollCreature` in `apps/character-creator/js/creature-roll.js` rolls the pools
and then each location, each on its own. Run 2026-12-24 with the shipped rows,
one Gorehound came out with a pool of 215 and a Main Body of 218.
`functions/api/character-creator/campaigns/[id]/npcs/from-creature.js` puts the
first in `mdc_max` and writes the second into the notes.

It is not one book's shape: in production the same day, before this script was
applied, 34 creatures held a Main Body whose dice are the same as their own
pool (`q.mjs --remote`), all in S.D.C. The Behemoth and Dracos are not
affected, because theirs are fixed numbers.

**Proposal:** in `rollCreature`, a location named exactly `Main Body` whose
`sdc` or `mdc` formula equals the row's own takes the pool already rolled, with
a smoke case that fails today. **Posture:** one function; no schema, no data,
no new gate; individuals already in a campaign keep their notes. **Evidence:**
the run and the count above, and both files read 2026-12-24; not driven in a
browser.

**Confidence:** high, it was run. **Ongoing cost:** while declined, the G.M.
picks which of two main bodies is the real one.

### F224 - low - a rider and a linked mount fight as one, and the sheet has no shape for it, so a Splicers rider adds his War Mount's attacks and bonuses by hand

Splicers (printed 110) joins a rider and a true War Mount while the neural link
holds: their attacks per melee and combat bonuses are added together and the
rider decides how to spend them, and the two separate again when he dismounts.
The mounts are `creatures` rows (Nate's ruling of 2026-12-20). A character can
own a machine through `character_vehicles` (`db/schema.sql`), whose
`vehicle_slug` references `vehicles` alone, so a mount cannot be attached to its
rider's sheet, and nothing adds its bonuses while it is ridden. The rule is
prose in the `natural_abilities` of the Behemoth and the Dracos
(`apps/character-creator/db/~843-splicers-war-mounts-pp109-118.sql`).

`F139` was closed on 2026-10-15 holding the neighbouring gap, that no class can
grant a creature as a mount (the Blood Rider), and `F173` is the same want for a
robot's bonuses. The sheet already lists bonuses that apply only in a named
situation (`apps/character-sheet/sheet.js`, *Conditional bonuses*), fed from
skills and not from a creature.

**Proposal:** none to build now. If wanted, a character's creature companion, a
row of its own like `character_vehicles` with `creature_slug`, and its
`combat` shown on the sheet as one conditional line, "while linked", never
added to the totals. **Posture:** documentation only; no schema, no data, no
code, no new gate. **Evidence:** printed 110, the schema and the sheet, read
2026-12-24; no page was opened in a browser.

**Confidence:** high on the mechanism; low on whether it is worth building
before the Outrider is imported. **Ongoing cost:** while declined, the player
keeps the mount as a campaign NPC and does the sum himself.

### F225 - low - a Morphus result cannot lower the Horror Factor, so four Disproportionate Head entries store a reduction the sheet ignores, and a fifth is described only

Nightbane Survival Guide (printed 87) gives Large Head -2 to the Horror Factor
and No Chin, Tiny Teeth and Pencil Neck -1 each. Wee Folk (printed 91) lowers it
by 1D4.
`apps/character-creator/db/~841-nightbane-survival-guide-morphus-dinosaur.sql`
stores the four whole numbers in `horror_factor` as printed. The column's field
type refuses negative dice, so Wee Folk's is in its description and `note`.

`horrorAdded` in `apps/character-creator/js/second-form.js` reads an unsigned
whole number or dice and returns 0 for anything else, so the sheet shows the
Horror Factor without the reduction and says nothing. `horrorPart` in
`apps/character-creator/js/morphus.js` puts a plus sign before whatever it
finds, so the generator would label No Chin "Horror Factor +-1". Nothing is
wrong for a character today: no stored row routes to the Disproportion or
Fantasy table yet. The New Appearance and New Characteristics tables (printed
70-71), still to be imported, do.

**Extended 2026-12-25:** Heroic Proportions, on the same book's Angelic table
(printed 74), lowers the Horror Factor by 1D4. It is described the same way as
Wee Folk in
`apps/character-creator/db/~894-nightbane-survival-guide-morphus-alien.sql`,
and its -1D4 moves into the column with Wee Folk's if this is taken. No stored
row routes to that table yet; the New Appearance table does.

**Proposal:** let `horrorAdded` take a signed whole number and signed dice, as
`isSignedDiceBonus` already does for the `bonuses` block; let `horrorPart`
print the sign it is given; let the column's field accept signed dice, and then
move Wee Folk's -1D4 into it. The book gives no floor for a total driven below
zero, so that needs a ruling. **Posture:** two functions and a field type, one
data correction; no schema, no new gate. **Evidence:** both functions were run
on 2026-12-24 with a fixture row: a form of Horror Factor 8 with a -1 result
came out 8, with a 1 result 9, and `horrorPart` returned "Horror Factor +-1".
No page was opened in a browser.

**Confidence:** high; small. Best taken before or with the New Appearance table.
**Ongoing cost:** while open, a player with one of these heads takes the points
off by hand.

### F226 - low - a Morphus result cannot give P.P.E., so three Fantasy entries describe a pool bonus the sheet never adds

Nightbane Survival Guide (printed 90-91) gives +3D6 P.P.E. with Wizard Robes,
+4D6 with Wee Folk, and +1D6x10 and a further 3 per level of experience with
Aura of Magical Power.
`apps/character-creator/db/~841-nightbane-survival-guide-morphus-dinosaur.sql`
puts all three in the description, with the reason in each `note`.

A second form's pools are S.D.C. and hit points only: `SECOND_FORM_POOLS` in
`apps/character-creator/js/parser.js`, which `foldBlock` and the dice list in
`apps/character-creator/js/second-form.js` both walk. A `ppe` key in a result's
`bonuses.pools` is skipped. That was right for the core tables, where the two
forms share one P.P.E. pool, and it leaves nowhere to put these. Torpedo Tubes
(printed 83) is the same want in reverse, 6 P.P.E. spent for good per tube, also
described. Nothing is wrong for a character today: no stored row routes to the
Fantasy table yet.

**Extended 2026-12-25:** The Mask of Darkness, on the same book's Infernal table
(printed 92-93), gives +2D6 P.P.E. per level of experience: dice per level,
where Aura of Magical Power adds a flat 3. It is described the same way in
`apps/character-creator/db/~863-nightbane-survival-guide-morphus-infernal.sql`,
and no stored row routes to that table yet.

**Extended again 2026-12-25:** Child, on the same book's Victim table (printed
100), gives +3D6 P.P.E., described the same way in
`apps/character-creator/db/~881-nightbane-survival-guide-morphus-undead.sql`.
No stored row routes to that table yet either.

**Proposal:** none to build now. If wanted, a result's `ppe` added to the
character's one P.P.E. maximum rather than to a pool of the Morphus's own, with
a per-level part. Whether the bonus is there while the character wears the
Facade is a ruling the book does not give outright. **Posture:** documentation
only; no schema, no data, no code, no new gate. **Evidence:** the parser and the
module, read 2026-12-24, and `secondFormView` run with a fixture result
carrying `ppe` and `sdc`: the S.D.C. came through and the P.P.E. did not.

**Confidence:** high on the mechanism; low on whether three entries are worth
it. **Ongoing cost:** while declined, the player adds the P.P.E. by hand.

### F227 - low - a cybernetic sold by the point counts once per point against a class's attachment cap, so a Wired Agent cannot buy extra S.D.C. for his one arm

Revised Ninjas & Superspies (printed 68-69) sells Extra Strength, Extra Armor
and Extra S.D.C. for an artificial hand or arm by the point.
`apps/character-creator/db/~857-ninjas-and-superspies-cyber-b.sql` stores each
at the price of one point, so the quantity is the number of points and the
account is charged correctly. `cyberAccountState` in
`apps/character-creator/js/cyber-account.js` also adds that quantity to the
item count and to the count of its kind. Every augmentation option, bought once
or by the point, is an `(Attachment)` as well, so it counts beside the limb it
is built into.

The Wired Agent is the one class in the book with a cap on attachments (four
modifications, at most one an attachment). For him, 50 points of Extra S.D.C.
is 50 attachments, and an arm with any one option is two. The other classes
that may buy attachments have no such cap. Nothing is wrong for a character
today: no class carries the account yet.

**Proposal:** none to build now. If wanted, a mark on an option that keeps it
out of the count while its price is still charged. Whether an option is a
modification of its own is a ruling the book does not give. **Posture:**
documentation only; no schema, no code, no new gate. **Evidence:** the module,
read 2026-12-25, and `cyberAccountState` run with a fixture class (four items,
one attachment): 50 points of arm S.D.C. spent $5,000 and was refused as 50
attachments, and an arm with one option was refused as two.

**Confidence:** high on the mechanism; low on how the book means the cap.
**Ongoing cost:** while declined, a Wired Agent's options are agreed at the
table.

**Widened 2026-12-25 to implants.** The same book (printed 72-73) sells five
options for the On-Body Computer and four for any implant.
`apps/character-creator/db/~866-ninjas-and-superspies-cyber-c.sql` stores each
as an `(Implant)`, so a class capped on implants cannot buy one beside the
implant it improves. The Gadgeteer (1 implant or 1 disguise, $150,000) is the
sharpest case. `cyberAccountState` run with a fixture of that account, one
item: an On-Body Computer alone passed, and with its Speech Synthesizer
($86,000 in all) was refused as 2 implants. The proposal is unchanged.

### F228 - low - a skill taken once per type can be held once, so an Aliens Unlimited Galaxy Guide character cannot take Xeno-Biology for a second kind of alien

Five of the 25 skills in
`apps/character-creator/db/~855-aliens-unlimited-galaxy-guide-skills.sql` are
printed as one selection per type (printed 201-204): Alien Technology
Mechanics (a technology), Pilot Robot (a model), Robot Combat (a class of
robot, up to three), Anthropology: Alien and Xeno-Biology (a type of race; four
selections cover most). Ninjas & Superspies' Oriental Philosophies and Sports
carry the same rule in their notes (`--remote`, 2026-12-25).

A character holds a skill name once. The wizard's `toggleSkill` in
`apps/character-creator/app.js` un-picks a name clicked again, and
`resolvePicks` in `functions/api/character-creator/_lib/skill-picks.js`
refuses one picked twice or already known. The one exception is
`isRepeatableRow` in `apps/character-creator/js/language-skills.js`, whose
`FAMILIES` are Language and Literacy only: their Other row asks for a name
and stores a separate skill. So the type chosen is not recorded, and a second
type is refused.

**Proposal:** none to build now. If wanted, let a catalog row say that it is
taken once per type, and give it the same prompt and stored name as
Language: Other. **Posture:** documentation only; no schema, no code, no new
gate. **Evidence:** the three functions, read 2026-12-25, and `resolvePicks`
run with Xeno-Biology twice in one request and again when held: both refused.
How many other catalog rows are printed this way is **not measured**.

**Confidence:** high on the mechanism.
**Ongoing cost:** while declined, the type is agreed at the table and a second
one is written in by hand.

### F229 - low - Fear the Reaper's Road Reaper Personality table has real bonuses and is not on the Reaper, though a roll group could hold it today

Fear the Reaper (printed 23-24) has a percentile table of ten personalities for
a Road Reaper. Eight give bonuses that always apply, to attributes, Hit Points,
combat or the save vs Horror Factor. The Avenger's strike and parry, and all
that the Untrusting and the Psycho-Biker give, hold only in a stated situation. The Reaper class (`dead-reign-reaper`) does not offer it, so a player
who rolls on it adds the result by hand.

The book's survey called this a need for code. It is not: a `choose: 1` ability
group whose options carry their band in the name already gets a roll button
(`abilityRollBands` in `apps/character-creator/js/abilities.js`), and an option
with no band is one a roll never lands on, which is how a table stays optional.

**Proposal:** none to build now. If wanted, one data script adds the ten rows and
a "No personality rolled" option to the Reaper, the conditional bonuses as text.
The table is for Road Reapers, and the class also covers Reapers outside the
club, so the group's label has to say so. The core book's Special Aptitude
Bonuses (Dead Reign printed 159-163) are the same kind of table for every class,
and were **not checked** here. **Posture:** documentation only; no schema, no
code, no new gate. **Evidence:** a scratch copy of the class with the eleven
options, run 2026-12-25: `class-check` read it as ready with no warning,
`abilityRollBands` found ten bands, the Natural Leader's bonuses reached the
class totals and the unbanded option added nothing. The wizard was not opened.

**Confidence:** high on the mechanism; low on whether an optional table should be
a pick every Reaper has to answer.
**Ongoing cost:** while declined, the personality is rolled at the table and its
bonuses are written in by hand.

### F230 - low - a spell that spends Chi as well as P.P.E. has one cost, so Mystic China's Chi Magic takes only its P.P.E. off the sheet

Mystic China (printed 71-79) prices its Chi spells in P.P.E., and some of them
spend the caster's Chi too. Of the 24 at levels 1-3, Convert Chi to P.P.E. may be
cast for 1 P.P.E. or 6 Chi, Fill Object with Chi takes 1 to 3 Chi or more by the
size of the item, Exhale Obscuring Smoke and Exhale Burning Cloud invest as much
Chi as the caster wants in the cloud, and the light, spark and heat spells burn
Chi for as long as they last. The two conversions also move points from one pool
to the other.

Of the 25 at levels 4-7 (printed 79-86), six more spend the caster's Chi:
Invoke Chi Zoshiki takes 1 Chi per minute, Transmute Object into Chi at least 5
per object, and Exhale Electrostatic Fog, Exhale Poison Cloud, Exhale Cloud of
Acid and Evoke Animus of Pure Chi invest as much as the caster wants. Detach
Living Gas Cloud only controls a cloud already paid for.
`apps/character-creator/db/~886-mystic-china-chi-spells-4-7.sql` writes them the
same way.

Of the 21 at levels 8-11 (printed 86-93), four more do: Evoke Animus of
Elemental Wood, Fire, Metal and Earth each invest as much Chi as the caster
wants. `apps/character-creator/db/~893-mystic-china-chi-spells-8-11.sql` writes
them the same way.

Of the 16 at levels 12-15 (printed 93-98), three more do: Evoke Animus of
Elemental Water and Spit Dragon Pearl invest as much Chi as the caster wants, and
Chi Cache seals some of his own in a packet, with Negative Chi on top for its
Contrivance. `apps/character-creator/db/~899-mystic-china-chi-spells-12-15.sql`
writes them the same way.

The mudra (printed 103-112) go further: they cost Chi and no P.P.E. at all. The
first 16, in `apps/character-creator/db/~905-mystic-china-mudra-a.sql`, cost 0 to
20 Chi and are stored at 0 P.P.E. with the Chi first in the description, so using
one takes nothing from either pool. The other 19, in
`apps/character-creator/db/~908-mystic-china-mudra-b.sql`, are stored the same way
and also cost 0 to 20; two of them, Evocation of Healing Energy and Fulfilling of
the Vow, take Positive Chi only. That is all 35.

`spells` has `ppe` and `ppe_note` and no Chi cost, so
`apps/character-creator/db/~867-mystic-china-chi-spells-1-3.sql` writes the Chi in
the description (Nate, 2026-12-20). A character can hold a Chi pool
(`chi_current`), but the sheet's use button takes one cost from one pool:
`usePower` in `apps/character-sheet/sheet.js` writes only the pool that
`powerPool` names. So a cast spends the P.P.E. and leaves the Chi where it was.
No published class can learn these spells yet; the Fang Shih, Tao Shih and Wu Shih
of this book are still to come.

**Proposal:** none to build now. If wanted, a `chi_cost` and `chi_note` column on
`spells`, carried onto the saved power like `cost_note`, and a use button that
spends both pools. Decide it when the mudra are in, because their cost is Chi
alone. **Posture:** documentation only; no schema, no code, no new gate.
**Evidence:** the pages, the script and `usePower`, read 2026-12-25 and not
driven in a browser.

**Confidence:** high on the mechanism, read from the code; low on whether it is
worth building.
**Ongoing cost:** while declined, a player reads the description and takes the Chi
off by hand.

### F231 - low - a pool that is an attribute with no dice of its own rolls its per-level die at level one, so a new Biotic has 1 to 8 M.D.C. too many

Splicers' Biotic (printed 147) has P.E. x10 M.D.C. at level one and gains 1D8
from level two. `apps/character-creator/db/add-splicers-biotic-class.sql` stores
"P.E. x 10, +1d8 per additional level". `rollPoolFormula` in
`apps/character-creator/js/dice.js` adds an attribute to the first dice it
finds, and the only dice here are the per-level ones. So P.E. 12 rolls 121 to
128 where the book gives 120. For "P.E. + 1D6 per level" that reading is right,
because hit points do take the die at level one; the word "additional" is what
says otherwise, and only the level-up reads it (`F133`).

Six published classes have the same shape, found by running every
`_base` string that says "additional level" through `poolFormulaBounds` with
and without its per-level part (`--remote`, 2026-12-25; 128 strings, all
attributes at 12): `african-priest` (P.P.E.), and `mind-bleeder`,
`medicine-man`, `ursa-warrior`, `battle-cat` and `kill-cat` (I.S.P.). The same
run shows `mind-bleeder`'s flat 10 and `medicine-man`'s flat 12 missing from the
pool: M.E. 12 and no more, before the die. That is the flat-term rule
`apps/character-creator/docs/known-limitations.md` describes (read 2026-12-25),
and those two strings predate it or missed it.

**Proposal:** drop the dice that stand before "per additional level" or "for
each additional level" from the level-one reading, in the one function the roll
and its bounds share. Then a data script moves the two flat terms to
`bonuses.pools`. **Posture:** a fix to what a NEW character rolls; nothing
back-filled. It lowers the server's maximum as well, so check that no saved
character then draws `pool_out_of_range`. **Evidence:** the run above; the
wizard was not opened, and variants and abilities that state a base were
**not checked** apart from the strings the run found.

**Confidence:** high on the mechanism and the seven strings.
**Ongoing cost:** none once fixed; while declined, the level-one die is taken
off by hand.

### F232 - medium - two chosen skill packages that share a skill are refused at create, so a Biotic with Field Medic and Medical Coroner cannot be saved

A class with `skills.mos.choose` over 1 adds the skills of each chosen package
to the class list. `applyMos` in `apps/character-creator/js/compose.js` joins
them without looking for a name both hold, `skillsAtLevelOne` in
`apps/character-creator/js/wizard-rules.js` makes one row for each, and
`functions/api/character-creator/_lib/validate-character.js` refuses a skill
listed twice (`duplicate_skill`). Named skill programs already fold a repeat
into one row at the better figure, in that same `skillsAtLevelOne`; the
packages do not.

Run 2026-12-25 through those three functions: Biotic with Field Medic and
Medical Coroner is refused for Mathematics: Advanced, Biology and Chemistry;
Espionage with Cowboy is not. Of the Biotic's 561 pairs of programs 52 share a
fixed skill. For the Archangel, one of whose two is fixed by the book, it is
Support Man with Weapons Training, and War Mount Rider with Cowboy. Ten of the
eleven published classes that choose two or three packages have such pairs
(`--remote`, the same day): `ogeeyin` 12 of 45, `hu-edu-military` 6 of 105,
`hu-edu-trade-school` 6 of 120, six other Heroes Unlimited educations 3 of 78
each, and `fwc-technical-specialist` 1 of 36. The eight Splicers classes still to
come choose from the same programs.

**Proposal:** in `applyMos`, keep one entry per named skill, at the higher
`base`, when a package repeats a skill the class or another package already
grants. A repeat inside a choice group is a different case and is `F202`.
**Posture:** a fix; it accepts characters that are refused today and refuses
none. **Evidence:** the run above on the two class scripts; not driven in a
browser.

**Confidence:** high on the mechanism.
**Ongoing cost:** none once fixed; while declined, a player picks a different
pair.

### F233 - low - a choice of two packages cannot say that one must come from a shorter list, so an Archangel can skip both programs the book makes him choose between

Splicers prints an Archangel's Skill Programs (printed 145) as two fixed ones,
"Support Man or War Mount Rider", and one of choice.
`apps/character-creator/db/add-splicers-archangel-class.sql` stores the last two
as one `skills.mos` with `choose: 2`, and says in its `note` that one of them
must be Support Man or War Mount Rider. `skills.mos` has one count and one list,
so nothing holds the player to it: `validateCharacter` in
`functions/api/character-creator/_lib/validate-character.js` counts how many are
chosen and not which (read 2026-12-25).

**Proposal:** none to build now. If wanted, a `must_include: { count: 1, from:
[...] }` on the block, a warning like the short count's when it is not met.
**Posture:** documentation only; no schema, no code, no new gate. **Evidence:**
the function and the script, read 2026-12-25; the wizard was not opened. Whether
the eight Splicers classes still to come print the same shape is **not checked**.

**Confidence:** high on the mechanism, read from the code; low on whether it is
worth building.
**Ongoing cost:** while declined, the note is the only thing that says so.

### F234 - low - a Morphus result cannot cut a number by a percentage, so a Frail or Faceless Victim Nightbane keeps S.D.C. the book takes away

Nightbane Survival Guide's Victim table (printed 100) cuts numbers by a
percentage: Frail loses 20% of his S.D.C., Faceless Victim 10% of his I.Q. and
S.D.C., Child 10% of his Spd, P.S. and P.P., and Broken Body 30% of his Spd. A
result's `bonuses` in `apps/character-creator/js/second-form.js` counts a plain
number or a dice value and nothing else (`bonusPaths` and `diceIn`), so
`apps/character-creator/db/~881-nightbane-survival-guide-morphus-undead.sql`
puts each cut in the description.

Percentage cuts to Spd are described the same way in the core Morphus script and
this book's earlier ones. What is new here is a cut to S.D.C., I.Q., P.S. and
P.P., which the sheet totals and rolls against. Nothing is wrong for a character
today: no stored row routes to the Victim table yet.

**Extended 2026-12-25:** three entries on the same book's Alien Shape II and
Angelic tables (printed 72-74) do the same: No Bones loses 20% of his P.S. and
Spd, Baggy Flaps of Skin 30% of his P.B. and 10% of his Spd, and Noble Bearing
10% of his Spd. Each cut is in the description in
`apps/character-creator/db/~894-nightbane-survival-guide-morphus-alien.sql`.
No stored row routes to either table yet.

**Proposal:** none to build now. If wanted, a `percent` group beside
`attributes` and `pools`, applied after the sums. Whether the cut is taken
before or after the other results' bonuses is a ruling the book does not give
in the entries themselves. **Posture:** documentation only; no schema, no data,
no code, no new gate. **Evidence:** the module, read 2026-12-25; not run with a
fixture.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, the player takes the cut off by hand.

### F235 - low - a named skill program cannot trade one of its skills for another, so Ninjas & Superspies' Advanced Pilot and Medical Doctor cannot take the exchange their pages offer

Two of the 38 Ninjas & Superspies skill programs let the player swap skills
inside the program: Advanced Pilot gives up any one for a mechanics skill or
Aircraft Armor & Weaponry (printed 35), and Medical Doctor gives up any two but
Medical Doctor for Plastic Surgery at +5% (printed 32). A
`named_skill_programs` row holds fixed skills and pick-N groups.
`programGrants` in `apps/character-creator/js/named-programs.js` grants every
fixed skill, and `programFindings` there refuses a part that names a skill the
program does not offer. So the swap cannot be stored, and
`apps/character-creator/db/~882-ninjas-and-superspies-skill-programs.sql` states
it in each row's `note`. The wizard does not print that note (`F236`).

**Proposal:** none to build now. If wanted, an `exchange: { give, take: [...] }`
on the row, read by those two functions and the wizard. **Posture:**
documentation only; no schema, no data, no code, no new gate. **Evidence:** the
module and the script, read 2026-12-25; not driven in the wizard.

**Confidence:** high on the mechanism; low on whether two programs are worth it.
**Ongoing cost:** while declined, the G.M. makes the swap by hand.

### F236 - low - a named skill program grants skills and nothing else, and the wizard does not show its note, so a Ninjas & Superspies character never sees the gizmo roll, the cover identity or the strike bonus his programs give

The rows of
`apps/character-creator/db/~882-ninjas-and-superspies-skill-programs.sql` keep in
`note` what their pages give besides a skill row the catalog holds:

- the Basic Gizmoteer Construction Skill, 50% +2% per level (printed 26), which
  is no `skills` row, and the bonuses and penalties four gizmoteer programs put
  on it (printed 26-28, 30);
- Morse Code, with Electronic Communication, at most 10 words a melee (printed
  26-27), also no `skills` row;
- detecting forged documents at 15% +2% per level, with Security Specialist
  (printed 33);
- +1 to strike with Sniper and with three chosen W.P.s, with Bodyguard/Assassin
  (printed 33);
- a cover identity from a printed list, with seven programs (printed 32-34).

`skillsNamedProgramsHtml` in `apps/character-creator/app.js` prints a program's
name, kind and skills. It prints a race's `programs` note and never the `note`
of a `named_skill_programs` row. So the text is reachable in the catalog alone.

**Proposal:** print the row's `note` under a held program, which covers every
bullet for the player. Separately, and only if wanted, `skills` rows for the
construction roll, Morse Code and the forged-document roll, which the programs
would then name. **Posture:** one display line; no schema, no new gate.
**Evidence:** the function and the script, read 2026-12-25; a search of
production's `skills` names for a gizmo, construction or Morse row the same day
found none for this. The wizard was not opened.

**Confidence:** high on the mechanism.
**Ongoing cost:** while declined, a player must read the book to learn these.

### F237 - low - the Morphus generator always starts at the core Appearance table, so the Survival Guide's New Appearance and New Nightbane Characteristics tables are held and no character can start on them

Nightbane Survival Guide (printed 70-71) prints a New Appearance table and a New
Nightbane Characteristics table, made to lead into every Morphus table published
by 2009. The book has them replace the core pair; Nate ruled on 2026-12-20 that
they are an alternative to it. Their 36 rows are in
`apps/character-creator/db/~897-nightbane-survival-guide-morphus-new-pair.sql`.

`replayMorphus` in `apps/character-creator/js/morphus.js` seeds its queue with
`MORPHUS_START`, the constant `Appearance`, and no core row routes to the new
pair. So neither table is ever offered, and most tables that only they lead to
(Angelic, Infernal, Undead, Fantasy, Dinosaur Form and the rest) stay out of
reach with them. F183 is the neighbouring gap, a table chosen in place of a
pending one; this one is a second place to begin.

**Proposal:** let the player choose the starting table before the first roll,
store the choice with the decisions so a draft replays from it, and default to
the core table. Take it with map entries in `MORPHUS_RULES` for the new pair's
reroll rules: Two Characteristics rerolls above 95%, and Almost Human,
Dimensional Traveler, Chosen One and Condemned reroll a result that asks for
more than one. **Posture:** one module, the wizard step that calls it and the
server's check of stored results if it assumes the start; no schema.
**Evidence:** the pages and the module, read 2026-12-25. Run the same day in
memory with the repo's rows and one core route pointed at New Appearance: 500
random Morphuses all finished, and Two Characteristics offered itself again.
Not driven in a browser.

**Confidence:** high on the mechanism. **Ongoing cost:** while open, a player who
wants the book's own way into its tables rolls by hand.

### F238 - low - a Morphus route cannot say "one table or the other", so New Appearance and New Nightbane Characteristics entries that give a choice route to one side of it

Many entries on the two tables of F237 let the player choose: Divine is the
Angelic or the Unearthly Beauty table, Condemned is one set of four tables or
another of three, and Dimensional Traveler is 1D4 rolls on one of two tables or
one roll on each of three. `childrenOf` in
`apps/character-creator/js/morphus.js` queues every table in a row's `routes`,
`count` times each, and `count` is a plain number. Listing both sides would roll
on both.

So `apps/character-creator/db/~897-nightbane-survival-guide-morphus-new-pair.sql`
stores one complete way through each choice in `routes` and the whole choice in
`route_rule`, which the generator does not read. Nothing is wrong for a character
today, because no row leads to either table (F237).

**Proposal:** a `one_of` form inside `routes`, holding the alternative lists,
answered like a sub-choice before the next step; and a dice `count`, rolled when
the entry is decided. The rows then need an update that lists every side. F183's
numbered variants (Stigmata or Stigmata III) could use the same form.
**Posture:** one module, the wizard's step and a data script; no new column.
**Evidence:** the pages, the module and the script, read 2026-12-25; not driven
in a browser.

**Confidence:** high on the mechanism. **Ongoing cost:** none until F237 is taken;
after that, a choice the book gives is made for the player.

### F239 - low - stacked Morphus bonuses are added without the Survival Guide's caps, so a Morphus built from many tables is stronger than that book allows

Nightbane Survival Guide (printed 70) gives formal limits for a Morphus built
from several tables, and offers uncapped bonuses as the alternative for a truly
superhuman game:

- an attribute's total Morphus bonus above 6 is halved, rounded up; Spd is
  exempt;
- each combat bonus (strike, parry, dodge, initiative, Perception and so on) and
  the Horror Factor bonus is totalled and halved, rounded down;
- an S.D.C. bonus above 180 becomes 180 or half the total, whichever is greater.

`secondFormView` in `apps/character-creator/js/second-form.js` sums every
result's bonuses in full. Its one limit is the class's `horror_factor_max`. No
catalog row can carry a rule about the total, so the caps are recorded here only.

**Proposal:** none chosen. If wanted, an opt-in campaign or character setting
that applies the three caps to the summed results and shows both figures. Two
rulings come first: whether the R.C.C.'s own Morphus bonuses count toward the
totals (the page speaks of the bonuses from the tables), and whether penalties
are netted before halving. **Posture:** documentation only; no schema, no data,
no code, no new gate. **Evidence:** the page and the function, read 2026-12-25;
not run with a fixture.

**Confidence:** high on the mechanism. **Ongoing cost:** while declined, a G.M. who
uses the caps works them out by hand.

### F240 - low - source-coverage counts every spell of level 0 and 0 P.P.E. as a stub, so finished circles, curses and mudra read as owed work

The `spell stubs` line of `scripts/source-coverage.mjs` counts imported `spells`
rows with `level = 0 AND ppe = 0`, and reads nothing else. That is the shape a
class import leaves behind, and it is also the finished shape of a power whose
book prints neither a level nor a fixed P.P.E. cost.

Production held 58 such rows on 2026-12-25 (`--remote`), before the mudra. 57 have
both a description and a `ppe_note`: 24 are `Demonic Curse:` rows, 13 are
`Circle:` rows, and the rest are others like them. One, Open Rift, has neither
and is a real stub. The first 16 Mystic China mudra cost Chi alone, so they are
stored at level 0 and 0 P.P.E. and take the line to 74; this book's other 19
(2026-12-26) take it to 93.

The `skill stubs` line beside it already asks for a missing note and missing
bonuses, for this reason, and its comment says so.

**Proposal:** add `AND (description IS NULL OR trim(description) = '')` to the
`spell stubs` query and say so in its label. By the figures above it would print 1.
`psionic stubs` reads `isp = 0` alone and may have the same fault; its 3 rows were
not looked at. **Posture:** a report's count; no schema, no data, no gate.
**Evidence:** the query, read, and the counts, run `--remote` 2026-12-25; the
changed query was not run.

**Confidence:** high. **Ongoing cost:** while declined, the one real stub is hidden
among finished rows, and each mudra batch raises the number.

### F241 - low - a class cannot halve an attribute, so a new Scarecrow keeps the full P.B. his book cuts in two

Splicers' Scarecrow loses half his P.B. (printed 160). A class's `bonuses`
adds flat numbers and dice and can set a floor with `attribute_minimums`;
`validateBonuses` in `apps/character-creator/js/parser.js` knows no group that
multiplies. `apps/character-creator/db/add-splicers-scarecrow-class.sql` therefore
puts the cut in a special ability and tells the player to halve P.B. by hand.

It is not the first: `apps/character-creator/db/add-bio-freak-class.sql` says its
halved P.B. is "not applied by the sheet". `F234` is the same gap for a Morphus
result, which has its own bonus code.

**Proposal:** none to build now. If wanted, an `attribute_multipliers` map beside
`attribute_minimums`, applied to the rolled value. Whether it comes before or
after the class's other bonuses to that attribute would need a ruling.
**Posture:** documentation only; no schema, no data, no code, no new gate.
**Evidence:** the validator and the two scripts, read 2026-12-26; the wizard was
not opened, and the other classes were not counted.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a player who misses the ability keeps a P.B.
twice what the book gives him.

### F242 - low - a creature's attacks per melee cannot be a roll, so a copied Alien Intelligence has no number of attacks on its sheet

Beyond the Supernatural prints the Alien Intelligence's physical attacks per
melee as 1D6 (printed 187-188). `rollCreature` in
`apps/character-creator/js/creature-roll.js` rolls a creature's attributes,
pools and locations, and `from-creature.js` in
`functions/api/character-creator/campaigns/[id]/npcs/` copies `combat` as
stored. A formula in `combat.attacks` would reach the sheet unrolled, and the
sheet's melee tracker takes `Number()` of it, which gives 0. So
`apps/character-creator/db/~910-beyond-the-supernatural-beings-183-188.sql`
stores no `attacks` and puts the 1D6 in `bonuses_note`, which the copy carries
into its notes: the G.M. reads it there and types the number in.

`F180` is a neighbour, not the same gap: there a type table changes a fixed
number, here the number itself is dice.

**Proposal:** none to build now. If wanted, `rollCreature` rolls a dice formula
in `combat.attacks` once for each copy. Whether this book means one roll for
each being or a new roll every melee would need a ruling.
**Posture:** documentation only; no schema, no data, no code, no new gate.
**Evidence:** the two modules, the sheet and the script, read 2026-12-26; no copy
was made in a browser, and the other creatures with rolled attacks were not
counted.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a G.M. who misses the note runs the being with
no attack count.

### F243 - medium - the dice for invocations known as both spell and ritual add picks, where Beyond the Supernatural marks ones already chosen, so its Arcanist cannot record any

Beyond the Supernatural (1st edition), printed 99, rolls 4D6 for how many of the
invocations the Arcanist already knows are known both as a spell and as a
ritual, and says to select no more. `startingDiceGroups` in
`apps/character-creator/js/starting-invocations.js` turns
`magic.spells_starting_dice.both` into one more pick group on top of the
per-level ones, and the file's own header describes it as "more, known as both".
With `both: "4d6"` an Arcanist would start with 4 to 24 invocations too many.

So `apps/character-creator/db/add-bts-arcanist-class.sql` leaves the key out and
states the rule in a special ability. The wizard then offers each pick as a spell
or as a ritual, and nothing sets `form` to `both`.

**Proposal:** make `both` a count of the per-level picks that may be marked
`both`, not a group of its own, in the wizard, the create validator and the
character audit; correct the module's header and its line in
`apps/character-creator/docs/wizard-and-sheet.md`; then add `both: "4d6"` to the
class with a `fix-` script. **Posture:** a code change and one data script; no
schema, no new gate. **Evidence:** the page (read twice, 2026-12-26) and the
module, read 2026-12-26; the wizard was not opened.

**Confidence:** high. **Ongoing cost:** while open, a player notes by hand which
invocations are known both ways.

### F244 - low - a class cannot give a bonus to its secondary skills, so Beyond the Supernatural's Arcanist is 5% low on all ten

Beyond the Supernatural (1st edition), printed 51, gives the Arcanist ten
secondary skills with +5% on each. `parseClassMarkdown` in
`apps/character-creator/js/parser.js` refuses a `bonus` on a
`skills.secondary_skills` category, on purpose: the books' parenthetical
percentage belongs to related selections, and an author writing it on the
secondary list has usually misread the page. Here the page does say it.
`apps/character-creator/db/add-bts-arcanist-class.sql` keeps it in
`extraction_notes` only.

**Proposal:** none to build now. If wanted, a flat `secondary_skills.bonus` beside
`count`, leaving the category refusal as it is. Whether it reaches the two
secondary skills gained at levels 3, 6, 9, 12 and 15 would need a ruling; the page
speaks of the ten. **Posture:** documentation only; no schema, no data, no code,
no new gate. **Evidence:** the page and the parser, read 2026-12-26; other classes
with such a bonus were not counted.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, the player adds 5% to ten skills by hand.

**A second class, 2026-12-26.** Mystic China's Demon Hunter (printed 42) has ten
secondary skills and no related ones, with a bonus that differs by category: +5%
to game and swindler skills, +10% to physical skills and to languages. It is a
note in `apps/character-creator/db/add-ns-demon-hunter-class.sql`. The flat
`secondary_skills.bonus` proposed above would not hold it; a bonus by category
would.

**A third class, 2026-12-26.** Mystic China's Antiquarian (printed 50) has four
secondary skills, with +5% on game and swindler skills only. It is in the note of
`secondary_skills` in `apps/character-creator/db/add-ns-antiquarian-class.sql`,
and it too needs a bonus by category.

**A fourth class, 2026-12-26.** Mystic China's Fox Spirit (printed 55-56) has four
secondary skills, with +10% on physical skills and +7% on swindler skills that need
physical dexterity. It is in the note of `secondary_skills` in
`apps/character-creator/db/add-ns-fox-spirit-class.sql`. A bonus by category would
hold the first; the second also depends on the skill.

### F245 - medium - the Bio-E step does not know what a construct is grown with, so Host Armor and War Mounts are refused enhancements the book lets them buy

Splicers grows every Host Armor and War Mount with Advanced Eyes and Advanced
Senses at no Bio-E cost (printed 78, 79 and 81), and says that this meets the
prerequisite of the items built on them. `allowed` in
`apps/character-creator/js/bio-e.js` looks for a prerequisite only among the
items a construct has bought. Two results, both run:

- Enhanced Hearing and Enhanced Senses are refused outright. They need Advanced
  Senses, and the book sells that only to Biotics, Gorehounds and Wing Packs, so
  a Host Armor can never hold it.
- Electromagnetic Vision, Enhanced Sight and Macro-Vision need Advanced Eyes, so
  the player must first pay 5 Bio-E for what the armor already has.

The rows are in `apps/character-creator/db/~920-splicers-bio-e-sensory.sql`, and
each of the five says in its description that the construct meets the
prerequisite free. The create validator judges with the same function, so the
refusal is the server's too.

**Proposal:** a list of standard-issue slugs per construct beside
`CONSTRUCT_BASE` in the same module, which `allowed` counts as held for a
`requires` and which cost nothing. Not proposed: dropping `requires` from the
rows, which would let a Biotic skip Advanced Senses.
**Posture:** a code change; no schema, no data, no new gate.
**Evidence:** `replay` run on the five items' costs and prerequisites with a
`host-armor` and a `war-mount` pool, 2026-12-26; the wizard was not opened.

**Extended 2026-12-26 by the defense batch (printed 84).** Basic Regeneration is
standard issue on every Host Armor and War Mount too, and sold only to Biotics,
Gorehounds and Wing Packs. So `regeneration-enhanced` is refused to both
("needs regeneration-basic first"), and `regeneration-super`, which needs
Enhanced, with it. `regeneration-basic` belongs in the proposed list. The rows are
in `apps/character-creator/db/~922-splicers-bio-e-defense.sql`; `replay` was run on
both pools.

**Confidence:** high. **Ongoing cost:** while open, a Host Armor cannot have two
of the 23 sensory enhancements, and pays 5 Bio-E too much for three more.

### F246 - low - a second pair of eyes counts as an upgrade, so a construct cannot be created with two

Splicers prices Extra Eyes and the other eye items per pair (printed 78-79), and
a player may buy several pairs. A `bio_e_items` row can say that only with
`step_cost`, and `js/bio-e.js` treats every further step as growth:
`isUpgrade` is true for any item already held, `spend` refuses an upgrade at
the construct's creation, and `stepAllowed` refuses a second step at one level.
Those limits are the book's for growing an item, not for buying another copy of
it. So two pairs of Extra Eyes are refused at creation, and later pairs come one
a level.

**Proposal:** a way for a row to say that `step_cost` buys another instance and
not a step, which `isUpgrade` and `stepAllowed` read. `unit` is prose and should
not be parsed for it. Survey the later Bio-E batches first: limbs, hands and
blades are priced per instance as well.
**Posture:** a schema column or a key in an existing JSON column, and a code
change; no new gate.
**Evidence:** `replay` run with two Extra Eyes at level 1, refused with
"has already grown a step at level 1", 2026-12-26; the wizard was not opened.

**Extended 2026-12-26 by the defense batch (printed 83).** Increased M.D.C. is
sold per reinforcement, up to 11, and meets the same two refusals: `replay` turns
down two at creation, and two at one later level.

**Extended 2026-12-26 by the anatomical batch (printed 85-88).** This batch meets
it most: 11 of its 19 rows have a `step_cost`, and `replay` turns down two of any
of them at creation, and two at one later level. Six are not a second copy but an
amount the book prices by the point: P.S., a mental attribute, a speed rating,
leaping distance, life span and the 6000 foot air bladder. Printed 86 prices a
Biotic's rise from P.S. 22 to 34 and a Host Armor's 90 mph more speed as single
purchases; the step sells one point of P.S., or 5 mph, a level. So the key this
finding proposes has to cover an amount as well as another copy. The rows are in
`apps/character-creator/db/~924-splicers-bio-e-anatomical.sql`.

**Extended 2026-12-26 by the limb, leg, flight and tail batch (printed 89-95).** 15 of
its 26 rows have a `step_cost`. Most are another copy: a pair of arms, a pair of
hands or feet, a single hand, a finger, a tail. Stabbing Tendrils is the worst case:
it is sold by the finger, so `replay` turns down two at creation and two at one later
level, and one hand of five takes five levels. The wings' and thrusters' speed is an
amount, as printed 86's is. The rows are in
`apps/character-creator/db/~926-splicers-bio-e-limbs-legs-flight-tail.sql`.

**Extended 2026-12-26 by the first weapon batch (printed 95-101).** All 18 rows have a
`step_cost`: a further gun, whip, vent or nodule, a larger size of claw, horn or fang,
or a further 2D6 M.D. of blade. The book's own worked example breaks the rule: Rush
(printed 108) is created with two Forearm Blades of 4D6 M.D. for 40 Bio-E, which is
four purchases, and `replay` refuses them ("has already grown a step at level 1").
A pair of clawed hands, or one hand of medium claws, is refused the same way. The
rows are in
`apps/character-creator/db/~928-splicers-bio-e-weapons-pp95-100.sql`.

**Extended 2026-12-26 by the last weapon batch (printed 101-107).** 19 of its 26
weapons and light cells have a `step_cost`, nearly all of them for another copy: a
rocket, a grenade, a mine, a blade, a cannon, a light cell. The worked example breaks
the rule again (printed 107-108): Rush has four Organic Rockets at creation and gains
eight more at one later level. `replay` refuses the second rocket of each group, so his
12 rockets would take 12 levels. The rows are in
`apps/character-creator/db/~930-splicers-bio-e-weapons-pp101-108.sql`.

**Confidence:** high on the mechanism; the shape needs a choice.
**Ongoing cost:** while open, a player waits a level for each further pair.

### F247 - medium - a class variant cannot name the P.P.E. purchase that pays for it, so a Beyond the Supernatural Genius can have a special ability free, or pay for one and not get its skills

Beyond the Supernatural (1st edition), printed 55-59, sells the Natural / Genius
one of seven special abilities for 15 to 18 P.P.E. Four of them grant skills,
which an ability option cannot do (`F131`, declined). So
`apps/character-creator/db/add-bts-natural-genius-class.sql` holds each one
twice: as a variant, which gives the skills and bonuses, and as a
`ppe_purchases` option, which takes the price. `ppePurchaseState` in
`apps/character-creator/js/ppe-purchases.js` prices the list and never looks at
the variant. Run on the class with a total of 20 P.P.E., each of these is
accepted with no finding:

- the Computer Hacker variant with nothing bought: the skills for free;
- the Computer Hacker variant with Bio-Feedback bought;
- no special ability as the variant, with Computer Hacker bought: 15 P.P.E. gone
  and no skills.

The first also passes on a total of 14, where only 12 may be spent. The class
tells the player to pick both, in the special ability *Taking a Special Ability*.

**Proposal:** an optional `variant: <id>` on a `ppe_purchases` option of kind
`ability`. `ppePurchaseState` would refuse that option without its variant, and
that variant without its option; the wizard would buy the option when the variant
is picked; then a `fix-` script adds the key to the seven options. It leaves
`F131` as it stands, because the skills still arrive by the variant.
**Posture:** an opt-in class key, a code change and one data script; no schema.
It adds a refusal at create, for a class that states the key.
**Evidence:** `applyVariant` and `ppePurchaseState` run on the class's own
markdown, 2026-12-26; the wizard and the create endpoint were not run.

**Confidence:** high on the mechanism. **Ongoing cost:** while open, the G.M.
checks by eye that a Genius paid for the ability on the sheet.

### F248 - low - a creature has no Chi pool, so a Mystic China being copied into a campaign has no Chi to spend or lose

Mystic China gives every being in its bestiary a Chi or Negative Chi pool, and
for some it is the only pool they have: the Angry Po Spirit and the Bodiless
Ghost have no hit points or S.D.C., and usually no P.P.E. `creatures` holds
`hp`, `sdc`, `mdc`, `ppe` and `isp`, and no Chi. A character has had
`chi_max` and `chi_current` since migration 099, but `rollCreature` in
`apps/character-creator/js/creature-roll.js` never rolls one, and the insert in
`from-creature.js` under
`functions/api/character-creator/campaigns/[id]/npcs/` names neither column. So
`apps/character-creator/db/~923-mystic-china-creatures-a.sql` puts the Chi in
`pools_note`, as dice where the book prints dice. The copy carries that into its
notes as printed: the G.M. rolls it and keeps count by hand.
`apps/character-creator/db/~925-mystic-china-creatures-b.sql` does the same for
five more. Three of them, the Typical Infernal, Horned Usher and Demon Overlord,
are made of Negative Chi and buy S.D.C. or hit points with it.

**Proposal:** none to build now. If wanted, a `chi` formula column on
`creatures`, rolled with the other pools and written to `chi_max` and
`chi_current`, with a word for whether it is Positive or Negative. Decide it when
the rest of this book's infernals are in, because they will carry it too.
**Posture:** documentation only; no schema, no code, no new gate.
**Evidence:** the schema, the two modules and the script, read 2026-12-26; no copy
was made in a browser.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a G.M. rolls and tracks these beings' Chi by
hand.

### F249 - low - a Beyond the Supernatural class with no psychic powers is offered the Rifts random psionics roll, so an Arcanist or a Genius can come out a minor or major psychic

`rollsForPsionics` in `apps/character-creator/js/psionics.js` is true for any
class with no `psionics` block that does not state `psionics_allowed: false`,
unless its whole game has no psionics. Beyond the Supernatural (1st edition) has
psionics, but only as its own P.C.C.s, bought with P.P.E.; the Arcanist (printed
50-52) and the Natural / Genius (printed 55-59) are given none. Neither
`apps/character-creator/db/add-bts-arcanist-class.sql` nor
`apps/character-creator/db/add-bts-natural-genius-class.sql` states the key, so
both roll. A rolled minor tier gives them two powers and the Rifts I.S.P.
formula, M.E. + 2D6 and 1D6 a level. The Genius still rolls with an Educational
Level under it, and an Educational Level by itself rolls too. The Latent and the
Nega-Psychic have a `psionics` block and the Parapsychologist states the key, so
those three do not.

**Proposal:** a `fix-` script that adds `psionics_allowed: false` to the two
P.C.C.s. The Educational Levels need a separate look first: `combineClasses`
carries an occupation's key onto the pair, and that must not switch off a psychic
P.C.C. The alternative is one per-game rule beside `SYSTEMS_WITHOUT`, for a game
that has psionics and no random roll; adding this game to `SYSTEMS_WITHOUT`
itself is wrong, because that also takes the picks from its psychic classes.
**Posture:** one data script, or a small code change; no schema, no new gate.
**Evidence:** `rollsForPsionics`, `withRolledPsionics` and `combineClasses` run on
the classes' own markdown, 2026-12-26; the wizard was not opened.

**Confidence:** high on the mechanism. **Ongoing cost:** while open, a player of
either class must skip the roll by hand.

**Partly taken, 2026-12-26 (branch `pal/data/beyond-the-supernatural-pcc-purchases-b`),
for the two P.C.C.s, and the finding stays open.** Data only:
`fix-bts-arcanist-genius-no-psionics.sql` adds `psionics_allowed: false` to the
Arcanist and the Natural / Genius. `rollsForPsionics` run on each class's markdown
gives true without the key and false with it, and a tier sent for either is
ignored. The wizard was not opened.

- **Still open:** an Educational Level chosen by itself still rolls. The
  separate look the proposal asks for was not taken here.

### F250 - low - a Bio-E item's effects count the same for every step, so a Bio-Force Field's M.D.C. is not on the sheet

Splicers sells the Bio-Force Field (printed 83) for 35 Bio-E, which gives 3D6x10
M.D.C., and then 20 M.D.C. more for every 5 Bio-E, to a total of 300.
`deriveConstruct` in `apps/character-creator/js/bio-e.js` adds an item's
`effects` once per step held, so a row cannot say that its first purchase gives
one thing and each later one another. With the dice stored, one step more showed
3D6x10 twice. `cap` counts steps, so it cannot hold a limit on a rolled total
either. The row in `apps/character-creator/db/~922-splicers-bio-e-defense.sql`
therefore has no `effects` and no `cap`, and its description carries the figures:
the construct's statistics do not show the field, and the builder never stops
selling steps.

**Proposal:** a `step_effects` key inside `effects`, which `deriveConstruct`
counts for every step after the first while the rest counts once. The 300 stays
prose, because the app does not store what the dice came up. Survey the later
Bio-E batches first: this is the only such item in the 42 rows held.
**Posture:** a code change and one data script; no schema, no new gate.
**Evidence:** `replay` and `deriveConstruct` run on the row as shipped and on a
copy with the dice stored, 2026-12-26; the wizard was not opened.

**Extended 2026-12-26 by the anatomical batch (printed 86-88).** One more item has
this shape, and two others are near it:

- Ambidextrous gives +1 attack and +1 to entangle once, and each further pair of
  limbs only +1 to parry. It has no `effects` either, and `step_effects` would hold
  it exactly.
- Resin Ducts and Spinnerets each have two prices after the first, one for a
  further duct or spinneret (25 and 20) and one for more payload (5). A row holds
  one `step_cost`; the other price is prose.
- Leaping, P.S. and speed stop at a total (200 feet, P.S. 60 or 40, 300 mph) that
  depends on the starting figure, so like the force field's 300 they are no `cap`.

The rows are in `apps/character-creator/db/~924-splicers-bio-e-anatomical.sql`,
read against `price` and `deriveConstruct`.

**Extended 2026-12-26 by the limb, leg, flight and tail batch (printed 89-91).** Six more
rows have no `effects` for this reason. Multiple Pairs of legs gives two pairs first
and one pair a step, so its speed is one figure and then another. Elongated Arms,
Armored Skin, Pincers or Scythes and Stabbing Tendrils give a bonus that the book does
not say adds up when a second pair, hand or finger is bought. `step_effects` would
hold those five. It would not hold Tentacles, whose extra attack comes with every
second pair. The rows are in
`apps/character-creator/db/~926-splicers-bio-e-limbs-legs-flight-tail.sql`, read
against `deriveConstruct`.

**Confidence:** high on the mechanism; low on whether two items are worth it.
**Ongoing cost:** while open, a player reads the field's M.D.C. off its
description and stops at 300 by hand.

### F251 - low - P.P.E. gained after creation has nowhere to be spent, so a Psi-Mechanic's later devices are not on the sheet

Beyond the Supernatural (1st edition), printed 69, gives the Psi-Mechanic 10 more
P.P.E. for building at level 2 and 2D4 more at each level after that. It is kept
apart from the permanent base, may be saved, and buys devices from the class's own
price list; a duplicate costs half. `ppe_purchases` is spent once, at creation:
`ppePurchaseState` in `apps/character-creator/js/ppe-purchases.js` prices a list
for the create endpoint, `functions/api/character-creator/characters.js`, and
`level-confirm.js` beside it never calls it. So
`apps/character-creator/db/add-bts-psi-mechanic-class.sql` keeps the gain, the
saving and the half price as prose. The Latent Psychic (printed 53-54) meets the
same limit from the other side: its powers are bought from level 3 and none may
be bought before, so `apps/character-creator/db/add-bts-latent-psychic-class.sql`
states no price list at all.

**Proposal:** an optional per-level gain on `ppe_purchases`, a stored balance of
P.P.E. to spend, and the price list offered at level-up as well as at creation,
with a first level for the Latent. Survey the last P.C.C. batch first (printed
70-73), so that one shape serves all nine.
**Posture:** a class key, a column or a key in an existing JSON column, and a code
change; no new gate.
**Evidence:** the module and its importers read 2026-12-26; no level-up was run.

**Confidence:** high on the mechanism; the shape needs a choice. **Ongoing cost:**
while open, a player keeps the building P.P.E. and the later devices in notes.

**Partly taken, 2026-12-26 (branch `pal/data/beyond-the-supernatural-pcc-purchases-a`),
for the Latent Psychic only, and the finding stays open.** Data only, with the keys
the app already reads: `fix-bts-latent-psychic-purchases.sql` gives the class
`ppe_purchases` with `keep: half` and one option, 4 I.S.P. a point, and a
`powers_schedule` of one power a level from 3 to 15 off the lists of printed 66 and
73.

- **Run on a `--local` server.** A Latent of 25 P.P.E. spends 12 and is refused 13,
  and its rise to level 3 proposes one power from the 35.
- **Not held:** the pick does not charge its P.P.E. price, which each schedule line
  says in its note, and the I.S.P. is sold at creation where the page sells it from
  level 3 in place of a power. Both need the stored balance proposed above.
- **Not touched:** the Psi-Mechanic's later P.P.E. and devices.

### F252 - medium - the Latent Psychic's page offers six free psychic powers that the server then refuses, because the class does not say it has none

`psiConfig` in `apps/character-creator/app.js` gives a class whose `psionics` block
states no `powers_starting` a default by type, six for a major psychic.
`apps/character-creator/db/add-bts-latent-psychic-class.sql` has type `major` and
no `powers_starting`; its three powers come from the tables of printed 53. So the
wizard's count is 6, on top of those three, while the validator reads the same
block as granting none: one free power, or six, draws "this class grants none to
choose". The other psychic P.C.C.s in state `powers_starting: 0`, and for them
both sides say zero.

**Proposal:** a `fix-` script that adds `powers_starting: 0` to the Latent. Whether
the wizard's default and the validator should also be made to agree for every class
is a separate question: `startingPicksFor` reports the missing key as `unknown`.
**Posture:** one data script; no schema, no code, no new gate.
**Evidence:** `psiConfig` cut out of `app.js`, `startingPicksFor` and
`validateCharacter` run on the class's own markdown, 2026-12-26; the wizard was not
opened.

**Confidence:** high on the mechanism. **Ongoing cost:** while open, a player who
fills the six picks cannot save until they are cleared.

**Taken, 2026-12-26 (branch `pal/data/beyond-the-supernatural-pcc-purchases-a`).** As
proposed: `fix-bts-latent-psychic-purchases.sql` adds `powers_starting: 0`, beside
the `F251` keys in the same script. `psiConfig` cut out of `app.js` and run on the
class's markdown gives 6 before and 0 after; `startingPicksFor` gives no free picks
both times. On a `--local` server the class is created with its three table powers
and refused with a fourth. The wizard was not opened. Whether its default and the
validator should agree for every class was not taken up.

### F253 - low - a P.P.E. price list cannot say that one power needs another, so a Psychic Healer can buy Psychic Surgery without Psychic Diagnosis

Beyond the Supernatural (1st edition), printed 71, sells the Psychic Healer
Psychic Surgery for 5 P.P.E. and says the character must also have Psychic
Diagnosis, bought separately for 3. A psionic option of `ppe_purchases` states a
kind, a name and a price, and `ppePurchaseErrors` in
`apps/character-creator/js/ppe-purchases.js` refuses any other key on it, so
`apps/character-creator/db/add-bts-psychic-healer-class.sql` keeps the rule as
prose. `F148` is the same want on `psionic_powers` itself; this one is on the
class's list, because the rule is printed there.

**Proposal:** an optional `needs` on a psionic option, naming another option of the
same list, which `ppePurchaseState` refuses when it is neither bought nor granted,
and a `fix-` script that sets it on this class.
**Posture:** a class key, a code change and one data script; one new refusal, for
this purchase only.
**Evidence:** `ppePurchaseState` run on the class's own markdown with 24 P.P.E. and
Psychic Surgery alone, 2026-12-26: 5 spent, no finding. The wizard was not opened.

**Confidence:** high on the mechanism; low on whether one power is worth a key.
**Ongoing cost:** while open, a player reads the rule off the class page.

### F254 - low - a Bio-E item's maximum is its own, so a construct can hold more extra limbs or tails than Splicers allows

Splicers (printed 89) gives extra humanoid arms, insect limbs and tentacles one
shared allowance: two pairs of arms, four of insect limbs or eight of tentacles,
where a pair of arms uses as much as two pairs of insect limbs or four of
tentacles. It also (printed 94-95) allows up to three tails only if all are
Prehensile Tails; a Combat, Stinger or Whip Tail is the armor's only tail. A
`bio_e_items` row has a `cap` on itself and no way to name another row, and
`price` and `allowed` in `apps/character-creator/js/bio-e.js` read nothing else.
Both of these were accepted for a Host Armor:

- two pairs of arms, four of insect limbs and eight of tentacles together, three
  times the allowance;
- three Prehensile Tails grown into a Combat, a Stinger and a Whip Tail, and a new
  Prehensile Tail bought after a Combat Tail.

The rows are in
`apps/character-creator/db/~926-splicers-bio-e-limbs-legs-flight-tail.sql`, and
each states the limit in its description. The create validator judges with the
same function, so the server accepts them too.

**Proposal:** a shared limit per row, a pool's name and the share of it one purchase
uses, which `allowed` adds up over the items held. Arms would use 4 of 8, insect
limbs 2 and tentacles 1; a Prehensile Tail 1 of 3 and the other tails all 3. Survey
the later Bio-E batches first: the weapons have maximums of their own.
**Posture:** a schema column, a code change and one data script; new refusals, for
purchases the book bars.
**Evidence:** `replay` run on the rows with a `host-armor` pool, 2026-12-26; the
wizard was not opened.

**Extended 2026-12-26 by the first weapon batch (printed 96).** Two more maximums are not
a count of steps. A head holds three large pairs of horns, four medium or five small, or
a mix, and a large pair is three purchases, a medium one two. A Forearm Blade stops at
50 Bio-E per weapon, and one row holds every blade the armor has. Neither row has a
`cap`: `replay` accepted 12 purchases of horns, a head's worth being nine at most, and
six of blade. The proposal's shared pool holds neither, the blades because the row does
not know which weapon a purchase went to (`F246`). The rows are in
`apps/character-creator/db/~928-splicers-bio-e-weapons-pp95-100.sql`.

**Extended 2026-12-26 by the last weapon batch (printed 104-106).** Five more maximums
are counted by part of the body: Screamer Grenades (six a side, eight on the lower back
or stomach), Trench Foot Mines (by foot, ankle and leg), Tangle Foot (one set a foot)
and the two light cells (six on a forearm, four on the forehead). None has a `cap`, and
`replay` accepted 30 purchases of each of the first three, one a level. The light cells
also share those places with each other and with Glow Cells. The rows are in
`apps/character-creator/db/~930-splicers-bio-e-weapons-pp101-108.sql`.

**Confidence:** high on the mechanism; the shape needs a choice.
**Ongoing cost:** while open, a player keeps to these limits by hand.

### F255 - low - a Bio-E chain step uses up one purchase of what it grows out of, so a Tendril Injector leaves most of its blade behind

A Tendril Injector (Splicers, printed 97-98) grows out of a Forearm Blade or large Bone
Weapon and replaces it. The blade is sold by the 2D6 M.D., 10 Bio-E a time up to 50 for
one weapon, so a weapon can be five purchases of one row. `applyReplaces` in
`apps/character-creator/js/bio-e.js` takes one purchase off the item named in
`replaces`, which is right where one purchase is one gun and wrong here. Run: five
purchases of blade and then an injector leaves four held, a 40 Bio-E blade the book says
is gone. The row is in
`apps/character-creator/db/~928-splicers-bio-e-weapons-pp95-100.sql`, and its description
states the prerequisite and the replacement. The other five chain steps of that batch
grow from an item sold whole, and are right.

**Extended 2026-12-26 by the last weapon batch (printed 106).** The Tusk Spears grow out
of LARGE Fangs, Tusks or Saber Teeth and replace them completely. The bite is one row
sold by size, so large is three purchases. Run: a construct with small fangs, one
purchase, may buy the spears, which the book bars; and one with large fangs keeps two
purchases, a medium bite, that the book says is gone. `replaces` names a slug and no
count. Here using up every purchase held would be right, since a mouth has one bite. The
row is in `apps/character-creator/db/~930-splicers-bio-e-weapons-pp101-108.sql`.

**Proposal:** none until `F246` is decided. Once a row can say that a step makes one
item larger and another purchase starts a new one, `applyReplaces` can use up the whole
weapon. Not proposed: using up every purchase held, which would take both blades of a
pair.
**Posture:** a code change that follows `F246`; no schema of its own, no data, no new
gate.
**Evidence:** `replay` run on the row with a `host-armor` pool, 2026-12-26; the wizard
was not opened.

**Confidence:** high.
**Ongoing cost:** while open, a player whose blade was more than 10 Bio-E keeps the
difference on the sheet, and has to ignore it.

### F256 - low - Heroes Unlimited 2nd Edition's skill programs have no class to pick them, and a program that counts as two cannot say so, so the Galaxy Guide's sixteen are not rows

Aliens Unlimited Galaxy Guide (printed 190-200) prints 16 skill programs for
spacefaring characters. Each is a list of named skills, most with a bonus and
some offered as one skill or another. `named_skill_programs` holds that shape,
and on 2026-12-26 production had 38 rows for Ninjas & Superspies, 17 for Beyond
the Supernatural and none for Heroes Unlimited. Three things are missing:

- **A class that picks from the table.** Only a class with
  `skills.program_picks` does. No `hu-` class has it: the eleven
  `hu-edu-` classes write the first edition's programs out as `skills.mos`
  options, and the five `hu-alien-edu-` ones are choices by category. The
  book is written for HU2, whose education step the catalog does not hold.
- **A program's size.** Printed 190 says these typically count as two programs
  of the kind available on Earth. `programFindings` in
  `apps/character-creator/js/named-programs.js` counts every held program as one.
- **The occupation.** A program taken as a profession also gives further
  skills by category at their own bonuses, and secondary skills. A row grants its
  own named skills and no more, which is `F236`'s gap in another form.

Nate's ruling of 2026-12-20 left the programs out until HU2 education is
modelled.

**Proposal:** none until the catalog holds an HU2 core book. Then: 16 rows, an
optional whole-number size on a program that `programFindings` adds up in place
of a count, and `program_picks` on the HU2 education classes. The occupation
follows whatever `F236` decides.
**Posture:** documentation only now; no schema, no data, no code, no new gate.
**Evidence:** a grep of `apps/character-creator/db/` for `program_picks`, the
module, and `q.mjs --remote` for the row counts, 2026-12-26. The programs were read
off the cache text of printed 190-200, not renders, and not all of them in full.

**Confidence:** high on the mechanism; medium on every one of the 16 fitting a row.
**Ongoing cost:** while open, a player of a galactic character reads the programs
off the book and adds the skills by hand.

### F257 - low - a spacecraft designed from priced parts has no shape, so the Galaxy Guide's construction rules are not in the app and only its twenty standard designs are

Aliens Unlimited Galaxy Guide (printed 167-182) lets a Hardware or Robotics
character build a spacecraft on a rolled budget (2 to 50 million credits). The
player buys a hull, drives, armor, weapons and systems, and most parts cost
credits and take up some of the hull's modules. The survey counted 96 priced
options. A `vehicles` row is one finished machine, and a
`character_vehicles` row (`db/schema.sql`) is an owned copy of one, or a
name and notes with no figures. Neither has a budget, a module allowance or a
parts list, so nothing adds up a designed ship's cost, S.D.C. or modules.

The 20 standard designs (printed 183-190) are rows, in
`apps/character-creator/db/~927-aliens-unlimited-galaxy-guide-ships-a.sql`,
`~929-aliens-unlimited-galaxy-guide-ships-b.sql` and
`~931-aliens-unlimited-galaxy-guide-ships-c.sql`. `F206` is the neighbouring
gap, a part fitted to a vehicle already owned.

**Proposal:** none to build now. If wanted, a parts catalog (name, kind, price,
modules, what it adds) and a design step that spends a budget and a module
allowance, writing an owned vehicle with its own figures. It needs `F206`'s
parts list first. By Nate's ruling of 2026-12-20 HU2's construction rules are not
imported. How many other held books print a vehicle built from priced parts is
**not measured**.
**Posture:** documentation only; no schema, no data, no code, no new gate.
**Evidence:** the schema and the three scripts, 2026-12-26; the option count is
reported by `apps/character-creator/docs/surveys/aliens-unlimited-galaxy-guide.md`,
and the pages were read in part, off the cache text.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, a player who designs a ship keeps it on paper, or
buys a standard design from the Codex.

### F258 - low - a later related-skill pick cannot be limited to one category, so the Chun Tzu's five W.P. picks can be spent on any related skill

Mystic China (printed 36) gives the Chun Tzu one new W.P. at each of levels 3, 6,
9, 12 and 15, and one new related skill of any kind at 4, 7, 10 and 13. Both are
steps of `skills.occ_related_skills.schedule` in
`apps/character-creator/db/add-ns-chun-tzu-class.sql`. `skillGrantsFor` in
`apps/character-creator/js/leveling.js` gives every step the class's whole
category list, so the W.P. picks take any related skill. The limit is in the
note only.

Run 2026-12-26 on that class: its level 3 grant carries all 19 category entries and
admits Cook. With `categories: ["Weapon Proficiencies"]` written on the step the
result is the same, and the parser gives no error and no warning, so an author
who tries it is not told that it does nothing. `minimums` (`F6`) does not cover
this: a floor counts the picks as a whole and ties none of them to a level.

**Proposal:** an optional `categories` on a schedule step, validated as the
class's own list is, which `skillGrantsFor` uses in place of that list, keeping
the class's bonus for the category. The least of it is a warning for a key on a
step that nothing reads. **Posture:** documentation only; no schema, no data,
no code, no new gate. **Evidence:** the page, the parser and `skillGrantsFor`,
read and run 2026-12-26; the level-up page itself was not driven. How many
other classes print such a pick was **not counted**.

**Confidence:** high on the mechanism; low on how many classes need it.
**Ongoing cost:** while declined, the player or G.M. holds the Chun Tzu to its
W.P. picks from the note.

**A second class, 2026-12-26.** The Jian Shih (printed 44) gains one new W.P. at
each of levels 4, 7 and 14 and no other related skill, so every one of its later
picks is a W.P. pick. `apps/character-creator/db/add-ns-jian-shih-class.sql` holds
the limit in the note.

**A third class, 2026-12-26.** The Fang Shih (printed 61) gains one new W.P. at each of
levels 2, 6 and 12, and a related skill of any kind at 4, 7 and 10. Run on
`apps/character-creator/db/add-ns-fang-shih-class.sql`, `skillGrantsFor` gives the
level 2 pick the class's whole category list; the limit is in the note.

### F259 - low - four Splicers pools offer light cells but not the Glow Cells they grow out of, so none of them can buy one

Splicers (printed 104-105) sells Simple and Super Light Cells, each growing out of one
Glow Cell and replacing it. Glow Cells are an anatomical feature (printed 85-89). A
pool's `groups` in a class's `bio_e_pools` are the only groups it may buy from, and four
pools list `light-cell` and not `anatomical`: the Archangel's Wing Pack and Living Body
Armor, the Biotic's Living Body Armor and the Roughneck's. `allowed` in
`apps/character-creator/js/bio-e.js` refuses the Glow Cell for its group and then the
light cell for the missing Glow Cell, so both light cells are listed and can never be
bought. The rows are in
`apps/character-creator/db/~930-splicers-bio-e-weapons-pp101-108.sql`
and `apps/character-creator/db/~924-splicers-bio-e-anatomical.sql`; the pools are in
`apps/character-creator/db/add-splicers-archangel-class.sql`,
`add-splicers-biotic-class.sql` and `add-splicers-roughneck-class.sql`.

The book does not say how such a construct comes by the Glow Cell. It only offers the
light cells to these pools and prints the prerequisite with no exception.

**Proposal:** a ruling, then the smaller change that carries it out. Either a pool that
lists a group may also buy what that group's items grow out of, or it buys the light cell
at the price of both (4 and 13 Bio-E). Not proposed: adding `anatomical` to the four
pools, which would sell them the whole group.
**Posture:** a ruling and a code change; no schema, no new gate.
**Evidence:** `replay` run on both light cells with the Archangel's two pools, with a
Glow Cell bought first and without, 2026-12-26; all four attempts per pool were refused.
The Biotic's and Roughneck's `groups` were read. The wizard was not opened.

**Confidence:** high on the mechanism; the ruling is open.
**Ongoing cost:** while open, the light cells are closed to these four pools.

### F260 - low - a ranged weapon upgrade is sold like any other item, so it can be bought at creation, with no weapon, or twice for one weapon at one level

Splicers (printed 107) sells four upgrades for ranged bio-weapons: Mega, Omni, Super and
Ultra. It says of each that it is added at a later level and never at creation, and that
one weapon takes one upgrade a level, growing a size included. A `bio_e_items` row
names no weapon, and no column says that a first purchase is an upgrade. `isUpgrade` in
`apps/character-creator/js/bio-e.js` knows only a further step or a `replaces`. All of
these were accepted for a Host Armor:

- a Mega-Upgrade at creation, with no ranged weapon held;
- a Mega-Upgrade and an Omni-Upgrade at level 2, with one weapon held;
- a Light Gore Cannon grown to Medium and a Mega-Upgrade at the same level.

The opposite case is refused: two Mega-Upgrades at one level, for two weapons, which the
book allows (`F246`). The sheet cannot say which weapon was upgraded, so the doubled
damage or range is not on it either. The rows are in
`apps/character-creator/db/~930-splicers-bio-e-weapons-pp101-108.sql`,
and each states the rule in its description. The create validator judges with the same
function.

**Proposal:** in two parts. First, `isUpgrade` counts every item of the
`ranged-upgrade` group as an upgrade, which `spend` then refuses at creation, and
`allowed` asks for a held item of the `ranged` group; that needs no schema. Second, and
only once `F246` gives each copy of a weapon its own identity, a purchase names the
weapon it upgrades, which gives the one-a-level rule and the doubled figure.
**Posture:** a code change; new refusals, for purchases the book bars; no schema for the
first part.
**Evidence:** `replay` run on the rows with a `host-armor` pool, 2026-12-26; the wizard
was not opened.

**Confidence:** high on the mechanism.
**Ongoing cost:** while open, a player keeps to the rule by hand and notes which weapon
was upgraded.

### F261 - low - Ambidextrous needs a 20-point enhancement that the book's own example armor never buys, so Rush cannot be built as printed

Splicers prints *Enhanced Neurological Connections* as the prerequisite of Ambidextrous
(printed 86), and the row in
`apps/character-creator/db/~924-splicers-bio-e-anatomical.sql` carries it as `requires`.
The book's worked example (printed 107-108) breaks it. Rush is created with Ambidextrous
for 15 Bio-E, spends the whole pool of 140, and has Enhanced Neurological Connections
neither among the purchases nor on the finished armor. With the prerequisite, at 20
Bio-E, level 1 would cost 160 and the armor 325, not the printed 305. So `allowed` in
`apps/character-creator/js/bio-e.js` refuses the example's first line.

Row and rule are each what printed 86 says; the book disagrees with itself. Every other
line of the example costs what the rows charge, and the only other refusals are the
blades and rockets of `F246`.

**Proposal:** a ruling. Recommended: keep the prerequisite, because the entry states the
rule and the example is an illustration, and close this as recorded. The other way is one
data script that clears `requires` on the row.
**Posture:** a ruling; at most one data script; no schema, no new gate.
**Evidence:** `apps/character-creator/test/checks/bio-e-worked-example.mjs` walks the
example through `allowed`, `price`, `stepAllowed` and `spend` on the repo's rows,
2026-12-26. It lists the three refused items with their reasons and fails on any other.

**Confidence:** high on both pages.
**Ongoing cost:** while open, a player who copies Rush is asked for 20 Bio-E more.

### F262 - low - a form's own row outranks the list a class prints, so the Wai Chia Wu Shih is refused three of its eight Secondary forms, and any Secondary beside Tien-Hsueh

Mystic China (printed 47-48) gives the Wai Chia Wu Shih a Primary form from a list
of nine and a Secondary from a list of eight. Both lists are in
`apps/character-creator/db/add-ns-wai-chia-wu-shih-class.sql` as printed. After the
list, `formRefusal` in `apps/character-creator/js/martial-forms.js` reads the form's
own row, which bars four of the seventeen:

- An Yin Kung Fu, Han Yu Kung Fu and Pao Chih are refused as the Secondary with "is
  not offered as a Secondary form", because their `secondary_years` is NULL. In a
  Ninjas & Superspies row that means the book offers no Secondary. Mystic China
  prints no years for any of its new forms, so in its rows it means only that
  nothing is printed.
- Tien-Hsueh, on the Primary list, is an exclusive form, so `martialArtsFindings`
  refuses any Secondary beside it. The class page prints no exception either way.

The create validator judges with the same functions. This is the only class whose
data script has a `secondary_from`.

**Proposal:** a form that a class names in `secondary_from` is allowed there without
`secondary_years`; the refusal stays for a class whose list is `any` or absent.
Tien-Hsueh needs a ruling first: recommended, keep the refusal, because exclusive is
the form's own rule. Not proposed: writing years into the three rows, which the book
does not print.
**Posture:** a code change that removes a refusal, and a ruling; no schema, no data.
**Evidence:** `formRefusal` run on all seventeen with every attribute at 18, and
`martialArtsFindings` on Tien-Hsueh with Ch'in-Na, against the local rows,
2026-12-26. The wizard was not opened.

**Confidence:** high on the mechanism.
**Ongoing cost:** while open, a Wai Chia Wu Shih picks a Secondary from five forms, and
one with Tien-Hsueh has none.

### F263 - low - a frozen martial art level cannot be a die roll, so the Antiquarian's 1D4 form level is always 1

Mystic China (printed 49) makes the Antiquarian a retired martial artist: one form,
at a level rolled once on 1D4, which never advances. `martial_arts.form_level` takes
null, a whole number or a formula on `level`: `formLevelFrom` in
`apps/character-creator/js/combine.js` reads those three and the parser refuses
anything else. So `apps/character-creator/db/add-ns-antiquarian-class.sql` stores 1,
the lowest roll, and a special ability tells the player to roll and read the form's
own table. `martialArtsPayload` in `apps/character-creator/app.js` saves the class's
figure and has no field for another. The saved shape is not the obstacle: an entry
of `characters.martial_arts` already holds its own whole-number `form_level`, and
`heldFormLevel` reads that first.

**Proposal:** let `form_level` be a die such as `"1d4"`, which the wizard rolls once
when the form is picked and saves in the entry, with the create validator holding
the saved figure to the die's range; then a `fix-` script that sets it on the class.
**Posture:** a code change and one data script; no schema, no new gate.
**Evidence:** the page as the class script records it and the functions above, read
2026-12-26; the wizard was not opened. The Wu Shih of the same book is frozen at 3,
which the key already holds.

**Confidence:** high on the mechanism.
**Ongoing cost:** while open, three Antiquarians in four show a form below the level
they rolled.

### F264 - low - a class cannot cap the picks from one category, so the Antiquarian's one Medical skill is a note

Mystic China (printed 50) sells the Antiquarian "any one" Medical skill among twelve
related picks. An entry of `skills.occ_related_skills.categories` can narrow which
skills it holds (`only`, `except`) and carry a `bonus`, and `minimums` (`F6`) sets a
floor, but nothing sets a ceiling on how many picks one category takes
(`apps/character-creator/js/categories.js`, read 2026-12-26). The Skills step
therefore lets all twelve be Medical. The limit is in the note of
`apps/character-creator/db/add-ns-antiquarian-class.sql`.

**Proposal:** a `maximums` list beside `minimums`, in the same two spellings
(`category` or `categories`), read by the wizard and the create validator through one
function as the floors are. **Posture:** documentation only; no schema, no data, no
code, no new gate. **Evidence:** the page and the module, read 2026-12-26; the
wizard was not opened. How many other classes print such a cap was **not counted**.

**Confidence:** high on the mechanism; low on how many classes need it.
**Ongoing cost:** while declined, the player or G.M. holds the class to the cap from
the note.

### F265 - low - Entrepreneurship is a percentile skill with no catalog row, so the Capitalist Entrepreneur's sheet never works out its figure

Mystic China (printed 53) gives the Capitalist Entrepreneur a skill of its own,
Entrepreneurship, at 40% +4% per level. Production's `skills` has no row of that name
(`scripts/q.mjs --remote`, 2026-12-26), and the book's skill batch did not add one.
`apps/character-creator/db/add-ns-capitalist-entrepreneur-class.sql` carries it as a
special ability, so the figure is text and does not grow with the level.

**Proposal:** one `skills` row, tagged `ninjas-and-superspies`, and a `fix-` script
that grants it to the class and drops the ability. The row needs a ruling first: a
tagged row is offered to every class of the game that sells its category, and the
page gives the skill to this class alone. Recommended: add the row and name it in
the `except` list of any class of the game that sells Technical whole.
**Posture:** data only; no schema, no code, no new gate. **Evidence:** the page and
the query, 2026-12-26; which classes would need the `except` was **not counted**.

**Confidence:** high.
**Ongoing cost:** while open, the player works out 40% +4% per level by hand.

**A second skill, 2026-12-26.** Mystic China gives the Blind Mystic a skill of its own,
Sculpture/Identify Features by Touch, at 22% +4% per level (printed 59-60).
Production's `skills` has no row of that name (`scripts/q.mjs --remote`, 2026-12-26);
Whittling & Sculpting is another skill, at 30% +5%, and is not tagged for this game.
It is a special ability in `apps/character-creator/db/add-ns-blind-mystic-class.sql`,
and the same row, ruling and `except` would settle it.

### F266 - low - a class cannot refuse the power picks of a form it is given, so the Reformed Demon is offered two Body Hardening exercises the book denies it

Mystic China (printed 58) has the Reformed Demon fight as Liang Hsiung Kung Fu at
10th level, with none of the form's Body Hardening or Demon Hunter Body Hardening
exercises. The picks are the form's own: `martialPowerBuckets` in
`apps/character-creator/js/martial-forms.js` reads them from the row's `power_picks`,
and a class can add to them (`extra_power_picks`) but not take them away. For
`apps/character-creator/db/add-ns-reformed-demon-class.sql` it returns a bucket of two
at level 1. Later levels return none, because the form is frozen at 10. With the two
left unspent, `martialPowerFindings` gives a warning and no violation, so the character
can still be saved. The class's Demon Combat ability tells the player to leave them.

**Proposal:** a `power_picks: false` key in a class's `martial_arts` block, read by
`martialPowerBuckets` so that the wizard, the level-up and the create validator all
agree; then a `fix-` script that sets it on the class.
**Posture:** a code change and one data script; no schema, no new gate.
**Evidence:** both functions run on the class and the local form row, 2026-12-26; the
wizard was not opened.

**Confidence:** high.
**Ongoing cost:** while open, a Reformed Demon can take two exercises the page denies,
and one that takes none carries a warning.

### F267 - low - an attribute bonus cannot depend on the roll, so a Fox Spirit with a low P.B. is 5 short on the sheet

Mystic China (printed 55) gives the Fox Spirit's human form +9 to P.B. when the roll is
under 10, and +4 otherwise. `bonuses.attributes` holds one figure or one die roll for an
attribute, with no condition on what was rolled. So
`apps/character-creator/db/add-ns-fox-spirit-class.sql` stores +4, and the Human Form
ability tells the player to add 5 by hand after a roll under 10.

**Proposal:** none to build now. If wanted, an attribute bonus written as
`{ below: 10, then: 9, else: 4 }`, settled once against the roll when the character is
made. **Posture:** documentation only; no schema, no data, no code, no new gate.
**Evidence:** the class script's record of the page, 2026-12-26; the wizard was not
opened. Other classes with such a bonus were **not counted**.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, the player adds 5 to P.B. by hand for a roll of 3 to 9.

### F268 - low - a class holds two bodies that share one Chi maximum, so the third body and the Chi of each form are text for the Fox Spirit and Reformed Demon

Mystic China (printed 54-55 and 57) gives both classes three bodies: a human one, a fox
or demon one, and one of pure Chi. Each has a Chi maximum of its own. The Fox Spirit has
its Base Chi less 40 as a human, less 16 as a fox, and all of it as pure Chi; the
Reformed Demon has its Base Chi less whatever S.D.C. the body was given. `second_form`
describes one body beside the first, and `SECOND_FORM_POOLS` in
`apps/character-creator/js/parser.js` lets it change S.D.C. and hit points only: a
`chi` pool is an error. So `apps/character-creator/db/add-ns-fox-spirit-class.sql` and
`apps/character-creator/db/add-ns-reformed-demon-class.sql` keep the pure Chi body and
the per-form Chi in special abilities, and the sheet shows the Base Chi in every form.
F226 is the same limit on P.P.E.

**Proposal:** none to build now. If wanted, `chi` joins the pools that a second form may
change, which covers the two bodies held; a list of forms in place of `second_form` is a
larger change, and the pure Chi body has few figures to show.
**Posture:** documentation only; no schema, no data, no code, no new gate.
**Evidence:** the parser run on the Reformed Demon with a `chi` pool in its second form,
which it refused, 2026-12-26; the sheet was not opened.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, the player works out the Chi maximum of each form.

### F269 - low - one form's figures cannot change by level, so the Reformed Demon's armor rating, horror factor and human P.B. stay at their 1st-level values

Mystic China (printed 57-58) lowers the demon form's natural A.R. from 17 to 16 at
level 2 and to 14 at level 8, and its horror factor from 14 to 12 and then 10 at the
same levels, while the human form gains 1 P.B. at each. The parser refuses
`at_level` in `second_form.bonuses`, on purpose, because a second form's dice are rolled
once when the form is made. Its message sends the author to the class's own `bonuses`,
which are on in both forms. So
`apps/character-creator/db/add-ns-reformed-demon-class.sql` states `horror_factor: 14`
and carries the rest in the Demon Form and Human Form abilities and the level table.

**Proposal:** none to build now. If wanted, `at_level` in `second_form.bonuses` for whole
numbers only, which need no roll; that covers the P.B. The falling A.R. and horror factor
belong to the first form and would need a level table of their own.
**Posture:** documentation only; no schema, no data, no code, no new gate.
**Evidence:** the parser run on the class with `at_level` in its second form, which it
refused, 2026-12-26; the sheet was not opened.

**Confidence:** high on the mechanism; low on whether it is worth building.
**Ongoing cost:** while declined, the sheet shows horror factor 14 at every level, and
the player reads the A.R. and P.B. from the abilities.

### F270 - low - a class cannot name a power its form must take, and three of the Blind Mystic's six forms refuse the Blind Man's Kata the book requires

Mystic China (printed 59) limits the Blind Mystic to forms that offer the Blind Man's
Kata, makes that kata the first one taken, and lists six forms. The kata's row is
category `chi_kata`. In production, Ba Gua Kung Fu, Han Yu Kung Fu and Hsing-I Kung Fu
open that category; Bok Pai, Mien-Ch'uan and Shao-Lin Kung Fu do not. So
`powerRefusal` in `apps/character-creator/js/martial-forms.js` refuses the kata to a
Blind Mystic who studies one of those three. On the other three nothing asks for it:
with Hsing-I and its one pick spent on another kata, `martialPowerFindings` returns no
violation and no warning. The class's Blind Man's Kata ability states the rule in
`apps/character-creator/db/add-ns-blind-mystic-class.sql`.

Adding `chi_kata` to the three form rows would be wrong: it would open every Chi kata
to every class that studies them. `extra_power_picks` would be wrong too, because it
adds a pick where the book spends one of the form's own.

**Proposal:** an optional `required_powers` list in a class's `martial_arts` block.
A named power may be taken from any held form's bucket whatever its category, and
`martialPowerFindings` warns while it is not held, so the wizard and the create
validator agree; then a `fix-` script that sets it on the class.
**Posture:** a code change and one data script; no schema, and a warning rather than a
gate. **Evidence:** both functions run on the class with the six forms' production
categories and level 1 picks, 2026-12-26; the wizard was not opened.

**Confidence:** high.
**Ongoing cost:** while open, a Blind Mystic of three forms cannot record the kata its
page requires, and one of the other three can leave it out unnoticed.

### F271 - low - five katas printed inside two Mystic China forms have no row, so Chao Ta Kung Fu cannot pick any of its own

Mystic China prints five katas inside its form descriptions and leaves them off its
master list of powers: the Ba Gua Circle Kata and the Pun Gung Bi Weapon Kata (Ba Gua
Kung Fu, printed 172), and Greased Lightning, Kung Sao and Ni Huei (Chao Ta Kung Fu,
printed 175-177). The import followed the master list. Production holds six
`special_kata` rows for this game, all from Ninjas & Superspies and none with a `form`.
Both forms open `special_kata`, so each is offered those six and none of its own, and
Chao Ta's page spends picks at levels 1, 8 and 14 on its three.

**Proposal:** one data script adding five `martial_art_powers` rows, category
`special_kata`, with `form` set to the form's name; `powerRefusal` in
`apps/character-creator/js/martial-forms.js` already limits such a row to its form.
**Posture:** data only; no code, no schema, no new gate. **Evidence:** the
`special_kata` rows by name and form, `scripts/q.mjs --remote`, 2026-12-26, and the
cache text of the two forms; no figure was read off a render.

**Confidence:** high.
**Ongoing cost:** while open, a player of either form writes its own katas in by hand.
