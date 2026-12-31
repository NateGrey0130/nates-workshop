// How many related and secondary skills a class gives: floors, schedules and
// group bonuses.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { skillGrantsFor, classSkillNumbers }
  from '../../../../functions/api/character-creator/_lib/leveling.js';
import { dedupeCategories } from '../../../../functions/api/character-creator/_lib/skill-picks.js';
import { relatedAllowance } from '../../../../functions/api/character-creator/_lib/validate-character.js';
import { parseClassMarkdown, relatedFloorStatus, relatedMinimums } from '../../js/parser.js';
import { check, section, wantSection } from '../harness.mjs';

const SECTIONS = [
  'Related-skill floors',
  'Secondary schedules & group bonuses',
];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

section('Related-skill floors');
{
  // BOOK-INGEST-AUDIT.md F6. `occ_related_skills` says how many picks and which
  // categories are legal, and narrows a category with only/except. All three
  // are ceilings. `minimums` is the floor: "select 8 other skills, but at least
  // two must be selected from espionage and two from rogue skills".
  const mk = (rel) => parseClassMarkdown(
    `---\nid: t\nname: T\nsystem: rifts\nsource_book: B\ncategory: occ\nskills:\n  occ_related_skills:\n${rel}\n---\n\n## Lore\n\nx\n`);

  const two = mk(`    count: 8
    categories: ["Espionage", "Rogue", "Physical"]
    minimums:
      - { count: 2, category: "Espionage" }
      - { count: 2, category: "Rogue" }`);
  check('a per-category floor parses', two.ok, JSON.stringify(two.errors));
  check('and normalises to a list of categories',
    JSON.stringify(relatedMinimums(two.data))
      === JSON.stringify([{ count: 2, categories: ['Espionage'] },
                          { count: 2, categories: ['Rogue'] }]));

  // The City Rat's floor is a UNION - "at least three must be selected from
  // Physical or Rogue skills" - satisfied by three of either or any mix.
  const union = mk(`    count: 10
    categories: ["Physical", "Rogue"]
    minimums:
      - { count: 3, categories: ["Physical", "Rogue"] }`);
  check('a union floor parses', union.ok, JSON.stringify(union.errors));
  check('and keeps both categories in one floor',
    relatedMinimums(union.data).length === 1
      && relatedMinimums(union.data)[0].categories.length === 2);
  check('a class with no floors reports none', relatedMinimums(mk('    count: 4').data).length === 0);

  // Every one of these is an ERROR rather than a warning: a floor is enforced
  // server-side the moment it parses, so a floor that is wrong refuses every
  // character of its class, and one silently dropped puts the class back where
  // F6 found it.
  check('a floor outside the granted categories is rejected',
    !mk('    count: 8\n    categories: ["Physical"]\n    minimums:\n      - { count: 2, category: "Espionage" }').ok);
  check('a floor bigger than the whole allowance is rejected',
    !mk('    count: 3\n    categories: ["Physical"]\n    minimums:\n      - { count: 4, category: "Physical" }').ok);
  check('floors summing past the allowance are rejected',
    !mk('    count: 3\n    categories: ["Physical", "Rogue"]\n    minimums:\n      - { count: 2, category: "Physical" }\n      - { count: 2, category: "Rogue" }').ok);
  check('a floor with no category is rejected',
    !mk('    count: 8\n    categories: ["Physical"]\n    minimums:\n      - { count: 2 }').ok);
  check('a floor of zero is rejected',
    !mk('    count: 8\n    categories: ["Physical"]\n    minimums:\n      - { count: 0, category: "Physical" }').ok);
  check('a floor setting both spellings is rejected',
    !mk('    count: 8\n    categories: ["Physical"]\n    minimums:\n      - { count: 2, category: "Physical", categories: ["Physical"] }').ok);
  check('minimums that is not a list is rejected',
    !mk('    count: 8\n    categories: ["Physical"]\n    minimums: 2').ok);

  // A FLOOR IS NOT A CEILING. The count and category rules are broken the
  // instant they are broken; a floor merely unmet may still be met by picks not
  // yet spent, so only an UNREACHABLE one is a violation. Without this every
  // half-built character would be refused a save.
  const cls = two.data;
  const st = (cats, allow = 8) => relatedFloorStatus(cls, cats, allow);
  check('no picks yet is not a violation', st([]).unreachable === false);
  check('floors met is not a violation',
    st(['Espionage', 'Espionage', 'Rogue', 'Rogue']).unreachable === false);
  check('spent out with no floor met is a violation',
    st(['Physical', 'Physical', 'Physical', 'Physical',
        'Physical', 'Physical', 'Physical', 'Physical']).unreachable === true);

  // The shortfalls are summed rather than tested one at a time. Six of eight
  // spent holding one espionage and no rogue leaves each floor individually
  // reachable and the two together needing three picks where two remain.
  check('shortfalls are summed against what is left',
    st(['Espionage', 'Physical', 'Physical', 'Physical', 'Physical', 'Physical']).unreachable === true);
  check('and are not tested one at a time',
    st(['Espionage', 'Rogue', 'Physical', 'Physical', 'Physical']).unreachable === false);

  // A union floor counts a pick from EITHER category and does not demand both.
  const uSt = (cats) => relatedFloorStatus(union.data, cats, 10);
  check('a union floor takes either category',
    uSt(['Physical', 'Physical', 'Physical']).floors[0].met === true);
  check('and a mix across the two',
    uSt(['Rogue', 'Physical', 'Rogue']).floors[0].met === true);

  // The allowance grows on a schedule, and the floor rides along with it: the
  // book says "at least two of the EIGHT", but a stored skill row records no
  // level, so the first eight cannot be told from the two granted at level
  // three. Counting over every related pick is the weaker reading, and the
  // weaker reading never refuses a character the book allows.
  check('a bigger allowance leaves more room, never less',
    st(['Physical', 'Physical', 'Physical', 'Physical', 'Physical', 'Physical'], 12).unreachable === false);

  // ── the wizard and the server must not disagree — RETRO-AUDIT R18 ──
  //
  // `relatedFloorStatus` takes an allowance and a list of the categories held,
  // and the wizard and the validator have to pass the SAME pair. They did not:
  // the wizard passed `occ_related_skills.count` and only the level-one picks,
  // while the server passes `relatedAllowance(cls, level)` and every
  // related-typed row, level-granted ones included.
  //
  // NOTHING EXERCISES THE WIZARD ITSELF - `app.js` is read here as source text
  // and never executed - so this pins the arithmetic the wizard is now supposed
  // to do, and the case that made a half-fix worse than the bug.
  const lvlCls = parseClassMarkdown(
    `---\nid: t\nname: T\nsystem: rifts\nsource_book: B\ncategory: occ\nskills:\n`
    + `  occ_related_skills:\n    count: 7\n`
    + `    minimums:\n      - { count: 2, category: "Science" }\n`
    + `    categories: ["Science", "Physical"]\n`
    + `    schedule: [{ level: 3, count: 2 }]\n---\n\n## Lore\n\nx\n`).data;

  check('the allowance a level-3 character gets is the count plus the grant',
    relatedAllowance(lvlCls, 1) === 7 && relatedAllowance(lvlCls, 3) === 9);

  // Seven off-floor picks at level 1: no room left, so the floor is out of
  // reach and the save is refused. Both sides agree, and always did.
  const seven = Array.from({ length: 7 }, () => 'Physical');
  check('spent out at level one is unreachable',
    relatedFloorStatus(lvlCls, seven, relatedAllowance(lvlCls, 1)).unreachable === true);

  // THE CASE THE OLD WIZARD GOT RIGHT BY ACCIDENT. At level 3 the same seven
  // picks leave two banked, so the floor is still reachable and the server
  // accepts. Passing `count` (7, the level-one allowance) says unreachable,
  // which is the check above: the old count-only allowance cried wolf.
  check('and reachable at level three, because the schedule banked two',
    relatedFloorStatus(lvlCls, seven, relatedAllowance(lvlCls, 3)).unreachable === false);

  // THE CASE A HALF-FIX WOULD HAVE MISSED, which is the one that matters. Spend
  // the two banked picks off-floor as well and the character really is illegal.
  // The server counts all nine because level-granted picks are stored
  // `type: 'related'`; a wizard that raised the allowance to 9 but still counted
  // only the first seven would compute two picks remaining and say NOTHING
  // (the seven-pick case is 'reachable at level three' above).
  const nine = Array.from({ length: 9 }, () => 'Physical');
  check('nine off-floor picks at level three are unreachable',
    relatedFloorStatus(lvlCls, nine, relatedAllowance(lvlCls, 3)).unreachable === true);
}

