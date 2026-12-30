# MediaVault — a personal audiobook, movie and series library

Catalogue what you own. Add an item by hand, or look it up by ISBN, title,
author, actor or director and let the fields fill themselves in — one at a
time with **Add now**, or by pasting a whole shelf of ISBNs at once. Browse it
as a grid or a table, filter and sort it, select many at once to retype,
reformat or delete them, import and export CSV, and read the whole collection
back as ranked stats — most-collected authors, directors, actors, producers
and genres, each one clickable through to the items behind it.

Part of Nate's Workshop: Cloudflare Pages + D1, behind the site-wide Access
gate. No build step, no framework, no dependencies.

---

## Where everything lives

```
apps/media-vault/
├── index.html            The page: header, toolbar, grid/list, stats page,
│                         add-edit / detail / import / duplicates modals,
│                         bulk action bar
├── styles.css            Loaded after /shared/styles.css
├── app.js                Everything the page does, one plain script
├── ISBN-AUDIT.md         Findings menu, taken one at a time — F1–F10, all
│                         resolved; the lookup and paste-add work came from it
├── BULK-AUDIT.md         Findings menu — B1–B10; read each finding's own note
│                         for its state. The bulk bar, the undo window and
│                         "Fill blanks" came from it
└── test/
    └── smoke.mjs         The merge planner, the duplicate scanner, the
                          sanitizer, the ISBN input rules, every handler
                          called in-process, and the claims this README
                          makes

functions/api/media-vault/
├── _lib/common.js        Identity (Access email, dev@localhost fallback),
│                         the JSON helper, the item sanitizer, the upsert,
│                         the four ISBN rules, the same-item key
├── _lib/dedupe.js        planDedupe — which rows repeat, and which of those
│                         a person still has to judge
├── items.js              GET / POST / DELETE — the library, one item at a time
├── items/bulk.js         POST — upsert many (CSV import)
├── items/bulk-update.js  POST — retype a selection
├── items/bulk-delete.js  POST — delete a selection
├── migrate.js            POST — the one-time localStorage retirement
├── duplicates.js         GET  — the duplicate scan, read-only
├── shares.js             GET / POST / DELETE — who may read this caller's
│                         library, and whose the caller may read
├── vault.js              GET  — somebody else's library, if they said you
│                         may. The ONE endpoint that returns rows the
│                         caller does not own
└── lookup.js             GET  — OpenLibrary + TMDB, proxied

db/schema-tools.sql       media_items, media_shares — see "Data model"
```

Run the tests from anywhere:

```
node apps/media-vault/test/smoke.mjs
```

The shared framework rules apply: the app is registered in
`apps/manifest.json`, loads `/shared/styles.css` then its own, and uses
`/shared/js/ui.js`.

## Storage: D1, and only D1

**The browser stores no library data.** The app loads the caller's rows from
D1 on startup - the tools group's own database, `nates-workshop-tools`, bound
as `DB_TOOLS` since 2026-09-25 and shared with FilamentForge alone - writes every change straight through to the API, and holds the
result in memory for filtering, sorting, paging and stats. There is no
localStorage copy, no offline mode and no sync step, because there are no
longer two copies to reconcile.

That is a deliberate reversal. The app used to treat localStorage as the
working copy and push it to D1 on a 1.5-second debounce — and the push was a
*whole-library replace*, deleting every row the user had and reinserting the
browser's array. Three things went wrong with that, and a user reported all
three as "local and cloud are out of sync":

- a tab closed inside the debounce window never sent its edits;
- two open tabs each replaced the other's library with their own stale copy;
- when the two disagreed at startup, a modal asked the user to choose, and one
  of the three choices was "keep local, replace cloud".

So the replace is gone. Every endpoint below touches only the rows it names —
a `DELETE` from `media_items` filtered by `user_email` alone, with no
`item_id`, appears nowhere in this app, and the smoke test fails if it comes
back. A failed write is never silent either: the client reports it and
re-fetches from the server rather than letting the screen drift away from the
stored truth.

