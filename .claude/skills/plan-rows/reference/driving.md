# What plan-rows says about driving, beyond what SKILL.md holds

Moved out of the driving half of `SKILL.md` on 2027-01-01, in the words it had
there. First come five procedures a tick runs, each whole, then the
explanation, dated incidents and rulings of Nate's, under the step or paragraph
each came from. `SKILL.md` keeps every other step and every stop and verdict.
So a passage after the five may repeat a sentence that still stands there, or be
only part of one, starting or ending where `SKILL.md` has the rest. "Below" and
"above" are places in `SKILL.md`. The measurements are in `reference/why.md`.

## Procedures a tick runs from here

`SKILL.md` gives when each of these five runs and whether it can stop the
chain, and sends the driver here for how. Follow each as if it stood there. The
step numbers they name are `SKILL.md`'s: "step 1" and "goes to step 5" are steps
of *One tick*, and "step 6 once more" and "as in step 5" are the two steps that
follow the merge. One is not: "for step 4", in the clean-up's last sentence, is
the clean-up's own fourth thing.

### A second reader before the shipping row

**A second reader before the shipping row.** The required checks cannot tell
whether a number is the book's, and the shipping row writes production. So
after a `PUSHED` return, **still under that plan's extraction lock**, so that
nobody ships the draft unread, spawn `book-reconcile` once per slice on the
report's `Reconcile:` line, up to four at once in one message, in the
foreground:

```
Agent  subagent_type: book-reconcile   run_in_background: false
prompt:
  Slice: <printed folios, at most 15 pages>
  Book: <slug>, cache <absolute path to .cache/books/<slug>>
  Rows: git show <commit>:<path>, for each file on the Reconcile line
  Report only a value that contradicts the page, with the printed folio and
  both readings. No style, naming or completeness remarks.
```

Append each disagreement to the shipping row's brief as
`From row <id>: second reader, printed <folio>: <row> has <x>, the page reads
<y>`. The shipping worker opens that page and fixes the row, or says in the
pull request why the row is right: a disagreement is a question, not a
verdict. Do not judge one yourself. **None of this is a stop**: a slice that
failed or came back unfinished is appended as `From row <id>: not read a second
time: <folios>` and named in the closing message. `Reconcile: none` skips it. A
`PUSHED` report with no `Reconcile:` line is a line in the closing message, and
the row is done all the same.

### Refresh the Plan Board

6. **Refresh the Plan Board**, https://claude.ai/artifact/RNdwDDxNnP9A7m9F5tNyfF.
   `node .claude/scripts/plan-board.mjs --export <a scratchpad dir>` writes
   `reading.json`, `plans.json` and `rows.json` there. Upload each with the
   Artifact tool (`url` that link, `asset: true`, `file_path`), one call per
   file. Then, with `ArtifactData`, `get` the docs `reading`, `plans` and
   `rows` in collection `datasets` for their versions, and send one `batch` of
   three `update` writes, each with `if_version`, setting `source.url` to the
   file's new blob url and `updated.at` to now. The page itself is never
   republished. Load each tool with `ToolSearch`. Its closing-message line is
   `board: refreshed`, or `refused: <the call>`, or
   `no tool: <the name ToolSearch did not find>`, or `failed: <what it printed>`.

### The DONE clean-up

**The `DONE` clean-up**, run by the tick that writes `DONE` and by any later
tick that reads `DONE` on a plan still armed (step 1), before the closing
message. Five things, in order, none of them a stop either:

1. read the plan's `armed` file for the time it was armed (it holds
   `armed <ISO time>`), then `node .claude/scripts/plan-tick.mjs --disarm <plan>`
   at once, so no later tick reads this plan at all, then
   `node .claude/scripts/plan-tick.mjs --release <plan> --owner <id>`. A tick
   that only read `DONE` claimed nothing (`DONE` cannot be claimed): if a
   `driver.lock` is left, it is the dead driver's, and its `owner` field is
   the id to pass. A refused release is one line;
2. step 6 once more, so the board shows the plan finished;
3. the `worktree` skill's reparse-point scan over every worktree the plan's
   rows left, removing each as in step 5. A tree is this plan's only when it
   holds a branch a brief of this plan names, or is detached at a commit on one
   (`git branch -r --contains <commit>`). **Leave every other tree, and one you
   cannot place, and name it**: another lane may be working in it;
4. **archive this plan's finished driver sessions**:
   `mcp__scheduled-tasks__list_task_runs` on `plan-driver`, and
   `mcp__ccd_session_mgmt__archive_session` for each run since the armed time
   whose status is `succeeded` and whose last activity is over 30 minutes
   old, never the run doing it. A run that is `running`, `needs_input` or
   `not_connected` may be another lane's driver: leave it. Load both with
   `ToolSearch`;
5. **if no plan is still armed** (a bare `plan-tick.mjs` prints
   `plan-tick: no plan is armed`), leave the `plan-driver` task disabled:
   `mcp__scheduled-tasks__update_scheduled_task` on `plan-driver` with it
   disabled, loaded with `ToolSearch`. The next plan's arming enables it
   (*Starting the driver*). A refused or missing call is one line, never a
   stop: the task then fires on nothing armed and ends in one line.

Each has its line in the closing message, as worked, refused or no tool; for
step 4, the runs archived and the runs left with the reason.

### A green row whose D1 is not applied

**A green row whose D1 is not applied is applied by the driver.** Load
`ship-pr`, go to the row's worktree with the pull request's head commit checked
out (or make one: `git worktree add --detach <path> <head commit>`), and apply
the files `pr-d1-applied.mjs` named, in its order, with
`node scripts/d1-apply.mjs --remote <files>` and no flag that skips a guard.
Then run `pr-d1-applied.mjs <n>` again: exit 0 goes to the merge, anything else
is stop 3. Never apply twice.

### A row that outgrew its brief

**A row that outgrew its brief is split by an agent, not by the driver.** Two
reports mean that: a `STOPPED` that stopped at the worker's cap with work
pushed (it names a branch and a commit) and more than the CI wait above left,
and one that says the row is larger
than its brief describes. Neither is a stop, and neither is a reason to open
the brief. The driver spawns one agent, in the foreground:

```
Agent  subagent_type: general-purpose   run_in_background: false
prompt:
  Load the `plan-rows` skill. Split one row of a plan into rows a worker can finish.
  State file: <absolute path to state.md>
  Row brief:  <absolute path to rows\<id>.md>
  Report:     <the worker's report, pasted whole>
  Return only the new row ids in run order, and the first one's branch and commit to resume from.
```

That agent does the planning: it reads the brief and the pushed work, checks
each claim it carries forward against the code that day, writes the new briefs
(`9a`, `9b`, … under *What a brief carries*; the first resumes the pushed branch
and commit, the last takes the old row's `Next row:`, the old brief stays), and
returns the ids and the resume point and nothing else. An extraction row splits
into extraction rows, each with both marks. The driver then replaces `state.md`
whole with a `NEXT:` line naming the first new row, and goes to step 5. Nate is
not asked (his ruling, 2026-10-15: a row that stops at the cap with its
work pushed is resumed without asking him; the option he did not take was a stop
at every cap). The split is told to him in the
closing message. One thing is the driver's before that spawn: a capped worker's
worktree still has the branch checked out, so remove it through the `worktree`
skill and delete the local branch, or the resuming worker's `checkout -b` finds
the name taken.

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
