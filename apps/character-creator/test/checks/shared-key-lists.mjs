// The lists every module shares - the eight attributes, the eight games and
// the five pools - each stated once, and the copies that cannot import held
// to them.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { appDir, repoRoot, check, section, appPath, siblingAppDirs, wantSection } from '../harness.mjs';

const SECTIONS = ['One list of attributes and one of games', 'One list of pool keys'];

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

// ---------- The eight attributes and the eight games ----------
// Each was typed out wherever it was needed: the attributes in nine files, the
// games in about eighteen places. The modules import one list of each now. The
// two classic scripts that cannot import keep a copy of the attributes, the
// Codex answers for the games with its label map's keys, and the SQL CHECK
// constraints cannot read JavaScript at all, so those are held to the lists
// here instead.
section('One list of attributes and one of games');
{
  const { ATTRIBUTES } = await import('../../js/dice.js');
  const { GAME_SYSTEMS } = await import('../../js/class-keys.js');
  check('eight attributes, in the order the books list them', ATTRIBUTES.join() === 'IQ,ME,MA,PS,PP,PE,PB,Spd');
  check('eight games', GAME_SYSTEMS.join() === 'rifts,palladium-fantasy,nightbane,heroes-unlimited,'
    + 'dead-reign,splicers,beyond-the-supernatural,ninjas-and-superspies');

  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    (e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.js') ? [join(dir, e.name)] : []));
  const files = [join(appDir, 'app.js'), ...walk(join(appDir, 'js')), ...siblingAppDirs.flatMap(walk),
    ...walk(join(repoRoot, 'functions/api/character-creator'))];
  const rel = (f) => f.slice(repoRoot.length + 1).replace(/\\/g, '/');
  const holding = (re) => files.filter((f) => re.test(readFileSync(f, 'utf8'))).map(rel).sort();

  // A classic script is loaded by a <script> tag with no type and cannot import.
  const attrCopies = holding(/\[\s*'IQ',\s*'ME',\s*'MA',\s*'PS',\s*'PP',\s*'PE',\s*'PB',\s*'Spd'\s*\]/);
  check('the attribute list is typed out only where it is stated and in the two classic scripts',
    attrCopies.join() === 'apps/character-creator/js/dice.js,apps/character-creator/js/npc-sheets.js,apps/character-sheet/sheet.js',
    attrCopies.join(', '));
  const gameCopies = holding(/\[\s*'rifts',\s*'palladium-fantasy',\s*'nightbane',\s*'heroes-unlimited'/);
  check('the game list is typed out only where it is stated',
    gameCopies.join() === 'apps/character-creator/js/class-keys.js', gameCopies.join(', '));

  // The copies, held to the lists: a ninth attribute or a fifth game added to
  // the module and not to these fails here.
  const listIn = (file, re) => (readFileSync(file, 'utf8').match(re)?.[1] || '').match(/'([^']+)'/g)?.map((x) => x.slice(1, -1)) || [];
  for (const f of [appPath('sheet.js'), join(appDir, 'js', 'npc-sheets.js')]) {
    check(`${rel(f)} keeps the same eight`, listIn(f, /const ATTRS = \[([^\]]+)\]/).join() === ATTRIBUTES.join());
  }
  // The Codex cannot import the list, so its label map's keys are its list, and
  // the ?system= filter reads those keys rather than typing the ids again.
  const codexSrc = readFileSync(appPath('codex.js'), 'utf8');
  const codexMap = codexSrc.match(/const SYSTEM_LABEL = (\{[\s\S]*?\});/)?.[1];
  const codexGames = codexMap ? Object.keys(new Function(`return ${codexMap};`)()) : [];
  check('the Codex keeps the same games',
    [...codexGames].sort().join() === [...GAME_SYSTEMS].sort().join(), codexGames.join(', '));
  const urlFilter = codexSrc.match(/const sys = p\.get\('system'\)[\s\S]*?(?=const book = )/)?.[0] || '';
  const typedOut = GAME_SYSTEMS.filter((g) => new RegExp(`['"\`]${g}['"\`]`).test(urlFilter));
  check('and its ?system= filter reads that map, with no game id typed out',
    /Object\.keys\(SYSTEM_LABEL\)\.includes\(sys\)/.test(urlFilter) && !typedOut.length,
    urlFilter ? `typed out: ${typedOut.join(', ') || 'none'}` : 'the ?system= block was not found');

  // The database's half. A game the app offers and a CHECK refuses is a 500 on
  // the first save; `both` is a catalog value, never a class's or a campaign's.
  const schema = readFileSync(join(repoRoot, 'db', 'schema.sql'), 'utf8');
  const checks = [...schema.matchAll(/CHECK\s*\(\s*system IN \(([^)]+)\)\)/g)]
    .map((m) => m[1].match(/'([^']+)'/g).map((x) => x.slice(1, -1)));
  check('the schema states a system CHECK', checks.length > 0, `${checks.length}`);
  const strays = checks.filter((list) => list.some((v) => v !== 'both' && !GAME_SYSTEMS.includes(v)));
  check('no system CHECK accepts a game the list does not name', strays.length === 0, JSON.stringify(strays));
  const narrow = checks.filter((list) => GAME_SYSTEMS.some((g) => !list.includes(g)));
  check('and every one accepts every game on it', narrow.length === 0, `${narrow.length} of ${checks.length} are narrower`);
}

