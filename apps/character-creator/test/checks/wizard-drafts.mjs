// What the wizard saves of a character in the making: the keys of its state,
// the payload built from them, and the step list a draft stores an index into.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { withRolledPsionics } from '../../js/psionics.js';
import { freshState, freshBuild, DRAFT_KEYS, BUILD_KEYS, KEPT_KEYS, DERIVED_KEYS, SESSION_KEYS,
         S as wizardS }
  from '../../js/wizard-state.js';
import { poolsPayload, powersPayload, psiClass } from '../../js/wizard-payload.js';
import * as WR from '../../js/wizard-rules.js';
import { appDir, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Draft persistence', 'Wizard steps'];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

// ---------- 1c8. Draft persistence ----------
// The wizard persists the BUILD, never the catalogs it was built against. S
// holds the class, skill, spell and gear catalogs too — large, shared, and
// stale the moment they are written down.
section('Draft persistence');

// The list is js/wizard-state.js's, imported rather than read out of app.js as
// text: it is the same array the wizard saves with.
check('the persisted key list is found', DRAFT_KEYS.length > 0);

// Three hand-kept lists of "what the build is" disagreed until 2026-10-10 - the
// state literal, the draft's keys and resetBuild's assignments - and each gap
// was a bug nothing reported: programs and Talent picks were not saved, Talent
// picks survived into the next character, and `programs` did not exist on a
// resumed draft. These hold the one declaration that replaced them.
{
  const state = freshState();
  const lists = { BUILD_KEYS, KEPT_KEYS, DERIVED_KEYS, SESSION_KEYS };
  const listed = Object.values(lists).flat();
  const unlisted = Object.keys(state).filter((k) => !listed.includes(k));
  check('every key of the wizard\'s state is named in one of the four lists',
    unlisted.length === 0, unlisted.join(', '));
  const twice = listed.filter((k, i) => listed.indexOf(k) !== i);
  check('and in only one', twice.length === 0, twice.join(', '));
  const undeclared = listed.filter((k) => !(k in state));
  check('every listed key is declared with a default', undeclared.length === 0, undeclared.join(', '));

  // The half a module cannot see: app.js creating a key by assigning to it.
  // That is how `programs`, `groupUi` and four catalogs came to exist outside
  // the declaration.
  const appText = readFileSync(join(appDir, 'app.js'), 'utf8');
  // A lower-case first letter, which every key has: `S.D.C.` in a sentence is
  // not one.
  const used = [...new Set([...appText.matchAll(/(?<![\w$.])S\.([a-z_]\w*)/g)].map((m) => m[1]))];
  check('app.js is read for the keys it uses', used.length > 50, `only ${used.length}`);
  const adHoc = used.filter((k) => !(k in state));
  check('app.js uses no state key the declaration lacks', adHoc.length === 0, adHoc.join(', '));

  check('a draft is the kept keys and the build, and nothing else',
    JSON.stringify(DRAFT_KEYS) === JSON.stringify([...KEPT_KEYS, ...BUILD_KEYS]));
  const cleared = Object.keys(freshBuild());
  check('a class change clears the build and what is derived from it',
    JSON.stringify(cleared) === JSON.stringify([...BUILD_KEYS, ...DERIVED_KEYS]));
  check('and nothing a draft keeps across it', KEPT_KEYS.every((k) => !cleared.includes(k)));
  for (const k of ['programs', 'talents', 'talentGroups', 'levelTalents']) {
    check(`\`${k}\` is saved in a draft and cleared with the build`,
      DRAFT_KEYS.includes(k) && cleared.includes(k));
  }
  // Two builds must not share one array: the second character's picks would
  // land in the first's.
  const a = freshBuild(), b = freshBuild();
  a.talents.push('x'); a.rolledBonuses.combat.strike = 1;
  check('each fresh build holds its own lists', b.talents.length === 0
    && b.rolledBonuses.combat.strike === undefined && freshState().talents.length === 0);

  // And the two places that must use it, read as text because app.js is a
  // page script: the reset, and a resume onto a fresh build.
  const reset = appText.match(/function resetBuild\(\) \{[\s\S]*?\n\}/)?.[0] || '';
  check('resetBuild assigns the fresh build and names no key itself',
    /Object\.assign\(S, freshBuild\(\)\)/.test(reset) && !/\bS\.\w+\s*=/.test(reset));
  check('a draft is resumed onto a fresh build', /Object\.assign\(S, freshBuild\(\), d\.state\)/.test(appText));
  check('and saved from the imported list', /for \(const k of DRAFT_KEYS\) state\[k\] = S\[k\]/.test(appText));

  // A sum the player typed is theirs. computePools() runs whenever the pools
  // were cleared and used to re-roll starting money over it every time.
  check('a typed starting sum is part of the build', BUILD_KEYS.includes('moneyTyped') && state.moneyTyped === false);
  check('typing one marks it, and clearing the box hands it back to the dice',
    /function setBio\(key, value\) \{[\s\S]{0,160}if \(key === 'money'\) S\.moneyTyped = !!v;/.test(appText));
  // Run, since js/wizard-rules.js holds computePools: a typed sum survives the
  // lazy roll, and Review's Reroll (`force`) hands it back to the dice.
  {
    const cls = { hit_points_base: '10', starting_money: '1000' };
    const typed = (moneyTyped) => ({ cls, attrs: {}, bio: { money: '7' }, moneyTyped });
    const deps = { psiClass: () => cls, rollAttrBonuses: () => {}, rollAdvancement: () => {} };
    const lazy = typed(true);
    WR.computePools(lazy, false, deps);
    const forced = typed(true);
    WR.computePools(forced, true, deps);
    const untyped = typed(false);
    WR.computePools(untyped, false, deps);
    check('re-rolling the pools leaves a typed sum alone, and Review\'s Reroll does not',
      lazy.bio.money === '7' && lazy.moneyTyped === true
      && forced.bio.money === '1000' && forced.moneyTyped === false && untyped.bio.money === '1000',
      JSON.stringify([lazy.bio, forced.bio, untyped.bio]));
  }
}

// The two payload builders that read only the state, the composed class and
// the power catalogs are js/wizard-payload.js's since 2026-10-12, so they can
// be run here rather than read as text. They read the wizard's ONE S, which is
// js/wizard-state.js's: a second `freshState()` in app.js would hand the page
// a state the builders never see, and every save would send empty powers.
{
  const appText = readFileSync(join(appDir, 'app.js'), 'utf8');
  const modText = readFileSync(join(appDir, 'js', 'wizard-payload.js'), 'utf8');
  const moved = ['poolsPayload', 'powersPayload', 'psiClass'];
  const stillThere = moved.filter((n) => new RegExp(`^(?:async )?function ${n}\\(`, 'm').test(appText));
  check('app.js no longer declares the builders the payload module owns',
    stillThere.length === 0, stillThere.join(', '));
  const imported = appText.match(/import \{([^}]*)\} from '\.\/js\/wizard-payload\.js';/)?.[1] || '';
  const notImported = moved.filter((n) => !new RegExp(`\\b${n}\\b`).test(imported));
  check('and imports each of them from it', notImported.length === 0, notImported.join(', '));
  check('app.js takes the wizard\'s state from js/wizard-state.js and makes none of its own',
    /import \{[^}]*\bS\b[^}]*\} from '\.\/js\/wizard-state\.js';/.test(appText) && !/freshState\(/.test(appText));
  check('and so does the payload module', /^import \{ S \} from '\.\/wizard-state\.js';$/m.test(modText)
    && !/freshState\(/.test(modText));
  const modKeys = [...new Set([...modText.matchAll(/(?<![\w$.])S\.([a-z_]\w*)/g)].map((m) => m[1]))];
  const fresh = freshState();
  const modAdHoc = modKeys.filter((k) => !(k in fresh));
  check('the payload module reads only declared state keys', modKeys.length >= 15 && modAdHoc.length === 0,
    modAdHoc.join(', ') || `only ${modKeys.length}`);

  try {
    // A pool the class does not have stays exactly what it was - null or
    // absent - and a level's growth is added only to one that exists.
    Object.assign(wizardS, freshState(), {
      pools: { hp: 10, sdc: 20, mdc: null, ppe: 0 },
      levelPools: { 2: { hp_max: 4, sdc_max: 6, mdc_max: 50 }, 3: { hp_max: 3, ppe_max: 7, isp_max: 9 } },
    });
    check('poolsPayload adds every level\'s growth to the pools the class rolled',
      JSON.stringify(poolsPayload()) === '{"hp":17,"sdc":26,"mdc":null,"ppe":7}'
      && 'isp' in poolsPayload() && poolsPayload().isp === undefined, JSON.stringify(poolsPayload()));
    Object.assign(wizardS, freshState());
    check('and is five empty pools before anything is rolled',
      JSON.stringify(Object.keys(poolsPayload())) === '["hp","sdc","mdc","ppe","isp"]'
      && Object.values(poolsPayload()).every((v) => v === undefined));

    Object.assign(wizardS, freshState(), {
      cls: { magic: { spells: ['Globe of Daylight', ' ', 7] }, psionics: { type: 'minor', powers: ['Sixth Sense'] },
             super_abilities: { abilities: ['Flight: Winged'] }, talents: { talents: ['Darksong'] } },
      spells: ['GLOBE OF DAYLIGHT', 'Armor of Ithan'], spellGroups: { 0: ['Fly'] },
      levelSpells: { 1: ['Armor of Ithan', 'Unlisted'] },
      psi: ['Mind Block'], psiGroups: { 1: [null, 'Sixth Sense'] }, levelPsi: { 0: ['Telepathy'] },
      supers: ['Flight: Winged'], levelSupers: { 0: ['Extraordinary P.S.'] },
      talents: ['Shadow Blast'],
      spellCatalog: [{ name: 'Globe of Daylight', level: 1, ppe: 2 },
                     { name: 'Armor of Ithan', level: 3, ppe: 10, ppe_note: 'per level' }],
      psiCatalog: [{ name: 'Mind Block', category: 'Sensitive', isp: 4 },
                   { name: 'Telepathy', category: 'Sensitive', isp: 4, isp_note: 'and up' }],
      superCatalog: [{ name: 'Flight: Winged', tier: 'minor' }],
      talentCatalog: [{ name: 'Shadow Blast', tier: 'common', ppe: 6, acquire_ppe: 8, form_required: 'morphus' }],
    });
    const powers = powersPayload();
    check('powersPayload lists what the class grants, then the level-1 picks, then the levels\', each once',
      JSON.stringify(powers.map((x) => `${x.type}:${x.name}`)) === JSON.stringify([
        'spell:Globe of Daylight', 'spell:Armor of Ithan', 'spell:Fly', 'spell:Unlisted',
        'psionic:Sixth Sense', 'psionic:Mind Block', 'psionic:Telepathy',
        'super:Flight: Winged', 'super:Extraordinary P.S.',
        'talent:Darksong', 'talent:Shadow Blast']), JSON.stringify(powers.map((x) => x.name)));
    const row = (name) => JSON.stringify(powers.find((x) => x.name === name));
    check('each row carries its catalog\'s cost, and a note only where there is one',
      row('Globe of Daylight') === '{"type":"spell","name":"Globe of Daylight","level":1,"cost":2}'
      && row('Armor of Ithan') === '{"type":"spell","name":"Armor of Ithan","level":3,"cost":10,"cost_note":"per level"}'
      && row('Telepathy') === '{"type":"psionic","name":"Telepathy","category":"Sensitive","cost":4,"cost_note":"and up"}'
      && row('Flight: Winged') === '{"type":"super","name":"Flight: Winged","category":"minor"}'
      && row('Shadow Blast') === '{"type":"talent","name":"Shadow Blast","category":"common","cost":6,"acquire_cost":8,"form_required":"morphus"}'
      && row('Unlisted') === '{"type":"spell","name":"Unlisted"}');

    // A tier rolled on the Powers step is the character's, not the class's.
    Object.assign(wizardS, freshState(), { cls: { name: 'Vagabond' } });
    check('psiClass is the composed class itself until a tier is rolled', psiClass() === wizardS.cls);
    wizardS.psiRoll = { roll: 12, tier: 'major' };
    check('and carries the rolled tier once one is',
      psiClass() !== wizardS.cls && psiClass().psionics?.type === 'major' && psiClass().psionics.from_roll === true
      && JSON.stringify(psiClass()) === JSON.stringify(withRolledPsionics(wizardS.cls, { psychic_tier: 'major', psychic_shape: null })));
  } finally {
    Object.assign(wizardS, freshState());
  }
}

// render() is the one place a draft save is queued, "instead of remembering
// to call this from thirty handlers" - which holds for every handler that
// renders. The typed fields on Details and Review do not, on purpose: a
// render rebuilds the input the cursor is in. So the character's name, its
// campaign and every background line reached the draft only if something else
// was clicked afterwards. Asked of every inline handler, not of the four that
// were wrong, so the next field that skips render() is caught too.
{
  const appText = readFileSync(join(appDir, 'app.js'), 'utf8');
  const handlers = [...appText.matchAll(/\bon(?:change|input|click|blur|keydown|keyup)="([^"]*)"/g)].map((m) => m[1]);
  check('the wizard\'s inline handlers are found', handlers.length > 50, String(handlers.length));
  const reaches = /\b(?:render|queueDraftSave|recompose|goStep|rollBio|saveDraft|startWithClass)\(/;
  const assigning = handlers.filter((h) => /(?<![\w$.])S\.\w+\s*=[^=]/.test(h) && !reaches.test(h));
  check('no inline handler writes to the wizard\'s state without a render or a save behind it',
    assigning.length === 0, assigning.join(' | '));
  const bodyOf = (name) => {
    const at = appText.search(new RegExp('\\n(?:async\\s+)?function\\s+' + name + '\\s*\\('));
    if (at < 0) return null;
    const end = appText.slice(at + 1).search(/\n\}/);
    return appText.slice(at, at + 1 + end);
  };
  const called = new Set(handlers.flatMap((h) => [...h.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)\s*\(/g)].map((m) => m[1])));
  const quiet = [...called].filter((name) => {
    const body = bodyOf(name);
    if (body === null) return false;
    const mutates = /\bS\.[\w.[\]'"]+\s*(?:=[^=]|\+=|-=|\+\+|--)|delete S\.|\bS\.\w+\.(?:push|splice|add|delete|set)\(/.test(body);
    if (!mutates || reaches.test(body)) return false;
    // `computePools(true); render()` is fine: the handler renders for it.
    const callers = handlers.filter((h) => new RegExp('(?<![\\w$.])' + name + '\\s*\\(').test(h));
    return callers.some((h) => !reaches.test(h.replace(new RegExp('(?<![\\w$.])' + name + '\\s*\\('), '')));
  });
  check('and every function one calls that changes the build reaches a render or a save',
    quiet.length === 0, quiet.join(', '));
  check('the typed fields queue the save themselves',
    /function setBio\(key, value\) \{[\s\S]{0,220}queueDraftSave\(\);\s+\}/.test(appText)
    && /function setDetail\(key, value\) \{\s+S\[key\] = value;\s+queueDraftSave\(\);\s+\}/.test(appText));
  check('and what they write is in the draft',
    ['charName', 'campaignId', 'newCampaign', 'bio'].every((k) => DRAFT_KEYS.includes(k)));
}

// ---------- The wizard's step list ----------
// A draft stores `step` as an INDEX into STEPS, so changing the list silently
// re-points every draft in flight. The list, its version, and the mapping that
// carries an old index forward are pinned together here because they are only
// correct with respect to each other.
section('Wizard steps');
{
  const src = readFileSync(join(appDir, 'app.js'), 'utf8');
  const steps = src.match(/const STEPS = \[([^\]]*)\]/)?.[1]
    ?.match(/'([^']+)'/g)?.map((x) => x.slice(1, -1)) || [];

  check('STEPS is found in app.js', steps.length > 0);
  check('fourteen steps', steps.length === 14, String(steps.length));
  // The whole point of PR 13: the race is chosen, then the dice are rolled,
  // then the occupation is chosen against a stat block that already exists.
  check('Race comes before Attributes',
    steps.indexOf('Race') >= 0 && steps.indexOf('Race') < steps.indexOf('Attributes'));
  check('Occupation comes after Attributes',
    steps.indexOf('Occupation') > steps.indexOf('Attributes'));
  check('Occupation comes before Skills',
    steps.indexOf('Occupation') < steps.indexOf('Skills'));
  // The Morphus (survey D5) reads the COMPOSED class, which an occupation can
  // bring a second form to, and the attributes its preview folds.
  check('Morphus comes right after Occupation',
    steps.indexOf('Morphus') === steps.indexOf('Occupation') + 1);
  check('and before Skills', steps.indexOf('Morphus') < steps.indexOf('Skills'));
  check('the combined Class step is gone', !steps.includes('Class'));

  // Advancement sits after the level-1 character is COMPLETE, because that is
  // the input buildProposal takes. Before Powers it would run against a
  // character whose psionic tier an ability could still change.
  check('Advancement comes after Powers',
    steps.indexOf('Advancement') > steps.indexOf('Powers'));
  check('and before Details',
    steps.indexOf('Advancement') < steps.indexOf('Details'));

  // Steps are addressed by name now. A bare goStep(4) in a nav button is how
  // inserting a step used to break three others silently.
  check('no step transition is a bare index',
    !/goStep\(\s*\d+\s*\)/.test(src.replace(/^\s*\/\/.*$/gm, '')));

  const version = Number(src.match(/const STEPS_VERSION = (\d+);/)?.[1]);
  check('the step list carries a version', version === 7, String(version));

  // Martial Arts (plan sys-04 row 10) reads the skills held, for a Hand to Hand
  // row a form replaces, and comes before Equipment.
  check('Martial Arts comes right after Skills',
    steps.indexOf('Martial Arts') === steps.indexOf('Skills') + 1);
  check('and before Equipment', steps.indexOf('Martial Arts') < steps.indexOf('Equipment'));
  // Bio-E (plan sys-03 row 13) spends a Splicer's constructs; it is keyed
  // ST.BIO_E, so the hyphen must fold to an underscore as a space does.
  check('Bio-E comes right after Martial Arts, and right before Equipment',
    steps.indexOf('Bio-E') === steps.indexOf('Martial Arts') + 1
      && steps.indexOf('Equipment') === steps.indexOf('Bio-E') + 1);
  check('and its key is ST.BIO_E', /replace\(\/\[ -\]\/g, '_'\)/.test(src) && /ST\.BIO_E\b/.test(src));

  // Each version is ONE insertion and the migrations chain, so a version-1
  // draft runs through every one of STEP_MIGRATIONS. Off by one here resumes
  // every in-flight draft onto the wrong screen, which is the whole reason this
  // is pinned.
  const migrations = eval(src.match(/const STEP_MIGRATIONS = (\[[\s\S]*?\n\];)/)?.[1]
    ?.replace(/\/\/[^\n]*/g, '').replace(/;$/, '') || 'null');
  check('the migration chain is found',
    Array.isArray(migrations) && migrations.length === version - 1);

  // Same walk migrateDraft does: start at the draft's version, apply each
  // migration from there.
  const migrate = (i, from) => {
    let step = i;
    for (let v = from; v < version; v++) step = migrations[v - 1](step);
    return step;
  };

  // From version 1 - the original eight-step list.
  check('System stays put', migrate(0, 1) === 0);
  check('the old Class step resumes on Race', migrate(1, 1) === steps.indexOf('Race'));
  check('Attributes does not move', migrate(2, 1) === steps.indexOf('Attributes'));
  check('the old Skills step shifts by one', migrate(3, 1) === steps.indexOf('Skills'));
  check('and the old Review lands on Review', migrate(7, 1) === steps.indexOf('Review'));

  // From version 2 - the nine-step list, before Advancement existed.
  check('a v2 Powers step does not move', migrate(6, 2) === steps.indexOf('Powers'));
  check('a v2 Details step shifts by one', migrate(7, 2) === steps.indexOf('Details'));
  check('a v2 Review step shifts too', migrate(8, 2) === steps.indexOf('Review'));

  // From version 3 - the ten-step list, before the Morphus existed.
  check('a v3 Occupation step does not move', migrate(3, 3) === steps.indexOf('Occupation'));
  check('a v3 Skills step shifts by one', migrate(4, 3) === steps.indexOf('Skills'));
  check('a v3 Review step lands on Review', migrate(9, 3) === steps.indexOf('Review'));

  // From version 4 - the eleven-step list, before Martial Arts existed:
  // System, Race, Attributes, Occupation, Morphus, Skills, Equipment, Powers,
  // Advancement, Details, Review.
  check('a v4 Skills step does not move', migrate(5, 4) === steps.indexOf('Skills'));
  check('a v4 Equipment step shifts by one', migrate(6, 4) === steps.indexOf('Equipment'));
  check('a v4 Review step lands on Review', migrate(10, 4) === steps.indexOf('Review'));

  // From version 5 - the twelve-step list, before Bio-E existed: System, Race,
  // Attributes, Occupation, Morphus, Skills, Martial Arts, Equipment, Powers,
  // Advancement, Details, Review.
  check('a v5 Martial Arts step does not move', migrate(6, 5) === steps.indexOf('Martial Arts'));
  check('a v5 Equipment step shifts by one', migrate(7, 5) === steps.indexOf('Equipment'));
  check('a v5 Review step lands on Review', migrate(11, 5) === steps.indexOf('Review'));

  // From version 6 - the thirteen-step list, before Purchases existed: as v5
  // with Bio-E after Martial Arts. It reads the whole P.P.E. roll and the skills
  // held, so it comes after Advancement.
  check('Purchases comes right after Advancement, and right before Details',
    steps.indexOf('Purchases') === steps.indexOf('Advancement') + 1
      && steps.indexOf('Details') === steps.indexOf('Purchases') + 1);
  check('a v6 Advancement step does not move', migrate(10, 6) === steps.indexOf('Advancement'));
  check('a v6 Details step shifts by one', migrate(11, 6) === steps.indexOf('Details'));
  check('a v6 Review step lands on Review', migrate(12, 6) === steps.indexOf('Review'));
  check('no index of any older version lands on Purchases',
    [8, 9, 10, 11, 12, 13].every((n, v) => ![...Array(n).keys()].some((i) => migrate(i, v + 1) === steps.indexOf('Purchases'))));

  // A migrated draft must not land on a step that did not exist when it was
  // saved: there is nothing on it the draft could have filled in, and
  // stepApplies would walk straight off it for most characters.
  //
  // A version-2 draft stopped ON the Occupation step is the exception and stays
  // there, because that step already existed for it. Only Advancement is new.
  const occupation = steps.indexOf('Occupation');
  const advancement = steps.indexOf('Advancement');
  const morphusStep = steps.indexOf('Morphus');
  const martialStep = steps.indexOf('Martial Arts');
  const bioEStep = steps.indexOf('Bio-E');
  check('no version-1 index lands on a step version 1 never had',
    ![0, 1, 2, 3, 4, 5, 6, 7].some((i) => [occupation, advancement, morphusStep, martialStep, bioEStep].includes(migrate(i, 1))));
  check('no version-2 index lands on Advancement, the Morphus or Martial Arts',
    ![0, 1, 2, 3, 4, 5, 6, 7, 8].some((i) => [advancement, morphusStep, martialStep, bioEStep].includes(migrate(i, 2))));
  check('no version-3 index lands on the Morphus or Martial Arts',
    ![0, 1, 2, 3, 4, 5, 6, 7, 8, 9].some((i) => [morphusStep, martialStep, bioEStep].includes(migrate(i, 3))));
  check('no version-4 index lands on Martial Arts',
    ![0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].some((i) => [martialStep, bioEStep].includes(migrate(i, 4))));
  check('no version-5 index lands on Bio-E',
    ![0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].some((i) => migrate(i, 5) === bioEStep));
  check('but a version-2 Occupation step stays where it is',
    migrate(occupation, 2) === occupation);

  // A missed minimum BLOCKS here, since UI-AUDIT F54. It used to warn, which
  // meant the gate a player met depended only on the order they chose their
  // classes in - and the save refuses it either way, so "you may continue" was
  // telling them something untrue.
  //
  // These three checks asserted the OPPOSITE until 2026-09-12. They are inverted
  // rather than deleted, because the thing worth pinning is that the two gates
  // AGREE, and that is exactly what a future tidy would undo.
  const occBlocker = src.match(/function occBlocker\(\)[\s\S]*?\n}/)?.[0] || '';
  check('occBlocker is found', occBlocker.length > 0);
  check('an ability without its occupation blocks the Occupation step', /abilityOccOptions/.test(occBlocker));
  check('and so does a missed class minimum', /minimumShortfalls\(\)/.test(occBlocker));
  // Without an occupation there is no shortfall panel and no re-roll button, so
  // a block there would be a disabled button with nowhere to go.
  check('but only once an occupation is chosen, where the re-roll lives',
    /S\.occ \? minimumShortfalls\(\) : \[\]/.test(occBlocker));
  check('and it says the save would refuse, which is the reason it blocks',
    /the save would be refused/.test(occBlocker));
  // The other half of the pair: the Attributes step has always gated on it.
  check('the Attributes step still gates on the same shortfall',
    // Through attributesBlocker() since 2026-10-10, which the rail reads too;
    // the F125 section runs that function against an unmet minimum.
    /const canNext = !attrWhy;/.test(src) && /why: attrWhy \} = attributesBlocker\(\)/.test(src));

  // One attribute, with its own dice. Not the whole block, and never raised to
  // the minimum without dice - see docs/plans/13-rcc-first-wizard.md.
  const reroll = src.match(/function rerollForMinimum\(attr\)[\s\S]*?\n}/)?.[0] || '';
  check('rerollForMinimum is found', reroll.length > 0);
  check('it re-rolls the one attribute', /setRoll\(attr\)/.test(reroll));
  check('it records the assist', /S\.minRerolls\.push/.test(reroll));
  check('and it never assigns the minimum instead', !/S\.attrs\[attr\]\s*=/.test(reroll));
}
for (const k of ['step', 'attrs', 'attrMethods', 'groupPicks', 'gearPicks', 'equipment', 'bio', 'pools']) {
  check(`draft persists \`${k}\``, DRAFT_KEYS.includes(k));
}
// A draft carrying a copy of the catalogs would be large, and would restore a
// snapshot of content that has since been edited or re-imported.
for (const k of ['items', 'classes', 'skillCatalog', 'spellCatalog', 'psiCatalog', 'campaigns', 'existing', 'itemRedirects']) {
  check(`draft does NOT persist \`${k}\``, !DRAFT_KEYS.includes(k));
}
// The class is stored as an id and re-resolved on restore, so an edited class
// definition takes effect rather than being shadowed by the draft.
check('draft does NOT persist the resolved class object', !DRAFT_KEYS.includes('cls'));
// Derived from the class and catalog on every render; persisting it would
// restore options that no longer match the class.
check('draft does NOT persist derived gear choices', !DRAFT_KEYS.includes('gearChoices'));

