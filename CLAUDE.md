# CLAUDE.md — nates-workshop

> Pinned by `apps/character-creator/test/checks/documented-counts.mjs` (the
> skill table, the count in words) and
> `instruction-paths.mjs` beside it (every absolute path resolves). Rules only.
> History lives in git, PR bodies and the audit menus.

Plain HTML/JS/CSS, no build step, no `package.json`. `npx wrangler` resolves
from the npx cache. **Merging to `main` is the deploy.** `main` refuses direct
pushes. A merge needs `smoke`, `menus` and `regression` green; ask the ruleset
itself: `gh api repos/NateGrey0130/nates-workshop/rulesets/22209348`.

## Three groups, and which one you are in

The groups are **palladium** (character creator and the apps split from it),
**marvel** (`marvel-heroes`) and **tools** (FilamentForge, MediaVault). Two
more owners are not groups: **shared** for what every group
loads, and **process** for what only the checks read. `groups.json` owns every
path and D1 table.

- `node scripts/groups.mjs <path>` gives the owner of one path.
  `node scripts/groups.mjs --affected origin/main...HEAD` shows what CI will run.
- One session per group, each in its own worktree:
  `node scripts/group-worktree.mjs <palladium|marvel|tools>`. See the
  `worktree` skill.
- A **shared** path runs every group's suites. They include `shared/`,
  `functions/api/_lib/` and the middleware, `apps/manifest.json`, The Table,
  the workflows, every root file (`SETUP.md`, `README.md`, `wrangler.jsonc`)
  and the scripts every group runs; `groups.json` has the whole list. Change a
  shared path in its own PR, never inside a group's work.
- Each group has its own D1: `DB` (`db/schema.sql`), `DB_MARVEL`
  (`db/schema-marvel.sql`) and `DB_TOOLS` (`db/schema-tools.sql`). Server code
  reaches only its own binding.
- A new file must have an owner in `groups.json`. If you are unsure, use `shared`.

## Before you open a PR, and again before you merge

1. `git fetch origin` then `git diff --name-only HEAD...origin/main`. If
   `main` moved and touched any path you touched, or any shared path, merge
   `origin/main` into your branch and re-run the suites before you push.
2. Name the branch and title by *Naming* below. Check that the name is free.
3. D1 changes are applied once the PR is green and **before** the merge (`ship-pr`). Nate merges, or a
   plan driver merging a row reported `READY`, or one `plan-tick.mjs` reads
   as `MERGE-FIRST` (*Permissions* below).

## Naming

Branch: `<group>/<type>/<slug>`. group: `pal|msh|tools|shared|proc`, where
`proc` is `groups.json`'s `process` owner (`.claude/`, `docs/`, this file and
most audit menus; `BOOK-INGEST-AUDIT.md` is palladium's and `SETUP.md` is
shared, so ask `groups.mjs`). type:
`feat|fix|refactor|data|schema|docs|test|skill|audit`, where `refactor` moves
code and changes no behaviour. slug: kebab-case, 40 characters at most. A book's slug starts with the book's (`pal/data/triax-ngr-police`),
because `book-board.mjs` finds book work by that prefix. A finding's slug
starts with its menu (`proc/audit/skill-audit-f64-pressure-test`).
PR title: `[<group>/<type>] Sentence-case summary`. Commits: the summary
alone, imperative.

Before you create a branch, all three of these must print nothing:

```bash
git branch --list "<name>"; git ls-remote --heads origin "<name>"; gh pr list --state all --head "<name>" --json number
```

The group must match `groups.mjs --affected`. Any `shared` path forces
`shared`, and a diff spanning two groups is two PRs or it is `shared`. Sequence numbers (`db/migrations/NNN-`, data scripts `~NNN-`, audit
`F<n>`) are **claimed at merge**. Re-read `origin/main` for the highest number
immediately before the merge, never earlier.

## Fifteen skills

Each one lives in `.claude/skills/`. A new skill needs a pressure test before
it merges (`test-suite` → *A skill is a check too*; the method is in that skill's
`reference/pressure-test.md`). Agents are in
`.claude/agents/`. An agent written mid-session cannot be spawned until the
next turn.