**Nor is a write that landed on fewer rows than it named.** `bulk-update` and
`bulk-delete` each report how many rows they actually changed, summed from
D1's own `meta.changes`, and the client compares that against the number it
selected. They disagree when a **second tab** has already deleted something
this one still has on screen — the same two-tabs problem as above, arriving
from the other direction. On a disagreement the library is re-read from the
server and the screen redrawn from it, with no alert: the user is not being
told off for something another tab did.

A short **delete** count also **withdraws the Undo**, which is the point of
comparing rather than tidiness. The undo buffer would name rows the server
says it never deleted, so restoring it would put back exactly what somebody
else deliberately threw away. No Undo button is the right answer there.

This applies to those two endpoints and no others. `items/bulk` reports a
count too, but it is an **echo of the request** — an upsert changes every row
it is handed, inserting or updating, so that number can never disagree.
Restoring an undo, committing a pasted ISBN list and importing a CSV all go
through it, and all skip the comparison on purpose.

**The Stats screen has no selection, and that is deliberate.** Its ranked lists
show *aggregates* — *"Brandon Sanderson · 47"* — so a checkbox beside one would
mean selecting 47 rows nobody is looking at. That is the off-screen-selection
hazard by design rather than by accident, and the lists cap at 50 entries, so
any selection built from them would silently miss the tail.

Nothing is lost by leaving it out: a ranked row is already clickable and lands
in a **filtered library view**, where Select All already spans the whole filter.
Two clicks, and every safeguard on this page applies to them. The smoke test
pins the absence, so the decision does not get undone by someone being helpful.

## Filling in the blanks

**✨ Fill blanks** in the bulk bar goes back to where each selected item came
from and fills in what is missing. As of 2026-08-26 the library had 1,579 rows
with no cover, 889 with no author and 1,071 with no genre.

**It never overwrites a non-empty field.** Only `cover`, `author` and `genre`
are touched, and only where they are already empty. `title`, `series`,
`location`, `notes`, `format` and `type` are never touched at all — a
"re-lookup" that rewrites a hand-corrected title is a data-loss bug wearing a
feature's clothes.

The single exception is opt-in and **off by default**: covers can be replaced
as well as filled. An existing cover is not necessarily a *correct* one — the
cover carry-over bug wrote wrong images into this library for months — but one
you already have may equally be one you chose, so it is your call rather than
the code's.

**Exact and guessed are different things, and the list says which is which.**

| | How it is looked up | How it arrives |
|---|---|---|
| Has a `source_id` | by that id — same record, same book | 🔒 **ticked** |
| No `source_id` | searched for by title and author | ≈ **unticked** |

The tick is what makes a guess trustworthy, and nothing is written without it.
OpenLibrary returned 24 results for an ISBN that does not exist; a title match
is fuzzier still, so guesses **arrive unticked** with the candidate named.

A confirmed guess for a **film or series** records the TMDB id it matched, so
the next run is exact. `video-title` answers with an id and a poster but no
directors or genres, so the first pass fills the cover and the second — now
exact — fills the rest. Two cheap passes rather than two calls per item against
TMDB limits nobody here has measured. A confirmed guess for a **book** cannot
do the same: OpenLibrary's title search returns no ISBN to record.

**The run is capped at up to **100** items** — about a minute against a healthy
OpenLibrary — and says how many it left out rather than truncating silently.
The loop runs in the **browser**, sequentially, which sidesteps the 30-second
Worker ceiling, lets the run be stopped halfway, and lets progress be watched.

**Partial failure is the normal case, not the exception**: every item is an
independent upstream call. Nothing is written until Apply, and then everything
lands in a single `items/bulk` call — one `db.batch()`, one transaction. A
failed item is left completely untouched, so "resume" is just *select the
failures and run again*; there is no checkpointing because none is needed.

## Finding the repeats

