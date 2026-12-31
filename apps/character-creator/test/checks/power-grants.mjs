// Powers granted by a level-up: the grants, the bank they wait in, and the
// server that holds a pick to them.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import { spellGrantsFor, spellLevelsForGrant, spellNamesForGrant, grantNote }
  from '../../../../functions/api/character-creator/_lib/leveling.js';
import { powerGrantsFor, remainingPowerGrants }
  from '../../../../functions/api/character-creator/_lib/power-picks.js';
import { appDir, check, section, appPath, wantSection } from '../harness.mjs';

const SECTIONS = [
  'pending_power_picks admits a Martial Art Power pick (migration 100)',
  'Several grants at one level',
  'Power grants',
  'Power picks are enforced server-side',
];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

// A Ninjas & Superspies form grants Martial Art Power picks at set levels, and
// each banks in `pending_power_picks` as kind 'martial_art_power' (migration
// 100, plan sys-04 row 12). Run, not read: a fresh database built from
// schema.sql must take the row and still refuse a kind nobody declared, and the
// migration must carry an existing table's rows across its rebuild.
section('pending_power_picks admits a Martial Art Power pick (migration 100)');
{
  const dbDir = join(appDir, '..', '..', 'db');
  const bank = (db, kind) => {
    try {
      db.prepare('INSERT INTO pending_power_picks (character_id, granted_at_level, count, kind) VALUES (1, 6, 1, ?)').run(kind);
      return true;
    } catch { return false; }
  };
  const fresh = new DatabaseSync(':memory:');
  fresh.exec(readFileSync(join(dbDir, 'schema.sql'), 'utf8'));
  fresh.exec('PRAGMA foreign_keys = OFF');
  check('a database built from schema.sql banks a martial_art_power pick', bank(fresh, 'martial_art_power'));
  check('and still refuses a kind nobody declared', !bank(fresh, 'martial_art'));
  check('and records migration 100 as applied, by its guarded seed line',
    fresh.prepare("SELECT count(*) AS n FROM schema_migrations WHERE filename = '100-pending-power-picks-martial-art-power.sql'").get().n === 1);
  fresh.close();

  // The table as 090 left it, holding rows, then 100 applied over it.
  const old = new DatabaseSync(':memory:');
  old.exec('PRAGMA foreign_keys = OFF');
  old.exec(`CREATE TABLE schema_migrations (filename TEXT PRIMARY KEY);
    CREATE TABLE pending_power_picks (
      id INTEGER PRIMARY KEY AUTOINCREMENT, character_id INTEGER NOT NULL, granted_at_level INTEGER NOT NULL,
      count INTEGER NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('spell', 'psionic', 'talent', 'talent_purchase', 'ability')),
      spell_levels TEXT, spell_traditions TEXT, categories TEXT, slot INTEGER NOT NULL DEFAULT 0,
      from_names TEXT, note TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')), claimed_at TEXT);
    INSERT INTO pending_power_picks (character_id, granted_at_level, count, kind, spell_levels, from_names)
      VALUES (1, 2, 2, 'spell', '[1,2]', NULL), (1, 4, 1, 'talent', NULL, NULL), (2, 3, 1, 'ability', NULL, '["Vanish"]');`);
  check('before migration 100 the old table refuses the kind', !bank(old, 'martial_art_power'));
  old.exec("DELETE FROM pending_power_picks WHERE kind = 'martial_art_power'");
  const dump = () => JSON.stringify(old.prepare('SELECT * FROM pending_power_picks ORDER BY id').all());
  const before = dump();
  old.exec(readFileSync(join(dbDir, 'migrations', '100-pending-power-picks-martial-art-power.sql'), 'utf8'));
  check('migration 100 carries every existing row across the rebuild, unchanged', dump() === before, dump());
  check('and the rebuilt table banks a martial_art_power pick', bank(old, 'martial_art_power'));
  check('and the index came back',
    old.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type = 'index' AND name = 'idx_pending_power_picks_character'").get().n === 1);
  old.close();
}

// ---------- The live level-up grants powers ----------
// buildProposal reported spell and psionic grants and only the wizard acted on
// them. The sheet applies them now, which means banking, a cap that belongs to
// the granting level, and server-side enforcement of both.
section('Several grants at one level');
{
  // The Shifter gains THREE spells a level from two different places, so the
  // level alone stops identifying a grant. Modelled as two entries: two from
  // its named list, one of any kind capped at its own level.
  const shifter = { magic: {
    spells_per_level_from: ['Banishment', 'Charm', 'Teleport: Lesser'],
    spells_per_level_levels: 'up_to_character_level',
    spells_schedule: [
      { level: 2, count: 2, from_list: true, note: 'One must be Protection or Summoning' },
      { level: 2, count: 1, note: 'Not dimension-related or control-based' },
      { level: 3, count: 2, from_list: true },
      { level: 3, count: 1 },
    ] } };

  const g = spellGrantsFor(shifter, 1, 3);
  check('entries sharing a level become separate grants', g.grants.length === 4);
  check('and are told apart by slot',
    JSON.stringify(g.grants.map((x) => [x.level, x.slot])) === '[[2,0],[2,1],[3,0],[3,1]]',
    JSON.stringify(g.grants.map((x) => [x.level, x.slot])));
  check('three spells a level', g.total === 6);

  // `from_list` points at the class list, declared once. Repeating a
  // thirty-four name list on every entry would make one correction fourteen
  // edits.
  check('a from_list slot draws on the class list',
    JSON.stringify(spellNamesForGrant(shifter, 2, 0)) === '["Banishment","Charm","Teleport: Lesser"]');
  check('a slot without it draws on no list', spellNamesForGrant(shifter, 2, 1) === null);

  // A class can have SEVERAL lists. The Ley Line Rifter learns one spell from
  // List A and one from List B at every level, so `from_list` names which.
  const rifter = { magic: { spell_lists: {
      A: ['Dimensional Portal', 'Ley Line Transmission'],
      B: ['Calling', 'Time Slip', 'Locate'] },
    spells_schedule: [
      { level: 2, count: 1, from_list: 'A' },
      { level: 2, count: 1, from_list: 'B' },
    ] } };
  check('a named list is resolved by name',
    JSON.stringify(spellNamesForGrant(rifter, 2, 0)) === '["Dimensional Portal","Ley Line Transmission"]');
  check('and its sibling draws on the other one',
    JSON.stringify(spellNamesForGrant(rifter, 2, 1)) === '["Calling","Time Slip","Locate"]');
  check('a name matching no list restricts nothing rather than everything',
    spellNamesForGrant({ magic: { spell_lists: { A: ['x'] },
      spells_schedule: [{ level: 2, count: 1, from_list: 'Z' }] } }, 2, 0) === null);
  // Both forms coexist: `true` for a class with one list, a name for several.
  check('the single-list form still works',
    JSON.stringify(spellNamesForGrant(shifter, 3, 0)) === '["Banishment","Charm","Teleport: Lesser"]');
  check('a list-bounded slot is not also level-capped',
    spellLevelsForGrant(rifter, 2, 0) === null);

  // A slot bounded by a NAMED LIST is not also bounded by a spell level - the
  // list is the restriction. Only the free slot is capped.
  check('a list slot has no level cap', spellLevelsForGrant(shifter, 2, 0) === null);
  check('the free slot is capped at the character level',
    JSON.stringify(spellLevelsForGrant(shifter, 2, 1)) === '[1,2]');
  check('and the cap widens with the level',
    JSON.stringify(spellLevelsForGrant(shifter, 3, 1)) === '[1,2,3]');

  // A restriction nothing can check is STATED rather than dropped or guessed
  // at. Spells carry no tag, so "Protection or Summoning" has nothing to
  // filter on.
  check('a note rides with the slot that needs it',
    grantNote(shifter, 'spell', 2, 0) === 'One must be Protection or Summoning');
  check('and the other slot has its own',
    grantNote(shifter, 'spell', 2, 1) === 'Not dimension-related or control-based');
  check('a slot with nothing to say says nothing', grantNote(shifter, 'spell', 3, 0) === null);

  // The named list is enforced server-side; the note is not, and cannot be.
  const lib = readFileSync(join(appDir, '..', '..', 'functions', 'api', 'character-creator',
    '_lib', 'power-picks.js'), 'utf8');
  check('the server refuses a spell off the list',
    /is not on the list the level \$\{level\} grant draws from/.test(lib));
  check('and keys every grant by slot as well as level',
    /\$\{kind\}:\$\{level\}:\$\{slot \?\? 0\}/.test(lib));
}

section('Power grants');
{
  const llw = { magic: { spells_starting: 12, spell_levels_allowed: [1, 2, 3, 4],
                         spells_per_level: 2, spells_per_level_levels: 'up_to_character_level' } };

  // THE POINT of carrying the cap on the grant. Crossing two levels at once
  // caps each pair by ITS level, not by where the character ended up.
  const twoLevels = powerGrantsFor(llw, 3, 5);
  check('a multi-level jump yields one grant per level', twoLevels.length === 2);
  check('and each carries the cap of the level that earned it',
    JSON.stringify(twoLevels.map((g) => g.spell_levels)) === '[[1,2,3,4],[1,2,3,4,5]]',
    JSON.stringify(twoLevels.map((g) => g.spell_levels)));
  check('every grant says which kind it is', twoLevels.every((g) => g.kind === 'spell'));

  // A class that records no per-level rule grants nothing rather than an
  // unrestricted everything.
  check('an unknown per-level rule grants nothing',
    powerGrantsFor({ magic: { spells_starting: 6 } }, 1, 5).length === 0);
  check('and no magic at all likewise', powerGrantsFor({}, 1, 5).length === 0);

  const psi = powerGrantsFor({ psionics: { type: 'major', powers_per_level: 1 } }, 1, 3);
  check('psionic grants carry no spell cap',
    psi.length === 2 && psi.every((g) => g.kind === 'psionic' && g.spell_levels === null));

  // A level-up psionic grant drawn from a NAMED LIST (BOOK-INGEST-AUDIT F65).
  // perLevelGrants carried the list; powerGrantsFor wrote `from: null` over
  // it, so the claim check, the validator and both sheet pickers saw only the
  // category gate - which refuses every listed Super power the Healing Shaman
  // and Fetish Shaman are granted by name. The list now rides, and replaces
  // the grant's categories, as a starting group's does in startingGroups.
  const listed = powerGrantsFor({ psionics: { type: 'major', categories_allowed: ['Sensitive'],
    powers_schedule: [{ level: 3, count: 1, from: ['Crush'] }, { level: 4, count: 1, categories: ['Healing'] }] } }, 1, 4);
  check('a psionic grant from a named list carries the list',
    JSON.stringify(listed[0]?.from) === '["Crush"]', JSON.stringify(listed));
  check('and drops the category gate the list replaces', listed.length === 2 && listed[0].categories === null);
  check('while a grant with no list keeps its own categories and no list',
    listed[1]?.from == null && JSON.stringify(listed[1]?.categories) === '["Healing"]', JSON.stringify(listed[1]));

  // The two readers that cannot import the grant builder read `from` off the
  // grant: the wizard's Advancement pool and the sheet's two pickers.
  const appSrc = readFileSync(join(appDir, 'app.js'), 'utf8');
  const sheetSrc = readFileSync(appPath('sheet.js'), 'utf8');
  check('the wizard hands a psionic grant\'s list to its pool', /advPsiPool\(cats, g\.from\)/.test(appSrc));
  check('and the pool offers only the list when there is one',
    /function advPsiPool\(cats = null, from = null\)/.test(appSrc));
  // Counted INSIDE each picker. This counted the whole file, and a third reader
  // of `g.from` - talentPoolFor, shared by both pickers for a Talent grant - made
  // the count three while both pickers were still right.
  const between = (a, b) => sheetSrc.slice(sheetSrc.indexOf(a), sheetSrc.indexOf(b, sheetSrc.indexOf(a)));
  const readsList = (body) => /const named = Array\.isArray\(g\.from\) && g\.from\.length/.test(body);
  check('both sheet pickers read a list for psionic grants as well as spells',
    readsList(between('function powerKindBlock(', 'function psiCategoryCap('))
    && readsList(between('function pendingPowersPanel(', 'async function claimPowers(')));

  // Banking consumes per grant, not from one pool. Spending both level-4 spells
  // must not leave the level-5 grant looking half spent.
  const grants = [
    { level: 4, slot: 0, count: 2, kind: 'spell', spell_levels: [1, 2, 3, 4] },
    { level: 5, slot: 0, count: 2, kind: 'spell', spell_levels: [1, 2, 3, 4, 5] },
  ];
  // Keyed by kind, level AND slot — several grants can share a level.
  const left = remainingPowerGrants(grants, new Map([['spell:4:0', 2]]));
  check('a fully spent grant is gone and the other is untouched',
    left.length === 1 && left[0].level === 5 && left[0].count === 2, JSON.stringify(left));
  const partly = remainingPowerGrants(grants, new Map([['spell:4:0', 1], ['spell:5:0', 2]]));
  check('a partly spent grant keeps its remainder',
    partly.length === 1 && partly[0].level === 4 && partly[0].count === 1, JSON.stringify(partly));
  check('and the remainder keeps its cap',
    JSON.stringify(partly[0].spell_levels) === '[1,2,3,4]');
  check('spending nothing banks everything',
    remainingPowerGrants(grants, new Map()).length === 2);
}

section('Power picks are enforced server-side');
{
  const apiDir = join(appDir, '..', '..', 'functions', 'api', 'character-creator');
  const lib = readFileSync(join(apiDir, '_lib', 'power-picks.js'), 'utf8');

  // The picker filters, but a request does not have to come from the picker.
  // Every one of these is a rejection a client could otherwise walk past.
  for (const [what, pattern] of [
    ['a grant that does not exist', /has no \$\{what\} grant from level/],
    ['a grant with no room', /is already full/],
    ['a power already known', /already known/],
    ['a name not in the catalog', /is not in the \$\{isTalent \? 'talent' : kind\} catalog/],
    ['a spell above the grant cap', /is a level \$\{row\.level\} spell/],
    ['a power outside the grant categories', /power; the level \$\{level\} grant allows/],
  ]) {
    check(`the server refuses ${what}`, pattern.test(lib), what);
  }

  // The cap comes from the GRANT, not from recomputing against the class: a
  // re-import between banking and spending must not change what a character was
  // granted at level 4.
  const claim = readFileSync(join(apiDir, 'characters', '[id]', 'power-picks.js'), 'utf8');
  check('the claim path spends against the banked grants',
    /spell_levels: g\.spell_levels/.test(claim));
  check('including the banked categories',
    /categories: g\.categories/.test(claim));
  check('and does not recompute them from the class',
    !/spellLevelsForGrant/.test(claim));
  check('the power write and the grant consume are one batch',
    /DB\.batch\(statements\)/.test(claim));

  // loadCharacter does not join campaigns. Reading character.campaign_system
  // yields undefined, the system filter becomes a no-op, and a Rifts caster can
  // learn a Palladium-only spell.
  const confirm = readFileSync(join(apiDir, 'characters', '[id]', 'level-confirm.js'), 'utf8');
  check('the level-up fetches the campaign system rather than assuming the character carries it',
    /SELECT system FROM campaigns WHERE id = \?/.test(confirm));
  check('and no path reads a campaign_system that loadCharacter never selected',
    !/character\.campaign_system/.test(confirm));

  // An empty list is what a swallowed error looks like.
  check('listPendingPowers does not swallow query failures',
    !/\.all\(\)\.catch\(/.test(lib));

  const sheet = readFileSync(appPath('sheet.js'), 'utf8');
  check('the sheet sends the power picks with the level-up', /power_picks,/.test(sheet));
  check('and offers the banked ones afterwards', /claimPowers/.test(sheet));
}
}
