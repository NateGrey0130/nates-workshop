// The attacks a Beyond the Supernatural character starts with (p.46): two for a
// player character, one for a non-player character, and neither added to what a
// Hand to Hand table states at level 1 (Nate, 2026-12-20). The number lives in
// js/hand-to-hand.js, reaches the sheet through composeClass, and reaches The
// Table through _lib/combat-numbers.js.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { composeClass } from '../../js/compose.js';
import { GAME_SYSTEMS } from '../../js/class-keys.js';
import { baseAttacksNote } from '../../js/hand-to-hand.js';
import { initiativeNumbers } from '../../../../functions/api/character-creator/_lib/combat-numbers.js';
import { appDir, appPath, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Base attacks: a player character and an NPC'];

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

section('Base attacks: a player character and an NPC');
{
  const g = {};
  new Function('globalThis', readFileSync(join(appDir, 'js', 'derive.js'), 'utf8')).call(g, g);
  const BTS = 'beyond-the-supernatural';
  const cls = (system) => ({ id: 'x', name: 'X', category: 'rcc', system, bonuses: { combat: { strike: 1 } } });
  // The table's level 1 states four here, so a base added to it would show as
  // five or six rather than hide behind a two.
  const basic = { name: 'Hand to Hand: Basic', level_bonuses: [
    { level: 1, combat: { attacks_base: 4, roll: 2 } }, { level: 4, combat: { attacks: 1 } }] };
  const boxing = { name: 'Boxing', bonuses: { combat: { attacks: 1 } } };
  // As the sheet does it: compose, fold the class at the level, derive.
  const combat = (system, kind, level, skillRows) => {
    const character = { level, ...(kind ? { kind } : {}) };
    const c = composeClass({ rcc: cls(system), character, skillRows });
    return g.derive.combat({ PP: 12 }, null,
      g.derive.classBonuses(c, level, g.derive.characterBonuses(character)), system);
  };
  const attacks = (kind, level, rows) => combat(BTS, kind, level, rows).attacks;

  check('a BTS NPC with no style has one attack, at any level',
    [1, 5, 15].every((l) => attacks('npc', l, []) === 1), attacks('npc', 1, []));
  check('a BTS player character has two, and so does one whose kind is not known (the wizard)',
    attacks('pc', 1, []) === 2 && attacks(null, 1, []) === 2, attacks('pc', 1, []));
  check('Boxing adds its attack to either base', attacks('npc', 1, [boxing]) === 2 && attacks('pc', 1, [boxing]) === 3);
  check('a Hand to Hand table replaces the base for both, and its later levels add',
    ['pc', 'npc'].every((k) => attacks(k, 1, [basic]) === 4 && attacks(k, 4, [basic]) === 5),
    `${attacks('pc', 1, [basic])}, ${attacks('npc', 1, [basic])}`);

  // Every other game: an NPC reads exactly as a player character does.
  const moved = GAME_SYSTEMS.filter((s) => s !== BTS).filter((s) => [1, 3, 9].some((l) =>
    [[], [boxing], [basic]].some((rows) =>
      JSON.stringify(combat(s, 'npc', l, rows)) !== JSON.stringify(combat(s, null, l, rows)))));
  check('no other game tells an NPC from a player character', GAME_SYSTEMS.length > 5 && !moved.length, moved.join(', '));

  // The Table's server, through its own function, on rows as D1 holds them.
  const markdown = `---\nid: x\nname: X\nsystem: ${BTS}\nsource_book: B p.1\ncategory: rcc\n---\n`;
  const env = { DB: { prepare: (sql) => {
    const first = async () => (/FROM imported_classes/.test(sql) ? { class_id: 'x', markdown, updated_at: 'base-attacks' }
      : /FROM campaigns/.test(sql) ? { system: BTS } : null);
    const q = { bind: () => q, first, all: async () => ({ results: [] }) };
    return q;
  } } };
  const row = (id, kind, typed = '{}') => ({ id, kind, level: 1, class_id: 'x', campaign_id: 1,
    attributes: '{}', skills: '[]', combat: typed });
  const nums = await initiativeNumbers(env, [row(1, 'pc'), row(2, 'npc'), row(3, 'npc', '{"attacks":3}')]);
  check('The Table seats a BTS player at two and its NPC at one, and a typed number still wins',
    ['1', '2', '3'].map((id) => nums.get(id).attacks).join() === '2,1,3', JSON.stringify([...nums]));

  check('one note says the base does not stack, for this game alone',
    baseAttacksNote(BTS, 'pc') === 'Two base attacks do not stack with the Hand to Hand table (BTS p.46)'
      && /one base attack does not stack/.test(baseAttacksNote(BTS, 'npc'))
      && [...GAME_SYSTEMS.filter((s) => s !== BTS), undefined, null].every((s) => baseAttacksNote(s, 'pc') === ''));
  const sheet = readFileSync(appPath('sheet.js'), 'utf8');
  check('and the sheet prints it once, in the Combat box',
    /baseAttacksNote\(cls\.system, c\.kind\)/.test(sheet)
      && (sheet.match(/escHtml\(attacksNote\)/g) || []).length === 1
      && /box\('Combat'[\s\S]{0,900}escHtml\(attacksNote\)/.test(sheet));
}
}