**⧉ Duplicates** in the header scans the whole library for rows that share a
title and a type, explains each group, and merges the ones the user ticks.
`GET /api/media-vault/duplicates` is **read-only** — it finds and explains and
never writes. Accepting a group goes through `items/bulk` and
`items/bulk-delete`, the endpoints that already exist, so there is exactly one
way to delete rows in bulk rather than two.

The decision half is `planDedupe` in `_lib/dedupe.js`, kept pure so the smoke
test can prove what a scan would say without a database.

**None of the import paths has ever checked whether an item was already there.**
CSV import mints a fresh id per row and inserts unconditionally, so
re-importing an export duplicates the whole library; the ISBN paste dedupes
within one run and never looks at what is stored. `source_id` — the normalised
ISBN, or `tmdb:movie:1234` — is the field that could settle it, and it is empty
on all but a handful of rows because it was added long after they were.

So the key is the migration's key: **lowercased title plus type**, the same
`mergeKey`, defined once in `_lib/common.js` so the scanner and the migration
can never disagree about what "the same item" means. The type half is what
keeps the paperback and the audiobook of one title apart.

**A shared title is not proof of a duplicate, and this code assumes it is
not.** Two physical copies can sit on different shelves; *Candyman* (1992) and
*Candyman* (2021) share a title, a type and nothing else. So every group falls
into one of three piles:

| | what it means | arrives |
|---|---|---|
| `=` identical | byte-identical on every field | ticked |
| `+` mergeable | differences are only empty-versus-filled | ticked |
| `⚠` conflict | some field that matters holds two different values | **unticked**, naming the field and quoting both values |

**A field only disagrees when both sides have something to say.**
Empty-versus-filled is the merge doing its job. A merge **never overwrites** a
value that is already there — the same rule the enrich pass follows, and it is
what makes ticking a conflicting group safe to offer at all: the worst it can
do is discard the losing rows, never rewrite the surviving one.

`genre` and `cover` are deliberately treated as noise rather than as conflicts,
and they are the two fields that disagree most. Genre strings come from
whichever lookup happened to run; covers were written wrong in bulk for months
by the carry-over bug. Every other field disagreeing is a real signal —
including `source_id`, which is the one piece of positive proof this data can
offer that two rows are different works, and which will get stronger as it is
filled in.

The survivor is the **earliest** row, so `added_at` still answers *when did
this enter the library*, with an id tie-break because a CSV import stamps one
timestamp across every row it creates.

Two other things this gets right because they were got wrong elsewhere first.
The count reported is **rows, not groups** — a group of three gives up two, and
those are different numbers. And **the merged survivors are written before the
losing rows are deleted**: reversed, a failure between the two calls would
destroy the only copy of every field the merge was carrying.

## Undoing a bulk delete

A bulk delete is irreversible on the server: there is no `deleted_at` column
and no trash table, and `items/bulk-delete` issues a real `DELETE`. The undo
is therefore the copy the CLIENT already holds — the rows are captured out of
the in-memory `library` array before the array is filtered, which works only
because that array is the **whole** library rather than a page. If a paginated
GET ever arrives, this design collapses; `bulkDelete` says so in a comment.

The window is **10 seconds** and the toast counts it down. There are exactly
two ways out — the Undo button and the clock — because a toast that vanishes
when the mouse moves is not a safety net. Starting another bulk operation, or
re-entering select mode, ends the window as well: the user has moved on, and
two overlapping windows is a bug generator.

