# What plan-rows says about planning, beyond the steps

The explanation, dated incidents and rulings of Nate's moved out of the planning
half of `SKILL.md` on 2027-01-01, in the words it had there, under the step or
paragraph it came from. `SKILL.md` keeps every numbered step, and a passage
below may repeat a sentence that still stands there. Two instructions are only
here, and `SKILL.md` sends the planner to them: how an extraction worker ends its
run (6), and how to look up a Marvel survey or one still in review (7). "Below"
and "above" are places in `SKILL.md`. The measurements are in
`reference/why.md`.

## The opening

This is a skill and not an agent because planning needs Nate's rulings, and only
a session can ask him.

## Before a brief is written, 3

More than two fixes that reproduce separately is two rows: the trial's four-fix
row peaked at 197k against the worker's 200k stop.

## Before a brief is written, 5

The mechanism: a worker's run is capped at 200k, it starts at about 37k, and
what it reads before its first edit fills the rest. (200k and 37k are dated
values, as this page stood on 2026-11-10: re-check both, and every 200k below,
at a model change.)

400 KB is a starting value, to be recalibrated against the peaks real rows
report (the measurement behind it is in `reference/why.md`).

## Before a brief is written, 6

The extraction brief has its worker end by appending
`From row <id>: resume <branch> at <commit>` to the shipping row's brief and
writing `state.md` with the shipping row as `NEXT:` and its own row as `PUSHED`
(the incident is in `reference/why.md`). Before it ends, the extraction worker
also frees its local branch: confirm `git ls-remote --heads origin <branch>`
shows the commit it names, then `git branch -D <branch>`, so the shipping row's
`checkout -b` does not find the name taken.

The two marks an extraction brief carries, its title and its `End:` line:
`plan-tick.mjs` reads them (`laneOf`) to run the row beside other plans. With
either one missing, the row waits for the shipping lane, which is slow and safe.

## Before a brief is written, 7

A Marvel survey, `apps/marvel-heroes/docs/surveys/<slug>.md`, has no Status
line, so the file being on `origin/main` is enough. For a survey still in
review, run `gh pr list --state open --search "Survey in:title"` and read each
one's files for that survey path: one PR can survey several books (#2516 took
all six Siege on Tolkeen books on one branch), so its branch need not name the
slug.

Six plans of 2026-12-08 were armed for books whose survey PRs (#2461-#2466) had
merged hours earlier, and every driver run dropped both rows.

## Before a brief is written, rulings 2 and 3

Ruling 3 is Nate's, 2026-10-12. Ruling 2 is his of 2026-11-21, "Nothing is
asked"; the options he did not take were asking only the irreversible choices
(the planner's recommendation that day) and keeping the asked list of
2026-11-10. The history is in `reference/why.md`.
