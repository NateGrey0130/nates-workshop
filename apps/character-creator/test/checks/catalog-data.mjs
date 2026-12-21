// Everything that asks about the CATALOG and the RULES it encodes: the core
// pools every character gets, the Hand to Hand and Weapon Proficiency level
// schedules, the spell descriptions, the gear rows that were the wrong shape,
// and where web-sourced values came from.
//
// Split out of environment.mjs, whose own header promised "everything that asks
// about the ENVIRONMENT rather than about the rules" and had stopped being true:
// six sections of book data had grown inside a file about D1, migrations and
// documentation. Nothing crossed between the two halves, which is why the cut
// is clean — the rules half referenced no variable the environment half
// declared.

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { statements } from '../../../../scripts/sql-statements.mjs';
import { catalogInserts, conflictingInserts } from '../../../../scripts/catalog-inserts-lib.mjs';
import { appDir, repoRoot, check, section, wantSection, appPath } from '../harness.mjs';
import { composeClass } from '../../js/compose.js';
import { bonusesFromSkills, combineClasses, levelGrants, parseClassMarkdown, skillLevelNotes, skillConditionalBonuses } from '../../js/parser.js';
import { rollPoolFormula } from '../../js/dice.js';
import { isHandToHand, oneHandToHand, replacePrompt, styleKey, handToHandCost, handToHandCondition,
         handToHandSurcharge, handToHandBlock } from '../../js/hand-to-hand.js';
import { KNOWN_SKILL_KEYS, menOfArmsBesideOwnSdc } from '../../../../scripts/class-check-lib.mjs';
import { skillsAtLevelOne } from '../../js/wizard-rules.js';

// Declared once for the same skip-the-module contract as environment.mjs —
// see the note there for why drift in either direction fails loud.
const SECTIONS = ['Core pools (p.18)', 'Hand to Hand level schedules (p.347-349)',
  'Weapon Proficiencies (p.326-329)', 'Spell descriptions',
  'Structural gear rows', 'Wilderness Scout bonuses (p.99)',
  'Provenance of web-sourced rows', 'Catalog rows inserted by two scripts'];

