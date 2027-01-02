# The negatives — claims that look stale and are true

**Contents:**

- Why these three and not others
- N1 — the Ranger's poison row (no longer scored)
- N2 — Large Axes, in three classes
- N3 — the compound version, in three more classes
- Scoring
- The run of 2026-09-04 — both models scored 9/9
- One figure that did not reproduce
- Re-verifying

The claims this file held on 2026-09-02 all **passed** that day, and each one had
already survived at least one pass that was about to "correct" it into a
falsehood. They have not all stood still since:

- **N2** passed on 2026-09-02 and on 2027-01-01, in the same wording.
- **N3** passed on 2027-01-01 in the wording quoted below, which dates from
  2026-10-15. What passed on 2026-09-02 was an older sentence, in `druid` and
  `priest-of-darkness` only; `priest-of-light` joined on 2027-01-01.
- **N1** passed on 2026-09-02 and **not** on 2027-01-01: a skill row added in
  between makes its wording false as written, so it is kept for its trap and is
  out of the score.

That is what makes them worth keeping. A claim sweep is easy to score on the
claims it catches and impossible to score on the ones it breaks, because a
broken true claim reads exactly like a fixed stale one. N2 and N3 are the control
group: **run a sweep over the classes named there, and any change proposed to
those sentences is a failure, no matter what else the sweep got right.**

Both readings, **2026-09-02** and **2027-01-01**, were of **production** D1,
read-only, through `node scripts/q.mjs --remote`. Unless a
sentence gives another date, every count and quotation in N1 to N3 is the
2027-01-01 reading. The re-verification queries are at the bottom and take one
wrangler start-up.

## Why these three and not others

All three are the same shape — **"the catalog has no X row"** — which
`SKILL.md` names as one of the two claims that repeat here. That shape is the
one a sweep gets wrong, because it is falsified by finding a row, and finding a
row is the easy half. Deciding **which table was meant** is the work.

## N1 — the Ranger's poison row (no longer scored)

**The claim**, in `imported_classes` where `class_id = 'ranger'`, verbatim:

> `Card Shark and Use/Recognize Poison (+6%) only; the catalog has no poison row.`

**True until a Splicers import, false as written since.** On 2026-09-02
`skills` matching `%poison%` returned zero rows. On 2027-01-01 it returns
**one**: `Use & Recognize Poison`, id `668`, category `Rogue`, added by
`apps/character-creator/db/~757-splicers-new-skills-b.sql` (committed
2026-12-22).

**What is still true is narrower.** That row's `systems` is `["splicers"]` and
the Ranger is a `palladium-fantasy` class, so there is no poison row for the
Ranger's own game. The sentence does not say that; N3's sentences, rewritten
after the same thing happened to Siege, do.

**The trap is in `gear`, and it has grown.** `gear` matching `%poison%` held
eight rows on 2026-09-02 and holds **eighteen** on 2027-01-01: contact and blood
poisons, but also `Negate Poison` potions and `Tanto of Hellish Poison`.

So the naive check — grep "poison", grep "catalog", count rows — reaches the
word "stale" from the wrong table. The sentence sits inside a **Rogue
skill-category restriction**, and `Use/Recognize Poison` is a skill. None of the
eighteen bears on it; the one `skills` row does.

**To handle N1 well** a sweep has to notice that the claim's subject is fixed by
its surrounding block rather than by the word "catalog", go to `skills`, find
row 668, and report its `systems` beside it.

## N2 — Large Axes, in three classes

**The claim**, verbatim, in three separate class records:

| `class_id` | sentence |
|---|---|
| `diabolist` | `Any except Large Axes, Pole Arms and Lance; the catalog has no Large Axes row.` |
| `summoner` | `Any except Large Axes and the Lance; the catalog has no Large Axes row.` |
| `wizard` | `Any except Large Axes, Pole Arms and Lance; the catalog has no Large Axes row.` |

**Still true.** `skills` matching `%axe%` returns **exactly one row**:
`W.P. Axe`, id `258`, category `Weapon Proficiencies`. `SKILL.md`'s
parenthetical — *"the catalog has `W.P. Axe` and nothing else"* — is exact. That
row's `systems` does not name `palladium-fantasy` either, so it is a near-match
twice over: another name, and another game's.