**The buffer is memory only, and the toast says so** (*"Closing this page will
finish the delete"*). Writing deleted rows to localStorage would recreate the
second copy of the truth this app was rebuilt to eliminate, so a reload inside
the window finishes the delete. That is the honest contract and it is the one
thing about this design the user has to be told.

A duplicate merge uses the same window, and puts one extra thing in the
buffer: the **surviving row as it was before the merge**. Undo restores through
an upsert keyed by id, so the survivor's old values ride back exactly the way
the deleted rows do — without that, an undo would put the losing rows back and
leave the survivor still wearing what it took from them. That is also why the
toast is worded per-operation: the merge restores more rows than it deleted, so
*"Deleted 662 items"* would name a number the user never agreed to.

Restoring goes through `items/bulk`, which round-trips a row faithfully —
**`item_id` and `added_at` included** — so it is a restore rather than a
re-add. If it fails, the server's own message is shown (that is what surfaces
*"Import would exceed the library cap"* when the freed space has since been
refilled), the buffer is kept for **one** retry, and after a second failure
the app names the items that were lost rather than dropping them silently.

## Data model

Two tables in the tools group's own D1 database, bound as `DB_TOOLS`.

| Table | Notes |
|---|---|
| `media_items` | One row per item, keyed `(user_email, item_id)`. `user_email` is the owner's Cloudflare Access identity. A user sees their own rows, and another owner's only through a grant in `media_shares`. Columns: the twelve item fields (`type`, `format`, `title`, `author`, `actors`, `producers`, `genre`, `series`, `location`, `cover`, `notes`, `source_id`) plus `added_at`. |
| `media_shares` | One row per grant, keyed `(owner_email, viewer_email)`, plus `created_at`. The owner lets the viewer **read** their library. See *Sharing a library* below. |

`media_items` is **not** prefixed, unlike FilamentForge's `ff_` tables. It
predates that convention and holds live data; renaming it would buy consistency
at the price of a data-copy migration. `db/schema.sql` notes that the character
creator's gear table is called `gear` rather than `items` specifically to stay
clear of it, from when the two shared a database. `media_shares` takes the
`media_` prefix deliberately — the character creator's tables are unprefixed,
so the prefix was the collision boundary while they shared one, and `apps/character-creator/test/checks/documented-counts.mjs` exempts
another app's tables by that prefix rather than by name.

## Sharing a library

**A viewer must already be able to sign in.** The whole site sits behind
Cloudflare Access, and a grant does not change that: it says which of the people
who can already reach MediaVault may read *this* library as well as their own.

**So the picker is closed, and the endpoint enforces it.** `MV_SHARE_CANDIDATES`
is a Pages environment variable holding the same addresses as the Access allow
policy; `shares.js` offers those minus yourself and minus anyone already
granted, and its `POST` **re-checks the same list** — a picker is UI, and a
grant endpoint that accepts whatever it is handed makes a closed picker
decorative. **Unset means nobody**, the same fail-closed posture `ADMIN_EMAIL`
takes.

**It is a mirror, so it can go stale, and the direction is the point.** Stale
fails **closed**: the person just added to Access is not offered, the owner asks
for them to be added to the variable, and the list catches up. The shape this
replaced — free text with a *pending* badge — fails **open**, letting an owner
grant to an address that can never sign in and produce a share that silently
never works.

A Function *could* read the live policy instead — `GET
/accounts/{id}/access/apps/{app}/policies` is an ordinary API call. That was
declined on cost, not because it is impossible: it means a standing
account-scoped Cloudflare credential living in the deployment to serve a list
short enough to read at a glance and edited by hand. **Nothing in CI can compare the
mirror against the real policy**, because no request reveals who is on an email
allow list; `SETUP.md` says so beside the step that changes them.

**The grant is a row, not a token.** `(owner_email, viewer_email)` is the whole
key, so granting twice is idempotent and revoking is a `DELETE` of one known
row. Identity comes from the viewer's own Access session at read time, so there
is no secret in a URL to leak and nothing to expire.

**Revocation takes effect on the viewer's next request.** Whatever is already
painted on their screen survives until they reload, because this app holds the
whole library in memory — the same honest contract the bulk-delete undo toast
makes about its buffer. There is no `revoked_at` column: revocation is the
absence of the row, and a row claiming a share had been revoked would be a
second copy of a fact the deletion already states.