// ---------- The five pools ----------
// The bare key list was typed five times: the bonus validator, the creature
// roller, the ability-pick endpoint, the campaign's rest rates and the sheet's
// pool refresh. The four modules import dice.js's now. The classic scripts
// cannot, so their copies are held to it here: the sheet's bare list, and the
// [key, label] pairs the sheet, the NPC sheets and the dashboard print from.
// Only the same-shape copies. The label maps, the `_max` field lists and the
// per-form pool lists are different shapes and are not this section's.
section('One list of pool keys');
{
  const { POOL_KEYS } = await import('../../js/dice.js');
  const { POOL_BONUS_KEYS: reExported } = await import('../../js/parser.js');
  check('five pools, in the order every sheet prints them', POOL_KEYS.join() === 'hp,sdc,mdc,ppe,isp');
  // Plus Chi (N&S p16), which a class or a form adds to and which is rolled on
  // its own (js/leveling.js rollStartingChi), so it is not one of the five.
  check('the parser re-exports that list under its old name, and Chi',
    reExported.join() === [...POOL_KEYS, 'chi'].join(), reExported.join());

  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    (e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.js') ? [join(dir, e.name)] : []));
  const files = [join(appDir, 'app.js'), ...walk(join(appDir, 'js')), ...siblingAppDirs.flatMap(walk),
    ...walk(join(repoRoot, 'functions/api/character-creator'))];
  const rel = (f) => f.slice(repoRoot.length + 1).replace(/\\/g, '/');
  const bare = /\[\s*'hp',\s*'sdc',\s*'mdc',\s*'ppe',\s*'isp'\s*\]/;
  const bareCopies = files.filter((f) => bare.test(readFileSync(f, 'utf8'))).map(rel).sort();
  check('the bare key list is typed out only where it is stated and in the one classic script',
    bareCopies.join() === 'apps/character-creator/js/dice.js,apps/character-sheet/sheet.js', bareCopies.join(', '));

  // The copies, held to the list: a sixth pool added to the module and not to
  // one of these fails here, and so does a key dropped from one of them.
  const quoted = (s) => (s || '').match(/'([^']+)'/g)?.map((x) => x.slice(1, -1)) || [];
  const sheet = readFileSync(appPath('sheet.js'), 'utf8');
  check('the sheet\'s pool refresh walks the same five',
    quoted(sheet.match(/for \(const k of \[([^\]]+)\]\) \{\s+const f = k \+ '_current';/)?.[1]).join() === POOL_KEYS.join());

  // A [key, label] list: the first string of each pair, in order.
  const pairKeys = (file, name) => {
    const body = readFileSync(file, 'utf8').match(new RegExp('const ' + name + ' = \\[(\\[[\\s\\S]*?\\])\\];'))?.[1] || '';
    return [...body.matchAll(/\[\s*'([^']+)'\s*,/g)].map((m) => m[1]);
  };
  const dashboard = appPath('dashboard.js');
  for (const [f, name] of [[appPath('sheet.js'), 'POOLS'], [dashboard, 'POOLS'], [dashboard, 'REST_POOLS']]) {
    const keys = pairKeys(f, name);
    check(`${rel(f)} ${name} pairs the same five`, keys.join() === POOL_KEYS.join(), keys.join());
  }
  // The NPC preview prints two more lines of a stat block after the pools.
  // Neither is a pool: horror_factor is kept out of the sheet's POOLS on purpose.
  const npc = pairKeys(join(appDir, 'js', 'npc-sheets.js'), 'POOLS');
  check('the NPC sheets pair the same five, then armour rating and horror factor',
    npc.join() === [...POOL_KEYS, 'ar', 'horror_factor'].join(), npc.join());
}
}
