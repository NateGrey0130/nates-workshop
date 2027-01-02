---
name: take
description: Take a numbered audit finding the way audit-menu requires, in the order it requires - grep every menu and the memory directory for the finding's subject, run the audit-premise-auditor on it, and only then create the branch. A slash command, /take <MENU> <ID>; a session that was not handed the command reads this file by path. Adds nothing new; it exists so the two steps that get skipped cannot be skipped.
disable-model-invocation: true
argument-hint: "<MENU> <ID>"
---

# /take <MENU> <ID>

> **Pinned:** the frontmatter and every repo path named here (`environment.mjs`),
> every absolute path (`instruction-paths.mjs`).

`/take BOOK-INGEST-AUDIT F76`. The menu is the file's stem (`BOOK-INGEST-AUDIT`,
`SKILL-AUDIT`, `apps/media-vault/SHARE-AUDIT`) and the id is the finding's own
(`F76`, `G8`, `M7`). **If either is missing, stop and ask which.** A bare number
identifies nothing - most menus number with `F` (`audit-menu` -> *Which is why
a finding reference names its menu*).

**This file is loaded only by the typed command.** Its frontmatter sets
`disable-model-invocation`, so its description is in no skill listing and the
Skill tool cannot load it (commit `1cde4909`, 2026-11-05, has the reason). A
session told "take F76" in plain words, or sent here by `audit-menu` or `go`,
reads `.claude/skills/take/SKILL.md` with the Read tool and follows it.

**This skill adds no rule.** Every step below is already in `audit-menu`, and
`audit-menu` is the authority; where the two disagree, that skill is right and
this file is stale. What this file adds is *order*: the two steps that were
skipped on every finding where they would have mattered - the subject grep and
the premise audit - run before anything that feels like starting work, and the
branch is the last thing created, not the first. `F33` was filed proposing a
detector that had already shipped; four `SHIP-PR-AUDIT` findings rested on a
claim about another file. Both are caught by steps 2 and 3, and both were
skipped because the branch already existed and the session was already
building.

**The steps run in order, and each one gates the next.** Do not start the grep
or spawn the auditor while step 1 is still reading: the first live run of this
skill (2026-09-16, `BOOK-INGEST-AUDIT F97`) fired steps 2 and 3 alongside step
1, and step 1 then found the finding already taken - a heading with no outcome
word on its line and a `**Taken, 2026-09-15 (PR #1082)**` note beneath it,
which is the trap `audit-menu` -> *Never grep for the outcome note* describes.
The grep and the agent were wasted. One step, read the answer, then the next.

## 1. Locate the finding, and read the menu's header first

```bash
find . -path '*/<MENU>.md' -not -path './node_modules/*' -not -path './.claude/worktrees/*'
```

It prints one path. `-path`, not `-name`, because a menu may be given with its
directory (`apps/media-vault/SHARE-AUDIT`) and `-name` never matches a slash.
`.claude/worktrees/` holds other sessions' checkouts, so a hit there is a copy
of the same menu. If it prints nothing, the menu name is wrong: say so.

Read the menu's **status header** before the finding - it is the status and
names that menu's own trap. Then find the finding's heading and read
everything under it bounded by the **next heading of any depth**, never by a
line count (`bound-section-edits-by-any-heading`):

```bash
grep -n -E '^#{2,4} .*\b<ID>\b' <menu-file>
```

Some menus keep findings in a table row rather than under a heading
(`audit-menu` -> *The headings are not uniform*); if the grep finds no heading,
grep the bare id and read the row. Quote the `**Proposal:**` paragraph and the
**posture** it asks for, in its own words, into your report. If the finding's
own heading or a note under it already records it as taken, closed, merged or
declined, **stop here and say so** - there is nothing to take.

## 2. Grep every menu and the memory directory for the SUBJECT

Not for the number. Take the nouns out of the heading and the proposal - the
filename, the mechanism, the flag, the setting, the endpoint - and grep every
menu in the repo for each of them, plus the memory directory, which no grep of
the repo reaches:

```bash
grep -n -i '<subject word>' $(find . -name '*AUDIT*.md' -not -path './node_modules/*' -not -path './.cache/*' -not -path './.claude/worktrees/*' -not -path './docs/*') ./SETUP-v2-CHANGES.md
grep -rn -i '<subject word>' ~/.claude/projects/*/memory/
```

