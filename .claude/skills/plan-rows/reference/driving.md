# What plan-rows says about driving, beyond the steps

The explanation, dated incidents and rulings of Nate's moved out of the driving
half of `SKILL.md` on 2027-01-01, each passage whole and in the words it had
there, under the step or paragraph it came from. `SKILL.md` keeps every step,
stop, verdict and command, so a passage below may open with a sentence that
still stands there. "Below" and "above" are places in `SKILL.md`. The
measurements are in `reference/why.md`.

## Starting the driver

Nate, 2026-11-21: the scheduled task is the driver; the option he did not take
was session hand-offs with the task as a fallback.

The `plan-driver` task is disabled between plans (Nate, 2026-11-21; the options
he did not take were keeping it enabled with a slim prompt, and no change), so
arming also enables it:

The first tick comes within 15 minutes (Nate, 2026-12-03: a 15-minute tick, for
the idle time between drivers; the option he did not take was keeping 30).

**Two lanes** (Nate, 2026-12-23, replacing "one row at a time" of 2026-11-21;
the option he did not take was keeping one plan at a time):

A shipping row writes production before its merge, so a second one would fail
the first one's drift check.

Several runs of `plan-driver` can be in progress, but how many the app allows is
not documented (`reference/why.md`), so the lanes do not wait for one run each:
**one run takes every free extraction place.**

The Sonnet driver is a trial (Nate, 2026-10-22; the option he did not take was
keeping the driver on Opus), judged against the Opus drivers' spend per merge
measured that day (`reference/why.md`). Each tick's closing message says its
model and the number of rows it merged, so the next retrospective can read its
spend per merge off the transcript against that figure. The worker's model is
what `.claude/agents/pr-worker.md`'s frontmatter says; this changes nothing
there.

## Driving the chain, step 1 of a tick

Only an armed plan is printed, so every verdict below is on an armed plan.

run the `DONE` clean-up for it (below): a driver died between writing `DONE` and
disarming the plan.

`WAIT <plan> merges first`: another plan's pull request is `MERGE-FIRST`, its D1
already in production, so it is merged before any other plan ships: a merge here
would fail its drift check on that plan's rows (2026-12-10, when one failed
merge stopped two other plans that way). A tick takes that plan.

## Driving the chain, step 3 of a tick

Append `From row <id>: attempt <n>` to the row's brief (the script counts
attempts there, never on `state.md`, which a worker replaces whole), and

## Driving the chain, step 5 of a tick

**Never go straight on to the plan's next row**: it may need the other lane, and
in the shipping lane a finished draft of another plan may have waited longer.

## Driving the chain, after a return

A report that begins `READY` leaves `state.md` still naming the worker's own
row: a `READY` worker does not write it, because the classifier refused that
write on three of five rows on 2026-10-14 (Nate's ruling that day; the option he
did not take was leaving the worker to try).

## Driving the chain, what the driver merges

`.claude/settings.json` allows `Bash(gh pr merge *)` (PR #1853, 2026-10-18; the
option he did not take was typing the word once per driver session), and the
`ship-pr` order still binds the call:

Nate's ruling of 2026-10-12 is that the driver merges only a row a worker
reported `READY` (the option he did not take was the driver merging every row);
`MERGE-FIRST` is that row again, or a green row whose worker's report was lost,
found by `plan-tick.mjs` on GitHub. The worker still never merges: one that did
would skip the steps below.

## Driving the chain, step 1 of the merge

with no `--delete-branch` (a worker's worktree still holds the branch, which is
true of every plan row), reads the state back after it, and tries again up to
twice, 45 and 90 seconds apart, when GitHub's side failed it (a server error
such as 2026-12-10's on #2498, a timeout, a dropped connection). It never merges
a pull request that read back `MERGED`.

## Driving the chain, step 3 of the merge

Drift-check reads the checkout's data scripts, so after a data row an un-pulled
`main` prints `RUN BUT NO FILE` for the script just merged (the incident is in
`reference/why.md`).

## Driving the chain, step 4 of the merge

Every worker starts from a copy of it, and nothing else applies a merged
migration here.

**A migration that fails here is stop 6** of *The stops*: every later worker
copies this database, and one missing a migration fails smoke's *Migration
state*.

but a failure there is said in the closing message and is not a stop: this
database is hundreds of data scripts behind production, and a new one can need a
row it never got. The incident behind this step is in `reference/why.md`.

## Driving the chain, a capped row

What this saves is measured in `reference/why.md`.

## Driving the chain, a green row whose D1 is not applied

The worker died or was capped between green and its apply.

## Driving the chain, a row that outgrew its brief

Nate is not asked (his ruling, 2026-10-15: a row that stops at the cap with its
work pushed is resumed without asking him; the option he did not take was a stop
at every cap).

## Driving the chain, the stops

The driver stops only at these seven, and at nothing else (Nate, 2026-11-21:
stops "only on breaking items", with explicit reasoning; his ruling of
2026-10-12, no row cap, still holds):

A data script that fails there is not a stop (Nate, 2026-11-21; not taken: both
as closing-message lines, or a stop on both);

When a row is spawned a second time, its brief carries
`From row <id>: attempt 2` (step 3, `RESUME`), so that the fifth stop is read
off the brief by `plan-tick.mjs`, which prints `BLOCKED` for the row's next
stop. It is never counted on `state.md`, which the worker replaces whole.

## Driving the chain, a stopped row is resumed once

whatever the choice (Nate, 2026-11-21, "Nothing is asked"; the options he did
not take were asking the irreversible ones and keeping the asked list).

## Driving the chain, the budget line

`pr-merge.mjs` prints no budget line at any size, so a quiet merge says nothing
about the budget: the next heartbeat does. Why the figure is not 100k is in
`reference/why.md`.
