// Closed lists the book fixes — values that are not catalog content and not a
// house rule, but a finite set printed in the rulebook.
//
// A classic script rather than a module, for the same reason as derive.js and
// picker.js: the sheet is a plain-script page and the wizard is a module, and
// both need these. Duplicating the list in each would be a nuisance while they
// agree and a bug the moment they do not — see the five copies of api() this
// repo already learned that from.

(function (global) {
  // Palladium Fantasy RPG 2nd Ed., p.23. Seven alignments in three groups, and
  // deliberately NO neutral — the book spends a paragraph ruling it out, on the
  // grounds that a true neutral could not make a decision or take any action.
  //
  // Closed on purpose. A free-text escape hatch would mean the field is only
  // conventionally constrained, and "Neutral" is exactly what would get typed
  // into it. If a supplement is ever imported that adds alignments, this is the
  // one place to widen.
  const ALIGNMENT_GROUPS = [
    ['Good', ['Principled', 'Scrupulous']],
    ['Selfish', ['Unprincipled', 'Anarchist']],
    ['Evil', ['Miscreant', 'Aberrant', 'Diabolic']],
  ];

  const ALIGNMENTS = ALIGNMENT_GROUPS.flatMap(([, names]) => names);

  // Which group an alignment belongs to, for display. Unknown values — anything
  // typed before this list existed — return null rather than being coerced into
  // a group they may not belong to.
  function alignmentGroup(name) {
    const found = ALIGNMENT_GROUPS.find(([, names]) => names.includes(name));
    return found ? found[0] : null;
  }

  const isAlignment = (name) => ALIGNMENTS.includes(name);

  // A <select> over the groups. `current` is preselected; a value that is not
  // one of the seven is preserved as its own option rather than silently
  // dropped, so opening a character that predates the list cannot erase what it
  // had by merely rendering the page.
  function alignmentOptions(current) {
    const known = isAlignment(current);
    const legacy = current && !known
      ? `<option value="${escapeAttr(current)}" selected>${escapeAttr(current)} (not a standard alignment)</option>`
      : '';
    return `<option value=""${current ? '' : ' selected'}>— choose —</option>${legacy}`
      + ALIGNMENT_GROUPS.map(([group, names]) =>
        `<optgroup label="${group}">` + names.map((n) =>
          `<option value="${n}"${n === current ? ' selected' : ''}>${n}</option>`).join('') + '</optgroup>').join('');
  }

  // The shared escaper (shared/js/ui.js), a global because this is a classic
  // script: every page that loads this file loads that one first. It leaves an
  // apostrophe alone, so the result goes in a double-quoted attribute.
  function escapeAttr(s) { return escHtml(s ?? ''); }

  // What a character's money is called. Palladium Fantasy counts gold, Rifts
  // counts credits, Nightbane is set on present-day Earth and counts dollars —
  // the same convention the gear catalog's `cost` field already documents. An
  // unknown system gets the neutral word rather than being guessed into one.
  //
  // The fallback is why BOOK-INGEST-AUDIT F73 was WRONG to say a third system
  // would ship prices labelled in credits: this function has had a third arm
  // since it was written, and would have said "Money". The two places that
  // really did fall through to credits are codex.js and sheet.js, both fixed
  // in the same change.
  function currencyLabel(system) {
    if (system === 'palladium-fantasy') return 'Gold';
    if (system === 'rifts') return 'Credits';
    if (system === 'nightbane' || system === 'heroes-unlimited') return 'Dollars';
    // Beyond the Supernatural and Ninjas & Superspies are present-day Earth
    // too. Splicers pays in micro-disc credits (p.129). Dead Reign has no money
    // after the fall: what passes for pay is barter (its survey).
    if (system === 'beyond-the-supernatural' || system === 'ninjas-and-superspies') return 'Dollars';
    if (system === 'splicers') return 'Credits';
    if (system === 'dead-reign') return 'Barter';
    return 'Money';
  }


  // ─── Character background (p.32–33) ───
  //
  // Nine percentile tables, and the book opens with "all the following tables
  // are optional" — nothing here is required, and nothing derives from these
  // nine (a result that grants bonuses is the addition described below).
  //
  // Each entry is [maxRoll, text], read as "roll <= max, first match wins" —
  // the same shape as the psionics table. Transcribed as printed, including
  // the Birth Order table's jump from Fourth Born to Sixth Born, which is the
  // book's own oddity and not a slip here.
  //
  // Land of Origin is the Palladium world's map. The tables are offered in
  // both systems anyway: a rift opens onto that map, and 97-00 on that very
  // table is "other world, dimension or time".
  //
  // Two optional additions, both for a book whose tables do more than this
  // one's (Dead Reign's, p.161-163):
  //
  //   `systems: ['dead-reign']` on a table offers it in those systems only. A
  //       table with no `systems` is offered everywhere, which is where the
  //       nine below have always been offered.
  //   a third member on a row, `[max, text, { attributes, combat, saves }]`,
  //       is what that result grants, in the class `bonuses` shape. Rolled once
  //       when the table is (dice included), stored with the character in
  //       `rolled_bonuses.background`, and summed by derive.classBonuses like a
  //       class bonus. Those three groups only: a result granting skills stays
  //       text for the player to apply (the ruling of 2026-12-20).
  const BONUS_GROUPS = ['attributes', 'combat', 'saves'];
  const BACKGROUND_TABLES = {
    birth_order: {
      label: 'Birth Order',
      rows: [[25, 'First Born'], [35, 'Second Born'], [45, 'Third Born'],
             [55, 'Fourth Born'], [65, 'Sixth Born'], [75, 'Last Born'],
             [85, 'First Born of Twins'], [100, 'Illegitimate']],
    },
    weight: {
      label: 'Weight',
      rows: [[10, 'Skinny; underweight'], [30, 'Thin'], [55, 'Average'],
             [74, 'Husky'], [89, 'Potbelly'], [100, 'Obese; very overweight']],
    },
    height: {
      label: 'Height',
      // Average for a human male is six feet; five feet seven for a female.
      rows: [[30, 'Short'], [70, 'Average'], [100, 'Tall']],
    },
    age: {
      label: 'Age',
      // Doubled for an elf, dwarf or changeling. Offered as a choice, because
      // race is free text and guessing at it would be wrong as often as right.
      rows: [[10, '17'], [30, '19'], [45, '21'], [60, '24'],
             [75, '26'], [85, '28'], [95, '30'], [100, '32']],
      numeric: true,
      suffix: ' years old',
    },
    disposition: {
      label: 'Disposition',
      rows: [[10, 'Mean or bitter, suspicious and vindictive'],
             [15, 'Shy, timid, tends to be a loner'],
             [23, 'Gung-ho, guts and glory type who sees himself as a hero'],
             [29, 'Worry wart, nervous and cautious'],
             [35, 'Hot-head, quick-tempered, emotional, but basically nice'],
             [43, 'Schemer, gambler who likes to take chances'],
             [48, 'Blabber-mouth, nice guy, but talks too much'],
             [54, 'Wild man, cocky, overconfident, takes unnecessary risks'],
             [61, 'Nice guy, friendly, courteous and hospitable'],
             [67, 'Arrogant, feels superior to others'],
             [75, 'Tough guy, lone wolf; cocky and self-reliant'],
             [81, 'Braggart, likes to brag about his or her abilities'],
             [86, 'Paternal, overprotective, tends to be overbearing'],
             [91, 'Easy going, laid back; trusts almost anyone'],
             [95, 'Complainer; constantly aggravated about something'],
             [100, 'Paranoid, trusts no one']],
    },
    land_of_origin: {
      label: 'Land of Origin',
      rows: [[5, "Ophid's Grasslands (North)"],
             [7, 'Algor or other Northern Mountains'],
             [12, 'Kingdom of Bizantium (North)'],
             [14, 'Phi Island (Eastern Territory)'],
             [17, 'Lopan (Eastern Territory)'], [24, 'Timiro Kingdom'],
             [34, 'Eastern Territory'], [44, 'Old Kingdom (mountains or lowlands)'],
             [55, 'Western Empire'], [66, 'The Great Northern Wilderness'],
             [75, 'The Land of the South Winds'], [84, 'The Yin-Sloth Jungles'],
             [89, 'The Baalgor Wastelands'], [91, 'The Land of the Damned'],
             [94, 'Floenry Isles or other Southern Islands'],
             [96, 'Isle of the Cyclops or the Four Sisters'],
             [100, 'Other world, dimension or time']],
    },
    environment: {
      label: 'Environment',
      rows: [[15, 'Small wilderness town'], [30, 'Large farming community or ranch'],
             [40, 'Little farm community'], [60, 'Small to medium city'],
             [70, 'Town or city where magic, psionics or the supernatural were commonplace'],
             [80, 'Large, bustling city; may have grown up in a slum'],
             [90, 'Small fishing, river or sea community'],
             [95, 'Small to medium tribe or clan'],
             [100, 'Religious community with strong ties to a church, cult or god']],
    },
    family_origin: {
      label: 'Family Origin',
      rows: [[5, 'Sailor/Fisherman'], [15, 'Craftsman'], [25, 'Serf/Peasant Laborer'],
             [35, 'Peasant Farmer'], [45, 'Farmer and Landowner; not rich but well off'],
             [55, 'Men at Arms or Warrior Clan'], [65, 'Scavenger, Thief or Vagabond'],
             [75, 'Merchant or Businessman; not rich but well off'],
             [85, 'Scholarly and educated; could be rich or poor'],
             [92, 'Magic or Religious; could be rich or poor'],
             [100, 'Noble; could be wealthy or poor (fallen from power)']],
    },
    racial_bias: {
      label: 'Racial Bias',
      rows: [[5, 'Ghouls and Bogie men'],
             [10, 'Kobolds (or ratlings in the Western Empire)'],
             [15, 'Trolls and giants'], [20, 'Faerie folk'],
             [30, 'Wolfen and coyles'], [40, 'Orcs, goblins and hob-goblins'],
             [50, 'Changelings'], [55, 'Elves'], [60, 'Dwarves'], [70, 'Ogres'],
             [80, 'Dragons'],
             [90, 'Supernatural; may include gods, spirits and demons'],
             [95, 'Other of choice (lizard men, bearmen, ratlings)'],
             [100, 'Suspicious of everybody, humans and non-humans alike']],
    },

    // ─── Dead Reign (printed p.159-163) ───
    //
    // Quick Character Creation's eight archetypes, then the twelve tables of
    // Ways to Round Out Your Character, in the book's order. Keyed `dr_*`
    // because six of them share a name with a Palladium table above and a
    // key is also the field the result is stored in. The long results are
    // condensed to their lead and gist; `source` is the printed page.
    //
    // Special Aptitude rows that grant a number carry it as a bonuses block.
    // Two do not, on purpose: Sure Shot's strike is for projectile weapons
    // only and Combat Driver's bonuses apply only while driving, and a block
    // has no key for a condition, so filing them as plain strike or dodge
    // would grant them in every fight. Fast Learner grants skills and an
    // M.O.S., which stay text (the ruling of 2026-12-20).
    dr_archetype: {
      label: 'Attributes and Suggested O.C.C.',
      systems: ['dead-reign'], source: 'Dead Reign p.160-161',
      // Roll exactly the dice shown: no extra 1D6 on a 16-18 (p.160).
      rows: [[12, 'Brainy: I.Q. 1D6+18, M.E. 1D6+12, M.A. 1D4+10, P.S. 1D6+9, P.P. 1D4+9, P.E. 1D4+8, P.B. 1D6+9, Spd 1D6+11. Best O.C.C.s: Scrounger, Hound Master, or Survivor (education, art, writing, engineering, medicine or science)'],
             [26, 'Strong-Willed: I.Q. 1D6+11, M.E. 1D6+19, M.A. 1D6+9, P.S. 1D6+9, P.P. 1D4+13, P.E. 1D6+10, P.B. 1D6+9, Spd 1D6+8. Best O.C.C.s: Shepherd of the Damned, Reaper, or Survivor (law enforcement, healing, research or helping people)'],
             [39, 'Charismatic: I.Q. 1D6+10, M.E. 1D6+9, M.A. 1D6+18, P.S. 1D4+10, P.P. 1D4+10, P.E. 1D6+8, P.B. 1D6+14, Spd 1D6+9. Best O.C.C.s: Shepherd of the Damned, Soldier, or Survivor (investigation, espionage, public speaking or entertainment)'],
             [51, 'Physically Strong: I.Q. 1D4+10, M.E. 1D4+10, M.A. 1D6+10, P.S. 1D6+19, P.P. 1D4+12, P.E. 1D6+15, P.B. 1D6+12, Spd 1D6+11. Best O.C.C.s: Half-Living, Soldier, or Survivor (working with your hands, building, mechanics, combat or athletics)'],
             [65, 'Fast Reflexes and High Dexterity: I.Q. 1D4+10, M.E. 1D6+9, M.A. 1D6+8, P.S. 1D6+9, P.P. 1D6+19, P.E. 1D6+9, P.B. 1D6+10, Spd 1D6+17. Best O.C.C.s: Reaper, Scrounger, or Survivor (science, racing/driving, building, electronics, mechanical engineering, medicine/surgery, combat or athletics)'],
             [78, 'Great Endurance: I.Q. 1D4+9, M.E. 1D6+14, M.A. 1D6+8, P.S. 1D6+9, P.P. 1D6+9, P.E. 1D6+19, P.B. 1D6+9, Spd 1D6+12. Best O.C.C.s: Soldier, Hound Master, or Survivor (working with your hands, building, mechanics, wilderness survival, combat or athletics)'],
             [88, 'A Beauty or Pretty Boy: I.Q. 1D4+10, M.E. 1D6+8, M.A. 1D6+15, P.S. 1D6+11, P.P. 1D6+8, P.E. 1D6+9, P.B. 1D4+20, Spd 1D6+9. Best O.C.C.s: Scrounger, Shepherd of the Damned, or Survivor (entertainment, public speaking, modeling, communications, service, espionage or con artist)'],
             [100, 'Fast as Lightning: I.Q. 1D4+9, M.E. 1D6+9, M.A. 1D6+8, P.S. 1D6+9, P.P. 1D6+14, P.E. 1D6+10, P.B. 1D6+10, Spd 2D6+20. Best O.C.C.s: Hound Master, Reaper, Scrounger, Soldier, or Survivor (transportation, combat or athletics)']],
    },
    dr_alignment: {
      label: 'Alignment',
      systems: ['dead-reign'], source: 'Dead Reign p.161',
      // No evil alignments: "these are supposed to be heroes".
      rows: [[25, 'Principled'], [50, 'Scrupulous'], [75, 'Unprincipled'], [100, 'Anarchist']],
    },
    dr_sex: {
      label: 'Sex',
      systems: ['dead-reign'], source: 'Dead Reign p.161',
      rows: [[60, 'Male'], [100, 'Female']],
    },
    dr_age: {
      label: 'Age',
      systems: ['dead-reign'], source: 'Dead Reign p.161',
      rows: [[10, '15-17 years old'], [20, '18-21 years old'], [50, '22-29 years old'],
             [70, '30-35 years old'], [80, '36-40 years old'], [85, '41-45 years old'],
             [90, '46-50 years old'], [93, '51-55 years old'], [96, '56-60 years old'],
             [98, '61-65 years old'], [99, '66-70 years old'], [100, '71 years or older']],
    },
    dr_build: {
      label: 'Physical Build',
      systems: ['dead-reign'], source: 'Dead Reign p.161',
      rows: [[15, 'Skinny'], [40, 'Lean and athletic'], [50, 'Built; muscular and chiseled'],
             [80, 'Average'], [90, 'A bit overweight'], [100, 'Overweight']],
    },
    dr_height: {
      label: 'Height',
      systems: ['dead-reign'], source: 'Dead Reign p.161',
      rows: [[25, 'Short: under 5 feet 8 inches (1.73 m)'],
             [75, 'Average: 5 feet 8 inches to 6 feet (1.73 to 1.8 m)'],
             [95, 'Tall: 6 feet 1 inch to 6 feet 6 inches (1.85 to 1.98 m)'],
             [100, 'Very Tall: 6 feet 7 inches to 7 feet (2 to 2.1 m)']],
    },
    dr_birth_order: {
      label: 'Birth Order',
      systems: ['dead-reign'], source: 'Dead Reign p.161',
      rows: [[25, 'First Born'], [50, 'Second'], [75, 'Middle'], [100, 'Last']],
    },
    dr_environment: {
      label: 'Environment Growing Up',
      systems: ['dead-reign'], source: 'Dead Reign p.161',
      rows: [[20, 'Agricultural: farm or ranch'],
             [40, 'Rural: country community, small town or village'],
             [60, 'Suburbia: prosperous, upper-middle class city or town'],
             [85, 'Big City Person: a large, populated city was home'],
             [100, 'Urban City: a small to medium-sized city']],
    },
    dr_family_loss: {
      label: 'Survivor Family Loss',
      systems: ['dead-reign'], source: 'Dead Reign p.162',
      rows: [[60, 'Lost everyone; believes he is the last of his line'],
             [73, 'Separated from family in the chaos; does not know who is dead or alive'],
             [88, 'Lost many, but closest loved ones survived and live in a Safe Haven Community'],
             [100, 'Never had much family; feels little personal loss']],
    },
    dr_teammates: {
      label: 'Relationship to Teammates',
      systems: ['dead-reign'], source: 'Dead Reign p.162',
      // The book rolls once per other character in the group.
      rows: [[10, 'Sibling'], [20, 'Cousin or other relative'],
             [40, 'Just met, no relationship yet developed'], [50, 'Friend'],
             [70, 'Fellow survivor, and that is good enough'],
             [80, 'Rival; friendly competition to outdo the other'],
             [90, 'Finds the character a bit annoying, but tolerable'],
             [95, 'Indifferent; that might change with time'],
             [100, 'Dislikes the other character']],
    },
    dr_aptitude: {
      label: 'Special Aptitude Bonuses',
      systems: ['dead-reign'], source: 'Dead Reign p.162',
      rows: [[10, 'Sure Shot: +2 to strike with projectile weapons, guns to bows; off-balance and moving penalties halved (not explosives or thrown weapons)'],
             [20, 'Natural Combat Driver: +8% to Motorcycle or one Transportation skill; +1 initiative and +1 dodge while driving; +1 roll with impact when piloting'],
             [30, 'Natural Zombie Hunter: +1 initiative, +1 strike, +1 dodge, +2 save vs disease, +2 save vs Horror Factor, +5% save vs coma/death',
               { combat: { initiative: 1, strike: 1, dodge: 1 }, saves: { disease: 2, horror_factor: 2, coma_death_pct: 5 } }],
             [40, 'High Perception and Solid Gut Instincts: +1D4 on Perception Rolls, rolled once', { combat: { perception: '1D4' } }],
             [50, 'Quick Reaction Time: +1D4 on initiative, rolled once', { combat: { initiative: '1D4' } }],
             [60, 'Strongman: +1D6+3 to P.S. and +1 to pull punch', { attributes: { PS: '1D6+3' }, combat: { pull_punch: 1 } }],
             [70, 'Fast Learner and Jack of Many Trades: one extra M.O.S. if a Soldier, otherwise 1D4+2 Elective skills, without their usual bonuses'],
             [80, 'Quick Reflexes: +1 attack per melee and +1 to dodge', { combat: { attacks: 1, dodge: 1 } }],
             [90, 'Fearless: +1D4+2 to save vs Horror Factor; may be a hot shot who takes foolish risks', { saves: { horror_factor: '1D4+2' } }],
             [100, 'Charismatic/Charmer: +1D4+2 to M.A.; especially likable and affable', { attributes: { MA: '1D4+2' } }]],
    },
    dr_outlook: {
      label: "Outlook on Earth's Future",
      systems: ['dead-reign'], source: 'Dead Reign p.162',
      // Printed as completely optional: never forced on a player.
      rows: [[30, 'Pragmatic Hero: the odds are stacked against humanity, but giving up means death or worse'],
             [70, 'Dedicated Hero: chooses life; saves who he can and destroys the dead, ready to fight to the death'],
             [80, 'Idealistic Hero: an eternal optimist, convinced humanity will triumph and rebuild'],
             [90, 'Nihilistic Hero: expects to die, defiant and human; must never be let rise as one of them'],
             [100, 'Fated Hero: believes his survival has a higher purpose and lets fate guide him']],
    },
    dr_disposition: {
      label: 'Disposition',
      systems: ['dead-reign'], source: 'Dead Reign p.162-163',
      // Printed as completely optional: never forced on a player.
      rows: [[5, 'Bitter and hardened by the Zombie Apocalypse; gruff, intolerant, shows the enemy no mercy'],
             [10, 'Suspicious of others; secretive, slow to trust anyone or anything new'],
             [15, 'Shy: quiet and timid, tends to be a loner, but fairly sure of oneself'],
             [23, 'Gung-ho, guts and glory type who sees self as a hero'],
             [29, 'Worrywart, nervous and cautious'],
             [35, 'Hot-head, quick-tempered, emotional, but basically a good guy or gal'],
             [43, 'Schemer, gambler who likes to take chances'],
             [46, 'Blabbermouth, nice person, but too talkative and bad at keeping a secret'],
             [50, 'Optimist: the glass is half full; too trusting and a bit naive'],
             [55, 'Wild man, cocky, overconfident, takes unnecessary risks'],
             [58, 'Nice, friendly, courteous and hospitable; cares about the team'],
             [62, 'Fatalist: dark outlook, but will not give up'],
             [67, 'Snob, arrogant, feels superior to others'],
             [72, 'Tough guy, self-reliant, independent, a bit of a cocky lone wolf'],
             [76, 'Braggart about his or her abilities and exploits'],
             [80, 'Paranoid, trusts no one until proven trustworthy many times over'],
             [84, 'Paternal, overprotective of others, especially the young and green'],
             [87, 'Hero: high ideals, formal, by the book, against breaking the rules'],
             [91, 'Easy going: unflappable, calm, laid back; trusts almost anyone'],
             [95, 'Complainer: constantly aggravated about something'],
             [98, 'Peacemaker: hates discord and helps others mend fences'],
             [100, 'Schemer/Dreamer: always looking ahead, tends to miss the obvious']],
    },

    // ─── Dead Reign sourcebooks: Fear the Reaper, Endless Dead, In the Face of Death ───
    //
    // Optional tables the sourcebooks print for one kind of character (a Road
    // Reaper, a Survivalist, a youngster), labelled with that character and
    // the book so a player knows which apply. Same rules as the core's: a
    // grant carries only what is unconditional and lands in attributes,
    // combat or saves. A bonus that applies only in some fights (the Avenger's
    // strike and parry, the Psycho-Biker's berserk bonuses, the Untrusting
    // rider's Perception against traps), hit points, disarm and every skill
    // bonus stay text. A printed penalty is a negative grant. A kid trait's
    // skill the O.C.C. already has is halved and added (IFoD p.114): text,
    // with the rest of the skill arithmetic (the ruling of 2026-12-20).
    dr_reaper_personality: {
      label: 'Road Reaper Personality (Fear the Reaper)',
      systems: ['dead-reign'], source: 'Dead Reign: Fear the Reaper p.23-24',
      rows: [[20, 'Soldier Looking for Orders: a loyal grunt who carries out orders rather than giving them; +1 P.E., +1D6 Spd, +1D6 Hit Points',
               { attributes: { PE: 1, Spd: '1D6' } }],
             [40, 'Looking for Redemption: atones for a pre-Wave or post-Wave wrong (optional pre-Wave alignment 01-35 Diabolic, 36-70 Miscreant, 71-90 Aberrant, 91-00 Anarchist; now 01-35 Principled, 36-75 Scrupulous, 76-00 Unprincipled); +1 Perception, +1 M.A., +1 M.E., +2 pull punch',
               { attributes: { MA: 1, ME: 1 }, combat: { perception: 1, pull_punch: 2 } }],
             [50, 'Grim to the Grave: expects to die and means to take as many zombies as he can first; +1 initiative, +2 parry, +3 save vs Horror Factor',
               { combat: { initiative: 1, parry: 2 }, saves: { horror_factor: 3 } }],
             [60, 'Grinning Reaper: wisecracking, devil-may-care bravado that hides real fear; +1 parry, +1 roll with impact, +2 save vs Horror Factor',
               { combat: { parry: 1, roll: 1 }, saves: { horror_factor: 2 } }],
             [70, 'Untrusting: trusts no one outside the Road Reapers and prefers solo missions; +2 Perception against traps, ambush and treachery, giving +1 dodge and roll with impact; +10% Detect Ambush and Tailing if known'],
             [75, 'Avenger: lost everything and avenges injustice done to the innocent; +1 strike and parry when so driven, +1 save vs Horror Factor',
               { saves: { horror_factor: 1 } }],
             [80, 'Free Spirit: honest, optimistic idealist who lives by the spirit of the Code, not the letter of the law; +1 dodge, +1 disarm, +2 pull punch',
               { combat: { dodge: 1, pull_punch: 2 } }],
             [85, 'Rebel with a Cause: a maverick who likes the thrill of the hero role and may ignore orders to save lives; +1 M.A. and M.E., +1 initiative, +1 strike',
               { attributes: { MA: 1, ME: 1 }, combat: { initiative: 1, strike: 1 } }],
             [95, 'Natural Leader: charismatic and confident, a quick planner others follow; +2 I.Q., +1D4 M.A., +1 Perception, +1 initiative, +2 save vs Horror Factor',
               { attributes: { IQ: 2, MA: '1D4' }, combat: { perception: 1, initiative: 1 }, saves: { horror_factor: 2 } }],
             [100, 'Psycho-Biker: a raging zombie killer; only against zombies and Death Cultists or saving the innocent or a fellow rider, +1 attack per melee, +1 strike, +1 parry, +3 save vs Horror Factor']],
    },
    dr_survivalist_blame: {
      label: 'Survivalist: Who Is to Blame (Endless Dead)',
      systems: ['dead-reign'], source: 'Dead Reign: Endless Dead p.23',
      rows: [[10, 'The United Nations: the long-feared one-world government is making its move'],
             [20, 'The US Government: germ warfare; distrusts soldiers, police and federal agents'],
             [30, 'The Russians: a Cold War biological weapon, or a rogue scientist'],
             [40, 'The Chinese Government: loosed the plague to become the only superpower'],
             [50, 'Aliens: the zombies are only the first step of an invasion'],
             [60, 'The Devil: a holy war; great respect for clergy and holy places; +1 save vs Horror Factor',
               { saves: { horror_factor: 1 } }],
             [70, 'The Illuminati: a worldwide web of power unleashed the plague to rule'],
             [80, 'Corporate America: corporate greed, perhaps the Benford Group and its Altrucure vaccine'],
             [90, 'The Death Cults: they are the cause, not a symptom'],
             [100, 'Other off-the-wall theory: a celebrity, a fringe group, a curse or interdimensional travelers']],
    },
    dr_survivalist_belief: {
      label: 'Survivalist: Depth of Belief (Endless Dead)',
      systems: ['dead-reign'], source: 'Dead Reign: Endless Dead p.23',
      rows: [[33, 'Hobbyist: hunter, hiker or camper; sees only the down-to-earth theories as possible'],
             [66, 'Moderate: prepared for the end times but sane, reasonable and open to new ideas'],
             [100, 'Total Whackjob: the apocalypse proves everything; preaches and tries to convert everyone']],
    },
    dr_kid_alignment: {
      label: 'Youngster Alignment (In the Face of Death)',
      systems: ['dead-reign'], source: 'Dead Reign: In the Face of Death p.113',
      // Unlike the core's table this one prints two evil rows, "young enough to change".
      rows: [[40, 'Principled'], [70, 'Scrupulous'], [88, 'Unprincipled'], [97, 'Anarchist'],
             [99, 'Aberrant'], [100, 'Miscreant']],
    },
    dr_kid_trait: {
      label: 'Kid Personality Trait (In the Face of Death)',
      systems: ['dead-reign'], source: 'Dead Reign: In the Face of Death p.114-116',
      rows: [[9, 'Bookworm/Nerd: +2 I.Q. and M.E., +1 Perception, +5% Communications, Electrical, Science and Technical skills; -2 P.S., -1 P.P., -5% Physical and Wilderness skills',
               { attributes: { IQ: 2, ME: 2, PS: -2, PP: -1 }, combat: { perception: 1 } }],
             [18, 'Brave and Quick to Action: +1 M.E. and P.P., +2 P.S., +1 strike and parry, +2 save vs Horror Factor, bonus skill Athletics (General) or Kick Boxing; -1 Perception',
               { attributes: { ME: 1, PP: 1, PS: 2 }, combat: { strike: 1, parry: 1, perception: -1 }, saves: { horror_factor: 2 } }],
             [27, 'Gentle and Kind: always a good alignment; +1 I.Q. and M.E., +2 M.A., +1 Perception (+2 to notice someone in distress); -1 P.S., -1 save vs Horror Factor',
               { attributes: { IQ: 1, ME: 1, MA: 2, PS: -1 }, combat: { perception: 1 }, saves: { horror_factor: -1 } }],
             [36, 'Hothead: +1 P.S., +2 Spd, +1 initiative, +1 strike, bonus skill Kick Boxing or Wrestling; -1 M.E. and M.A., -1 Perception',
               { attributes: { PS: 1, Spd: 2, ME: -1, MA: -1 }, combat: { initiative: 1, strike: 1, perception: -1 } }],
             [45, 'Impatient and Distracted: +1 P.S., +1 Perception to notice strangers, clues and secrets, +5% Wilderness skills, bonus skill Tailing (+10%); -5% all skills but Physical and Wilderness',
               { attributes: { PS: 1 } }],
             [54, 'Show Off: +1 M.A. and P.P., +2 Spd, +1 initiative, +1 dodge, +1 save vs Horror Factor, bonus skills Climb (+10%) and Escape Artist (+10%); -1 M.E., -2 Perception',
               { attributes: { MA: 1, PP: 1, Spd: 2, ME: -1 }, combat: { initiative: 1, dodge: 1, perception: -2 }, saves: { horror_factor: 1 } }],
             [63, 'Shy and Slow to Action: +1 I.Q., M.E. and P.E., +1 Perception, bonus skills Detect Concealment (+10%) and Intelligence (+10%); -1 initiative, -1 dodge, -1 save vs Horror Factor',
               { attributes: { IQ: 1, ME: 1, PE: 1 }, combat: { perception: 1, initiative: -1, dodge: -1 }, saves: { horror_factor: -1 } }],
             [72, 'Street Urchin: +1 I.Q. and M.A., +1D4 Spd, bonus skills Find Contraband (+10%), Roadwise (+20%) and Streetwise (+20%); -5% Electrical, Medical, Science and Technical skills',
               { attributes: { IQ: 1, MA: 1, Spd: '1D4' } }],
             [81, 'Tall and Lanky: 2D4+4 inches taller, looks 1D4 years older; +1 P.P., +1D6 Spd, +1 strike, one Ancient W.P. of choice; -1 dodge, -5% Prowl',
               { attributes: { PP: 1, Spd: '1D6' }, combat: { strike: 1, dodge: -1 } }],
             [90, 'Tiny but Wiry: a third smaller and lighter; +2 P.P., +1 dodge, bonus skills Acrobatics (+5%) and Prowl (+10%); -2 P.S. and Spd, not physically intimidating',
               { attributes: { PP: 2, PS: -2, Spd: -2 }, combat: { dodge: 1 } }],
             [100, 'Tough Bruiser: 1D4+2 inches taller and 40% heavier; +1D6 P.S., +1 P.E., +1 strike and disarm, bonus skills Body Building & Weightlifting and Hand to Hand: Expert or Martial Arts; -1 M.E., M.A. and Spd, -1 Perception',
               { attributes: { PS: '1D6', PE: 1, ME: -1, MA: -1, Spd: -1 }, combat: { strike: 1, perception: -1 } }]],
    },
    dr_kid_family: {
      label: 'Kid Family Survivor Status (In the Face of Death)',
      systems: ['dead-reign'], source: 'Dead Reign: In the Face of Death p.116',
      rows: [[10, 'Lucked out: the whole immediate family survived and lives in the city'],
             [20, 'Lost father; the rest of the immediate family survived in the city'],
             [30, 'Lost mother; the rest of the immediate family survived in the city'],
             [40, 'Lost both parents; the oldest, responsible for 1D4 younger siblings'],
             [50, 'Lost both parents; the youngest of 1D4 siblings, longing to be taken seriously'],
             [60, 'Lost everyone except 1D4 siblings or cousins, who rely on each other'],
             [70, 'Alone: separated from family and still searching, sure some survived'],
             [80, 'The two of us: only the character and a brother, sister or cousin survived'],
             [90, 'Me and my best friend: both lost their families and have only each other'],
             [100, 'Completely alone: lost everyone; fiercely loyal to new friends, untrusting of strangers']],
    },

    // ─── Beyond the Supernatural (printed p.24-26) ───
    //
    // Optional Ways to Round Out Your Character, in the book's order. Keyed
    // `bts_*` for the reason Dead Reign's are `dr_*`. The book's Age entry is
    // advice, not a table. Long results are condensed. No row grants an
    // attribute, combat or save number, so none carries a bonuses block: the
    // Magician's skill bonus and the languages stay text (ruling of 2026-12-20).
    bts_birth_order: {
      label: 'Birth Order',
      systems: ['beyond-the-supernatural'], source: 'Beyond the Supernatural p.24',
      rows: [[30, 'First Born'], [44, 'Second Born'], [55, 'Third Born'], [65, 'Fourth Born'],
             [80, 'Last Born'], [90, 'First Born of Twins'], [100, 'Illegitimate']],
    },
    bts_weight: {
      label: 'Weight',
      systems: ['beyond-the-supernatural'], source: 'Beyond the Supernatural p.24',
      // Average: 150-180 lbs male, 110-140 lbs female.
      rows: [[10, 'Skinny'], [30, 'Thin'], [55, 'Average'], [74, 'Husky'], [89, 'Potbelly'], [100, 'Obese']],
    },
    bts_height: {
      label: 'Height',
      systems: ['beyond-the-supernatural'], source: 'Beyond the Supernatural p.24',
      // Average: 6 ft male, 5 ft 6 in female.
      rows: [[30, 'Short'], [70, 'Average'], [100, 'Tall']],
    },
    bts_disposition: {
      label: 'Disposition',
      systems: ['beyond-the-supernatural'], source: 'Beyond the Supernatural p.24',
      rows: [[10, 'Mean, suspicious, vengeful'],
             [15, 'Shy, timid, tends to be a loner'],
             [20, 'Gung-ho, guts and glory type who sees himself as a hero; likes combat'],
             [25, 'Worry wart, nervous and cautious'],
             [37, 'Hot-head, quick-tempered, emotional, but basically nice'],
             [45, 'Schemer; gambler who likes to take chances'],
             [50, 'Blabber-mouth, nice guy, but too talkative'],
             [56, 'Wild man, cocky, overconfident, takes unnecessary risks'],
             [66, 'Nice guy, friendly, courteous and hospitable'],
             [76, 'Snob, arrogant, feels superior to others'],
             [84, 'Tough guy, self-reliant, cocky, a lone wolf'],
             [89, 'Paternal, overbearing, overprotective of others, especially the young'],
             [94, 'Complainer, constantly aggravated about something'],
             [100, 'Paranoid, trusts no one']],
    },
    bts_background: {
      label: 'Character Background',
      systems: ['beyond-the-supernatural'], source: 'Beyond the Supernatural p.25',
      rows: [[25, 'Just Curious: a lifelong student of the supernatural, more intrigued than frightened by it'],
             [35, 'Witness to the Supernatural: saw a major supernatural event as a teenager and wants to know more'],
             [40, 'Traumatic Change: a recent traumatic exposure turned disbelief or ignorance into obsession'],
             [50, 'Haunted: ghosts have turned up around the character since childhood, curious but harmless'],
             [55, 'Formerly Insane: once institutionalized over an encounter he cannot remember; roll on the Insanity Tables; may revert under severe stress'],
             [60, 'Former Drug Addict/Alcoholic: reformed, but may slip under severe pressure'],
             [65, 'Befriended by Mystic: a Psychic Sensitive, since vanished, identified the character\'s powers early in life'],
             [70, 'Befriended by Ghost: an astral Spirit Guide has followed the character since childhood; it has no real power and needs telepathy, empathy or Astral Projection to communicate'],
             [75, 'Fraud Artist: once earned money as a fake psychic, then found the supernatural is real; despises charlatans'],
             [80, 'Shaman: learned the occult and trained as a shaman in another culture; fluent in its language as well as English'],
             [85, 'Magician: a former student of stage magic; +10% on related skills chosen (Sleight of Hand, Escape Artist, Palming and the like)'],
             [90, 'Driven: a fanatic, always trying to convince others that the supernatural exists'],
             [95, 'Psychic Relative: a living relative 1D6x10 years older has the same P.C.C. and can occasionally offer a hint'],
             [100, 'Psychic Family: everyone in the family is the equivalent of a P.C.C.; about 70% have one or more insanities']],
    },
    bts_family_psychic: {
      label: 'Family History of Psychic Phenomena',
      systems: ['beyond-the-supernatural'], source: 'Beyond the Supernatural p.26',
      rows: [[16, 'Grandmother sensed disasters and had prophetic dreams, but nobody else'],
             [34, 'None: nobody remembers any psychic abilities in the family'],
             [50, 'Some, but nothing special: little flashes of hunches, luck and intuition'],
             [65, 'A long history going back 2D4 known generations: total recall, speed reading, see the invisible, divination, bio-manipulation and clairvoyant flashes'],
             [82, 'None, but a relative of one grandparent was said to have dabbled in magic'],
             [100, 'None in the last two or three generations, but one or more distant relatives were known for unusual powers (shaman, healer, seer, witch or the like)']],
    },
    bts_environment: {
      label: 'Type of Environment',
      systems: ['beyond-the-supernatural'], source: 'Beyond the Supernatural p.26',
      rows: [[20, 'Agricultural/Farm Community'], [40, 'Countryside, small town or village'],
             [60, 'Suburb, small city or large town'],
             [85, 'Large City (New York, Los Angeles, Detroit, Toronto, London)'], [100, 'City, Medium Size']],
    },
    bts_social: {
      label: 'Social/Economic Background',
      systems: ['beyond-the-supernatural'], source: 'Beyond the Supernatural p.26',
      rows: [[9, 'Military/Middle Class'], [19, 'Laborer/Poor'], [29, 'Laborer/Lower Class'],
             [59, 'Laborer/Middle Class'], [74, 'Skilled/Middle Class'],
             [84, 'Highly Skilled/Upper Middle to Upper Class'], [89, 'Political/Upper Middle Class'],
             [100, 'Wealthy']],
    },
    bts_land_of_origin: {
      label: 'Land of Origin (Earth)',
      systems: ['beyond-the-supernatural'], source: 'Beyond the Supernatural p.26',
      // A non-English background speaks that language at 75% and cannot read it.
      rows: [[10, 'Australia'], [20, 'Europe; Great Britain'], [51, 'United States'], [68, 'Canada'],
             [80, 'Europe; Non-English speaking'], [90, 'South America'], [100, 'Asia/Middle East']],
    },
    bts_manifested: {
      label: 'When Special Ability First Manifested',
      systems: ['beyond-the-supernatural'], source: 'Beyond the Supernatural p.26',
      rows: [[11, 'Child'], [29, 'Preteen'], [50, 'Early Teens'], [74, 'Late Teens'], [100, 'Recently']],
    },
  };

  // ─── Starting money rolled on tables ───
  //
  // A game whose book rolls starting money on percentile tables instead of
  // printing a sum with each class. Used only where the class states no
  // `starting_money` of its own (js/wizard-rules.js settleTableMoney).
  //
  // Rows are [maxRoll, text, cash]. `cash`, where a row has it, is what counts
  // as money in hand: a number or dice. Dice in square brackets are rolled into
  // the text. Property, stocks, a trust fund and bonds are text only, because
  // none of them is money until it is sold or paid out. `bio` is the field the
  // text is kept in; Life Savings is all cash and needs none.
  const STARTING_MONEY_TABLES = {
    'beyond-the-supernatural': {
      savings: {
        label: 'Life Savings', source: 'Beyond the Supernatural p.15',
        rows: [[12, '$1,000', 1000], [26, '$2,000', 2000], [38, '$3,000', 3000], [50, '$4,000', 4000],
               [63, '$6,000', 6000], [76, '$8,000', 8000], [88, '$10,000', 10000], [100, '$12,000', 12000]],
      },
      inheritance: {
        label: 'Inheritance', source: 'Beyond the Supernatural p.15-16', bio: 'inheritance',
        rows: [[10, 'Cash', '2D6x1000'],
               [20, 'Comic book collection: list value $[4D6x1000], [3D4] months to liquidate; a quick sale to a dealer gets 30%'],
               [30, 'Cash', '4D6x100'],
               [40, 'Blue chip stocks: [2D4x100] shares at about $100 each, less a 2% broker\'s fee on each sale; the price of what is kept moves 1D20 dollars a month (1D20: 1-10 down, 11-20 up)'],
               [50, 'House: value $[2D6x10000], [4D4] months to sell at full value; a quick sale takes 30% off'],
               [60, 'Trust fund: $[3D4x10000]; only 10% of the total may be drawn per year, and the last $10,000 is paid as a lump sum'],
               [70, 'Coin collection: value $[2D4x10000], [3D4] months to get full value; a quick sale gets 60%'],
               [80, 'Cash', '6D6x1000'],
               [90, 'Antiques: value $[2D4x10000], [4D4] months to get full value; a quick sale gets 50%'],
               [100, 'Bonds: $[1D6x10000], maturing in [1D4] years; any cashed early pay half value']],
      },
      automobile: {
        label: 'Automobile', source: 'Beyond the Supernatural p.16', bio: 'automobile',
        rows: [[33, 'Brand new, player\'s choice; cost $18,000, on payments'],
               [70, 'Bought new, [1D6] years old; almost all paid for'],
               [100, 'Clunker, bought used; [2D6] years old']],
      },
    },
  };

  const startingMoneyTablesFor = (system) =>
    (Object.hasOwn(STARTING_MONEY_TABLES, system) ? STARTING_MONEY_TABLES[system] : null);

  // The bio fields those tables fill, as [key, label], for the pages that must
  // give each one an input. Empty for a game with no such tables.
  const startingMoneyFields = (system) =>
    Object.values(startingMoneyTablesFor(system) || {}).filter((t) => t.bio).map((t) => [t.bio, t.label]);

  // One table rolled: { roll, text, cash }. `rollDice` is dice.js's evalDice,
  // passed in as it is to rollBonusBlock. `roll` may be given instead of rolled.
  function rollMoneyTable(system, key, rollDice, roll = 1 + Math.floor(Math.random() * 100)) {
    const row = startingMoneyTablesFor(system)?.[key]?.rows.find(([max]) => roll <= max);
    if (!row || !(roll >= 1)) return null;
    const [, said, sum] = row;
    const cash = sum == null ? 0 : typeof sum === 'number' ? sum : Number(rollDice(sum));
    let text = said.replace(/\[([^\]]+)\]/g, (_, dice) => Number(rollDice(dice)).toLocaleString('en-US'));
    if (typeof sum === 'string') text += `: $${cash.toLocaleString('en-US')}`;
    return { roll, text, cash };
  }

  // The entry a given percentile lands on. Out of range returns null rather
  // than clamping, so a bad roll is visible instead of silently becoming "01".
  function backgroundRow(key, roll) {
    const table = BACKGROUND_TABLES[key];
    const n = Number(roll);
    if (!table || !Number.isFinite(n) || n < 1 || n > 100) return null;
    return table.rows.find(([max]) => n <= max) || null;
  }
  function backgroundResult(key, roll) {
    const row = backgroundRow(key, roll);
    return row ? row[1] : null;
  }

  // The tables a character in `system` is offered, in their printed order. An
  // untagged table is offered in every system, as all nine always were.
  function backgroundTablesFor(system) {
    return Object.keys(BACKGROUND_TABLES).filter((k) => {
      const only = BACKGROUND_TABLES[k].systems;
      return !Array.isArray(only) || only.includes(system);
    });
  }

  // A row's bonuses block, rolled into plain numbers. `rollDice` turns "1D6+3"
  // into a number; the page passes dice.js's evalDiceBonus, since this file is
  // a classic script and cannot import it. A dice value with no roller, or one
  // that does not parse, contributes nothing rather than a guess. Returns null
  // for a row that grants nothing, so "text only" stays distinguishable.
  function rollBonusBlock(block, rollDice) {
    if (!block || typeof block !== 'object') return null;
    const out = {};
    for (const g of BONUS_GROUPS) {
      for (const [k, v] of Object.entries(block[g] || {})) {
        if (g === 'saves' && k === 'other') continue;
        let val = null;
        for (const one of [v].flat()) {
          let x = null;
          if (typeof one === 'number') x = one;
          else if (typeof one === 'string' && typeof rollDice === 'function') x = Number(rollDice(one));
          if (Number.isFinite(x)) val = (val ?? 0) + x;
        }
        if (val != null && val !== 0) (out[g] ||= {})[k] = val;
      }
    }
    return Object.keys(out).length ? out : null;
  }

  // Several tables' rolled blocks, summed into one { attributes, combat, saves }.
  function sumBackgroundBonuses(blocks) {
    const out = { attributes: {}, combat: {}, saves: {} };
    for (const b of Object.values(blocks || {})) {
      for (const g of BONUS_GROUPS) {
        for (const [k, v] of Object.entries(b?.[g] || {})) {
          if (typeof v === 'number' && Number.isFinite(v)) out[g][k] = (out[g][k] || 0) + v;
        }
      }
    }
    return out;
  }

  // "+2 strike, +1D6 P.S." for a rolled block, for the Details step and the
  // sheet. Keys are shown as stored, attributes in their printed abbreviation.
  const ATTR_ABBR = { IQ: 'I.Q.', ME: 'M.E.', MA: 'M.A.', PS: 'P.S.', PP: 'P.P.', PE: 'P.E.', PB: 'P.B.', Spd: 'Spd' };
  function describeBonuses(block) {
    const bits = [];
    for (const g of BONUS_GROUPS) {
      for (const [k, v] of Object.entries(block?.[g] || {})) {
        const name = g === 'attributes' ? (ATTR_ABBR[k] || k)
          : (g === 'saves' ? `save vs ${k.replace(/_/g, ' ')}` : k.replace(/_/g, ' '));
        bits.push(`${v > 0 ? '+' : ''}${v} ${name}`);
      }
    }
    return bits.join(', ');
  }

  // `double` applies the Age table's note — twice the years for an elf, dwarf
  // or changeling. It only means anything on a numeric table. `bonuses` is the
  // result's grant rolled into numbers, or null for a text-only result.
  function rollBackground(key, { double = false, rollDice = null } = {}) {
    const table = BACKGROUND_TABLES[key];
    if (!table) return null;
    const roll = 1 + Math.floor(Math.random() * 100);
    const row = backgroundRow(key, roll);
    let text = row ? row[1] : null;
    if (text != null && table.numeric) {
      text = (Number(text) * (double ? 2 : 1)) + (table.suffix || '');
    }
    return { roll, text, bonuses: rollBonusBlock(row?.[2], rollDice) };
  }

  // A game whose book ROLLS the class in the occupation slot, as
  // [upper bound, class id] rows on a d100, by system. The wizard's Occupation
  // step offers the roll beside its list, and a hand pick stays open. A system
  // missing here offers no roll: Heroes Unlimited prints such a table too and
  // is left a pick on purpose (ruling of 2026-12-20).
  //
  // Beyond the Supernatural, printed 27, eleven bands. Each class's own page
  // states its band in prose, and test/checks/occupation-roll.mjs holds the
  // two together.
  const OCCUPATION_ROLLS = {
    'beyond-the-supernatural': {
      label: 'Educational Level',
      source: 'Beyond the Supernatural p.27',
      rows: [
        [9, 'bts-edu-high-school'],
        [18, 'bts-edu-military'],
        [27, 'bts-edu-trade-school'],
        [36, 'bts-edu-one-year-college'],
        [45, 'bts-edu-two-years-college'],
        [54, 'bts-edu-three-years-college'],
        [63, 'bts-edu-four-years-college'],
        [72, 'bts-edu-military-specialist'],
        [81, 'bts-edu-bachelors'],
        [90, 'bts-edu-masters'],
        [100, 'bts-edu-doctorate'],
      ],
    },
  };

  const occupationRollTable = (system) =>
    (Object.hasOwn(OCCUPATION_ROLLS, system) ? OCCUPATION_ROLLS[system] : null);

  // The class id a d100 result lands on, or null off the table.
  function occupationRollResult(system, roll) {
    if (!Number.isInteger(roll) || roll < 1) return null;
    return occupationRollTable(system)?.rows.find(([max]) => roll <= max)?.[1] ?? null;
  }

  // ─── Insanity tables, rolled in play ───
  //
  // Offered on the sheet's Notes tab, never in the wizard: the book has a
  // character start sound and roll after a trauma. Keyed by system; a game
  // missing here shows no control, and another game's tables are one more key.
  //
  //   tables     each { label, source, rows }, rows as [maxRoll, text]. A third
  //              member names the table the result sends you on to.
  //     then     a table rolled after ANY result of this one.
  //     part     true for a table only ever reached from another, so not listed.
  //   reference  [title, text] pairs shown beside the roller and never rolled:
  //              what calls for a roll, and what cures the result.
  //
  // Results are condensed, with every number kept. Nothing here is applied to
  // the character: a penalty is text for the player, in the notes.
  const INSANITY_TABLES = {
    'beyond-the-supernatural': {
      tables: {
        random: {
          label: 'Random Insanity (from trauma)', source: 'Beyond the Supernatural p.21',
          rows: [[10, 'Reborn: alignment reversal; good becomes evil, evil becomes good, selfish becomes principled or scrupulous'],
                 [20, 'Neurosis', 'neurosis'],
                 [25, 'Compulsive liar, even if of a good alignment'],
                 [30, 'Kleptomaniac: a compulsion to steal, even if of a good alignment'],
                 [40, 'Obsession', 'obsession'],
                 [50, 'Phobia', 'phobia'],
                 [60, 'Psychosis', 'psychosis'],
                 [70, 'Fear of animals: runs away when confronted by small, furry things'],
                 [80, 'Recluse: prefers to be alone, quiet, unobtrusive'],
                 [90, 'Affective disorder', 'affective'],
                 [100, 'Fear of the dark: gibbers and collapses completely while in the dark']],
        },
        random_optional: {
          label: 'Random Insanity (optional table)', source: 'Beyond the Supernatural p.21',
          rows: [[19, 'Affective disorder', 'affective'], [45, 'Neurosis', 'neurosis'], [65, 'Phobia', 'phobia'],
                 [85, 'Obsession', 'obsession'], [100, 'Psychosis', 'psychosis']],
        },
        affective: {
          label: 'Affective Disorder', source: 'Beyond the Supernatural p.21',
          rows: [[19, 'Frightened by loud noises, to the point of cowering and wetting self'],
                 [35, 'Disgusted by anything sticky; goes to any length to avoid touching it'],
                 [54, 'Obsessed with cleanliness; must clean any area he is in for more than a few minutes'],
                 [75, 'Outraged by acts of violence and turns violent himself: 72% chance of going berserk and attacking whoever did it, without regard for self; +1 to strike, +2 to damage'],
                 [88, 'Hates music and musicians; tries to destroy or stop the source of the noise'],
                 [100, 'Intimidated by spoken language: cannot speak meaningful sentences and must sign or write']],
        },
        neurosis: {
          label: 'Neurosis', source: 'Beyond the Supernatural p.21',
          rows: [[18, 'Fear of the dark: gibbers and collapses completely while in the dark'],
                 [34, 'Fear of animals: runs away when confronted by small, furry things'],
                 [49, 'Cannot tell the truth: compulsive liar, even if of a good alignment'],
                 [64, 'Invasion of the Body Snatchers: acute paranoia toward supernatural entities, anyone of alien heritage and even humans born off the Earth'],
                 [85, 'Fear of heights: frozen above the second story, but fine as long as the ground is not visible'],
                 [100, 'Fear of success: sabotages self at critical or high pressure moments; -15% to all skills, -3 to hit, dodge, parry and damage while they last']],
        },
        phobia: {
          label: 'Phobia', source: 'Beyond the Supernatural p.22',
          rows: [[3, 'Undead'], [6, 'Reptiles'], [9, 'Scientists'], [12, 'Mutants'], [15, 'Snakes'], [19, 'Ghosts'],
                 [22, 'Confining enclosures'], [26, 'Skeletons'], [29, 'Darkness'], [32, 'Graveyards and burial mounds'],
                 [35, 'Abandoned old houses and buildings'], [39, 'Giant creatures and monsters'], [44, 'Basements and cellars'],
                 [48, 'Corpses'], [51, 'Users of magic'], [54, 'Spiders'], [57, 'Tombs'], [61, 'Cats'], [64, 'Heights'],
                 [67, 'Dogs'], [70, 'Contamination'], [73, 'Psychic strangers'], [77, 'Insects'], [80, 'Flying'],
                 [84, 'Bats and bat-like things'], [87, 'Water'], [90, 'Computers'], [93, 'Psychic healing'],
                 [96, 'Open spaces'], [100, 'Supernatural entities']],
        },
        obsession: {
          label: 'Obsession', source: 'Beyond the Supernatural p.23', then: 'obsession_focus',
          rows: [[5, 'Timeliness: a fanatic about being punctual, or always late'],
                 [12, 'High technology: loves to acquire and use it, or loathes it'],
                 [20, 'Women (or men, for a woman character)'],
                 [27, 'Wealth'],
                 [35, 'Secrecy: prizes it above all else, or abhors the thought of keeping secrets'],
                 [43, 'A specific individual'],
                 [50, 'A specific object, item or animal'],
                 [55, 'Appearance: fashion plate or slob'],
                 [63, 'Danger: loves the thrill, the deadlier the better, or despises it and is overly cautious and jumpy'],
                 [70, 'Food: covets only the finest, or as readily eats worms and stale food'],
                 [78, 'Alcohol: a heavy drinker with a taste for the finest, or a fanatical anti-alcohol prude'],
                 [86, 'Gambling: will bet it all, or an anti-gambling fanatic'],
                 [92, 'Solitude: loves being alone and grows irrationally angry if interrupted, or cannot stand being alone even briefly'],
                 [100, 'Crime-busting: a hero is obsessed with stamping out crime and evil; a villain loves being a criminal mastermind']],
        },
        obsession_focus: {
          label: 'Focus of the Obsession', source: 'Beyond the Supernatural p.22', part: true,
          rows: [[50, 'Love/desire'], [100, 'Hate/destroy']],
        },
        psychosis: {
          label: 'Psychosis', source: 'Beyond the Supernatural p.21-22',
          rows: [[15, 'Hysterical blindness when under pressure: 1-89% likelihood, rolled for each situation'],
                 [28, 'Paranoid type: everyone is out to get you; trusts no one'],
                 [49, 'Manic depressive: a week of severe depression (-5% on all skills), then a manic week (+5% on all skills); 30% chance of alcoholism'],
                 [73, 'Schizophrenia: passive, jumpy and easily frightened; hears voices saying all the angels are dead; 50% chance of alcoholism or drug addiction'],
                 [85, 'Mindless aggression', 'mindless_aggression'],
                 [100, 'Becomes a psychiatrist and tries to cure everyone around, for stiff fees']],
        },
        mindless_aggression: {
          label: 'Mindless Aggression', source: 'Beyond the Supernatural p.22', part: true,
          rows: [[94, 'Semi-functional: when frustrated, angry or upset, 72% likelihood of going berserk and lashing out at anyone around until killed or confined; 3-18 minutes of confinement to regain composure'],
                 [100, 'Non-functional/homicidal: continually berserk until confined or killed; one lucid day a week, spent trying to talk your way out']],
        },
        alcoholism: {
          label: 'Alcoholism: effects while intoxicated', source: 'Beyond the Supernatural p.23',
          rows: [[10, 'Mean, hostile, strong; +2 to damage'],
                 [20, 'Quick temper, argumentative; +1 on initiative, -1 to parry or dodge'],
                 [30, 'Impulsive, takes risks; +2 on initiative'],
                 [40, 'Quiet, withdrawn; -2% on all skills'],
                 [50, 'Paranoid, trusts no one, agitated; +1 on initiative'],
                 [60, 'Moody, sad; -5% on all skills'],
                 [70, 'Secure and self-assured only while intoxicated; -2% on all skills when sober'],
                 [80, 'Depressed, pessimistic; -5% on all skills'],
                 [90, 'Hyper, agitated, always moving, distracted; -2 on initiative'],
                 [100, 'Super syndrome: believes he is best when intoxicated; +5% on all skills when intoxicated, -10% when sober']],
        },
        drug_addiction: {
          label: 'Drug addiction: effects while intoxicated', source: 'Beyond the Supernatural p.24',
          rows: [[10, 'Quick temper, argumentative; +1 on initiative'],
                 [20, 'Totally passive, confused, will not attack, wants to be left alone; -5 to parry, dodge and roll with punch or fall'],
                 [30, 'Extremely paranoid, trusts not even friends; +1 on initiative'],
                 [40, 'Disoriented, has difficulty following movement; -4 to parry and dodge, -2 to strike'],
                 [50, 'Hallucinations, oblivious to reality; -4 to parry and dodge, 50% chance of not recognizing friend, foe or danger, attacking a friend, or cringing from phantoms'],
                 [60, 'Withdrawn, quiet; -6% on all skills'],
                 [70, 'Secure and self-assured only while high; -4% on all skills when not on drugs'],
                 [80, 'Depressed, pessimistic; -8% on all skills'],
                 [85, 'Reoccurring hallucinations under severe pressure or in combat: 43% chance of a flashback, -4 to parry and dodge, 50% chance of not recognizing friend, foe or danger'],
                 [91, 'Hyper, agitated, always moving, distracted; -2 on initiative, -2% on all skills'],
                 [100, 'Super syndrome: believes drugs heighten his abilities; +1 to strike, parry and dodge and +6% on all skills when high; -1 to strike, parry and dodge and -12% on all skills when straight']],
        },
      },
      reference: [
        ['What calls for a roll (p.21)', 'Torture, two to eight weeks: Random Insanity once; nine weeks or more: Random Insanity and Neurosis, once each. '
          + 'Terrifying drug-induced hallucinations: Phobia, or Random Insanity if extreme, lengthy or reoccurring; meeting the subject in real life has a 70% chance of another Random Insanity. '
          + 'A shockingly grotesque atrocity: Phobia. A terrible brush with death: Random Insanity. '
          + 'Seeing the terrible death of a deeply loved one: Psychosis. Severe physical disability: 60% chance of alcoholism or drug addiction. '
          + 'Accidentally causing several innocent deaths, for a good alignment: Random Insanity.'],
        ['Repeats (p.21-22)', 'More than one phobia, obsession, psychosis or affective disorder is possible. If the same one comes up, ignore it and roll again. The player and G.M. may choose a phobia that fits the trauma instead of rolling.'],
        ['Phobic panic (p.22)', 'Among friends who can soothe him, a 40% chance to hold out long enough to avoid the object of the fear. Otherwise roll: '
          + '01-25 passes out for 2D4 minutes; 26-80 flees at top speed and fights only if there is no other escape; '
          + '81-00 paralyzed, with no attacks, skills or movement until the object is gone or he is dragged away.'],
        ['Cures (p.23)', 'Affective disorder or neurosis, at least three months of therapy: 01-29 no effect, three more months; 30-69 half cured, returns under stress 48% of the time; 70-00 total cure. '
          + 'Psychosis, at least six months: 01-33 no effect, six more months; 34-68 replaced by a phobia; 69-00 total cure. '
          + 'Phobia, at least three months; it can only be lessened: 01-39 no effect; 40-88 functions normally but still dislikes it; 89-00 intensified, 50% likelihood of complete paralysis until it or he is removed. '
          + 'Similar therapy can help obsessions. Sessions are about $75 each, two a week.'],
        ['Alcoholism (p.23)', 'Intoxicated 80% of the time and totally drunk 25%; 50% in a crisis. Totally drunk: -4 on initiative, -2 to strike, parry and dodge, half speed, -12% on all skills. '
          + 'Withdrawal, first week: -5% on all skills, -2 on initiative, strike, parry and dodge, 40% chance of going back to drinking. Second week: -2% on all skills, -2 on initiative, -1 to strike, parry and dodge, 20%. '
          + 'Third to sixth week: -2 on initiative, 13% each week. Next six months: 15% in each pressure situation. After that: 5% in a crisis, and 43% likelihood of addiction again for each drink taken. It may be fought repeatedly.'],
        ['Drug addiction (p.24)', 'A dose takes 15 to 20 minutes to work, lasts 45 minutes to two hours and stays in the system 48 hours; an addict needs one at least once or twice a day. '
          + 'Cold turkey, first week: -35% on all skills, -8 on all combat skills, violently ill, 75% likelihood of taking the drug if available. Second week: -20%, -4, 50%. '
          + 'Third week: -10% on all skills, -2 to strike, parry and dodge, 28%. Fourth week: detoxified, 14%. Next six months: 10% under extreme pressure. After that: 3%. It may be fought repeatedly.'],
      ],
    },
  };

  const insanityTablesFor = (system) =>
    (Object.hasOwn(INSANITY_TABLES, system) ? INSANITY_TABLES[system] : null);

  // One table rolled and everything it leads to, in order: [{ label, roll,
  // text }]. `d100` is a parameter so a check can say what the dice show. Null
  // for a table this system does not have.
  function rollInsanity(system, key, d100 = () => 1 + Math.floor(Math.random() * 100)) {
    const tables = insanityTablesFor(system)?.tables;
    if (!tables || !Object.hasOwn(tables, key)) return null;
    const out = [];
    for (const queue = [key]; queue.length;) {
      const table = tables[queue.shift()];
      const roll = d100();
      const row = table.rows.find(([max]) => roll <= max);
      if (!row || !(roll >= 1)) return null;
      out.push({ label: table.label, roll, text: row[1] });
      if (row[2]) queue.push(row[2]);
      if (table.then) queue.push(table.then);
    }
    return out;
  }

  // "Insanity - Obsession (22): Wealth; Focus of the Obsession (70): Hate/destroy"
  const insanityNote = (rolls) =>
    'Insanity - ' + rolls.map((r) => `${r.label} (${String(r.roll % 100).padStart(2, '0')}): ${r.text}`).join('; ');

  global.rules = {
    ALIGNMENT_GROUPS, ALIGNMENTS, alignmentGroup, isAlignment, alignmentOptions,
    currencyLabel,
    BACKGROUND_TABLES, backgroundResult, backgroundRow, backgroundTablesFor, rollBackground,
    rollBonusBlock, sumBackgroundBonuses, describeBonuses,
    STARTING_MONEY_TABLES, startingMoneyTablesFor, startingMoneyFields, rollMoneyTable,
    OCCUPATION_ROLLS, occupationRollTable, occupationRollResult,
    INSANITY_TABLES, insanityTablesFor, rollInsanity, insanityNote,
  };
})(globalThis);