section('Secondary schedules & group bonuses');
{
  const mk = (skills) => parseClassMarkdown(
    `---\nid: t\nname: T\nsystem: rifts\nsource_book: B\ncategory: occ\nskills:\n${skills}\n---\n\n## Lore\n\nx\n`);

  // ── secondary_skills.schedule ──
  const sched = mk(`  occ_related_skills:
    count: 8
    categories: ["Wilderness"]
    schedule:
      - { level: 3, count: 2 }
  secondary_skills:
    count: 4
    schedule:
      - { level: 4, count: 1 }
      - { level: 7, count: 1 }`);
  check('a secondary schedule parses', sched.ok, JSON.stringify(sched.errors));
  check('a malformed secondary schedule is rejected',
    !mk('  secondary_skills:\n    count: 4\n    schedule:\n      - { level: "four", count: 1 }').ok);

  check('both kinds of grant are returned, tagged', (() => {
    const g = skillGrantsFor(sched.data, 1, 10);
    const rel = g.filter((x) => x.kind === 'related');
    const sec = g.filter((x) => x.kind === 'secondary');
    return rel.length === 1 && rel[0].count === 2 && sec.length === 2;
  })());
  // Related picks carry the class's categories; secondary picks are unbounded,
  // which is why they cannot share one list.
  check('only related grants carry categories', (() => {
    const g = skillGrantsFor(sched.data, 1, 10);
    return g.filter((x) => x.kind === 'related').every((x) => Array.isArray(x.categories))
      && g.filter((x) => x.kind === 'secondary').every((x) => x.categories === null);
  })());
  check('a class with no secondary schedule grants none', (() => {
    const g = skillGrantsFor(mk('  secondary_skills:\n    count: 4').data, 1, 15);
    return g.every((x) => x.kind !== 'secondary');
  })());

  // Merging the two would let an unrestricted secondary grant unrestrict the
  // related picks with it, which is the bug this separation exists to prevent.
  check('a secondary grant does not unrestrict related picks', (() => {
    const g = skillGrantsFor(sched.data, 1, 10);
    const related = g.filter((x) => x.kind !== 'secondary');
    return related.length > 0 && related.every((x) => x.categories !== null);
  })());

  // ── dedupeCategories ──
  check('object categories dedupe by value, not identity', (() => {
    const a = { name: 'Espionage', only: ['Escape Artist'] };
    const b = { name: 'Espionage', only: ['Escape Artist'] };
    return dedupeCategories([a, b, 'Wilderness', 'wilderness']).length === 2;
  })());

  // ── `bonus` on a choice group ──
  check('a group bonus parses', mk('  occ_skills:\n    - { choose: 2, categories: ["Technical"], bonus: 30 }').ok);
  check('base and bonus together are rejected', (() => {
    const r = mk('  occ_skills:\n    - { choose: 2, categories: ["Technical"], base: 80, bonus: 30 }');
    return !r.ok && r.errors.some((e) => /both base and bonus/.test(e));
  })());
  check('a non-numeric bonus is rejected',
    !mk('  occ_skills:\n    - { choose: 2, categories: ["Technical"], bonus: "lots" }').ok);

  // The arithmetic the wizard performs, classSkillNumbers() in js/leveling.js,
  // run against a catalog row with the given base. A flat base gave every pick
  // in a group the same percentage regardless of what the skill itself starts
  // at. Until 2026-10-22 this was a copy of the rule written here, which
  // stayed green when the real one's `+` became `-`.
  const resolve = (catBase, explicit) => classSkillNumbers({ base: catBase }, explicit, {}).base;
  check('a bonus adds to each skill\'s own base', (() => (
    resolve(50, { bonus: 30 }) === 80 && resolve(30, { bonus: 30 }) === 60
  ))());
  check('a flat base still overrides everything', resolve(50, { base: 80 }) === 80);
  // A W.P. has no percentage for a percentage bonus to modify.
  check('a bonus leaves a non-percentile skill at zero', resolve(0, { bonus: 30 }) === 0);
  check('no base and no bonus falls back to the catalog', resolve(45, {}) === 45);
}
}