// A function called render must not change what it is rendering. Five step
// renderers rolled dice part-way through building their markup - pools on
// Morphus, Details and Review, per-level hit points on Advancement and Review,
// equipment quantities on Equipment, the second form's own dice on Morphus.
// The rolls are made by rollForStep() now, before the step is drawn; this
// holds every renderer and every markup builder to only reading.
//
// WHEN each roll happens did not move, and that is not something this file
// can see: it was measured in a browser with a seeded Math.random, 13 classes
// by six routes, by hashing the markup and the rolled state and counting the
// random numbers drawn at each of 809 stages, before and after (PR body).
{
  const appText = readFileSync(join(appDir, 'app.js'), 'utf8');
  const starts = [...appText.matchAll(/\n(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/g)];
  const bodies = new Map(starts.map((m, i) =>
    [m[1], appText.slice(m.index, i + 1 < starts.length ? starts[i + 1].index : appText.length)]));
  // An inline handler is text the renderer WRITES, not a call it makes:
  // onclick="computePools(true); render()" rolls when pressed.
  const made = (body) => body.replace(/\bon(?:click|change|input|blur|keydown|keyup)="[^"]*"/g, '')
    .replace(/^\s*\/\/.*$/gm, '');
  const ROLLERS = ['computePools', 'rollAdvancement', 'initEquipment', 'ensureMorphusForm', 'rollAttrBonuses',
    'rollOccBonuses', 'rollTotemBonuses', 'rollBio', 'doPsiRoll', 'rollAbilityGroup', 'evalDice', 'rollStartingPools',
    'rollStartingMoney', 'rollQuantity', 'rollAttribute', 'rollSecondForm'];
  // Imported by app.js, or by js/wizard-rules.js, whose rules app.js wraps:
  // rollStartingPools and rollStartingMoney are called from computePools there.
  const importsText = appText.slice(0, appText.indexOf('\nconst ATTRS'))
    + readFileSync(join(appDir, 'js', 'wizard-rules.js'), 'utf8').match(/^import [\s\S]*?;\r?$/gm).join('\n');
  const known = (r) => bodies.has(r) || new RegExp('\\b' + r + '\\b').test(importsText);
  check('the rollers this names are all still functions the wizard has or imports',
    ROLLERS.every(known), ROLLERS.filter((r) => !known(r)).join(', '));
  const drawers = [...bodies.keys()].filter((n) => /^render[A-Z]|Html$|Preview$/.test(n));
  check('the step renderers and markup builders are found', drawers.length > 25, String(drawers.length));
  const rolling = drawers.flatMap((n) => ROLLERS
    .filter((r) => new RegExp('(?<![\\w$.])' + r + '\\s*\\(').test(made(bodies.get(n))))
    .map((r) => `${n} calls ${r}`));
  check('none of them rolls', rolling.length === 0, rolling.join('; '));
  check('or draws a random number itself',
    drawers.every((n) => !/Math\.random\s*\(/.test(made(bodies.get(n)))),
    drawers.filter((n) => /Math\.random\s*\(/.test(made(bodies.get(n)))).join(', '));
  check('render() rolls for the step after the rail is drawn and before the step is',
    /\n  renderStepper\(\);\s+rollForStep\(S\.step\);\s+\[renderSystem, renderRace,/.test(bodies.get('render') || ''));
  const forStep = bodies.get('rollForStep') || '';
  check('and rollForStep covers the five steps that show a roll',
    ['MORPHUS', 'EQUIPMENT', 'ADVANCEMENT', 'DETAILS', 'REVIEW'].every((s) => forStep.includes(`step === ST.${s}`)));
  check('each pool roll there is still lazy',
    (forStep.match(/computePools\(\)/g) || []).length === 3 && (forStep.match(/!S\.pools\)? ?computePools\(\)|!S\.pools\) computePools\(\)/g) || []).length === 3,
    forStep.match(/[^\n]*computePools\(\)[^\n]*/g)?.join(' | '));
}
}