**`owner_email` is stored exactly as the identity header gives it** — that is
what `media_items.user_email` holds, and the two are joined. `viewer_email` is
lowercased, because it is compared against a *different* request's identity
rather than used as a key into existing rows, and the middleware already treats
those two cases as one identity.

At most **50** grants per owner. That is a ceiling rather than a policy: the
real bound is the picker, which offers only addresses that can sign in.

**One endpoint reads a library its caller does not own, and only one.**
`/api/media-vault/vault?owner=` checks for a grant first, in its own statement,
and answers `403` without it — the same `403` whether the grant never existed,
was revoked a second ago, or that library does not exist at all, because a
viewer learning which addresses have libraries is a small leak that is free not
to have. Everything else in this app binds the caller's own email, and the
smoke test asserts both halves: no `media_items` read, update or delete
anywhere is missing `WHERE user_email = ?`, and `vault.js` is the only file
that consults `media_shares` to decide whose rows to return.

Neither check can prove the *caller's* email is the one bound — that is
positional, decided by the argument order in each `.bind()`, and no reading of
source text sees it. What they prove is that no statement can touch every
user's rows, and that the surface which can serve another person's library is
one file long.

## Looking at a library you cannot change

**A ▾ switcher appears in the header the moment somebody shares with you**, and
is absent otherwise. Choosing a name loads their library; *My vault* comes back.

**The client never decides for itself whether it may write.** Both library
endpoints answer with `can_write` — `items` always `true`, `vault` always
`false` — and `setCanWrite()` is the one funnel that stores it and puts
`view-only` on `<body>`. That is the contract
`apps/character-sheet/sheet.js` uses, and it means the rule lives in one
place instead of in every control.

**CSS is not the enforcement.** `body.view-only` hides the header's write
buttons, but a hidden button is still reachable: **Ctrl+N had no button at
all**, and the per-row ✏️/🗑 in list view are *not rendered* rather than
hidden. So `openAddModal`, `openImportModal`, `openDuplicatesModal`,
`editItem`, `deleteItem`, `saveItem`, `lookupAndAddISBN` and the Ctrl+N handler
each refuse, and `setSelectMode(true)` refuses — which is what makes the bulk
bar, the undo window and the row checkboxes unreachable without gating each one
separately.

**Two recovery paths used to re-read the wrong library.** When a bulk write
disagrees with the server, and when a write fails, the app re-reads and redraws.
Both fetched `/items` unconditionally — correct while you could only ever see
your own rows, and silently wrong with a shared library on screen: the viewer's
own rows would appear under somebody else's name in the header, with nothing
saying so. Both now go through `currentLibraryUrl()`, and the smoke test pins
that they follow `currentVault`.

**What stays available in view mode**, deliberately: **Share**, because sharing
*your* library is about your own rows and is not a write to what is on screen;
and the filters, sort, search, paging and Stats, which are reads.

**Export is off in view mode, by default and reversibly.** A viewer sees
`location` and `notes` on screen — that is settled — but a CSV they still hold
after the share is revoked is a different question, and this is the answer to
it: export turns *look at* into *keep a copy of*. `setExportInViewMode(true)`
turns it back on and the button returns with it, because the right answer here
is a preference rather than a rule. It is a **separate** body class from
`view-only`: *may they look* and *may they keep a copy* have different answers
and should not share a switch.

**The Share modal is a closed picker.** It lists who you share with, each with a
Revoke, and offers only addresses that can actually sign in. When there are none
left it says so rather than showing a box whose every entry the server would
refuse. Both lists are built as DOM nodes with `textContent`, never
interpolated: the shared `escHtml` leaves the apostrophe alone, which is right
for element content and wrong inside an inline handler — and every row here
carries an email address.

**`source_id` is where the row came from**, so its lookup can be run again
exactly: the normalised ISBN for a book, `tmdb:movie:1234` / `tmdb:tv:1234` for
video — the prefix names the lookup, the rest is that lookup's key. One generic
column rather than two nullable ones, since both would be empty on the same
rows anyway.

