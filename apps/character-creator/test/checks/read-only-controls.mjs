// The controls the verify-ui skill says are safe to press on production, and
// whether any of them writes.
//
// Section 5 of .claude/skills/verify-ui/SKILL.md used to list the controls that
// DO write. It named six kinds, and sheet.js had about thirty more. So the skill
// lists the safe ones now, and this holds that list to the code: it finds every
// request in sheet.js and campaign.js that is not a read, names the function
// each one sits in, and closes that set over callers. A handler on the list that
// reaches one fails here.
//
// WHAT IT CANNOT SEE: a write made inside another file. A page function that
// calls into shared/js/campaign/ or js/npc-sheets.js is not marked by what that
// module does, so read the module before listing a handler that calls one.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { appPath, repoRoot, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Controls safe to press on production'];

// The source with every comment, string, regex and piece of template text blanked
// to spaces, at the same length. What is left is code, `${...}` included. The
// pages write their buttons as onclick="undoLast()" inside a template, so
// without this render() would read as a caller of every writer on the page.
export function codeOnly(src) {
  let out = '';
  let i = 0;
  const blank = (to) => { out += src.slice(i, to).replace(/[^\n]/g, ' '); i = to; };
  const quoted = (q) => {
    let j = i + 1;
    while (j < src.length && src[j] !== q && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
    blank(Math.min(j + 1, src.length));
  };
  const regex = () => {
    let j = i + 1;
    for (let inClass = false; j < src.length && (inClass || src[j] !== '/'); j++) {
      if (src[j] === '\\') j++;
      else if (src[j] === '[') inClass = true;
      else if (src[j] === ']') inClass = false;
    }
    blank(Math.min(j + 1, src.length));
  };
  const template = () => {
    blank(i + 1);
    while (i < src.length) {
      if (src[i] === '\\') blank(Math.min(i + 2, src.length));
      else if (src[i] === '`') { blank(i + 1); return; }
      else if (src.startsWith('${', i)) { blank(i + 2); code(true); blank(Math.min(i + 1, src.length)); }
      else blank(i + 1);
    }
  };
  // Reads code to the end, or to the brace closing the `${` it was entered from.
  function code(nested) {
    let depth = 0;
    while (i < src.length) {
      const c = src[i];
      if (src.startsWith('//', i)) { const e = src.indexOf('\n', i); blank(e < 0 ? src.length : e); }
      else if (src.startsWith('/*', i)) { const e = src.indexOf('*/', i); blank(e < 0 ? src.length : e + 2); }
      else if (c === "'" || c === '"') quoted(c);
      else if (c === '`') template();
      // A slash starts a regex where a value cannot have just ended.
      else if (c === '/' && /(?:^|[(,=:[!&|?{};+>]|\b(?:return|typeof|case))\s*$/.test(out.slice(-40))) regex();
      else {
        if (c === '{') depth++;
        if (c === '}') { if (nested && depth === 0) return; depth--; }
        out += c; i++;
      }
    }
  }
  code(false);
  return out;
}

// Every request that is not a GET, in either spelling the pages use. A method
// that is not a literal cannot be shown to be a read, so it counts as a write.
const WRITES = [/\bjsonReq\((?!\s*['"`]GET\b)/g, /\bmethod:(?!\s*['"`]GET\b)/g];

// Every top-level declaration, the requests that write, and the declarations
// that reach one: `writers` maps a name to why it is one.
export function readPage(src) {
  const code = codeOnly(src);
  const starts = [...code.matchAll(/^(?:async )?(?:function\*?|const|let|var) +([\w$]+)/gm)];
  const decls = starts.map((m) => {
    let depth = 0, end = m.index;
    for (; end < code.length; end++) {
      if ('({['.includes(code[end])) depth++;
      else if (')}]'.includes(code[end])) {
        depth--;
        if (depth === 0 && code[end] === '}' && /function/.test(m[0])) break;
      } else if (code[end] === ';' && depth === 0) break;
    }
    return { name: m[1], start: m.index, end, body: code.slice(m.index + m[0].length, end) };
  });

  const sites = WRITES.flatMap((re) => [...src.matchAll(re)])
    .filter((m) => code[m.index] === src[m.index])
    .sort((a, b) => a.index - b.index)
    .map((m) => ({
      line: src.slice(0, m.index).split('\n').length,
      owner: decls.find((d) => d.start <= m.index && m.index <= d.end)?.name ?? null,
    }));

  const writers = new Map();
  for (const s of sites) if (s.owner && !writers.has(s.owner)) writers.set(s.owner, `writes at line ${s.line}`);
  // A mention is enough, called or passed on as a value. `x.name` is another
  // object's, and `{ name: ...` is a key.
  for (let grew = true; grew;) {
    grew = false;
    for (const d of decls) {
      if (writers.has(d.name)) continue;
      for (const m of d.body.matchAll(/(?<![\w$])(?<!(?<!\.\.)\.)[A-Za-z_$][\w$]*/g)) {
        if (!writers.has(m[0])) continue;
        if (/[{,]\s*$/.test(d.body.slice(0, m.index)) && /^\s*:/.test(d.body.slice(m.index + m[0].length))) continue;
        writers.set(d.name, `reaches ${m[0]}`);
        grew = true;
        break;
      }
    }
  }
  const braces = (ch) => code.split(ch).length;
  return { sites, writers, names: new Set(decls.map((d) => d.name)), balanced: braces('{') === braces('}') };
}

// The bullets under the skill's **The read-only list** line. In each one the
// backticks hold handler names and nothing else.
export function readOnlyList(skill) {
  const lines = skill.replace(/\r/g, '').split('\n');
  const at = lines.findIndex((l) => l.startsWith('**The read-only list'));
  if (at < 0) return [];
  const bullets = [];
  let open = false;
  for (const line of lines.slice(at + 1)) {
    if (/^- /.test(line)) { bullets.push(line); open = true; }
    else if (/^\s+\S/.test(line) && open) bullets[bullets.length - 1] += ' ' + line.trim();
    else if (bullets.length && (line.trim() || /^#/.test(line))) break;
    else open = false;
  }
  return bullets.map((text) => ({ text, handlers: [...text.matchAll(/`([^`]+)`/g)].map((m) => m[1]) }));
}

export function run() {
  if (!SECTIONS.some(wantSection)) return;

  section('Controls safe to press on production');
  const pages = ['sheet.js', 'campaign.js'].map((name) =>
    ({ name, ...readPage(readFileSync(appPath(name), 'utf8')) }));
  for (const p of pages) {
    console.log(`  ${p.name}: ${p.sites.length} write sites, ${p.writers.size} functions that reach one`);
    check(`${p.name}: the reader kept its place in the file`, p.balanced, 'its braces do not balance once strings are blanked');
    check(`${p.name}: it finds writes to judge the list by`, p.sites.length > 0);
  }

  const list = readOnlyList(readFileSync(join(repoRoot, '.claude', 'skills', 'verify-ui', 'SKILL.md'), 'utf8'));
  check('verify-ui names the controls that are safe on production', list.length > 0,
    'no bullets under a line opening "**The read-only list" in .claude/skills/verify-ui/SKILL.md');
  const unnamed = list.filter((b) => !b.handlers.length);
  check('every control on it names its handler', unnamed.length === 0, unnamed.map((b) => b.text).join('; '));
  const handlers = list.flatMap((b) => b.handlers);
  const missing = handlers.filter((h) => !pages.some((p) => p.names.has(h)));
  check('every handler on it is in sheet.js or campaign.js', missing.length === 0, missing.join(', '));
  const writing = handlers.flatMap((h) => pages.filter((p) => p.writers.has(h))
    .map((p) => `${h} (${p.name}, ${p.writers.get(h)})`));
  check('no handler on it writes', writing.length === 0, writing.join('; '));

  // The finder on planted text, so a blind one is seen on every run.
  const found = (src) => readPage(src).sites.length;
  const reached = (src) => [...readPage(src).writers.keys()].sort().join();
  check('the finder sees jsonReq', found("api(x, jsonReq('POST', {}))") === 1);
  check('and a bare method', found("api(x, { method: 'DELETE' })") === 1);
  check('and counts a method it cannot read as a write', found('api(x, jsonReq(verb, {}))') === 1);
  check('and not a GET, a comment or a string',
    found("api(x, jsonReq('GET')); // jsonReq('POST')\nconst s = \"method: 'POST'\";") === 0);
  const planted = "function send() { api(x, jsonReq('POST', {})); }\n";
  check('a function that calls a writer is a writer',
    reached(planted + 'function press() { later(send); }\nfunction tap() { press(); }') === 'press,send,tap');
  check('one inside a template expression counts',
    reached(planted + 'function draw() { return `<p>${send()}</p>`; }') === 'draw,send');
  check('a button that names one in its markup does not',
    reached(planted + 'function draw() { return `<b onclick="send()">${1}</b>`; }') === 'send');
}