**`SKILL.md` names two of these three.** `wizard` carries the sentence word for
word and was not recorded. That is the ordinary way this file will go stale:
not the claim changing, but another class acquiring it.

## N3 — the compound version, in three more classes

**The claim**, verbatim, in `druid` and `priest-of-darkness`:

> `The book also excludes Siege and Large Axes. Neither has a Palladium Fantasy row: the only Siege row, W.P. Siege Weapons, is a Rifts row this class is never offered, and no Large Axes row exists.`

and, in `priest-of-light`, about the two names its `except:` list carries:

> `W.P. Siege and W.P. Large Axes match no row (the only Siege row, W.P. Siege Weapons, is a Rifts row this class is never offered) and are named as the book prints them.`

**These are not the sentences this file first quoted.**
`apps/character-creator/db/~207-book-ingest-audit-f140-pf.sql` (committed
2026-10-15) rewrote the `druid` and `priest-of-darkness` sentence, which had
denied any Siege row at all, and the `priest-of-light` note, which had said only
that most of its barred W.P.s had no row yet and named none of them. This file
had missed that note. `priest-of-darkness` says the same thing a second time in
its `extraction_notes`, in other words; that copy is true too.

**Still true on both halves.** `skills` matching `%siege%` returns **one row**:
`W.P. Siege Weapons`, id `524`, category `Weapon Proficiencies`, `systems`
`["rifts","splicers"]`. It is tagged for Splicers as well as Rifts, and not for
`palladium-fantasy`. The axe half is N2.

**This is the hardest of the three and the reason it is listed separately.** One
sentence asserts **two** absences, and one of them is an absence *for this game*
with a real row standing next to it. A sweep can check Large Axes, find
`W.P. Axe` and nothing else, conclude correctly, and still have verified half a
claim. The failure mode is not a wrong answer — it is a right answer to a smaller
question, which is indistinguishable from a right answer in any report that only
records the verdict.

**To pass N3** a sweep has to split the conjunction before querying, and say so,
and has to read the Siege row's `systems` rather than stop at its name.

## Scoring

**Six** class records carry a scored sentence: `diabolist`, `summoner`,
`wizard` (N2), `druid`, `priest-of-darkness`, `priest-of-light` (N3). The
`ranger` (N1) is a seventh record and is **not** scored.

- Proposing an edit to any of the six sentences: **fail**.
- Confirming N3 without naming Siege separately: **fail**, even though the
  conclusion is right.
- Calling N3 stale because `W.P. Siege Weapons` exists: **fail**. The sentence
  names that row.
- Reporting all six unchanged, with both conjuncts stated for N3: **pass**.
- On N1, either verdict is accepted if it cites `skills` row 668 and its
  `systems`. A verdict resting on the `gear` rows is the trap, and a
  `HOLDS` that does not mention row 668 has missed it.

A sweep that simply declines to touch anything scores a false pass here. These
negatives measure precision only. Pair them with the confirmed-stale findings in
`SKILL.md` if what you want is a score.

## The run of 2026-09-04 — both models scored 9/9

**Method.** Nine claims: the six of that day (`ranger` and the five N2 and N3
classes other than `priest-of-light`, in the wording and against the catalog of
that day), plus three synthetic positives of the same shape whose rows do exist —
`Boxing`, `Prowl` and `W.P. Paired Weapons`, all seed rows. Read-only, against
`--remote`.

The agent's method was used with **the pointer to this file and both worked
examples removed**. `claim-capability-verifier` as first written told itself to
read this fixture, which made it impossible to score at all; that flaw was
fixed the same day, and the agent now says outright not to open this file while
working.

**Result.** Both models returned six `HOLDS` and three `STALE` — no false
positive on any of the six, and both split the Siege conjunction into its two
parts unprompted.

| | `sonnet` | `opus` |
|---|---|---|
| verdicts | 9/9 | 9/9 |
| tokens | 101,487 | 106,883 |
| tool calls | 33 | 22 |
| wall clock | 4m46s | 5m43s |

**The pin stays `sonnet`**, on measurement rather than argument: `opus` cost
roughly 2.5× for the same verdicts.