The glob is `*AUDIT*.md`, not `*-AUDIT.md`, because not every menu's name ends
in `-AUDIT` (`apps/character-creator/AUDIT.md`, `DOCS-AUDIT-2.md`).
`SETUP-v2-CHANGES.md` is named by hand because it is a menu whose filename
does not say `AUDIT`, and `docs/` is left out because what the glob finds
there is a brief under `docs/prompts/`, not a menu (`audit-menu` → *The
headings are not uniform*).

**A closed finding's full text is not in the tree**, and a decision recorded
there is exactly what this grep exists to find. Its menu keeps a one-line stub
with the title; the text is in git history (`audit-menu` → *Never grep for the
outcome note*). So grep history too:

```bash
git grep -n -i '<subject word>' c530a474799d9621ce1b9433dfa6ef1721d0b666 -- '*.closed.md'
git log --oneline -i -G '<subject word>' -- '*AUDIT*.md' SETUP-v2-CHANGES.md
```

The first reads the archives deleted on 2026-10-22; the second finds a finding
stubbed in place since. A hit there is a hit: print it like the others.

**Print every hit with its file and line, or print `no hits` in those words.**
A `### F29 - high -` heading in another menu naming the same endpoint, or a
memory note saying *recorded so it is not re-proposed*, means the finding may be
reversing a decision already made with reasons, or building something that
already exists. Say which hits matter and why before going on. Never exclude
the menu being taken from this grep
(`subject-grep-must-not-exclude-its-own-file`).

## 3. Spawn the premise auditor, and print its disagreements

Spawn the `audit-premise-auditor` agent with the menu, the id, and the path.
It has no write tools, which is the point: the session that will build the
finding is not the session checking whether it is still true. Paste what it
returns **verbatim** - the disagreements, the posture in the proposal's words,
what still cites the finding, and how many premises it settled. *These premises
hold* is a real and common result; say so plainly and move on.

If the agent answers `Agent type 'audit-premise-auditor' not found`, the
session was started outside the repo, or the agent file was written this turn.
Run the audit by hand from `audit-menu` -> *Taking a finding is also AUDITING
the finding*, and say that you did.

## 4. Only then, the branch

Refuse unless all three hold, and say which failed:

```bash
git status --porcelain          # must be empty - another session may be mid-write in this tree
git branch --show-current       # must be main, or this tree's own work branch (below)
git fetch -q && git status -sb  # must not be behind origin/main
```

**A group or book worktree is never on `main`.** `scripts/group-worktree.mjs`
leaves its tree on `<group>-work` (`tools-work`) and `scripts/book-worktree.mjs`
on a `<slug>-` branch, because git will not check `main` out in two trees.
That branch passes the second check when it is the one the script made and it
holds nothing of its own:

```bash
git log --oneline origin/main..HEAD   # must print nothing
```

Any other branch, or a work branch with commits `origin/main` lacks, is work
in progress: refuse, and say which.

Then, named for the menu and the finding, per `ship-pr` → *The loop*, **Branch**, and **off
`origin/main`** whatever the tree has checked out:

```bash
git checkout -b proc/audit/<menu-stem-lowercase>-<id-lowercase>-<three-word-slug> --no-track origin/main
```

`proc/audit/book-ingest-audit-f76-talent-picks`, never `f76-talent-picks`. The
`proc/audit/` prefix is `CLAUDE.md` → *Naming*; a finding whose change lands in
a group's own paths takes that group's prefix instead (`pal/fix/…`), with the
same menu-and-finding slug.

## 5. Hand back, then stop

Report, in this order: the posture in the proposal's own words, the subject-grep
hits and what they mean, the auditor's disagreements or *premises hold*, the
branch name. **Then stop.** Implementing the finding is `ship-pr`'s loop and
Nate's word; taking it is this file's. If a hit in step 2 or a disagreement in
step 3 changes the scope or the posture, say so here and ask before building -
*"Take F6" means as written*, and a finding that turned out wrong is implemented
anyway with the correction in its note, or not at all on his word, never
quietly re-scoped.
