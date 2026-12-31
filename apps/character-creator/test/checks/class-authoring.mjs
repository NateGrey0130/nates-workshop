// The two ways a class file gets written, by hand from the template and from
// a book by the extraction prompt: each has to cover what the parser reads.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { extractClassMarkdown } from '../../../../scripts/class-check-lib.mjs';
import { VARIANT_OVERRIDES, parseClassMarkdown } from '../../js/parser.js';
import { appDir, repoRoot, check, classScripts, section, appPath, wantSection } from '../harness.mjs';

const SECTIONS = ['Class template', 'Class prompt covers the schema'];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

// ---------- 1c13. Class template ----------
// A starting point for writing a class by hand. The one thing that must hold is
// that it PARSES on arrival — a template that fails validation the moment it is
// created teaches you nothing about which of your own edits broke it.
section('Class template');

const tplWindow = {};
new Function('globalThis', readFileSync(join(appDir, 'js', 'class-template.js'), 'utf8')).call(tplWindow, tplWindow);
const classTemplate = tplWindow.classTemplate;

for (const kind of ['occ', 'rcc']) {
  const md = classTemplate(kind, {
    id: 'test-' + kind, name: 'Test Name', system: 'rifts', sourceBook: 'Rifts Ultimate Edition',
  });
  const p = parseClassMarkdown(md);
  check(`the ${kind} template parses clean`, p.ok && !p.warnings.length,
    JSON.stringify([...p.errors, ...p.warnings]));
  check(`the ${kind} template carries the values it was given`,
    p.data.id === 'test-' + kind && p.data.name === 'Test Name'
    && p.data.system === 'rifts' && p.data.source_book === 'Rifts Ultimate Edition');
  check(`the ${kind} template is the right category`, p.data.category === kind);
}

// The two shapes genuinely differ — a race rolls its attributes, a character
// class has minimums — which is why there are two templates rather than one
// with half of it commented out.
const occTpl = classTemplate('occ', { id: 'a', name: 'A', system: 'rifts', sourceBook: 'B' });
const rccTpl = classTemplate('rcc', { id: 'a', name: 'A', system: 'rifts', sourceBook: 'B' });
check('the OCC template has requirements and hit points, not racial dice', (() => {
  const d = parseClassMarkdown(occTpl).data;
  return d.attribute_requirements && d.hit_points_base && !d.attribute_dice;
})());
check('the RCC template has racial dice and M.D.C., not hit points', (() => {
  const d = parseClassMarkdown(rccTpl).data;
  return d.attribute_dice?.PS && d.mdc_base && !d.hit_points_base;
})());