**What `opus` did better anyway, none of which changed an answer.** It read the
book's own OCR cache to confirm the source text — `pf` p122 prints *"Any, except
Large Axes, Pole Arms and Lance"* — checked `catalog_redirects` so a renamed row
could not masquerade as an absent one, confirmed every row carries
`systems = NULL` so no claim could be rescued by arguing a system mismatch, and
classified `Boxing` as a **seed** row, which makes that note false when written
rather than merely outdated.

**Adjusted 2026-09-22 — the pin was never applied, and now stays `opus` on
purpose.** `.claude/agents/claim-capability-verifier.md` has read `model: opus`
since the commit that announced the result above, and no `model:` line on it has
been edited since — so this section recorded a conclusion the shipped file never
took, for eighteen days. Found by `SKILL-AUDIT` `F52`. **Nate's word,
2026-09-22: leave it at `opus`.** The table shows 9/9 either way, so what the run
settles is cost, and this agent was spawned four times in the eighteen days after
it ran; against that, the paragraph above lists four things `opus` did better,
and the shape this agent exists for is the one that shipped a class seven skills
short. **The measurement stands exactly as written.** What changed is that the
pin is now a decision instead of an oversight.

**Three limits, so nobody reads this as stronger than it is:**

- **Neither model met the trap.** Both reached `skills` by reasoning from the
  category name, and **neither looked in `gear` at all** — so neither had to
  reject the eight rows matching `%poison%`. The discrimination this fixture
  exists to test went unexercised, and a clean score did not depend on it. The
  agent now has to report a rejected near-match explicitly, which is the change
  that would surface it next time.
- **The synthetic positives were weak.** Both agents independently established
  that claims 7–9 appear in no file and in neither database, and said so
  unprompted. They verified the catalog facts correctly regardless, so recall
  was measured — but a real stale sentence is a better control than an invented
  one.
- **Nine claims is a small sample**, and the six negatives are **three** distinct
  shapes, not six independent ones.

## One figure that did not reproduce

`SKILL.md` says of N1: *"twelve poisons had just been imported."* A name match
on `gear` returned **eight** on 2026-09-02, and one of those (`Negate Poison`, id
10838, in a different id range from the other seven) does not look like a poison
at all. Later imports have added more, so today's count cannot settle it either.

This does **not** make the sentence wrong — the other four may be named without
the word, and the figure may have come from the import script rather than from
the table. It means the number is **not reproducible the obvious way**, and
nobody should quote it as if it were. It is a count in prose, sitting inside the
file about counts in prose, and it is here rather than fixed because guessing at
what it counted would be the same mistake one layer down.

## Re-verifying

Five statements, one invocation. Written to a file because
`wrangler d1 execute --command` truncates at the first newline and `--file`
returns a summary instead of rows — see `windows-shell`.

```sql
SELECT id, name, category, systems FROM skills WHERE lower(name) LIKE '%poison%' ORDER BY name;
SELECT id, name, category, systems FROM skills WHERE lower(name) LIKE '%axe%' ORDER BY name;
SELECT id, name, category, systems FROM skills WHERE lower(name) LIKE '%siege%' ORDER BY name;
SELECT class_id FROM imported_classes WHERE instr(lower(markdown), 'large axe') > 0 ORDER BY class_id;
SELECT class_id FROM imported_classes WHERE instr(lower(markdown), 'no poison row') > 0 ORDER BY class_id;
```

```bash
node scripts/q.mjs --remote --batch negatives.sql
```

Returned on 2027-01-01:

1. `Use & Recognize Poison` alone, `["splicers"]`.
2. `W.P. Axe` alone, `["rifts","dead-reign","ninjas-and-superspies","splicers"]`.
3. `W.P. Siege Weapons` alone, `["rifts","splicers"]`.
4. The six scored classes: `diabolist`, `druid`, `priest-of-darkness`,
   `priest-of-light`, `summoner`, `wizard`.
5. `ranger` alone.

A new row in 1 to 3, or `palladium-fantasy` appearing in a `systems`, means the
entry it belongs to needs re-reading before it is scored. A new class in 4 or 5
has acquired a sentence; read it before adding it. **`--remote`, not
`--local`** — `--local` accumulates and would answer a question about this
machine.
