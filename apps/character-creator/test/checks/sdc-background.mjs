// S.D.C. by background: SDC_BACKGROUNDS in js/class-keys.js, the step's question
// in app.js, and the three places the answer has to reach. Beyond the
// Supernatural p.10 rolls 3D6 for a military, police, detective or athletic
// occupation or background and 2D6 for everyone else, whatever the class.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { composeClass } from '../../js/compose.js';
import { GAME_SYSTEMS, SDC_BACKGROUNDS, SDC_BACKGROUND_KEY, sdcBackgroundsFor,
         sdcForBackground } from '../../js/class-keys.js';
import { validateCharacter } from '../../../../functions/api/character-creator/_lib/validate-character.js';
import { appDir, appPath, check, repoRoot, section, wantSection } from '../harness.mjs';

const SECTIONS = ['S.D.C. by background'];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

section('S.D.C. by background');
{
  const BTS = 'beyond-the-supernatural';
  const cls = (category, system, extra = {}) => ({ id: category, name: category, category, system, ...extra });
  const bio = (answer) => ({ bio: answer ? { [SDC_BACKGROUND_KEY]: answer } : {} });
  const pcc = (moa, answer) => composeClass({ character: bio(answer),
    rcc: cls('rcc', BTS, moa === undefined ? {} : { men_of_arms: moa }) }).sdc_base;
  const taught = (sdc, answer) => composeClass({ character: bio(answer),
    rcc: cls('rcc', BTS), occ: cls('occ', BTS, { sdc_base: sdc }) }).sdc_base;
  const RAISED = ['military', 'police', 'detective', 'athletic'];
  const ORDINARY = ['other', undefined, 'constructor'];

  check('p.10 names four backgrounds', SDC_BACKGROUNDS[BTS].options.map(([id]) => id).join() === RAISED.join());
  const flagged = [true, false, undefined].flatMap((moa) => [
    ...RAISED.filter((a) => pcc(moa, a) !== '3D6'), ...ORDINARY.filter((a) => pcc(moa, a) !== '2D6')]
    .map((a) => `men_of_arms ${moa}, ${a}: ${pcc(moa, a)}`));
  check('a P.C.C. rolls 3D6 or 2D6 by the answer, and never by men_of_arms', !flagged.length, flagged.join('; '));
  check('an education that is not military takes the answer',
    RAISED.every((a) => taught('2D6', a) === '3D6') && ORDINARY.every((a) => taught('2D6', a) === '2D6'));
  check('a military one is that background already',
    [...RAISED, ...ORDINARY].every((a) => taught('3D6', a) === '3D6'));
  check('a formula that is neither is the class\'s own', taught('1D4x10', 'police') === '1D4x10');
  const mdc = composeClass({ rcc: cls('rcc', BTS, { mdc_base: '1D6x10' }), character: bio('police') });
  check('an M.D.C. being is given none', mdc.sdc_base === undefined, mdc.sdc_base);

  // No other game reads the answer, even one carried in the bio.
  const moved = GAME_SYSTEMS.filter((g) => g !== BTS).filter((g) => sdcBackgroundsFor(g)
    || [{ men_of_arms: true }, { men_of_arms: false }, {}, { sdc_base: '2D6' }].some((x) =>
      JSON.stringify(composeClass({ rcc: cls('occ', g, x), character: bio('police') }))
        !== JSON.stringify(composeClass({ rcc: cls('occ', g, x) }))));
  check('every other game composes the same with an answer as without', !moved.length, moved.join(', '));

  // The question, cut out of app.js and run.
  const app = readFileSync(join(appDir, 'app.js'), 'utf8');
  const from = app.indexOf('function sdcBackgroundPicker() {');
  const src = app.slice(from, app.indexOf("// The last roll on the game's own table for this slot", from));
  const step = (system, sdc) => {
    const S = { system, bio: {}, cls: null };
    const calls = [];
    const recompose = () => { calls.push('recompose');
      S.cls = composeClass({ rcc: cls('rcc', system, sdc ? { sdc_base: sdc } : {}), character: { bio: S.bio } }); };
    recompose(); calls.length = 0;
    const it = new Function('S', 'esc', 'SDC_BACKGROUND_KEY', 'sdcBackgroundsFor', 'sdcForBackground', 'recompose',
      'clearRolledPools', 'render', `${src}\nreturn { sdcBackgroundPicker, pickSdcBackground };`)(S, String,
      SDC_BACKGROUND_KEY, sdcBackgroundsFor, sdcForBackground, recompose,
      () => calls.push('clear'), () => calls.push('render'));
    return { S, calls, ...it };
  };
  const bts = step(BTS);
  check('unanswered, the step offers five answers and says 2D6',
    (bts.sdcBackgroundPicker().match(/<option value="[^"]/g) || []).length === 5
      && /rolls <b>2D6<\/b>/.test(bts.sdcBackgroundPicker()));
  bts.pickSdcBackground('detective');
  check('an answer is kept in the bio, recomposes, clears the rolled pools and says 3D6',
    bts.S.bio.sdc_background === 'detective' && bts.calls.join() === 'recompose,clear,render'
      && /value="detective" selected/.test(bts.sdcBackgroundPicker()) && /rolls <b>3D6<\/b>/.test(bts.sdcBackgroundPicker()),
    bts.calls.join());
  bts.pickSdcBackground('');
  check('and taking it back drops the key', !('sdc_background' in bts.S.bio) && bts.S.cls.sdc_base === '2D6');
  check('a class that gives 3D6 itself says so', /already gives that roll/.test(step(BTS, '3D6').sdcBackgroundPicker()));
  const asked = GAME_SYSTEMS.filter((g) => g !== BTS && step(g).sdcBackgroundPicker() !== '');
  check('no other game is asked', !asked.length, asked.join(', '));

  // Where the answer has to arrive. Without the create endpoint's line a 3D6
  // roll of 13 or more is refused as out of range of 2D6.
  check('the wizard asks on both steps, composes with the bio, and the page can call the handler',
    /stepApplies\(ST\.OCCUPATION\) \? sdcBackgroundPicker\(\)/.test(app)
      && /abilityPicker\('occ'\) : ''\}\s+\$\{sdcBackgroundPicker\(\)\}/.test(app)
      && /totem: S\.totem, bio: S\.bio \}/.test(app)
      && /Object\.assign\(window, \{[\s\S]*?\bpickSdcBackground\b[\s\S]*?\}\);/.test(app));
  const create = readFileSync(join(repoRoot, 'functions', 'api', 'character-creator', 'characters.js'), 'utf8');
  check('the create endpoint composes with the bio it was sent',
    /const cls = await loadCharacterClass\(env, request\.url, \{[^}]*\bbio: b\.bio/.test(create));
  // The audit composes from the columns its SELECT names, so a missing `bio`
  // judges a rolled 17 against 2D6 and reports a correct character.
  const audited = (row) => validateCharacter({ character: { level: 1 }, skills: [], attributes: {},
    cls: composeClass({ rcc: cls('rcc', BTS, { sdc_base: '2D6' }), character: row }),
    pools: { sdc_max: 17 } }).warnings.filter((x) => x.rule === 'pool_out_of_range').length;
  check('17 S.D.C. is in range of a policeman and out of it for a row read without its bio',
    audited(bio('police')) === 0 && audited({}) === 1);
  const audit = readFileSync(join(repoRoot, 'functions', 'api', 'character-creator', 'admin', 'audit.js'), 'utf8');
  check('the admin audit reads the bio it composes with',
    /\bcharacters\.bio\b/.test(audit.match(/`SELECT characters\.id,[^`]*`/)?.[0] ?? ''));
  const sheet = readFileSync(appPath('sheet.js'), 'utf8');
  check('the sheet has a field for it, or its save would drop the answer',
    /BIO_FIELDS\.push\(\['sdc_background'/.test(sheet) && /<select[^>]*data-sec="bio" data-key="sdc_background"/.test(sheet));
}
}
