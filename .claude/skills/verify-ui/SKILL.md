---
name: verify-ui
description: Prove a visual change in this repo actually looks right, on this machine. Use after any CSS, template, layout or sheet change, when asked "does this look right", "check the sheet", "screenshot it", before calling UI work done, and when auditing an interface.
---

# Verifying a change you can see

> **Pinned:** the frontmatter and every repo path named here (`environment.mjs`),
> every absolute path (`instruction-paths.mjs`).

**A measured DOM number is not a substitute for looking at the page**, and every
rule below is a case where the numbers said one thing and the render said
another. The **Verify** step of `ship-pr` → *The loop* says *"changed anything visible: drive it in a
browser"*; this is how, here.

## What you changed probably belongs to several apps

`apps/character-creator/` is a **library as well as an app**. On 2027-01-02
nine pages outside it link its stylesheet: the Sheet, Campaign, the City
Creator, the Codex (two pages), GM Tools (two pages), The Table and the
Palladium Sourcebooks page. Count them again with:

```bash
git grep -l '<link.*character-creator/styles.css' -- 'apps/*.html' ':!*/test/*'
```

The Table and Sourcebooks take the stylesheet alone. The other seven pages, the
Sheet to GM Tools, also pull modules out of the Creator's `js/`.
`apps/character-creator/js/api.js` is loaded by those seven and the Creator;
`apps/character-creator/js/derive.js`,
`apps/character-creator/js/picker.js` and
`apps/character-creator/js/campaign-list.js` by two or three each.
Campaign and GM Tools also load `shared/js/campaign/`, the campaign views
every game shares, which the Palladium sheet styles through their `mc-` classes.

So *"I changed the sheet and the sheet looks right"* is no longer the check it
used to be. **Ask which pages load the file before deciding what to look at:**

```bash
grep -rl 'js/derive.js' index.html apps/*/index.html apps/*/*.html
```

**Two spellings, one file.** The Creator links its own stylesheet relatively —
`styles.css` — and every other page links it absolutely, so the `git grep` for
`character-creator/styles.css` at the top of this section leaves the Creator
out and reads like a complete answer. Add the Creator to what that one prints.
The `js/derive.js` command does print it.

**The old URLs are still live, and they are stubs.**
`apps/character-creator/sheet.html`, `apps/character-creator/campaign.html`,
`apps/character-creator/catalog.html`, `apps/character-creator/codex.html` and
`apps/character-creator/dashboard.html` are redirects that carry the query
string across, because `?id=` is the character and a `<meta refresh>` cannot
hold one. They load no CSS and no JS. If a page you are inspecting is blank,
check you are not standing on one of them.

## Which stylesheet you edit decides how many apps you retone

`shared/styles.css` holds the Ley Verdigris tokens and is loaded by every app
but two: Marvel Heroes, with the Marvel Sourcebooks page, and The Button
(2027-01-02). This prints the index pages that do not link it:

```bash
git grep -L '<link.*shared/styles.css' -- 'apps/*/index.html'
```

`apps/character-creator/styles.css` redeclares those tokens, all but the timing
token `--transition`, in a `:root` of its own, and that is the entire mechanism by which the pages that
link it are Board & Tissue instead — nothing but load order separates the two systems.
**So a colour changed in `shared/styles.css` reaches FilamentForge and
MediaVault, which redeclare none of them, and not the Board & Tissue pages.**
The first draft of Board & Tissue was written there, before that `:root`
existed, and would have retoned all of them.

The hub is a third case that neither rule covers. `index.html` loads neither
stylesheet and carries its own copy of the palette under its own token names, so
a change made carefully in both stylesheets still leaves the front door on the
old one. How long it stayed that way is in `reference/why.md`.

**`DESIGN.md` is the map of all three**, and it was written by reading the
shipped stylesheets rather than by deciding anything. Read it before changing a
colour — and where it and the stylesheets disagree, the stylesheets are right.
It says so itself.

## 0. Serve on YOUR port. 8788 probably is not yours

A dev server already listening on 8788 is almost always **another worktree**, and
it serves that checkout's `.wrangler/state`. The page loads, looks like your app,
and is not: an API layer once showed old markdown while
`wrangler d1 execute --local` readbacks showed the fix applied.

Use an escape hatch — `nates-apps-8791` or `nates-apps-8793`, in both
`.claude/launch.json` and the working directory's own
(`C:\Users\natha\Projects\workshop\.claude\launch.json`, where both entries
are present). A
different port is also a different **origin**, so `localStorage` state cannot
collide either.

**Confirm the page is yours before trusting it:** find a string your branch
added and check it is on the page. Port ownership is not evidence.

**Wizard drafts are server-side**, one row per owner in local D1
(`character_drafts`), so they appear on every port and *Discard and start fresh*
destroys real state. Snapshot before walking the wizard:
`GET /api/character-creator/draft`, keep the JSON, then restore with `PUT`
passing `expect_updated_at` of whatever the walk left behind.

## 1. The Browser pane lies in three specific ways

Looking at the page is still right. The pane is not a neutral window, and each
of these produced a **false finding** in one session (the findings are in
`reference/why.md`):

- **`key` moves focus but does not activate.** `Tab` works; `Enter` and `Return`
  on a focused `<button>` do nothing, and a `left_click` on a real button has
  silently failed to fire. `element.click()` does fire the handler. Verify
  activation with `.click()`, and rest keyboard behaviour on the platform
  guarantee for a real `<button>` rather than on what the pane did.