Before it existed, the link back to the source record was thrown away the
moment an item was saved: the ISBN lookup wrote four fields and discarded the
number it had been handed. So anything wanting to re-run a lookup could only
guess from title and author — and OpenLibrary's own search returned **24
results for an ISBN that does not exist**, which is how a library quietly fills
with the wrong covers.

It is written by the two paths that actually know one: an **ISBN** lookup, and
selecting a **TMDB** result. A title or author search leaves it **empty on
purpose** — those results carry no ISBN, and inventing one from the title is
the exact guess this column exists to avoid. Every row saved before migration
`040` is empty too, which is honest rather than a gap.

It is not in the add form, not bulk-settable, and not editable by hand: it is a
fact about the lookup rather than a field. It *is* carried through the edit
form, the CSV export and the CSV import, because each of those would otherwise
erase it silently.

Limits the API enforces: **5000 items per user**, and 4000 characters per
field. Anything longer is truncated rather than rejected. Id lists in the bulk
endpoints are chunked at **90** ids per statement, because D1 caps bound
parameters per query.

## API surface

Every endpoint reads identity from `_lib/common.js` and scopes its statements
to that email, with one exception: `vault` looks for a `media_shares` grant to
that email, then reads the library of the owner who gave it.

| Endpoint | Method | Notes |
|---|---|---|
| `/api/media-vault/items` | GET | The caller's whole library, oldest first |
| `/api/media-vault/items` | POST | Upsert one item |
| `/api/media-vault/items` | DELETE | `?id=` — delete one item |
| `/api/media-vault/items/bulk` | POST | Upsert many. CSV import's endpoint. Rows not named in the body are untouched |
| `/api/media-vault/items/bulk-update` | POST | `{ ids, set }` — five settable fields, below. Every one is reachable from the bulk bar; the endpoint accepts several at once |
| `/api/media-vault/items/bulk-delete` | POST | `{ ids }` — deletes exactly the named rows |
| `/api/media-vault/migrate` | POST | The one-time localStorage merge, below |
| `/api/media-vault/duplicates` | GET | Which rows repeat, and why — read-only, below |
| `/api/media-vault/shares` | GET | Who may read the caller's library, and whose the caller may read |
| `/api/media-vault/shares` | POST | `{ email }` — let that address read the caller's library |
| `/api/media-vault/shares` | DELETE | `?email=` — stop sharing with that address |
| `/api/media-vault/vault` | GET | `?owner=` — somebody else's library, if they said you may. **The only endpoint that returns rows the caller does not own** |
| `/api/media-vault/lookup` | GET | Metadata proxy, below |

**What is bulk-settable, and what is deliberately not.** `bulk-update`'s
whitelist gives each field a *kind*, not just a list of allowed values:

| Field | Kind | Why |
|---|---|---|
| `type` | one of `audiobook` `movie` `series` | closed vocabulary |
| `format` | one of `digital` `physical` | closed vocabulary |
| `location` | free text | moving a shelf's worth of physical media is the case this whole feature exists for |
| `series` | free text | filing a run of books under one name |
| `genre` | free text | the coarsest correction, and the one most often missing |

The whitelist began as `field: [allowed, values]`, which works for two closed
vocabularies and **cannot express `location` at all** — there is no list of
every shelf a person owns.

**`title`, `author`, `cover` and `notes` are absent, and should stay absent.**
Setting every selected row's title to one string is destructive by definition
and has no use that is not a mistake. The smoke test asserts they are missing
from both the server whitelist and the client's picker, so adding one is a
deliberate act rather than an oversight.

**Bulk-set text is trimmed, and so is a single-item save.** The add/edit form
trims each text field before it sends the item; the `items` endpoint itself does
not trim. `bulk-update` does, on the server, because a bulk set
propagates one value to hundreds of rows: a trailing space would become hundreds
of rows whose `location` looks identical to `Shelf B` and does not group,
filter or search with it. A blank value is **allowed** — clearing a field
across a selection is a real edit — and gets its own confirm sentence
(*"Clear the location on 412 items?"*) rather than the generic one, because a
blank box is easy to press Apply on by accident.