| skill | when |
|---|---|
| `audit-menu` | reading or writing an audit file, and whenever a numbered finding is taken |
| `take` | `/take <MENU> <ID>` — subject grep, then premise auditor, then the branch |
| `book-survey` | handed a Palladium or Rifts sourcebook PDF, before extracting anything |
| `class-import` | adding or correcting an O.C.C./R.C.C., or importing skills, spells, psionics or gear |
| `marvel-book` | handed a Marvel Super Heroes sourcebook: its own pipeline in `scripts/msh/`, never the two above |
| `schema-change` | any new D1 table or column: a column lands in five places, a table in nine |
| `ship-pr` | branch to deployed, and **whenever a change touches D1** |
| `claim-audit` | checking what docs, comments and class prose say against the code |
| `verify-ui` | any CSS, template or layout change, before calling it done |
| `test-suite` | adding or changing a check, pinning a count, reading a failure |
| `windows-shell` | before an in-place edit, an inline script with backslashes, or a query you will act on |
| `worktree` | a second concurrent session, and **before `git worktree remove`** |
| `app-suite` | adding an app, `apps/manifest.json`, the hub, the app switcher |
| `plan-rows` | writing briefs for a multi-PR plan, arming one, or running a driver tick: the scheduled task `plan-driver` drives the `pr-worker` chain |
| `go` | `/go <goal, findings or book>` interviews, plans, shows the plan and arms it on Nate's "go"; `/go resume [plan]` goes by the tick's verdict |

Read the skill before the code.

## Three things that fail late

- **Filename order is execution order.** A rebuild applies
  `apps/character-creator/db/*.sql` as one sorted glob, so a `fix-` that sorts
  before the file it corrects is silently undone.
- **Each book's row counts are pinned** on the `**Rows citing this book:**`
  line of its survey. A data PR updates its own book's line. `regression`
  prints the line to paste.
- **`--local` is not a mirror of production.** It accumulates. Ask production.

## When a check goes red

Before the edit that turns it green, write down two things. First, the cause
as a mechanism. Second, every table that cause wrote to, marking which ones a
check reads. You can find those tables with
`grep -l -i "<book name>" apps/character-creator/db/*.sql`. Sweep the unread
ones, or say in the PR body that you did not.

## D1 and Cloudflare

- Apply with `node scripts/d1-apply.mjs --remote|--local [--db marvel|tools] <files…>`,
  never with a hand-typed `wrangler d1 execute`. `skipping auth warm-up` is expected.
- `npx wrangler d1 info nates-workshop-media` is the health check.
- `CLOUDFLARE_API_TOKEN` reaches D1 only, not R2 or Pages. Pages, R2 and Access
  go through the `cloudflare-api` / `cloudflare-bindings` MCP plugin; the
  `cloudflare-bindings` server announces itself deprecated in favour of
  `cloudflare-api`, so when it goes, R2 questions go there too. Read
  `docs/cloudflare-credentials.md` **before** any Cloudflare call other than D1,
  and before any Access write.
- Never enable public access on the R2 bucket.

## Permissions and the hook are deliberate

`.claude/settings.json` allows reporting commands and two writes. The first is
`gh pr merge`, so that a plan driver merges a green row without a word typed in
its session (Nate, 2026-10-18; the option he did not take was typing the word once per
driver session). The second is `node scripts/d1-apply.mjs --remote *`, so that a
plan's worker applies its own row (Nate, 2026-12-23: eleven pull requests
waited on refused applies while all 15 armed plans stood blocked; the option he did not take was clearing the
refusals by hand twice a day). It is allowed in that spelling only, and never
with `--skip-preflight`, `--allow-number` or `--allow-unchecked` unless Nate asks. `gh pr create`,
`git push/commit/checkout` and `wrangler d1 execute` are absent **on purpose**.
Do not add them, and do not widen the `gh api` or `d1-apply.mjs` entries. The allowed
merge is still bound by the `ship-pr` skill's order (D1 applied first, every required check green, the merge as its
own call) and by the `plan-rows` skill, which merges only a row a worker
reported `READY`, or one `plan-tick.mjs` reads as `MERGE-FIRST`. The plan
driver is a run of the scheduled task `plan-driver`: nothing is asked after
Nate's "go", and it stops only at the seven stops `plan-rows` lists. Work that
is not a plan row is still merged by Nate. The tick's own commands are allowed
too: `node .claude/scripts/plan-tick.mjs`, `node .claude/scripts/pr-landed.mjs *`
and `git pull --ff-only origin main` (Nate, 2026-11-21: every `plan-driver` run
recorded permissionMode default and stalled about 49 minutes on its first Bash
call; the options he did not take were fixing the task's mode alone, and adding
`git worktree remove` / `git branch -D` rules).
`node .claude/scripts/pr-merge.mjs *` joined them on 2026-12-11: it is the
driver's merge call, `gh pr merge` with a read-back and a retry when GitHub's
side fails it.
`.claude/hooks/guard-bash.sh` refuses six command shapes. Every hook is
registered once, in the repo's `.claude/settings.json` as
`$CLAUDE_PROJECT_DIR/.claude/hooks/<script>`; the user-level
`C:\Users\natha\.claude\settings.json` carries none of them (since 2026-11-07,
after #2141), so each fires once per call in a repo or worktree session and
not at all outside one. A refusal appears as
`PreToolUse:Bash hook error: … guard-bash: <reason>`. Rationale:
`docs/cloudflare-credentials.md` → *Permissions*.
