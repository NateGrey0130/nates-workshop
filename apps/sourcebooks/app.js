// The Sourcebooks page, one per system: apps/sourcebooks/palladium/ and
// apps/sourcebooks/marvel/. Each page is only its own look (its system's
// stylesheet) and a <main data-sourcebooks>; this script fills it from the
// books.json beside the page, which scripts/sourcebooks.mjs builds from the
// surveys and registries. Nothing on the page is typed by hand.

// escHtml() is from /shared/js/ui.js, which each page loads first. It leaves an
// apostrophe alone, so an escaped value never goes in a single-quoted attribute.
const esc = (s) => escHtml(s ?? '');
const n = (x) => Number(x).toLocaleString('en-US');
const STATUS = {
  imported: 'Imported',
  backfilled: 'Backfilled: its rows arrived before surveys existed, and were given their pages later',
};

// One row per book: the summary line is the title, its status and its total,
// and a click opens the book to show what it added. <details> does the
// opening, so the list works from the keyboard with no script of its own.
// In a grouped list a numbered book shows its number and short name (the full
// title stays in the body), and only a status other than imported is badged:
// nearly every book is imported, so the badge would mark nothing.
function card(b, unit, grouped = false) {
  const added = b.added.map(([what, count]) => `<tr><th scope="row">${esc(what)}</th><td class="sb-count">${n(count)}</td></tr>`).join('');
  const numbered = grouped && b.number != null;
  const badge = !grouped || b.status !== 'imported';
  return `<details class="sb-book">
    <summary class="sb-row">
      ${numbered ? `<span class="sb-no">${esc(b.number)}</span>` : ''}
      <span class="sb-title">${esc(numbered ? b.short : b.title)}</span>
      ${badge ? `<span class="sb-status sb-${esc(b.status)}" title="${esc(STATUS[b.status] || b.status)}">${esc(b.status)}</span>` : ''}
      <span class="sb-total"><span class="sb-count">${n(b.total)}</span> ${esc(unit)}</span>
    </summary>
    <div class="sb-body">
      <p class="sb-meta"><span class="sb-code">${esc(b.code)}</span>
        ${numbered ? `<span>${esc(b.title)}</span>` : ''}
        ${b.date ? `<span class="sb-date">status recorded ${esc(b.date)}</span>` : ''}</p>
      <p class="sb-status-note">${esc(STATUS[b.status] || b.status)}</p>
      ${added ? `<table class="sb-added"><caption>What it added</caption><tbody>${added}</tbody></table>` : '<p class="sb-none">Nothing counted yet.</p>'}
    </div>
  </details>`;
}

// A list that carries groups (the Palladium one: scripts/sourcebooks.mjs reads
// apps/sourcebooks/palladium/series.json) is shown by game system, then
// series, each one a <details>. Systems open, series closed, so the page opens
// on an outline. A system with one series lists its books with no series row.
const tally = (books, unit) => {
  const backfilled = books.filter((b) => b.status === 'backfilled').length;
  return `<span class="sb-tally"><span class="sb-count">${n(books.length)}</span> ${books.length === 1 ? 'book' : 'books'} &middot; <span class="sb-count">${n(books.reduce((s, b) => s + b.total, 0))}</span> ${esc(unit)}${backfilled ? ` <span class="sb-tally-note">${n(backfilled)} backfilled</span>` : ''}</span>`;
};

function systemSection(g, list) {
  const books = list.books.filter((b) => b.system === g.system);
  const bookList = (bs) => `<div class="sb-list">${bs.map((b) => card(b, list.unit, true)).join('')}</div>`;
  const inner = g.series.length === 1 ? bookList(books) : g.series.map((name) => {
    const bs = books.filter((b) => b.series === name);
    return `<details class="sb-series">
      <summary class="sb-series-row"><span class="sb-series-name">${esc(name)}</span>${tally(bs, list.unit)}</summary>
      ${bookList(bs)}
    </details>`;
  }).join('');
  return `<details class="sb-system" open>
    <summary class="sb-system-row"><span class="sb-system-name">${esc(g.system)}</span>${tally(books, list.unit)}</summary>
    <div class="sb-system-body">${inner}</div>
  </details>`;
}

// Books the system's publisher printed that the app does not hold yet, grouped
// by product line. Only the Palladium list has one; scripts/sourcebooks.mjs
// drops a book from it the moment the book is listed above.
function missingSection(missing) {
  if (!missing || !missing.length) return '';
  const lines = new Map();
  for (const m of missing) lines.set(m.line, [...(lines.get(m.line) || []), m]);
  const groups = [...lines].map(([line, books]) => `<section class="sb-missing-line">
      <h3>${esc(line)} <span class="sb-count">${n(books.length)}</span></h3>
      <ul>${books.map((b) => `<li>${esc(b.title)}</li>`).join('')}</ul>
    </section>`).join('');
  return `<h2 class="sb-missing-head">Not in the app yet</h2>
    <p class="sb-summary">${n(missing.length)} books the publisher printed that the app does not hold. The list is kept by hand, and a book leaves it when its import lands.</p>
    <div class="sb-missing">${groups}</div>`;
}

async function main() {
  const root = document.querySelector('[data-sourcebooks]');
  try {
    const res = await fetch('books.json', { credentials: 'same-origin' });
    if (!res.ok) throw new Error(`books.json answered ${res.status}`);
    const list = await res.json();
    const total = list.books.reduce((s, b) => s + b.total, 0);
    const countLine = `<p class="sb-count-line"><strong>${list.books.length}</strong> books, <strong>${n(total)}</strong> ${esc(list.unit)} in all.</p>`;
    root.innerHTML = `<p class="sb-summary">${esc(list.about)}</p>
      ${list.groups ? `<div class="sb-tools">${countLine}
        <button type="button" class="btn btn-sm btn-ghost" data-sb-open="1">Expand all</button>
        <button type="button" class="btn btn-sm btn-ghost" data-sb-open="0">Collapse all</button></div>
        <div class="sb-systems">${list.groups.map((g) => systemSection(g, list)).join('')}</div>`
      : `${countLine}<div class="sb-list">${list.books.map((b) => card(b, list.unit)).join('')}</div>`}
      ${missingSection(list.missing)}`;
    // Expand all opens every system, series and book; Collapse all closes the
    // series and books and leaves the systems open, the page's opening state.
    for (const btn of root.querySelectorAll('[data-sb-open]')) {
      btn.addEventListener('click', () => {
        const open = btn.dataset.sbOpen === '1';
        for (const d of root.querySelectorAll('.sb-systems details')) d.open = open || d.classList.contains('sb-system');
      });
    }
  } catch (e) {
    root.innerHTML = `<p class="sb-error" role="alert">The list could not load: ${esc(e.message)}</p>`;
  }
}

main();