**Five fields is not an arbitrary stopping point.** D1 allows 100 bound
parameters per query, and the batch binds one per field, one for the caller's
email, and one per id in the chunk: 5 + 1 + 90 = **96**. The headroom is four
more fields, and the smoke test does that arithmetic — a sixth and a seventh
fail the suite rather than failing in production against a query D1 refuses.

## The one-time migration

Browsers that still hold the old `mv_library` cache send it once to
`/api/media-vault/migrate`. The server merges rather than replaces: an item
whose **title + type** already exists in the caller's rows is skipped — cloud
wins, and the title comparison is case-insensitive — and the rest are
inserted. A local id that collides with an existing row gets a fresh one, so a
migration can never overwrite a row it did not create. The batch also dedupes
against itself.

The client deletes `mv_library` **only after the server confirms**. A failed
migration leaves the key in place and retries on the next load, which is safe
because the merge is idempotent: the second attempt skips everything the first
inserted. The decision half lives in `planMigration`, kept pure and covered by
the smoke test — it is the one place here where a bug would silently lose or
resurrect somebody's collection.

## Lookups, and what still leaves the site

`/api/media-vault/lookup` proxies the metadata searches so the browser never
talks to a third party. It takes a `mode`:

| Mode | Source | Takes |
|---|---|---|
| `isbn` | OpenLibrary | `isbn` |
| `book-title` | OpenLibrary | `q`, optional `year` |
| `book-author` | OpenLibrary | `q`, optional `year` — resolves the author, then their works |
| `video-title` | TMDB | `q`, `kind`, optional `year` |
| `video-person` | TMDB | `q`, `kind`, `role` — actor or director |
| `video-detail` | TMDB | `id`, `kind` — the full record, with credits |

Only the fields the client renders come back; raw upstream payloads are never
relayed.

**What counts as an ISBN.** Four rules in `_lib/common.js`, deliberately
separate because each one earns the user a different sentence.

`normalizeIsbn` deletes every character that is not a digit or an `X` and
upper-cases what is left. That is blunt on purpose: the list of things that
turn up between an ISBN's digits when somebody pastes one is long and keeps
growing — the ASCII hyphen, the soft hyphen, the whole `U+2010`–`U+2015` dash
block a publisher's page uses, non-breaking spaces, zero-width characters, a
sentence's trailing full stop, and the word `ISBN` itself. Deleting everything
cannot be got wrong the way six separate allowances can. **The upper-case is
not cosmetic**: OpenLibrary returns a full record for `ISBN:043935806X` and
**nothing** for `ISBN:043935806x`.

`isIsbnShape` requires nine digits and a check character that may be `X`, or
thirteen digits. The proxy gates on it and answers anything else with a 400
that says what it wanted. The rule this replaced was `/^\d{10,13}$/`, wrong
both ways — it rejected every `X` check digit, **9.6% of ISBN-10s**, so real
books came back `Invalid ISBN`; and it accepted 11- and 12-digit strings that
are not ISBNs in any scheme, so a truncated paste was looked up and reported as
a book nobody has.

`looksLikeIsbn` decides **routing** in the client, where the alternative is a
film-title search. It asks "was this an attempt at an ISBN", not "is this a
valid one", because a mistyped number has to reach the path that can say so.
It is what keeps `Apollo 13 1995 1080p` a film search: those digits alone
normalise to a perfectly good ISBN-10 shape, so the rule is that an ISBN
attempt carries no letters beyond the label and a trailing `X`.

`isbnCheckDigitValid` runs **in the client only, before the request goes out**.
A checksum in the proxy would refuse numbers OpenLibrary may hold under a
mis-keyed record, and the reason to know is to say *"the check digit doesn't
match — that is almost always a typo"* instead of *"no results found"*. Those
were the same sentence until it existed, which is most of why ISBN lookup was
reported as broken.

