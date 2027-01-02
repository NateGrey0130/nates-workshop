# Cloudflare credentials, and what each one reaches

Read this before any Cloudflare call other than D1. None of it is pinned by a
test. **Ask the thing itself** before you act on any line here: every fact
below has drifted at least once.

## Which credential to reach for

| you want | reach for |
|---|---|
| D1, read or write, local or `--remote` | `npx wrangler` under `CLOUDFLARE_API_TOKEN`, via `scripts/d1-apply.mjs` / `q.mjs` |
| a Pages question, or a deployment | the `cloudflare-api` MCP plugin |
| an R2 question (which buckets exist) | the plugin's `cloudflare-bindings` server (`r2_buckets_list`) |
| reading `nates-workshop-media`'s objects (the weekly backup) | the read-only R2 token in `R2_BACKUP_ACCESS_KEY_ID` / `R2_BACKUP_SECRET_ACCESS_KEY` (User scope), signed by `scripts/d1-backup-weekly.mjs`; `SETUP.md` → *The weekly D1 backup* |
| an Access question | the plugin: `GET` on apps, policies, IdPs, organizations |
| an Access change | per endpoint. See *Access writes* |

`npx wrangler whoami` says where the environment token came from. It says
nothing about the plugin.

## The environment token

- `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are set at User scope.
- The token does D1 and reads the account. It does **not** reach R2 or Pages.
  `r2 bucket list` and `pages project list` exit 1 with `Authentication error
  [code: 10000]`, and that failure is real.
- Set it with PowerShell, never the Environment Variables dialog. The dialog
  writes back a stale snapshot and has deleted this token twice.

  ```powershell
  [Environment]::SetEnvironmentVariable('CLOUDFLARE_API_TOKEN','<token>','User')
  [Environment]::GetEnvironmentVariable('CLOUDFLARE_API_TOKEN','User').Length
  ```

  A new value reaches only newly launched processes, so restart Claude Code
  after setting one.

## The MCP plugin

- The desktop app cannot sign in `cloudflare-api`: the redirect URI is refused.
  Run `claude` in a terminal, then `/mcp` → `plugin:cloudflare:cloudflare-api`,
  and confirm with `claude mcp list`. Restart the desktop app, possibly more
  than once. A desktop session showing `needs_auth` while `claude mcp list`
  says `Connected` is not a failed sign-in.
- `execute` runs any HTTP verb, and each call asks for approval. Read the
  method in the code before you approve it.
- Untested and **not to be probed**: `r2_bucket_create`, `r2_bucket_delete`
  (the delete takes every portrait with it). Use `d1_database_query` only if
  you mean to bypass `d1-apply.mjs`'s pre-flight, which you never do.

## Access writes

| call | result |
|---|---|
| `GET` apps / policies / IdPs / organizations | works |
| `DELETE /accounts/{id}/access/policies/{id}` | works (`202`) |
| `PATCH /accounts/{id}/access/apps/{app}` | refused, `10405`, nothing changed |
| anything else | untested |

A refused write changes nothing. For an IdP, a session duration, or the
site-wide login policy, use the dashboard in Chrome. Adding a friend takes more
than one place: see `SETUP.md` → *Access*. Never enable public access on the
`MEDIA` bucket: every portrait read goes through a membership check.

## Permissions

- **Repo allowlist** (`.claude/settings.json`) allows commands that report
  or query, two writes (`gh pr merge` and
  `node scripts/d1-apply.mjs --remote *`), and the plan tick's own commands:
  `node .claude/scripts/plan-tick.mjs`, `node .claude/scripts/plan-tick.mjs *`,
  `node .claude/scripts/pr-landed.mjs *`, `git pull --ff-only origin main`
  (all 2026-11-21) and `node .claude/scripts/pr-merge.mjs *` (2026-12-11),
  which makes the `gh pr merge` call for the driver. Push, commit, checkout and
  `wrangler d1 execute` are absent so that each one costs a deliberate
  keystroke. The merge was added 2026-10-18 on Nate's word so that a
  plan driver (the `plan-rows` skill) merges a green row without his word
  typed in that session: in auto mode an action matching an allow rule
  resolves before the classifier, and a word typed in one session does not
  reach the next. The rule is a prefix match, so `--repo` and `--merge` are
  the skill's to supply; `guard-bash.sh` rule 4 still refuses a merge that
  shares its call with anything. The apply was added 2026-12-23, also on
  Nate's word: the classifier refused workers' production applies, each
  refusal is a stop, and that night eleven pull requests waited on one while
  all 15 armed plans stood blocked. What still stands in front of an apply is
  `skill-gate.mjs` (`ship-pr` or `schema-change` loaded first) in a main
  session only, since it exempts every subagent and a plan's worker is one,
  and, for both, the script's own guards:
  the green gate (the pull request's required checks passed), the number
  check, the ASCII and CR checks and the read-back replay. That rule is a
  prefix match too, so it cannot exclude `--skip-preflight`, `--allow-number`
  or `--allow-unchecked`; `CLAUDE.md` forbids all three without Nate's word,
  and `guard-bash.sh` rule 3 refuses any of them beside `--remote` in a Bash
  call, asked for or not, so Nate runs such an apply himself in a terminal.
  Recovery is D1 Time Travel (`ship-pr` → *The ordering rule*).
  The `gh api` entry is pinned to `commits/`,
  because a wildcard cannot exclude `-X DELETE`. `settings.json` rejects
  comment keys, so this rationale lives here.
- **Nate's rulings behind those rules**, with the options he did not take. The
  rules themselves are in `CLAUDE.md` → *Permissions and the hook are
  deliberate*.
  - `gh pr merge` (Nate, 2026-10-18): the option he did not take was typing the
    word once per driver session.
  - `node scripts/d1-apply.mjs --remote *` (Nate, 2026-12-23): eleven pull
    requests waited on refused applies while all 15 armed plans stood blocked;
    the option he did not take was clearing the refusals by hand twice a day.
  - The tick's own commands (Nate, 2026-11-21): every `plan-driver` run
    recorded permissionMode default and stalled about 49 minutes on its first
    Bash call; the options he did not take were fixing the task's mode alone,
    and adding `git worktree remove` / `git branch -D` rules.
- **Working-directory allowlist**
  (`C:\Users\natha\Projects\workshop\.claude\settings.local.json`) governs
  sessions started there. It is **alone**: neither list reaches the other
  directory (tested). Keep it read-only.
- **Ruleset** `22209348` on `main`: no direct push, 0 required reviews,
  required checks `smoke`/`menus`/`regression`, strict off, no bypass actors.
- **Hook** `guard-bash.sh`, like every hook of this repo, is registered once,
  in the repo's `.claude/settings.json`, and runs from the tree the session is
  in. The user-level `C:\Users\natha\.claude\settings.json` has carried none
  since 2026-11-07, after #2141.