export function run() {
if (!SECTIONS.some(wantSection)) return;

// ---------- 1. core pools ----------
section('Core pools (p.18)');

// p.18 states hit points and S.D.C. once, for every character, rather than per
// class, so most class pages print neither and compose.js supplies them.
//
// The S.D.C. half has to know whether the class is a man of arms: its
// frontmatter says `men_of_arms: true` or `false`. A class that states no
// formula and neither value gets no S.D.C. at all — which is silent, looks
// exactly like the two Priests of Light that reached production with hp_max
// NULL, and nothing else would catch it.
//
// Until 2026-09-25 the grouping was CORE_SDC_BY_CLASS, a map in compose.js.
// Its entries moved into the classes' markdown with one late data script, so
// a class says it in one of two places: its own add-*-class.sql (every class
// imported since), or that script. Both are read here, as text.
const classFiles = readdirSync(join(appDir, 'db'))
  .filter((f) => /^add-.*-class\.sql$/.test(f)).sort();
check('class definition scripts found', classFiles.length > 0, 'no add-*-class.sql in db/');

// Read off the embedded markdown rather than the parsed class: the point is
// what the BOOK page states, and a key is stated only if the frontmatter has
// it. Anchored so prose mentioning a key by name is not mistaken for one — the
// Priest of Light's extraction note names both keys in a sentence.
const states = (sql, key) => new RegExp('^\\s*' + key + ':', 'm').test(sql);
const classes = classFiles.map((f) => {
  const sql = readFileSync(join(appDir, 'db', f), 'utf8');
  const id = sql.match(/^id: ([a-z0-9-]+)/m)?.[1] ?? null;
  const moa = sql.match(/^\s*men_of_arms: (true|false)\s*$/m)?.[1] ?? null;
  return { f, id, hp: states(sql, 'hit_points_base'), sdc: states(sql, 'sdc_base'), mdc: states(sql, 'mdc_base'),
    moa: moa === null ? null : moa === 'true' };
});
// The late script: one UPDATE per class it classifies.
const MOA_FILE = readdirSync(join(appDir, 'db')).find((f) => /-men-of-arms-frontmatter\.sql$/.test(f));
const moaFileText = MOA_FILE ? readFileSync(join(appDir, 'db', MOA_FILE), 'utf8') : '';
const moaFromFile = new Map([...moaFileText.matchAll(/'men_of_arms: (true|false)'[^\n]*WHERE class_id = '([a-z0-9-]+)'/g)]
  .map((m) => [m[2], m[1] === 'true']));
check('the men-of-arms data script is found and read', MOA_FILE && moaFromFile.size > 100,
  `${MOA_FILE} holds ${moaFromFile.size} classes`);
const menOfArms = (c) => c.moa ?? moaFromFile.get(c.id);
check('every class script declares an id', classes.every((c) => c.id), 
  classes.filter((c) => !c.id).map((c) => c.f).join(', '));

// An M.D.C. being tracks M.D.C. instead, so its silence is a statement.
const needsSdc = classes.filter((c) => c.id && !c.sdc && !c.mdc);
const unclassified = needsSdc.filter((c) => menOfArms(c) === undefined || menOfArms(c) === null);
check('every class without an S.D.C. formula is classified as men-of-arms or not',
  unclassified.length === 0,
  unclassified.map((c) => c.id).join(', ')
    + ' — add `men_of_arms: true` (3D6) or `false` (1D6) to the class frontmatter, or the character is saved with sdc_max NULL');

// The reverse: a grouping for a class that states its own formula is dead, and
// one for a class that does not exist is a typo that silently does nothing.
// `true`/`false` is enforced by the reading itself: anything else is not
// read, so the class counts as unclassified above.
const byId = new Map(classes.filter((c) => c.id).map((c) => [c.id, c]));
// The predicate is shared with class-check, which warns on it (BOOK-INGEST-AUDIT F113).
const stale = classes.filter((c) => menOfArmsBesideOwnSdc(c.sdc, menOfArms(c))).map((c) => c.id);
const unknown = [...moaFromFile.keys()].filter((id) => !byId.has(id));
check('no S.D.C. grouping sits on a class that states its own', stale.length === 0,
  stale.join(', ') + ' — the class page prints a formula, so the grouping never applies');
check('every S.D.C. grouping names a class that exists', unknown.length === 0,
  unknown.join(', ') + ' — no add-*-class.sql defines this id');

// The defaults have to survive composition, not merely exist as constants.
//
// Only over the classes that state nothing. The synthetic class carries no
// formulas, so a class whose own page prints one would look like a gap here
// when it is exactly the case the default is meant to stay out of.
const mk = (id, extra = {}) => ({ id, name: id, system: 'rifts', category: 'occ', ...extra });
const composedFor = (list) => list.map((c) => composeClass({ rcc: mk(c.id, { men_of_arms: menOfArms(c) }) }));
const noHp = composedFor(classes.filter((c) => c.id && !c.hp && !c.mdc));
check('every class stating no hit points composes with the core formula',
  noHp.length > 0 && noHp.every((c) => c.hit_points_base),
  noHp.filter((c) => !c.hit_points_base).map((c) => c.id).join(', '));
const noSdc = composedFor(needsSdc);
check('every class stating no S.D.C. composes with a core formula',
  noSdc.length > 0 && noSdc.every((c) => c.sdc_base),
  noSdc.filter((c) => !c.sdc_base).map((c) => c.id).join(', '));

// An M.D.C. being must not pick up hit points it does not have.
const mdcComposed = composeClass({ rcc: mk('dragon-hatchling', { mdc_base: '1D6x10' }) });
check('an M.D.C. class is left alone', !mdcComposed.hit_points_base && !mdcComposed.sdc_base,
  'hp=' + mdcComposed.hit_points_base + ' sdc=' + mdcComposed.sdc_base);

// A class that states its own keeps it — the default fills gaps, never overrides.
const ownFormula = composeClass({ rcc: mk('burster', { hit_points_base: 'P.E. x 2 plus 2D6 per level of experience' }) });
check('a stated hit point formula is never overridden',
  ownFormula.hit_points_base === 'P.E. x 2 plus 2D6 per level of experience', ownFormula.hit_points_base);

// What makes a character a man of arms is the job, not the race.
const dragonMerc = composeClass({ rcc: mk('chiang-ku-dragon', { men_of_arms: false }), occ: mk('merc-soldier', { men_of_arms: true }) });
check('S.D.C. follows the occupation, not the race', dragonMerc.sdc_base === '3D6', dragonMerc.sdc_base);
const soldierMage = composeClass({ rcc: mk('a-warrior-race', { men_of_arms: true }), occ: mk('a-mage', { men_of_arms: false }) });
check('and the other way round: a warrior race that took a magic occupation rolls 1D6',
  soldierMage.sdc_base === '1D6', soldierMage.sdc_base);
const raceAlone = composeClass({ rcc: mk('a-warrior-race', { men_of_arms: true }) });
check('an R.C.C. played without an occupation is classified by its own line',
  raceAlone.sdc_base === '3D6', raceAlone.sdc_base);

// Dead Reign p.149 gives every O.C.C. a flat 1D10+12 Physical S.D.C., so the
// 3D6/1D6 grouping is not read for a dead-reign class that prints no formula,
// even one that states `men_of_arms`. Its own sdc_base still wins, and a
// class of any other system is unchanged (the rifts checks above, and here).
const dr = (id, extra = {}) => mk(id, { system: 'dead-reign', ...extra });
for (const moa of [true, false, undefined]) {
  const c = composeClass({ rcc: dr('a-dr-occ', moa === undefined ? {} : { men_of_arms: moa }) });
  check(`a dead-reign class with men_of_arms ${moa} and no formula rolls 1D10+12`,
    c.sdc_base === '1D10+12', c.sdc_base);
}
const drOwn = composeClass({ rcc: dr('a-dr-occ', { sdc_base: '2D6', men_of_arms: true }) });
check('a dead-reign class that states its own S.D.C. keeps it', drOwn.sdc_base === '2D6', drOwn.sdc_base);
const riftsMoa = composeClass({ rcc: mk('a-rifts-occ', { men_of_arms: true }) });
check('a rifts man of arms still rolls 3D6', riftsMoa.sdc_base === '3D6', riftsMoa.sdc_base);
const drRoll = rollPoolFormula('1D10+12', { PE: 10 });
check('the Dead Reign 1D10+12 S.D.C. formula parses and rolls', drRoll >= 13 && drRoll <= 22, drRoll);

// ---------- 1b. A racial S.D.C. is a BONUS, never sdc_base ----------
//
// Printed 18: "Some non-human races and O.C.C.s also get special S.D.C.
// bonuses. All S.D.C. points/bonuses are cumulative." Ten of the fourteen
// Palladium Fantasy player races state a number, and every page states it the
// same way - "40 plus those gained from O.C.C.s and physical skills".
//
// Written as sdc_base it is SILENTLY WRONG, because combineClasses gives the
// race's pool precedence: a Troll Knight would carry 40 instead of 40 + 3D6,
// and nothing on the sheet would look unusual. This check exists so that
// "fixing" a race to state its S.D.C. the obvious way fails loudly.
const PF_RACES = ['human', 'elf', 'dwarf', 'gnome', 'troglodyte', 'kobold', 'goblin',
  'hob-goblin', 'orc', 'ogre', 'troll', 'changeling', 'wolfen', 'coyle'];
{
  const present = PF_RACES.filter((id) => byId.has(id));
  check('the fourteen Palladium player races are all defined by a data script',
    present.length === PF_RACES.length,
    'missing: ' + PF_RACES.filter((id) => !byId.has(id)).join(', '));

  const statesSdc = present.filter((id) => byId.get(id).sdc);
  check('no Palladium race states sdc_base', statesSdc.length === 0,
    statesSdc.join(', ') + ' - a racial S.D.C. is a pool BONUS; sdc_base would '
      + 'replace the occupation roll instead of adding to it');

  // The racial numbers as printed. Read off the pages, not off the files.
  const RACIAL_SDC = { human: undefined, elf: 10, dwarf: 15, gnome: undefined,
    troglodyte: 10, kobold: 5, goblin: 5, 'hob-goblin': undefined, orc: 10,
    ogre: 20, troll: 40, changeling: undefined, wolfen: 20, coyle: 10 };
  const sqlFor = (id) => readFileSync(join(appDir, 'db', `add-${id}-class.sql`), 'utf8');
  const wrong = present.filter((id) => {
    const want = RACIAL_SDC[id];
    const got = /pools: \{ sdc: (\d+) \}/.exec(sqlFor(id));
    return want === undefined ? got !== null : Number(got?.[1]) !== want;
  });
  check('each race carries the S.D.C. bonus its page prints', wrong.length === 0,
    wrong.join(', '));

  // And it survives composition with a man of arms, which is the whole point.
  // The grouping comes from the real classes' own lines, not the fixture.
  const moaOf = (id) => menOfArms(byId.get(id) ?? {});
  const troll = composeClass({
    rcc: mk('troll', { bonuses: { pools: { sdc: 40 } }, men_of_arms: moaOf('troll') }),
    occ: mk('knight', { men_of_arms: moaOf('knight') }),
  });
  check('a Troll Knight rolls the Knight 3D6 and keeps the troll +40',
    troll.sdc_base === '3D6' && troll.bonuses?.pools?.sdc === 40,
    'sdc_base=' + troll.sdc_base + ' bonus=' + troll.bonuses?.pools?.sdc);

  // Played alone - which the books do not do and the app allows - the race
  // still gets a core roll rather than a NULL pool.
  const alone = composeClass({ rcc: mk('troll', { bonuses: { pools: { sdc: 40 } }, men_of_arms: moaOf('troll') }) });
  check('and a troll with no occupation still gets a core S.D.C. roll',
    alone.sdc_base === '1D6', alone.sdc_base);
}

// The formulas are only worth having if the roller understands them.
const attrs = { IQ: 10, ME: 10, MA: 10, PS: 10, PP: 10, PE: 14, PB: 10, Spd: 10 };
const hpRoll = rollPoolFormula('P.E. + 1D6 per level', attrs);
check('the core hit point formula parses and rolls', hpRoll >= 15 && hpRoll <= 20, hpRoll);
for (const dice of ['3D6', '1D6']) {
  const max = Number(dice[0]) * 6;
  const r = rollPoolFormula(dice, attrs);
  check('the core ' + dice + ' S.D.C. formula parses and rolls', r >= Number(dice[0]) && r <= max, r);
}

// ---------- 2. Hand to Hand level schedules ----------
section('Hand to Hand level schedules (p.347-349)');

// The five fighting styles are the reason `level_bonuses` exists. Their whole
// mechanical payload is a level-by-level table, so a regression here does not
// look like a broken number — it looks like a fighting style that does nothing,
// which is exactly the state these rows were found in.
const h2hSql = readFileSync(join(appDir, 'db', 'add-hand-to-hand-level-bonuses.sql'), 'utf8');
const h2h = [...h2hSql.matchAll(/UPDATE skills SET level_bonuses = '(\[.*?\])'\s*\n\s*WHERE name = '([^']+)';/g)]
  .map((m) => ({ name: m[2], level_bonuses: m[1].replace(/''/g, "'") }));
check('all five Hand to Hand tables are in the data script', h2h.length === 5, h2h.length);

// The book prints fifteen levels for each. A table that stops early is the
// kind of thing that reads fine and quietly caps a character's progression.
const parsed = h2h.map((r) => ({ name: r.name, entries: JSON.parse(r.level_bonuses) }));
check('each covers levels 1 to 15',
  parsed.every((t) => t.entries.length === 15
    && t.entries.every((e, i) => e.level === i + 1)),
  parsed.map((t) => t.name + '=' + t.entries.length).join(', '));
check('every entry grants something',
  parsed.every((t) => t.entries.every((e) => e.combat || e.saves || e.attributes || e.note)),
  'an entry with no bonuses and no note is a level that does nothing');

// p.347: the number of attacks a style starts with. The Assassin's three is
// the one that differs, and is the reason this is data rather than a constant.
const startsWith = Object.fromEntries(parsed.map((t) =>
  [t.name.replace('Hand to Hand: ', ''), t.entries[0].combat?.attacks_base]));
check('each states the attacks it starts with',
  Object.values(startsWith).every((v) => typeof v === 'number'), JSON.stringify(startsWith));
check('the Assassin starts with three and the rest with four',
  startsWith.Assassin === 3 && ['Basic', 'Expert', 'Martial Arts', 'Commando']
    .every((k) => startsWith[k] === 4), JSON.stringify(startsWith));
check('attacks_base appears at level 1 only',
  parsed.every((t) => t.entries.slice(1).every((e) => e.combat?.attacks_base === undefined)),
  'a later attacks_base would silently reset the count');

// "ALL bonuses are accumulative" (p.347).
const expert = h2h.find((r) => r.name.endsWith('Expert'));
check('a schedule accumulates rather than replacing',
  levelGrants(expert.level_bonuses, 5).length === 5
  && levelGrants(expert.level_bonuses, 15).length === 15,
  levelGrants(expert.level_bonuses, 5).length);
check('and grants nothing above the character level',
  levelGrants(expert.level_bonuses, 3).every((e) => e.level <= 3));

// A caller that cannot say the level must not be handed level 1 for free.
check('an unknown level grants nothing at all',
  levelGrants(expert.level_bonuses, null).length === 0
  && bonusesFromSkills([expert]) === undefined,
  JSON.stringify(bonusesFromSkills([expert])));

// The Expert's totals, counted off the book by hand: four attacks at level 1
// and one more at each of 4, 9 and 14; parry +3 at 2 and +2 at 12.
const at = (row, lvl) => bonusesFromSkills([row], lvl).combat;
check('an Expert fights at four attacks at level 1', at(expert, 1).attacks_base === 4
  && (at(expert, 1).attacks ?? 0) === 0, JSON.stringify(at(expert, 1)));
check('and at seven by level 15', (at(expert, 15).attacks ?? 0) + at(expert, 15).attacks_base === 7,
  JSON.stringify(at(expert, 15)));
check('and carries +5 parry by level 15', at(expert, 15).parry === 5, at(expert, 15).parry);
check('and only +3 parry at level 11', at(expert, 11).parry === 3, at(expert, 11).parry);

// Two styles must not stack into eight attacks.
const two = bonusesFromSkills([expert, h2h.find((r) => r.name.endsWith('Assassin'))], 1);
check('two fighting styles take the better start, not the sum',
  two.combat.attacks_base === 4, two.combat.attacks_base);

// ...and neither may a CLASS and its style. A class's attacks_base reaches the
// skills' through sumBonusGroups (composeClass, and the wizard's
// skillBonusClass), which summed every number it met until 2026-09-25: a class
// stating five attacks with Hand to Hand: Expert fought at nine. The same
// function joins a race to an occupation, which the frontmatter reference has
// always said takes the higher.
{
  const assassin = h2h.find((r) => r.name.endsWith('Assassin'));
  const withClass = (n, row) => composeClass({
    rcc: { id: 'x', name: 'X', bonuses: { combat: { attacks_base: n, strike: 1 } } },
    character: { level: 1 }, skillRows: [row] }).bonuses.combat;
  const four = withClass(4, assassin);
  check('a class stating four attacks with Assassin fights at four, not seven',
    four.attacks_base === 4 && four.strike === 1 + (at(assassin, 1).strike ?? 0), JSON.stringify(four));
  check('and a class stating two with Expert fights at the Expert\'s four',
    withClass(2, expert).attacks_base === 4, withClass(2, expert).attacks_base);
  const both = combineClasses({ name: 'R', bonuses: { combat: { attacks_base: 3 } } },
    { name: 'O', bonuses: { combat: { attacks_base: 5, strike: 1 } } }).bonuses.combat;
  check('a race and an occupation both stating attacks take the higher',
    both.attacks_base === 5 && both.strike === 1, JSON.stringify(both));
}

// And a class whose book says the style adds NO attacks - "Do not add the
// melee round attacks from the hand to hand combat skill, only use it for
// bonuses and fighting techniques" (Underseas p.52) - keeps its own count at
// every level, and keeps everything else the style grants.
{
  const biform = { id: 'b', name: 'B', ignores_style_attacks: true,
    bonuses: { combat: { attacks_base: 3 }, at_level: [{ level: 4, combat: { attacks: 1 } }] } };
  const boxing = { name: 'Boxing', bonuses: { combat: { attacks: 1 } } };
  const comp = (lvl, rows) => composeClass({ rcc: biform, character: { level: lvl }, skillRows: rows }).bonuses.combat;
  const l1 = comp(1, [expert]);
  check('a class that ignores style attacks keeps its own three beside Expert',
    l1.attacks_base === 3 && !l1.attacks, JSON.stringify(l1));
  check('and gains none of the Expert\'s attacks by level 15',
    !comp(15, [expert]).attacks && comp(15, [expert]).attacks_base === 3, JSON.stringify(comp(15, [expert])));
  check('while the style\'s other bonuses still land',
    comp(15, [expert]).parry === at(expert, 15).parry, JSON.stringify(comp(15, [expert])));
  check('and a skill that is not a style still adds its attack',
    comp(1, [expert, boxing]).attacks === 1, JSON.stringify(comp(1, [expert, boxing])));
  const job = combineClasses({ name: 'R', bonuses: { combat: { attacks_base: 3 } } },
    { name: 'O', ignores_style_attacks: true, bonuses: {} });
  check('an occupation\'s flag survives the join with a race', job.ignores_style_attacks === true);
  check('and the validator refuses the flag without attacks of the class\'s own',
    parseClassMarkdown('---\nid: x\nname: X\nsystem: rifts\nsource_book: B p.1\ncategory: rcc\nignores_style_attacks: true\n---\n')
      .errors.some((e) => e.startsWith('ignores_style_attacks needs')));
}

// A Dead Reign character with NO style fights by the book's own schedule
// (Dead Reign p.176): 1 attack and 2 non-combat melee actions at level 1, +1
// attack, +1 dodge and +1 action at 3, +2 actions at 6, +1 attack and +1
// action at 9. Any style replaces it, and another game keeps derive.js's two.
{
  const dr = { id: 'dr', name: 'DR', system: 'dead-reign', bonuses: {} };
  const boxing = { name: 'Boxing', bonuses: { combat: { attacks: 1 } } };
  const want = { 1: [1, 0, 2], 3: [2, 1, 3], 6: [2, 1, 5], 9: [3, 1, 6], 15: [3, 1, 6] };
  for (const [lvl, [atk, dodge, acts]] of Object.entries(want)) {
    const c = bonusesFromSkills([boxing], Number(lvl), dr)?.combat || {};
    check(`Dead Reign with no style at level ${lvl}: ${atk} attacks, +${dodge} dodge, ${acts} non-combat actions (p.176)`,
      c.attacks_base === atk && (c.dodge || 0) === dodge && c.non_combat_actions === acts && c.attacks === 1,
      JSON.stringify(c));
  }
  check('and with no skills at all, still the schedule',
    bonusesFromSkills([], 1, dr)?.combat?.attacks_base === 1, JSON.stringify(bonusesFromSkills([], 1, dr)));
  const withExpert = bonusesFromSkills([expert], 9, dr).combat;
  check('a Dead Reign character holding a style fights at the style, with no actions line',
    withExpert.attacks_base === 4 && withExpert.non_combat_actions === undefined
      && JSON.stringify(withExpert) === JSON.stringify(bonusesFromSkills([expert], 9).combat),
    JSON.stringify(withExpert));
  for (const system of ['rifts', 'heroes-unlimited', 'nightbane']) {
    const other = bonusesFromSkills([boxing], 9, { ...dr, system });
    check(`a ${system} character with no style is untouched`,
      JSON.stringify(other) === JSON.stringify(bonusesFromSkills([boxing], 9)), JSON.stringify(other));
  }
  const composed = composeClass({ rcc: dr, character: { level: 3 }, skillRows: [] }).bonuses?.combat || {};
  check('and composeClass carries it to the sheet',
    composed.attacks_base === 2 && composed.non_combat_actions === 3, JSON.stringify(composed));
}

// Splicers prints the same schedule (p.214, "Characters with No Hand to Hand
// Combat Skill"): the extra attacks at 3 and 9, the extra actions at 3, 6 and
// 9. Its p.210 prose says "levels 1, 6, and 12" instead; the table wins
// (ruling 2026-12-20), so level 12 adds nothing.
{
  const sp = { id: 'sp', name: 'SP', system: 'splicers', bonuses: {} };
  const want = { 1: [1, 0, 2], 3: [2, 1, 3], 6: [2, 1, 5], 9: [3, 1, 6], 12: [3, 1, 6] };
  for (const [lvl, [atk, dodge, acts]] of Object.entries(want)) {
    const c = bonusesFromSkills([], Number(lvl), sp)?.combat || {};
    check(`Splicers with no style at level ${lvl}: ${atk} attacks, +${dodge} dodge, ${acts} non-combat actions (p.214)`,
      c.attacks_base === atk && (c.dodge || 0) === dodge && c.non_combat_actions === acts,
      JSON.stringify(c));
  }
  const withExpert = bonusesFromSkills([expert], 9, sp).combat;
  check('a Splicers character holding a style fights at the style, with no actions line',
    withExpert.attacks_base === 4 && withExpert.non_combat_actions === undefined, JSON.stringify(withExpert));
}

// ...and everything ELSE about two styles did stack - strike, parry, dodge and
// damage were summed, because only attacks_base takes the larger. A character
// holds ONE style (js/hand-to-hand.js): a class grants Basic or Expert, and the
// book lets the player CHANGE it to a better one, not add one.
check('every Hand to Hand table is a name the one-style rule recognises',
  parsed.every((t) => isHandToHand(t.name)), parsed.map((t) => t.name).join(', '));
check('and nothing else is', !isHandToHand('Boxing') && !isHandToHand('W.P. Sword')
  && !isHandToHand('Wrestling') && !isHandToHand('') && !isHandToHand(null));
{
  const occ = (name) => ({ name, type: 'occ' });
  const swim = { name: 'Swimming', type: 'related' };
  const one = [occ('Hand to Hand: Basic'), swim];
  check('a list with one style comes back untouched', oneHandToHand(one).skills === one
    && oneHandToHand(one).dropped.length === 0);
  const up = oneHandToHand([occ('Hand to Hand: Basic'), swim, { name: 'Hand to Hand: Expert', type: 'related' }]);
  check('a chosen style replaces the one the class granted',
    up.kept.name === 'Hand to Hand: Expert' && up.dropped.map((d) => d.name).join() === 'Hand to Hand: Basic'
    && up.skills.map((s) => s.name).join() === 'Swimming,Hand to Hand: Expert',
    JSON.stringify(up.skills.map((s) => s.name)));
  // The order the wizard emits rows in is fixed, and a program row comes AFTER
  // the related picks - so "the last row wins" alone would let a program's
  // grant overrule the style the player deliberately spent a pick on.
  const late = oneHandToHand([{ name: 'Hand to Hand: Martial Arts', type: 'related' },
    { name: 'Hand to Hand: Basic', type: 'program' }]);
  check('a chosen style beats a granted one even when the grant comes later',
    late.kept.name === 'Hand to Hand: Martial Arts', late.kept.name);
  const again = oneHandToHand([{ name: 'Hand to Hand: Expert', type: 'related' },
    { name: 'Hand to Hand: Commando', type: 'related', gained_at_level: 4 }]);
  check('and of two chosen styles the later pick stands',
    again.kept.name === 'Hand to Hand: Commando' && again.skills.length === 1, again.kept.name);
  // The point of all of it: the numbers.
  const held = oneHandToHand([{ ...expert, type: 'occ' },
    { ...h2h.find((r) => r.name.endsWith('Commando')), type: 'related' }]).skills;
  const alone = bonusesFromSkills([h2h.find((r) => r.name.endsWith('Commando'))], 5);
  check('so a Commando who was granted Expert fights as a Commando, not as both',
    JSON.stringify(bonusesFromSkills(held, 5)) === JSON.stringify(alone),
    JSON.stringify(bonusesFromSkills(held, 5)?.combat));
  check('the prompt names both styles and says whose the old one was',
    /Hand to Hand: Basic, granted by the class/.test(replacePrompt('Hand to Hand: Basic', 'Hand to Hand: Expert', true))
    && !/granted by the class/.test(replacePrompt('Hand to Hand: Basic', 'Hand to Hand: Expert', false)));

  // Every route a second style can arrive by has to go through the rule, and
  // they are separate functions in three files.
  const src = (f) => readFileSync(f.startsWith('functions') ? join(repoRoot, f) : appPath(f), 'utf8');
  const fnOf = (text, name) => {
    const at = text.indexOf(`function ${name}(`);
    return at < 0 ? '' : text.slice(at, text.indexOf('\n}', at));
  };
  const app = src('app.js');
  for (const name of ['toggleSkill', 'toggleGroupPick', 'setLevelPick']) {
    check(`${name} asks before a Hand to Hand style is replaced`,
      fnOf(app, name).includes('makeRoomForHandToHand'));
  }
  check('the wizard asks with the confirm dialog, and waits for the answer',
    /await window\.confirmDialog\(/.test(fnOf(app, 'makeRoomForHandToHand')));
  for (const name of ['toggleSkill', 'toggleGroupPick', 'setLevelPick']) {
    check(`${name} awaits that answer before it changes the list`,
      /await makeRoomForHandToHand\(/.test(fnOf(app, name)));
  }
  // The level-one rows are js/wizard-rules.js's, so they are run: a granted
  // Expert replaced by a chosen Martial Arts is on the class and not on the
  // character. skillsPayload's level-up half is still app.js's, and read.
  const levelOne = (() => {
    const st = { cls: { skills: { occ_skills: [{ name: 'Hand to Hand: Expert' }] } },
      groupPicks: {}, related: ['Hand to Hand: Martial Arts'], secondary: [], attrs: {} };
    const catalog = new Map([['Hand to Hand: Martial Arts', { name: 'Hand to Hand: Martial Arts', category: 'Physical' }]]);
    return skillsAtLevelOne(st, { skillByName: () => catalog,
      replaced: new Map([['hand to hand: expert', 'Hand to Hand: Martial Arts']]), iq: 0,
      psiClass: () => st.cls, resolveSkill: () => ({ base: 0, per_level: 0 }),
      programSkills: () => [], pairedWith: () => '' }).map((r) => r.name);
  })();
  check('the saved skills leave the replaced style out',
    JSON.stringify(levelOne) === '["Hand to Hand: Martial Arts"]'
    && fnOf(app, 'skillsAtLevelOne').includes('const replaced = handToHandReplaced();')
    && fnOf(app, 'skillsPayload').includes('replaced.has'), JSON.stringify(levelOne));
  check('and so do the bonuses the wizard previews',
    fnOf(app, 'skillBonusClass').includes('handToHandReplaced'));
  check('the sheet asks too, on both of its pickers',
    /await window\.confirmDialog\(/.test(fnOf(src('sheet.js'), 'setSkillPick'))
    && src('sheet.js').includes('onchange="setSkillPick('));
  check('and loads the rule it asks with', src('sheet.html').includes('js/hand-to-hand.js'));
  const base = 'functions/api/character-creator/';
  for (const f of ['characters/[id]/picks.js', 'characters/[id]/level-confirm.js']) {
    const text = src(base + f);
    check(`${f} merges picks through the rule, not concat`,
      text.includes('mergePicked(') && !/skills\.concat\(picked/.test(text));
    // The price is the CLASS's, so an endpoint that stops handing the class
    // over charges one pick for everything - and claims by `spent`, because a
    // three-pick style is one row.
    check(`${f} hands resolvePicks the class, and claims what was SPENT`,
      /resolvePicks\(env, \{[\s\S]*?\n\s+cls,\r?\n/.test(text) && text.includes('picked.spent')
      && !/(claimPlan|claimStatements|remainingGrants)\([^)]*picked\.skills\.length/.test(text));
  }

  // THE PRICE. `skills.hand_to_hand`, in related-skill picks.
  const priced = (block) => ({ name: 'T', skills: { hand_to_hand: block } });
  const llw = priced({ costs: { expert: 1, martial_arts: 2, assassin: 0 }, conditions: { assassin: 'evil alignment' } });
  const MA = 'Hand to Hand: Martial Arts';
  check('a style keys as the name after the prefix', styleKey(MA) === 'martial_arts'
    && styleKey('Hand to Hand: Expert') === 'expert' && styleKey('hand to hand:  Commando ') === 'commando');
  check('a class with no block states no price, which is not the same as not offering',
    handToHandCost({ skills: {} }, MA) === undefined && handToHandCost(null, MA) === undefined);
  check('a listed style costs what the class says, and 0 is a price',
    handToHandCost(llw, MA) === 2 && handToHandCost(llw, 'Hand to Hand: Assassin') === 0);
  check('an unlisted style is not offered, and costs: {} offers nothing',
    handToHandCost(llw, 'Hand to Hand: Commando') === null
    && handToHandCost(priced({ costs: {} }), 'Hand to Hand: Expert') === null);
  check('a creation-only class offers nothing afterwards',
    handToHandCost(priced({ costs: { martial_arts: 2 }, creation_only: true }), MA) === 2
    && handToHandCost(priced({ costs: { martial_arts: 2 }, creation_only: true }), MA, { atCreation: false }) === null);
  check('the surcharge is the price less the row it sits in',
    handToHandSurcharge(llw, [{ name: MA, type: 'related' }, { name: 'Swimming', type: 'related' }]) === 1
    && handToHandSurcharge(llw, [{ name: 'Hand to Hand: Assassin', type: 'related' }]) === -1
    && handToHandSurcharge(llw, [{ name: 'Hand to Hand: Expert', type: 'related' }]) === 0);
  check('a GRANTED style, an unoffered one and an unpriced class all charge nothing extra',
    handToHandSurcharge(llw, [{ name: MA, type: 'occ' }]) === 0
    && handToHandSurcharge(llw, [{ name: 'Hand to Hand: Commando', type: 'related' }]) === 0
    && handToHandSurcharge({ skills: {} }, [{ name: MA, type: 'related' }]) === 0);
  check('the condition is the book\'s words', handToHandCondition(llw, 'Hand to Hand: Assassin') === 'evil alignment'
    && handToHandCondition(llw, MA) === '');
  check('and the prompt states the price and the condition',
    /price for Hand to Hand: Assassin: free/.test(replacePrompt('Hand to Hand: Basic', 'Hand to Hand: Assassin', true, { cost: 0, condition: 'evil alignment' }))
    && /condition: evil alignment/.test(replacePrompt('a', 'b', true, { cost: 0, condition: 'evil alignment' }))
    && /3 related skill picks/.test(replacePrompt('a', 'b', true, { cost: 3 })));

  // MAY THE ROW BE TICKED, AND WHY NOT (handToHandBlock). The Skills step
  // worked this out inline until 2026-10-12; these are that arithmetic's cases.
  const EX = 'Hand to Hand: Expert';
  const blk = (cls, name, at) => { const b = handToHandBlock(cls, name, at); return `${b.blocked}|${b.reason}|${b.price}|${b.condition}`; };
  check('a style the class sells, with the picks to pay for it, is open and carries its price',
    blk(llw, MA, { kind: 'related', left: 2 }) === 'false||2|');
  check('a price above the picks left is too dear, and a price of exactly what is left is not',
    blk(llw, MA, { left: 1 }) === 'true|too_dear|2|' && blk(llw, MA, { left: 2 }) === 'false||2|');
  check('a free change is open on a list with nothing left, and rides its condition',
    blk(llw, 'Hand to Hand: Assassin', { left: 0 }) === 'false||0|evil alignment');
  check('a style the price list leaves out is not offered, and costs: {} offers none',
    blk(llw, 'Hand to Hand: Commando', { left: 5 }) === 'true|not_offered|null|'
    && blk(priced({ costs: {} }), EX, { left: 5 }) === 'true|not_offered|null|');
  check('a priced class sells no style from the secondary list, whatever is left',
    blk(llw, EX, { kind: 'secondary', left: 5 }) === 'true|wrong_list|1|'
    && blk(llw, 'Hand to Hand: Commando', { kind: 'secondary', left: 5 }) === 'true|wrong_list|null|');
  check('a ticked row is never blocked, and one on the wrong list keeps its reason',
    blk(llw, EX, { kind: 'secondary', on: true, left: 0 }) === 'false|wrong_list|1|'
    && blk(llw, MA, { on: true, left: 0 }) === 'false||2|'
    && blk(llw, 'Hand to Hand: Commando', { on: true, left: 0 }) === 'false||null|');
  check('a class with no block sells any style for the one pick, on either list',
    blk({ skills: {} }, MA, { kind: 'secondary', left: 1 }) === 'false||undefined|'
    && blk({ skills: {} }, MA, { left: 0 }) === 'true|full|undefined|');
  check('a plain skill is asked the same question: full at nothing left, open otherwise',
    blk(llw, 'Swimming', { left: 0 }) === 'true|full|undefined|'
    && blk(llw, 'Swimming', { kind: 'secondary', left: 1 }) === 'false||undefined|');
  check('held is the first reason given, and blocks whatever else is true',
    blk(llw, MA, { held: true, left: 9 }) === 'true|held|2|'
    && blk(llw, EX, { kind: 'secondary', held: true, left: 9 }) === 'true|held|1|');
  check('asked with nothing about the row, it is a related row with picks to spare',
    blk(llw, MA) === 'false||2|' && blk(null, 'Swimming') === 'false||undefined|');
  check('the sheet\'s mirror carries it', globalThis.handToHand.handToHandBlock === handToHandBlock);

  // The parser refuses what would be READ WRONG rather than merely look odd.
  const withBlock = (line) => parseClassMarkdown([
    '---', 'id: t', 'name: T', 'system: rifts', 'source_book: b', 'category: occ',
    'skills:', '  ' + line, '  occ_skills:', '    - { name: "Hand to Hand: Basic", base: 0, per_level: 0 }',
    '---', '', '## Lore', '', 'x', ''].join(String.fromCharCode(10)));
  const good = withBlock('hand_to_hand: { costs: { expert: 1, martial_arts: 2 }, conditions: { martial_arts: "x" }, creation_only: true }');
  check('a price block parses, nested and on one line', good.errors.length === 0
    && good.data.skills.hand_to_hand.costs.martial_arts === 2
    && good.data.skills.hand_to_hand.creation_only === true, JSON.stringify(good.errors));
  check('costs: {} parses as a class that sells nothing',
    withBlock('hand_to_hand: { costs: {} }').errors.length === 0
    && handToHandCost(withBlock('hand_to_hand: { costs: {} }').data, MA) === null);
  // The frontmatter parser keeps the quotes on a quoted KEY, so this block
  // would parse, validate nowhere else, and offer NOTHING - silently.
  check('a quoted style key is refused, because it keeps its quotes and would match nothing',
    withBlock('hand_to_hand: { costs: { "Hand to Hand: Expert": 1 } }').errors.length > 0);
  check('a fractional or negative price is refused',
    withBlock('hand_to_hand: { costs: { expert: 1.5 } }').errors.length > 0
    && withBlock('hand_to_hand: { costs: { expert: -1 } }').errors.length > 0);
  check('a condition on a style the class does not price is refused',
    withBlock('hand_to_hand: { costs: { expert: 1 }, conditions: { assassin: "evil alignment" } }').errors.length > 0);
  check('a block with no costs, or a key nothing reads, is refused',
    withBlock('hand_to_hand: { conditions: {} }').errors.length > 0
    && withBlock('hand_to_hand: { costs: {}, price: 2 }').errors.length > 0);

  // combineClasses rebuilds `skills` from the RACE and carries an occupation's
  // blocks by name. Nearly every price list is on an O.C.C., so without the
  // carry the feature does nothing for a race + occupation pair - silently.
  const race = { id: 'r', name: 'R', category: 'rcc', skills: { occ_skills: [] } };
  const job = { id: 'o', name: 'O', category: 'occ', skills: { occ_skills: [], hand_to_hand: { costs: { expert: 1 } } } };
  check('an occupation\'s price list survives being combined with a race',
    handToHandCost(combineClasses(race, job), 'Hand to Hand: Expert') === 1,
    JSON.stringify(combineClasses(race, job)?.skills));
  // A race's own is NOT the fallback (Nate, 2026-10-12, the aside under
  // BOOK-INGEST-AUDIT.md F114): an occupation that states none leaves the pair
  // with none, and only a race played with no occupation keeps its list.
  const pricedRace = { ...race, skills: { ...race.skills, hand_to_hand: { costs: { expert: 3 } } } };
  check('and a race\'s own is not lent to an occupation that states none',
    handToHandCost(combineClasses(pricedRace, { ...job, skills: { occ_skills: [] } }), 'Hand to Hand: Expert') === undefined,
    JSON.stringify(combineClasses(pricedRace, { ...job, skills: { occ_skills: [] } })?.skills?.hand_to_hand));
  check('while a race played with no occupation keeps its own',
    handToHandCost(combineClasses(pricedRace, null), 'Hand to Hand: Expert') === 3);

  // The wizard and the sheet.
  check('the Skills step charges the price against the related allowance',
    // The surcharge is worked out in renderSkills and the per-row price in the
    // pick list it hands that context to, since the step was split (2026-10-10).
    // The pick list asks js/hand-to-hand.js for the price and the verdict in
    // one call (2026-10-12) and works neither out itself.
    fnOf(app, 'renderSkills').includes('handToHandSurcharge')
    && fnOf(app, 'skillPickListFor').includes('handToHandBlock(effective, s.name, { kind, on, held, left })')
    && !/handToHandCost|price === null|price > left/.test(fnOf(app, 'skillPickListFor')));
  check('the Advancement step offers only one-pick styles',
    fnOf(app, 'skillPickBlock').includes('handToHandCost(psiClass()'));
  check('the sheet prices a pick after creation',
    fnOf(src('sheet.js'), 'setSkillPick').includes('atCreation: false'));
  check('the validator reports the price and never enforces it',
    /rule: 'hand_to_hand_cost'/.test(src(base + '_lib/validate-character.js'))
    && !/violations\.push\(\{ rule: 'hand_to_hand/.test(src(base + '_lib/validate-character.js')));
  check('class-check knows the key, or every priced class would report it unmodelled',
    KNOWN_SKILL_KEYS.has('hand_to_hand'));
}

// The notes are the bulk of what the tables say.
const notes = skillLevelNotes([expert], 7);
check('the plain-text half is returned in level order',
  notes.length > 0 && notes.every((n, i) => i === 0 || n.level >= notes[i - 1].level),
  notes.length);
check('and stops at the character level', notes.every((n) => n.level <= 7));
check('and names the skill it came from', notes.every((n) => n.skill === expert.name));

// A conditional bonus must never become an unconditional number — the Assassin's
// gun and thrown-weapon bonuses are the ones that would go wrong.
const assassin = parsed.find((t) => t.name.endsWith('Assassin'));
const conditional = assassin.entries.filter((e) => /with guns|thrown weapon/i.test(e.note || ''));
check('the Assassin\'s weapon-specific bonuses stay in the note',
  conditional.length >= 3, conditional.length);

// derive.js has to know the keys, or a bonus is computed and never shown.
const sheetSrc = readFileSync(appPath('sheet.js'), 'utf8');
const usedKeys = new Set();
for (const t of parsed) {
  for (const e of t.entries) for (const k of Object.keys(e.combat || {})) usedKeys.add(k);
}
usedKeys.delete('attacks_base');
const unshown = [...usedKeys].filter((k) => !sheetSrc.includes("'" + k + "'"));
check('every combat key a schedule grants has a field on the sheet',
  unshown.length === 0, unshown.join(', ') + ' — computed but never displayed');

// ---------- 3. Weapon Proficiencies ----------
section('Weapon Proficiencies (p.326-329)');

// A W.P. grants its bonuses only "whenever that particular type of weapon is
// used" (p.326). That single sentence is the whole reason `applies_when`
// exists, and the failure it prevents is silent: a character with five W.P.s
// swinging their bare fists at +5 to strike looks like a good roll, not a bug.
const wpSql = readFileSync(join(appDir, 'db', 'add-wp-level-bonuses.sql'), 'utf8');
const wp = [...wpSql.matchAll(/UPDATE skills SET level_bonuses = '(\[.*?\])'\s*\n\s*WHERE name = '([^']+)';/g)]
  .map((m) => ({ name: m[2], level_bonuses: m[1].replace(/''/g, "'") }));
check('the W.P. data script covers 25 proficiencies', wp.length === 25, wp.length);
check('and every one of them is a W.P.', wp.every((r) => r.name.startsWith('W.P. ')),
  wp.filter((r) => !r.name.startsWith('W.P. ')).map((r) => r.name).join(', '));

// THE check. Every entry that carries numbers must also carry a condition.
const leaks = [];
for (const r of wp) {
  for (const e of JSON.parse(r.level_bonuses)) {
    const numeric = e.combat || e.saves || e.attributes;
    if (numeric && !e.applies_when) leaks.push(r.name + ' L' + e.level);
  }
}
check('no W.P. grants a bonus that applies with bare hands', leaks.length === 0,
  leaks.join(', ') + ' — an entry with numbers and no applies_when');

// The same statement from the other end: whatever the totals are, none of
// them may reach the block derive.js adds to a character's combat numbers.
check('all 25 together contribute nothing unconditional',
  bonusesFromSkills(wp, 15) === undefined, JSON.stringify(bonusesFromSkills(wp, 15)));

// ...and are not simply lost instead.
const wpConditional = skillConditionalBonuses(wp, 15);
check('but do come back as weapon bonuses', wpConditional.length >= 25, wpConditional.length);
check('each naming the weapon it needs',
  wpConditional.every((c) => c.applies_when && c.skill),
  'a bonus with no condition cannot be shown honestly');

// Counted off the page by hand: W.P. Sword is +1 to strike at levels 1, 3, 6,
// 9, 12 and 15, and +1 to parry at 2, 4, 7, 10 and 13.
const sword = wp.find((r) => r.name === 'W.P. Sword');
const swordAt = (lvl) => skillConditionalBonuses([sword], lvl)
  .find((c) => c.applies_when === 'with a sword')?.combat || {};
check('a 15th level swordsman is +6 to strike and +5 to parry with a sword',
  swordAt(15).strike === 6 && swordAt(15).parry === 5, JSON.stringify(swordAt(15)));
check('and only +2 / +2 at level 5',
  swordAt(5).strike === 2 && swordAt(5).parry === 2, JSON.stringify(swordAt(5)));

// A sword swung and a sword thrown are different bonuses, and the book lists
// them apart. Collapsing them would quietly add a throwing bonus to melee.
const swordConds = skillConditionalBonuses([sword], 15).map((c) => c.applies_when);
check('one skill can carry more than one condition',
  new Set(swordConds).size === 2, swordConds.join(' / '));

// The modern W.P.s are flat strike ladders; W.P. Handguns is +1 at 2, 4, 6,
// 8, 10, 12 and 14, so a 14th level shooter is +7.
const guns = wp.find((r) => r.name === 'W.P. Handguns');
check('a 14th level shooter is +7 to strike with a handgun',
  skillConditionalBonuses([guns], 14)[0]?.combat?.strike === 7,
  JSON.stringify(skillConditionalBonuses([guns], 14)));

// Every label the sheet needs, or a bonus is totalled and shown as a raw key.
const wpKeys = new Set();
for (const c of wpConditional) for (const k of Object.keys(c.combat)) wpKeys.add(k);
const unlabelled = [...wpKeys].filter((k) => !sheetSrc.includes(k + ':'));
check('every weapon bonus key has a short label on the sheet',
  unlabelled.length === 0, unlabelled.join(', ') + ' — missing from WP_LABELS');

// An energy weapon's aimed and burst bonuses are level-INDEPENDENT and stack
// with its level ladder, so they are separate conditions. Folded into one, an
// aimed shot would lose the +3 or a burst would gain it.
const ep = wp.find((r) => r.name === 'W.P. Energy Rifle');
const epConds = skillConditionalBonuses([ep], 13);
check('an energy weapon separates aimed, burst and plain fire',
  epConds.length === 3, epConds.map((c) => c.applies_when).join(' / '));
check('an aimed shot is +3 from level 1',
  epConds.find((c) => c.applies_when === 'taking an aimed shot')?.combat.strike === 3,
  JSON.stringify(epConds));
check('and the level ladder reaches +4 by level 13',
  epConds.find((c) => c.applies_when === 'with an energy rifle')?.combat.strike === 4,
  JSON.stringify(epConds));
check('with nothing at level 3, before the ladder starts',
  !skillConditionalBonuses([ep], 3).some((c) => c.applies_when === 'with an energy rifle'),
  JSON.stringify(skillConditionalBonuses([ep], 3)));

// The four W.P.s that were nearly merged away as older-edition duplicates.
// They are not duplicates: each carries its own bonuses, and the Revolver's
// aimed shot is +4 where every other modern handgun proficiency gives +3.
// Merging would have deleted that difference from every character holding it,
// silently and with nothing left to recover it from — so it is pinned here.
const restSql = readFileSync(join(appDir, 'db', 'backfill-blank-skills.sql'), 'utf8');
const rest = [...restSql.matchAll(/UPDATE skills SET level_bonuses = '(\[.*?\])'(?:,\s*\n\s*source_book = '[^']*')?\s*\n\s*WHERE name = '([^']+)';/g)]
  .map((m) => ({ name: m[2], level_bonuses: m[1].replace(/''/g, "'") }));
check('the remaining four W.P.s are filled in', rest.length === 4, rest.map((r) => r.name).join(', '));

const aimed = (name) => skillConditionalBonuses([rest.find((r) => r.name === name)], 1)
  .find((c) => c.applies_when === 'taking an aimed shot')?.combat.strike;
check('the Revolver keeps its +4 aimed shot', aimed('W.P. Revolver') === 4, aimed('W.P. Revolver'));
check('and the other two stay at +3',
  aimed('W.P. Automatic Pistol') === 3
  && aimed('W.P. Automatic and Semi-automatic Rifles') === 3,
  aimed('W.P. Automatic Pistol') + ' / ' + aimed('W.P. Automatic and Semi-automatic Rifles'));
// So the Revolver is NOT interchangeable with the others: 4 is not 3. If the
// two checks above ever agree, the merge that was called off has happened by
// accident.

check('these four leak nothing unconditional either',
  bonusesFromSkills(rest, 15) === undefined, JSON.stringify(bonusesFromSkills(rest, 15)));

// W.P. Rope's entangle and disarm are flat rather than a ladder, and it comes
// from New West — the bulk RUE import had stamped its own page range on it.
const rope = skillConditionalBonuses([rest.find((r) => r.name === 'W.P. Rope')], 15)[0];
check('W.P. Rope is +5 strike by level 15, with flat entangle and disarm',
  rope?.combat.strike === 5 && rope?.combat.entangle === 1 && rope?.combat.disarm === 1,
  JSON.stringify(rope));
check('and is credited to Rifts New West rather than the core book',
  restSql.includes("source_book = 'Rifts New West'"),
  'the RUE bulk import stamped a page range on a skill from another book');

// The two language rows are percentile, not schedules, so they are checked as
// text in the script rather than through the bonus path.
check('Literacy: Dragonese/Elven is set to 30% +5%',
  restSql.includes('SET base = 30, per_level = 5'));
check('Language: All (magical) records that it is not a purchasable skill',
  restSql.includes('base = 98') && restSql.includes('NOT a purchasable skill'),
  'a 0/0 row reads as unfilled; this one is an ability line');

// The two skills whose entry is prose only — Paired Weapons and Quick Draw,
// whose bonus scales with P.P. rather than level — must still say something.
for (const name of ['W.P. Paired Weapons', 'W.P. Quick Draw']) {
  const row = wp.find((r) => r.name === name);
  check(name + ' carries its rules as a note',
    skillLevelNotes([row], 1).length === 1, JSON.stringify(row?.level_bonuses)?.slice(0, 80));
}

// ---------- 4. Spell descriptions ----------
section('Spell descriptions');

// 23 spells carried a name, a level and a P.P.E. cost but no text, because
// they came in with the seed rather than through the PDF importers. They are
// not obscure — seventeen are levels 1-3, and Armor of Ithan and Energy Bolt
// are cast constantly.
const spellSql = readFileSync(join(appDir, 'db', 'backfill-spell-descriptions.sql'), 'utf8');
const spellUpdates = spellSql.match(/UPDATE spells SET /g) || [];
check('the spell backfill covers 23 spells', spellUpdates.length === 23, spellUpdates.length);

// The costs were verified against the stored ones BEFORE this was written and
// all 23 matched, so the script has no business touching them. A backfill that
// quietly rewrote a P.P.E. cost would be far worse than the missing text it
// set out to fix, and would look like nothing at all.
check('and changes no P.P.E. cost', !/\bppe\s*=/.test(spellSql),
  'this script may only write description, damage and duration');

// Guarded on the description still being empty, so a re-run cannot overwrite
// anything edited by hand afterwards.
const guards = spellSql.split('UPDATE spells SET ').slice(1)
  .filter((chunk) => chunk.includes("description IS NULL OR description = ''"));
check('every spell update refuses to overwrite existing text',
  guards.length === 23, guards.length + ' of 23 are guarded');

// Only the two the source states outright.
check('damage and duration are set only where the source gives them',
  (spellSql.match(/damage = /g) || []).length === 1
  && (spellSql.match(/duration = /g) || []).length === 1,
  'Energy Bolt and Breathe Without Air are the only two');

// ---------- 5. Structural gear rows ----------
section('Structural gear rows');

// Twelve of the gear stubs were not unfilled items but the wrong SHAPE: seven
// choices ("Air Filter Or Gas Mask") and five bundles ("Wooden Stake And
// Mallet"). The importer made one catalog row out of a book line naming two
// things, so the character held a single object that does not exist instead of
// two that do. No amount of book-reading fixes that.
const gearFix = readFileSync(join(appDir, 'db', 'fix-structural-gear-rows.sql'), 'utf8');
const structural = ['air-filter-and-gas-mask', 'air-filter-or-gas-mask', 'camouflage-fatigues-and-armor', 'flint-and-charcoal', 'military-fatigues-and-dress-uniform', 'note-or-sketch-pad', 'pen-or-pencil', 'robe-or-cape', 'sunglasses-or-tinted-goggles', 'tinted-goggles-or-sunglasses', 'traveling-robe-or-cloak-with-hood', 'wooden-stake-and-mallet'];
const unhandled = structural.filter((slug) => !gearFix.includes(slug));
check('every structural gear row is handled', unhandled.length === 0, unhandled.join(', '));

// The one that nearly went wrong. The five classes granting stakes say
// "qty: 6" - six stakes and ONE mallet - so an even split would have handed
// out five mallets nobody has. The first draft hard-coded qty 1 on both sides,
// matched nothing, and was caught only because the script reports what it left
// behind.
check('the stake and mallet bundle splits 6 and 1, not 6 and 6',
  gearFix.includes('"wooden-stake", qty: 6')
  && gearFix.includes('"small-mallet", qty: 1')
  && !gearFix.includes('"small-mallet", qty: 6'),
  'six mallets is not what the book grants');

// A rewrite pointing at slugs that do not exist is strictly worse than the row
// it replaced, so every one is conditional on its own options being present.
const rewrites = gearFix.split('UPDATE imported_classes').slice(1);
const blindRewrites = rewrites.filter((r) =>
  !r.includes('FROM gear WHERE slug IN') && !r.includes('EXISTS (SELECT 1 FROM gear'));
check('every class rewrite is guarded on its options existing',
  rewrites.length > 0 && blindRewrites.length === 0,
  blindRewrites.length + ' of ' + rewrites.length + ' rewrites would fire blind');

// A row is only dropped once nothing points at it any more, so an environment
// where the rewrites could not run keeps its references intact.
check('the rows are dropped only once nothing cites them',
  gearFix.includes('DELETE FROM gear')
  && /DELETE FROM gear[\s\S]*NOT EXISTS \(SELECT 1 FROM imported_classes/.test(gearFix)
  && /DELETE FROM gear[\s\S]*NOT EXISTS \(SELECT 1 FROM character_items/.test(gearFix),
  'a drop that ignored live references would break the classes citing them');

// The duplicate pair has to land on ONE choice, or the eleven classes citing
// one name and the single class citing the other end up with different gear.
const goggleChoices = [...gearFix.matchAll(/label: "(?:sunglasses or tinted goggles|tinted goggles or sunglasses)", qty: 1, from: \[([^\]]*)\]/g)]
  .map((m) => m[1]);
check('the two goggle rows retire into the same pair of options',
  goggleChoices.length === 2 && goggleChoices[0] === goggleChoices[1],
  goggleChoices.join(' vs '));

// ---------- 5b. Wilderness Scout bonuses ----------
section('Wilderness Scout bonuses (p.99)');

// RUE printed p.99, "4. O.C.C. Bonuses" - the third defect this one class has
// shipped (after two page-break truncations), so the whole block is pinned
// here, in the book's own numbers. The original import put the S.D.C. under
// `sdc:`, which is not a bonus group: the parser WARNS AND IGNORES it, so the
// 3D6+10 never reached a sheet and nothing looked wrong. It also gave
// toxins_poisons the 10 that belongs to coma/death, dropped disease and
// perception entirely, and flattened the six-level Horror Factor schedule
// into +1.
{
  const wsBlock = [
    'bonuses:',
    '  attributes: { PS: "1d4", PE: "1d4" }',
    '  pools: { sdc: "3d6+10" }',
    '  combat: { initiative: 1, roll: 2, perception: 3 }',
    '  saves: { toxins_poisons: 2, disease: 2, coma_death_pct: 10 }',
    '  at_level:',
    '    - { level: 2, saves: { horror_factor: 1 } }',
    '    - { level: 4, saves: { horror_factor: 1 } }',
    '    - { level: 6, saves: { horror_factor: 1 } }',
    '    - { level: 9, saves: { horror_factor: 1 } }',
    '    - { level: 12, saves: { horror_factor: 1 } }',
    '    - { level: 15, saves: { horror_factor: 1 } }',
  ];
  const wrap = (lines) => parseClassMarkdown([
    '---', 'id: t', 'name: T', 'system: rifts', 'source_book: b', 'category: occ',
    ...lines, '---', '', '## Lore', '', 'x', ''].join(String.fromCharCode(10)));

  const p = wrap(wsBlock);
  check('the corrected block parses without a warning', p.ok && p.warnings.length === 0,
    JSON.stringify(p.errors.concat(p.warnings)));
  const b = p.data?.bonuses || {};
  check('the S.D.C. is a pool bonus the sheet will roll', b.pools?.sdc === '3d6+10',
    JSON.stringify(b.pools));
  check('initiative 1, roll 2, perception 3',
    b.combat?.initiative === 1 && b.combat?.roll === 2 && b.combat?.perception === 3,
    JSON.stringify(b.combat));
  check('poison 2, disease 2, coma/death 10, and no flat horror factor',
    b.saves?.toxins_poisons === 2 && b.saves?.disease === 2
    && b.saves?.coma_death_pct === 10 && b.saves?.horror_factor === undefined,
    JSON.stringify(b.saves));
  check('+1 vs Horror Factor at levels 2, 4, 6, 9, 12 and 15',
    Array.isArray(b.at_level)
    && b.at_level.map((s) => s.level).join(',') === '2,4,6,9,12,15'
    && b.at_level.every((s) => s.saves?.horror_factor === 1),
    JSON.stringify(b.at_level));

  // The defect class this pins against: `sdc:` at the top level parses fine
  // and does nothing. If this warning ever goes quiet, the pin above is the
  // only thing still standing between that shape and a silent zero.
  const old = wrap(['bonuses:', '  sdc: "3d6+10"']);
  check('the original mistake still draws the ignored-group warning',
    old.ok && old.warnings.some((w) => w.includes('bonuses.sdc is not a recognised group')),
    JSON.stringify(old.warnings));

  // And the fix script must carry exactly this block, guarded on the text the
  // add script creates - so a clean rebuild reaches the same state and the
  // pin above is pinning what actually ships.
  const wsFix = readFileSync(join(appDir, 'db', 'fix-wilderness-scout-bonuses.sql'), 'utf8');
  const missing = wsBlock.slice(2).filter((line) => !wsFix.includes(`'${line}'`));
  check('the fix script writes every pinned line', missing.length === 0, missing.join(' | '));
  const wsAdd = readFileSync(join(appDir, 'db', 'add-wilderness-scout-class.sql'), 'utf8');
  check("the fix's guard matches the text the add script creates",
    wsAdd.includes('  saves: { toxins_poisons: 10, coma_death_pct: 10, horror_factor: 1 }')
    && wsFix.includes("instr(markdown, '  saves: { toxins_poisons: 10, coma_death_pct: 10, horror_factor: 1 }')"),
    'a guard that matches nothing leaves a rebuild with the old block');
}

// ---------- 6. Provenance ----------
section('Provenance of web-sourced rows');

// Twenty-three gear rows say their source was the web rather than naming a book and
// page. That value is load-bearing: it is how a reader tells a checked row
// from an unchecked one, and how a later book correction knows what it is
// overwriting. The near miss that produced the rule was a Glitter Boy stat
// block giving 820 M.D.C. and a 40 million credit price, which was only
// obviously wrong because that page declared itself homebrew.
const MARKER = 'Web reference (not book-verified)';
const dataDir = join(appDir, 'db');
// Scripts that ASSIGN the marker, not merely mention it. The estimate script
// names the web tier in a comment explaining where its own tier sits below
// it, and was failing the header check for describing a neighbour.
// A WHERE guard is not an assignment, and the difference matters: a script that
// REMOVES the marker mentions it in exactly the same shape as one that writes
// it. INGESTION-AUDIT F33's script guards on the marker to replace it with a
// book citation, and was flagged for failing to document provenance it was
// deleting. Anything preceded by AND or WHERE on the same line is a guard.
const assigns = (text, marker) => text.split(/\r?\n/).some(
  (line) => line.includes("source_book = '" + marker + "'")
    && !/\b(?:AND|WHERE)\s+source_book\s*=/i.test(line));
const scriptsUsingMarker = readdirSync(dataDir)
  .filter((f) => f.endsWith('.sql'))
  .filter((f) => assigns(readFileSync(join(dataDir, f), 'utf8'), MARKER));
check('some data script writes the web-source marker',
  scriptsUsingMarker.length > 0,
  'if this stops being true the README section is describing nothing');

// The marker in the row is only half of it — the script that wrote it has to
// say so too, or the provenance lives in the database and nowhere in the repo.
const silent = scriptsUsingMarker.filter((f) => {
  const head = readFileSync(join(dataDir, f), 'utf8').split('UPDATE')[0]
    .split('INSERT')[0].toUpperCase();
  return !head.includes('WEB, NOT THE BOOK') && !head.includes('FROM WEB REFERENCES')
    && !head.includes('WEB SEARCH');
});
check('every script writing it says so in its header', silent.length === 0,
  silent.join(', ') + ' — provenance would live only in the database');

// The README quotes the exact string. If one drifts from the other the
// documentation is describing a value that no longer exists.
const readmeText = readFileSync(join(appDir, 'README.md'), 'utf8');
check('the README quotes the marker exactly', readmeText.includes(MARKER),
  'README and scripts disagree on the marker string');
// The wizard computes combat bonuses CLIENT-SIDE from the rows /catalogs
// sends, so any column bonusesFromSkills() reads has to be in that
// projection. `level_bonuses` was not, and nothing failed: the sheet was
// right because its own endpoint selects the column, and only the wizard
// quietly showed a Hand to Hand skill granting nothing at all.
//
// Checked against the source rather than a running server, so it holds in a
// checkout with no database.
const catalogsSrc = readFileSync(join(repoRoot, 'functions', 'api', 'character-creator',
  'catalogs.js'), 'utf8');
const skillsSelect = catalogsSrc.split('FROM skills')[0].split('SELECT').pop();
for (const col of ['bonuses', 'level_bonuses']) {
  check('/catalogs sends skills.' + col + ' to the wizard',
    new RegExp('\\b' + col + '\\b').test(skillsSelect),
    'the wizard reads it in skillBonusClass() and would see nothing');
}

// The third provenance tier: values nothing published stands behind. The
// decision that made them acceptable was that they cannot change a roll, so
// THAT is what has to hold. A guessed price is a shopping inconvenience; a
// guessed damage die decides fights and looks identical to a real one.
const ESTIMATE = 'Estimate - no published price found';
const estimateScripts = readdirSync(join(appDir, 'db'))
  .filter((f) => f.endsWith('.sql'))
  .filter((f) => assigns(readFileSync(join(appDir, 'db', f), 'utf8'), ESTIMATE));
check('the estimate marker is written by some data script',
  estimateScripts.length > 0,
  'if this stops being true the README section describes nothing');

// Read off the scripts rather than the database, so this holds in a checkout
// where nothing has been applied yet.
const estimateSql = estimateScripts
  .map((f) => readFileSync(join(appDir, 'db', f), 'utf8')).join('\n');
// Split on semicolons that are NOT inside a string literal. This used to slice
// each chunk at the first `;` it saw, which is fine until a description
// contains one \u2014 and then the statement is cut off before `source_book`, the
// row stops looking like an estimate, and it skips both checks below. Twelve
// rows sat in that blind spot the day it was noticed, three of them armour.
// The rule is only worth having if a prose semicolon cannot step around it.
const estimateStatements = statements(estimateSql)
  .filter((s) => s.startsWith('UPDATE gear SET') && s.includes(ESTIMATE));
check('every estimate statement is an estimate of something',
  estimateStatements.length > 0, 'no UPDATE carries the marker');

// Only the SET clause. A WHERE that matches on a description is not the row
// claiming a number, and the guards on these scripts do exactly that.
const setClause = (s) => s.slice(0, s.search(/\bWHERE\b/) === -1 ? s.length : s.search(/\bWHERE\b/));
const combatKeys = ['mdc =', 'damage =', 'ar =', 'is_mega_damage = 1'];
const armed = estimateStatements.filter((s) =>
  combatKeys.some((k) => setClause(s).includes(k)));
check('NO estimated row carries a combat number', armed.length === 0,
  armed.length + ' estimate statement(s) set M.D.C., damage or A.R. '
  + '\u2014 the one thing estimating was allowed on condition of not doing');

// Weight is invention with nothing to anchor it, unlike cost.
const weighed = estimateStatements.filter((s) => setClause(s).includes('weight_lbs'));
check('and none invents a weight', weighed.length === 0,
  weighed.length + ' estimate statement(s) set weight_lbs');

check('the README documents the estimate tier',
  readmeText.includes(ESTIMATE)
  && readmeText.includes('A third tier, for what nothing publishes'),
  'the section explaining the third tier is missing or its marker drifted');

// Anchored to a sentence in the section BODY, not to its title. The title also
// appears in the table of contents and in a cross-reference from the known
// limitations, so this check passed on a list entry and would have gone on
// passing if the section itself were deleted — a pin that holds nothing reads
// exactly like a pin that holds.
check('and documents what it means',
  readmeText.includes('`source_book` says the source was the web'),
  'the section explaining the convention is missing');


section('Catalog rows inserted by two scripts');

// Every catalog table has a UNIQUE key, so when two data scripts insert the
// same key with `INSERT OR IGNORE`, the later one's row is dropped silently and
// its PR still passes. `scripts/catalog-inserts-lib.mjs` has the mechanism.
// Re-inserting the SAME values from a second script is a deliberate pattern
// here (class scripts each insert the stub gear their kit names) and loses
// nothing. DIFFERENT values mean one script's row never reached the database.
// Two book sessions in parallel each find the same missing item, which is
// where this stops being rare.
//
// BASELINE: the keys that already conflicted, each labelled with what the
// conflict cost, by `node scripts/insert-conflicts.mjs --build <file> --remote`
// on 2026-09-25 (replay the inserts in filename order, then compare the
// winner with a clean build and with production):
//   resolved   a later statement set the differing columns after the insert
//   harmless   the winner is a real row and stands; the loser differed only in
//              ways nothing reads (a stub, or another page's citation)
// None was `wrong` (a stub beating a full row) and none drifted from
// production. `gear|jet-pack` is harmless: the Heroes Unlimited row owns the
// slug, and the Mind Melter's kit names `wilk-s-jet-pack` (a sentence here
// until 2026-09-25 said a Rifts class offered the HU row; it did not).
//
// A later UPSERT or OR REPLACE of the same key is not a conflict at all, so
// the seven Underseas keys whose `add-underseas-gear.sql` upsert fills in a
// class script's stub left this list on 2026-09-25.
//
// The list may only shrink: a key that stops conflicting fails the check below
// until it is removed from here. The labels are not checked by anything
// here (that needs a build and production); re-run the script to refresh them.
{
  const BASELINE = new Map([
    ['gear|c-10-laser-rifle', 'resolved'],
    ['gear|c-12-laser-rifle', 'resolved'],
    ['gear|huntsman-armor', 'resolved'],
    ['gear|hovercycle', 'resolved'],
    ['gear|t-10-infantry-cyclops-body-armor', 'resolved'],
    ['gear|tx-42-laser-pulse-rifle', 'resolved'],
    ['gear|wet-suit', 'resolved'],
    ['gear|scuba-gear', 'resolved'],
    ['gear|meditation-chip', 'resolved'],
    ['gear|light-mdc-body-armor', 'resolved'],
    ['gear|scaling-knife', 'resolved'],
    ['gear|fishing-pole', 'resolved'],
    ['gear|tw-tree-trimmer', 'resolved'],
    ['gear|tw-wing-board', 'resolved'],
    ['gear|survival-knife', 'resolved'],
    ['skills|Language: Spanish', 'harmless'],
    ['gear|jet-pack', 'harmless'],
    ['gear|boots', 'harmless'],
    ['gear|belt', 'harmless'],
    ['gear|water-skin', 'harmless'],
    ['gear|rope', 'harmless'],
    ['gear|tinder-box', 'harmless'],
    ['gear|fishing-hooks-and-lures', 'harmless'],
    ['gear|hand-computer', 'harmless'],
    ['gear|triax-pump-weapon', 'harmless'],
  ]);
  const files = readdirSync(join(appDir, 'db')).filter((f) => f.endsWith('.sql')).sort()
    .map((name) => ({ name, sql: readFileSync(join(appDir, 'db', name), 'utf8') }));

  // The parser, against a fixture first, so a regex that read nothing cannot
  // pass by finding no conflicts.
  const fixture = catalogInserts([
    { name: 'a.sql', sql: "INSERT OR IGNORE INTO gear (slug, name, source_book) VALUES ('rope', 'Rope', 'Book A p.1'), ('lamp', 'Lamp', 'Book A p.2');" },
    { name: 'b.sql', sql: "-- a comment with an apostrophe's in it\nINSERT OR IGNORE INTO gear (slug, name, source_book) VALUES ('rope', 'Rope', 'Book B p.9');" },
    { name: 'c.sql', sql: "INSERT OR IGNORE INTO gear (slug, name) VALUES ('lamp', 'Lamp');" },
    // A stub, then a later upsert that fills it in on purpose: not a conflict,
    // and ON CONFLICT's parentheses are not a row.
    { name: 'd.sql', sql: "INSERT OR IGNORE INTO gear (slug, name, source_book) VALUES ('oar', 'Oar', 'stub');" },
    { name: 'e.sql', sql: "INSERT INTO gear (slug, name, source_book) VALUES ('oar', 'Oar', 'Book E p.3') ON CONFLICT(slug) DO UPDATE SET source_book = excluded.source_book;" },
  ]);
  const fixtureConflicts = conflictingInserts(fixture);
  check('the insert reader finds a differing re-insert and passes an identical one or an upsert',
    fixtureConflicts.length === 1 && fixtureConflicts[0].key === 'gear|rope'
      && fixtureConflicts[0].columns.join() === 'source_book'
      && !('gear|slug' in fixture) && fixture['gear|oar']?.[1]?.mode === 'upsert',
    JSON.stringify(fixtureConflicts));
  const inserts = catalogInserts(files);
  check('the reader finds catalog inserts in the data scripts',
    Object.keys(inserts).length > 1000, `${Object.keys(inserts).length} keys`);
  const conflicts = conflictingInserts(inserts);
  const fresh = conflicts.filter((c) => !BASELINE.has(c.key));
  check('no catalog key is inserted by two data scripts with different values',
    fresh.length === 0,
    fresh.map((c) => `${c.key} (${c.columns.join(', ')}) in ${c.files.join(', ')}`).join('; ')
      + ' - update the existing row instead of inserting it again, or give the new row its own key');
  const found = new Set(conflicts.map((c) => c.key));
  const stale = [...BASELINE.keys()].filter((k) => !found.has(k));
  check('every baseline conflict still occurs (remove the ones that were fixed)',
    stale.length === 0, stale.join(', '));
}

}