// The fiddly blocks are the reason hand-authoring is worth supporting, so the
// template has to show their shape even while commented out.
for (const [what, re] of [['variants', /# variants:/], ['bonuses', /^bonuses:/m],
                          ['a gear choice', /choose: 1, label:/], ['a skill choice-group', /choose: 2, from:/]]) {
  check(`the RCC template shows how to write ${what}`, re.test(rccTpl));
}
check('an unknown kind falls back to the OCC shape',
  parseClassMarkdown(classTemplate('nonsense', { id: 'a', name: 'A', system: 'rifts', sourceBook: 'B' })).data.category === 'occ');

// ---------- 1c11b. The class prompt covers the schema ----------
// A field the schema supports and the prompt never mentions is a field that
// never gets extracted. `variants` shipped without being added here, so the
// first real two-stage class came back with BOTH stat blocks dropped — the
// numbers the entry exists for.
section('Class prompt covers the schema');
{
  const prompt = readFileSync(
    join(repoRoot, 'scripts', 'extraction-prompt.mjs'), 'utf8');
  for (const key of ['variants', 'bonuses', 'attribute_dice', 'equipment_starting',
                     'level_progression', 'psionics', 'magic', 'special_abilities']) {
    // The key's own bullet, not any mention: most of these are named again in
    // another key's rules, which is not where the model is told what to return.
    check(`the prompt documents \`${key}\``, new RegExp(`^- ${key}:`, 'm').test(prompt));
  }
  // The two rules a variant is easy to get wrong on.
  check('the prompt says what a variant may override', /may override ONLY/.test(prompt));
  check('the prompt says shared material stays at the top level', /stays at the top level/.test(prompt));

  // A bonus filed under a key derive.js does not produce is stored and never
  // read. The first real class came back with four of them — roll_with_punch,
  // pull_punch, magic, illusionary_magic — all silently inert.
  const deriveWin = {};
  new Function('globalThis', readFileSync(join(appDir, 'js', 'derive.js'), 'utf8')).call(deriveWin, deriveWin);
  const realKeys = [
    ...Object.keys(deriveWin.derive.combat({})),
    ...Object.keys(deriveWin.derive.saves({})),
  ];
  // Looked for in the key list itself, with its parenthetical asides removed:
  // `prompt.includes('roll')` was satisfied by "rolled" and by the aside that
  // explains `roll`, until 2026-10-22.
  const keysAt = prompt.indexOf('Use ONLY these keys');
  const poolsAt = keysAt < 0 ? -1 : prompt.indexOf('pools:', keysAt);
  const keyList = poolsAt < 0 ? '' : prompt.slice(keysAt, prompt.indexOf('\n', poolsAt)).replace(/\([^)]*\)/g, '');
  check('the prompt still has its key list', keyList.includes('combat:') && keyList.includes('saves:'));
  for (const key of ['attacks', 'strike', 'parry', 'dodge', 'roll', 'spell_magic', 'ritual_magic', 'horror_factor']) {
    check(`the prompt lists the real bonus key \`${key}\``,
      new RegExp(`[\\s,]${key}[,\\s]`).test(keyList) && realKeys.includes(key));
  }

  // The pool group, which is the only one taking dice, and the only one whose
  // omission from the prompt would send a "plus 4D6" into ppe_base — where it
  // parses to NULL and the character gets no P.P.E. at all.
  check('the prompt documents the pools bonus group', /pools:\s+hp, sdc, mdc, ppe, isp/.test(prompt));
  check('the prompt tells the model each class states its own power list',
    /copy the options INTO this class/.test(prompt));
  check('the prompt documents a fragment carrying bonuses', /repeatable: true/.test(prompt));
  check('and says a pool grant is a bonus, never a base',
    /never a pool base/.test(prompt));
  check('and warns against putting a pool bonus in at_level',
    /do not put a pool bonus in at_level/i.test(prompt));
  check('the prompt warns that an unknown bonus key does nothing',
    /silently does nothing/.test(prompt));

  // "Use ONLY these keys" was written when derive.js produced nine saves and
  // seven combat numbers, and it went on saying so: a model following it on
  // 2026-10-10 would have dropped `pull_punch`, which 247 shipped classes
  // state. So the two lists are held from both sides - every key a shipped
  // class uses is offered, and nothing is offered that the sheet has no field
  // for - and the variant sentence is held to the parser's own list.
  const listed = (label) => (prompt.match(new RegExp(`\\n {6}${label}:([\\s\\S]*?)\\n {6}(?:saves|pools):`))?.[1] || '')
    .replace(/\([^)]*\)/g, ' ').match(/[a-z][a-z_]+/g) || [];
  const offered = { combat: listed('combat'), saves: listed('saves') };
  check('the prompt\'s combat and save lists are found', offered.combat.length > 5 && offered.saves.length > 5,
    JSON.stringify(offered));
  const sheetText = readFileSync(appPath('sheet.js'), 'utf8');
  const fieldKeys = (name) => [...(sheetText.match(new RegExp(`const ${name} = \\[([\\s\\S]*?)\\n\\s*\\];`))?.[1] || '')
    .matchAll(/\['([a-z_]+)',/g)].map((m) => m[1]);
  // `attacks_base` has no field of its own: derive.js folds it into `attacks`.
  const hasField = { combat: [...fieldKeys('COMBAT_FIELDS'), 'attacks_base'], saves: fieldKeys('SAVE_FIELDS') };
  check('the sheet\'s combat and save fields are found', hasField.combat.length > 10 && hasField.saves.length > 10);
  const used = { combat: new Set(), saves: new Set() };
  const dbDir = join(appDir, 'db');
  for (const f of classScripts()) {
    const md = extractClassMarkdown(readFileSync(join(dbDir, f), 'utf8'));
    const b = md ? parseClassMarkdown(md).data?.bonuses : null;
    for (const group of ['combat', 'saves']) {
      for (const k of Object.keys(b?.[group] || {})) if (k !== 'other') used[group].add(k);
    }
  }
  for (const group of ['combat', 'saves']) {
    // A floor, not a count: with no class read, the check below passes on nothing.
    check(`the shipped classes' ${group} keys are found`, used[group].size > 5, `only ${used[group].size}`);
    const missing = [...used[group]].filter((k) => hasField[group].includes(k) && !offered[group].includes(k));
    check(`the prompt offers every ${group} key a shipped class states and the sheet shows`,
      missing.length === 0, missing.join(', '));
    const unread = offered[group].filter((k) => !hasField[group].includes(k));
    check(`and offers no ${group} key the sheet has no field for`, unread.length === 0, unread.join(', '));
  }
  const variantSentence = prompt.match(/A variant may override ONLY([\s\S]*?)anything else in/)?.[1] || '';
  const variantOnly = ['skill_overrides', 'skills_additional', 'related_skills_count', 'secondary_skills_count',
    'occ_skill_penalty'];
  const unnamed = VARIANT_OVERRIDES.filter((k) => !variantOnly.includes(k) && !new RegExp(`\\b${k}\\b`).test(variantSentence));
  check('the prompt names every key a variant may override', unnamed.length === 0, unnamed.join(', '));
  check('and tells the model to leave the three variant-only skill keys to a person',
    variantOnly.every((k) => VARIANT_OVERRIDES.includes(k) && prompt.includes(k)) && /Do not write them/.test(prompt));
}
}