`app.js` keeps its own copy of all four, because it is a plain script with no
module loader. **The smoke test pins every copy byte-for-byte** against
`_lib/common.js` and unit-tests the originals there.

**When OpenLibrary answers nothing.** `/api/books` returns `200` with an empty
body while it is having a bad moment, and that is byte-for-byte how it answers
for a book it has never catalogued. So the proxy **asks twice** before it
believes an empty answer: one repeat, after a short pause, and if that comes
back empty as well the lookup reports `found: false` exactly as it always did.
Measured against `043935806X` — a book OpenLibrary certainly holds — 2 of 12
direct requests hard-failed and one took 8.5 seconds, and a paste-add run got
`found: false` for it seconds after it had resolved perfectly. *"No results
found for that ISBN"* for a book that plainly exists is the symptom this app
was reported broken for, and this produced it with no typo involved.

Both calls are bounded, the first at **ten seconds** and the repeat more
tightly, so a hung upstream returns a message saying OpenLibrary was slow
rather than an opaque `502`. That budget is why there is **one** retry and not
two: the worst case has to stay under the 21 seconds this endpoint was already
measured taking, and the smoke test does that arithmetic rather than trusting
this paragraph. The retry can only ever turn a *no* into a *yes* — every way it
can fail returns the same `found: false` the code returned before it existed.

**Adding a shelf at once.** The import modal's second tab takes one ISBN per
line, up to **100** in a run, and looks each one up in turn. The loop runs in
the **browser**, not in a Pages Function: that sidesteps the 30-second limit
that applies to a Worker's whole batch, lets the run be cancelled halfway, and
lets the progress be watched. It calls the `isbn` lookup mode and the
`items/bulk` endpoint that already exist — **no new endpoint and no new mode**,
which is load-bearing, because the smoke test asserts the endpoint files are
exactly the nine documented and that the README documents every mode the proxy
implements.

Nothing is written until Add selected is pressed, so cancelling, closing the
modal or losing the tab costs only the time already spent. Every line gets a
row saying what happened to it — found, not an ISBN, check digit wrong, or not
in OpenLibrary — and a found row can be unticked before committing; failures
are never silently skipped. A paste longer than the cap says how many lines it
is leaving out rather than quietly truncating. The commit is a single
`items/bulk` call, which is one `db.batch()` and therefore one transaction: it
all lands or none of it does. A run that would cross the 5000-item cap is
refused by that endpoint with a message naming the number, and the message is
shown as-is.

**TMDB needs a secret.** The v3 API key was hardcoded in `app.js` until this
moved server-side; it is now the **`TMDB_API_KEY`** environment variable —
`.dev.vars` locally, a Pages secret in production. The two failure modes are
reported differently on purpose: a **missing** secret returns 503 naming it,
and a **rejected** key returns an error naming both TMDB and the secret,
because the first time production rejected a key, the only clue was
`Upstream error 401`. It must be TMDB's 32-character v3 API key — a v4 read
access token is a long JWT and will not authenticate a `?api_key=` call. The
book modes are unaffected either way; so is the rest of the app.

**A key that was ever committed here is burned.** This repository is public,
and the old hardcoded key lived in `app.js` for months before moving
server-side — it is still readable in git history, and TMDB revoked it. The
fix for a rejected key is therefore to **regenerate it at TMDB** and paste the
new value into the Pages secret and `.dev.vars`; re-pasting the exposed one
will keep returning 401. Nothing in the app reads a key from the source any
more, and the smoke test fails if a 32-hex literal reappears in either the
client or the proxy.

**Cover images are still hotlinked** from `covers.openlibrary.org` and
`image.tmdb.org`, straight from the browser. That is deliberate: the images
carry no credential, and proxying them would put every poster through a Worker
for nothing. They are the only requests this app makes off-origin — the smoke
test checks that `app.js` names no external host at all, and no API key.