- **A blank screenshot is about SCROLL, not height.** **Scroll to top, then
  screenshot** — or accept DOM evidence and say so.
- **`read_page` prints a control's VALUE, not its accessible name.** A properly
  labelled checkbox reads as `checkbox "on"`, a labelled `<select>` as
  `combobox "— choose —"`.
  Check `el.labels.length` and `labels[0].textContent` before reporting a
  missing label.

**Prove a pane limitation against a control your change never touched.** That is
what separates "the pane cannot do this" from "I broke it".

## 2. Screenshot at the widths that matter, and read what is ABOVE THE FOLD

A page can measure as a success and open with its tab bar below the fold. The
incident is in `reference/why.md`.

So: **tablet (768px) and desktop**, and judge what is reachable without
scrolling rather than a total. When screenshots are unavailable, say the
assessment is DOM-based and unverified — do not treat it as confirmation.

## 3. Measure an overflow against the box that actually clips it

For a control in a table cell, that box is the **cell**. The incident is in
`reference/why.md`.

```js
btn.getBoundingClientRect().right - cell.getBoundingClientRect().right
```

**Check `table-layout` first.** Under `fixed`, a column is its declared width
whatever is in it — the cell will not grow for a 44px control, and the
surrounding `overflow-x: auto` cuts it. A width override is required, not
optional.

## 4. Print media renders headlessly. Do not read it off the stylesheet

The pane has no print emulation and `window.print()` blocks, so print findings
used to be reasoned from CSS. The wrong finding that produced is in `reference/why.md`.

```bash
"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new \
  --disable-gpu --no-pdf-header-footer --virtual-time-budget=20000 \
  --print-to-pdf="<ABSOLUTE windows path>" "http://localhost:8791/..."
```

- **The output path must be absolute and Windows-shaped**; a bare filename gives
  `Failed to write file: Access is denied`.
- `--virtual-time-budget` is what lets the page's JS finish before capture.
- **`pymupdf` rasterises the result** — `page.get_pixmap(dpi=110).save(...)`
  gives a PNG the Read tool can look at. A print finding can be *seen*.
- This Chrome **ignores `--print-to-pdf-paper-width/height`** — Letter and A4
  came back byte-identical. And a flag render cannot drive the page first, so it
  cannot test anything depending on state (a filter, a tab). For either, drive
  Chrome over **CDP**: `--remote-debugging-port` with its own `--user-data-dir`,
  `PUT /json/new?<url>` (GET is refused), then `Page.printToPDF`.
- **Kill the headless instance by its `--user-data-dir`**, matching
  `CommandLine` in `Get-CimInstance Win32_Process`. Never by image name: one
  launch left 15 processes behind, and a blanket `taskkill /IM chrome.exe` would
  take Nate's real browser with it.

**A print change can be diffed without rasterising**: pull the colour operators
out of the content streams into a set and compare before against after.

## 5. On PRODUCTION, verify by reading. Some controls WRITE

Play mode's roll buttons `POST` to `characters/<id>/events`. **A roll is not a
read** — it writes a `play_events` row into that character's session log,
attributed to whoever is signed in, and there is no DELETE route.

The incident is in `reference/why.md`.

**Press nothing on production that is not on this read-only list.** That covers
keys as well as clicks (in play mode a single letter fires a control), typing in
any field but the two filters, and a control you believe is harmless. Most
controls on these pages write, and most of those never pass through
`postEvent`. If what you were asked to confirm is not on the list, confirm it
locally and say that production was read, not pressed.

**The read-only list.** The backticks hold each control's handler, and
`apps/character-creator/test/checks/read-only-controls.mjs` fails if one of them
can reach a write in its page's script.

- Sheet: the section tabs, `pickTab`
- Sheet: the *Filter skills* box, `filterSkills`
- Sheet: a power's name, which opens its description, `togglePowerDesc`
- Sheet: an item's name, which opens its stats, `toggleItemDesc`
- Sheet: a vehicle's name, which opens its panel, `toggleVessel`
- Sheet: the *Session log* expander, `loadLog`
- Sheet: the Weapons and Rest expanders in play mode, `rememberPlaySec`
- Sheet: the Play / Sheet switch in the header, `togglePlay`
- Campaign: the section tabs, `setTab`
- Campaign: the filter over the gear catalog, `filterStashGear`

To add one, read its handler and everything that handler calls in other files,
which the check does not follow.

So exercise anything stateful on the **local** server against a **local**
character. On production: fetch the JS and assert the shipped shape, read
computed styles, read the DOM — and stop short of anything that calls
`postEvent`.

Production also sits behind Access, so `curl` and the in-app pane get a 302;
`claude-in-chrome` works because Nate's Chrome holds the session.

## What "verified" means

- every app that loads the file checked, not only the one you were working in
- served on a port you own, with a string from your branch confirmed on the page
- screenshotted at tablet and desktop, judged above the fold
- any new control measured against its own cell, not the page
- print checked with a render if the change could reach paper
- nothing on production pressed that is not on section 5's read-only list

**If you could not do one of these, say which and say the finding is
unverified.** A DOM-based assessment reported as confirmation is how the tab bar
shipped below the fold.
