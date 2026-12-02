// Builds the six Tarlok class drafts (Skraypers printed 11-28) into ./drafts.
import fs from 'node:fs';
import path from 'node:path';
const OUT = path.join(path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Z]:)/, '$1'), 'drafts');
fs.mkdirSync(OUT, { recursive: true });

const SRC = 'Rifts Dimension Book 4: Skraypers';
const range = (a, b, s = 1) => { const r = []; for (let i = a; i <= b; i += s) r.push(i); return r; };

// ladder spec: [group, key, amount, levels]
const MALE = [
  ['combat', 'initiative', 1, [1, 3, 5, 7, 9, 11, 13, 15]],
  ['combat', 'strike', 1, [1, 2, 4, 6, 8, 12, 15]],
  ['combat', 'parry', 1, [1, 3, 6, 8, 11, 14]],
  ['combat', 'dodge', 1, [1, 3, 6, 8, 11, 14]],
  ['combat', 'disarm', 1, [2, 4, 6, 8, 12, 15]],
  ['combat', 'pull_punch', 1, [1, 2, 4, 5, 6, 8, 10, 12, 14]],
  ['combat', 'roll', 2, [2, 6, 10]],
  ['saves', 'coma_death_pct', 10, [1]],
  ['saves', 'coma_death_pct', 5, [7, 10, 13, 15]],
  ['saves', 'possession', 1, [1, 9, 15]],
  ['saves', 'horror_factor', 1, [2, 4, 5, 6, 8, 9, 10, 12, 14, 15]],
];
const MALE_ATTACKS = [['combat', 'attacks', 1, [2, 4, 6, 8, 10, 12, 14]]];
const FEMALE = [
  ['combat', 'initiative', 1, [3, 6, 9, 12, 15]],
  ['combat', 'strike', 1, [1, 3, 7, 10, 13, 15]],
  ['combat', 'parry', 1, [1, 3, 6, 9, 12, 15]],
  ['combat', 'dodge', 1, [1, 3, 6, 9, 12, 15]],
  ['combat', 'disarm', 1, [1]],
  ['combat', 'pull_punch', 2, [1]],
  ['combat', 'roll', 3, [1]],
  ['saves', 'coma_death_pct', 10, [1]],
  ['saves', 'coma_death_pct', 5, [7, 10, 13, 15]],
  ['saves', 'possession', 1, [1, 9, 15]],
  ['saves', 'horror_factor', 1, [2, 4, 6, 8, 10, 12, 15]],
  ['combat', 'attacks', 1, [3, 6, 8, 10, 13, 15]],
];

// cumulative value of every (group,key) at level L, optionally halved (floor)
function cumulative(specs, L, half) {
  const m = {};
  for (const [g, k, amt, lv] of specs) {
    const n = lv.filter((x) => x <= L).length * amt;
    m[`${g}.${k}`] = (m[`${g}.${k}`] || 0) + n;
  }
  if (half) for (const k of Object.keys(m)) m[k] = Math.floor(m[k] / 2);
  return m;
}
function plus(a, b) { const o = { ...a }; for (const [k, v] of Object.entries(b)) o[k] = (o[k] || 0) + v; return o; }

// specs halved = list of {specs, half}
function ladder(parts) {
  const at = (L) => parts.reduce((acc, p) => plus(acc, cumulative(p.specs, L, p.half)), {});
  const lvl1 = at(1);
  const steps = [];
  for (let L = 2; L <= 15; L++) {
    const cur = at(L), prev = at(L - 1), d = {};
    for (const k of new Set([...Object.keys(cur), ...Object.keys(prev)])) {
      const x = (cur[k] || 0) - (prev[k] || 0);
      if (x) d[k] = x;
    }
    if (Object.keys(d).length) steps.push([L, d]);
  }
  return { lvl1, steps };
}
const inline = (o) => '{ ' + Object.entries(o).map(([k, v]) => `${k}: ${typeof v === 'string' ? JSON.stringify(v) : v}`).join(', ') + ' }';
function grouped(flat) {
  const g = {};
  for (const [k, v] of Object.entries(flat)) { const [a, b] = k.split('.'); (g[a] ||= {})[b] = v; }
  return g;
}
// extra: { attributes, combat, saves, pools } at level 1 (may hold dice strings)
function bonusesYaml(ind, parts, extra = {}) {
  const { lvl1, steps } = ladder(parts);
  const g = grouped(lvl1);
  const groups = {};
  for (const name of ['attributes', 'combat', 'saves', 'pools']) {
    const merged = { ...(extra[name] || {}) };
    for (const [k, v] of Object.entries(g[name] || {})) {
      merged[k] = typeof merged[k] === 'number' ? merged[k] + v : (merged[k] ?? v);
    }
    // A ladder key that starts above level 1 (or halves to nothing) totals 0
    // here; class-check warns on a zero bonus, so it is left out.
    for (const [k, v] of Object.entries(merged)) if (v === 0) delete merged[k];
    if (Object.keys(merged).length) groups[name] = merged;
  }
  let s = `${ind}bonuses:\n`;
  for (const [name, o] of Object.entries(groups)) {
    if (name === 'saves' && extra.saves_other) {
      s += `${ind}  saves: ${inline(o).replace(/ }$/, `, other: [ ${extra.saves_other.map((x) => `{ label: ${JSON.stringify(x.label)}, bonus: ${x.bonus} }`).join(', ')} ] }`)}\n`;
    } else s += `${ind}  ${name}: ${inline(o)}\n`;
  }
  if (steps.length) {
    s += `${ind}  at_level:\n`;
    for (const [L, d] of steps) {
      const gg = grouped(d);
      s += `${ind}    - { level: ${L}${Object.entries(gg).map(([n, o]) => `, ${n}: ${inline(o)}`).join('')} }\n`;
    }
  }
  return s;
}

const sk = (name, base, per, note) => `    - { name: ${JSON.stringify(name)}, base: ${base}, per_level: ${per}${note ? `, note: ${JSON.stringify(note)}` : ''} }\n`;
const ch = (n, body, note) => `    - { choose: ${n}, ${body}${note ? `, note: ${JSON.stringify(note)}` : ''} }\n`;
const ind = (s, by) => s.split('\n').map((l) => (l ? by + l : l)).join('\n');

// Printed 160, Experience Tables, read off a render: each band's lower bound.
const XP_TARLOK = 'xp_table: [0, 2121, 4241, 8481, 16961, 24961, 34961, 49961, 69961, 94961, 129961, 179961, 229961, 279961, 329961]\n';
const XP_SHERTAR_TARBULL = 'xp_table: [0, 2301, 4601, 9201, 18401, 26801, 36901, 51101, 71201, 100301, 140401, 196501, 250601, 300701, 350801]\n';
const XP_NAZEER_DREADLOR = 'xp_table: [0, 2401, 4801, 9601, 19001, 27001, 37001, 52001, 72001, 96001, 131001, 180001, 229001, 278001, 337001]\n';
const XP_BIOFREAK_DREADMASTER = 'xp_table: [0, 2241, 4481, 8961, 17921, 25921, 35921, 50921, 70921, 95921, 135921, 185921, 225921, 275921, 335921]\n';
const HF_AGE = 'Horror Factor 14, +1 at ages 150, 200 and 250 (printed 16); the sheet does not add it.';

const ATTR_MALE ='attribute_dice: { IQ: "3d6", ME: "2d6+8", MA: "2d6", PS: "3d6+18", PP: "2d6+10", PE: "2d6+10", PB: "1d4", Spd: "2d6+10" }\n';

const EQUIP_SOLDIER = `equipment_starting:
  - { item_id: "byomer-axe", qty: 1 }
  - { item_id: "e-clip", qty: 8, note: "Four E-clips each for the energy pistol and the energy rifle." }
  - { item_id: "jet-pack", qty: 1 }
  - { item_id: "uniform", qty: 1 }
  - { item_id: "utility-belt", qty: 1 }
  - { item_id: "backpack", qty: 1 }
  - { item_id: "gas-mask", qty: 1 }
  - { item_id: "hand-held-communicator", qty: 1 }
  - { item_id: "canteen", qty: 1 }
`;

// --- shared prose -----------------------------------------------------------
const NAT = {
  armor: (ar, sdc) => `  - { name: "Natural Body Armor", description: ${JSON.stringify(`Bony plates, tough hide and thick muscle form a natural exoskeleton that thickens with age. ${ar} ${sdc} Attacks on the fins along the head, neck and spine do half damage, including attacks from behind (the critical strike from behind or by surprise does not count). A.R. does not apply in a Mega-Damage setting like Rifts, where the Tarlok is a Mega-Damage creature and Hit Points and S.D.C. combine into one M.D.C. total for the main body. Optional M.D.C. by location: main head fin 20% of the main body, secondary fins and spikes 15%, head 30%, each leg 40%, each arm 30%, each hand 20%. A G.M. may convert S.D.C. and H.P. to M.D.C. two to one instead of one to one where one to one is too powerful.`)} }\n`,
  age: `  - { name: "Grows Stronger with Age", description: "A male's attributes improve for each 30 years of age beyond 25: +1 M.E., +1 P.E. or P.P. (alternating as chosen), +2 Spd and +2 P.S. Hit Points are the P.E. attribute number +1 per year of age, and S.D.C. two per year of age plus physical skills. A player character starts at 20+2D6 years of age, before any of these increases. From age 270 the body declines: for every 15 years past 270, -1 A.R., -1 M.E. and P.E., -2 P.S., P.P. and Spd, -20 S.D.C. and -20 Hit Points (each -20 M.D.C. in Rifts), and the elder's Sleg is half as potent; by age 290 there is a 01-88% chance a male produces no Sleg. Age increases are not added by the sheet." }\n`,
  ps: `  - { name: "Supernatural Strength", description: "Tarlok P.S. is supernatural in any setting. In Heroes Unlimited or any S.D.C. setting it equals the Major super ability Supernatural Strength using only the P.S. from attributes, skills and age; in a Mega-Damage setting like Rifts, punches and kicks inflict M.D. per the standard Supernatural P.S. table." }\n`,
  headbutt: `  - { name: "Head Butt and Gore", description: "The bony fins, spines and spikes of the head and face can butt, jab and gore: a head butt does supernatural punch damage +1D6. The tusks and canine teeth bite and gore, and the elbow and arm spikes jab, gore and deflect attacks. The thick skull and the air sacks cushioning the brain protect against concussion." }\n`,
  breath: `  - { name: "Dual Respiratory System", description: "Tiny nostrils below the lower lip give a sense of smell slightly better than a human's; two large air intake valves on each side of the neck oxygenate the muscles. Tires at one tenth the human rate and recovers from fatigue 20 times faster, equal to the minor super ability Extraordinary Physical Endurance, whose bonuses are already in the Tarlok stats. Can hold the breath for 10+1D6 minutes and survive depths of 500 feet (152 m)." }\n`,
  hearts: `  - { name: "Two Hearts", description: "If one heart is damaged or destroyed it shuts down and the other carries the load. The survivor is impaired for life: P.E., P.P. and Spd reduced by 20%, tires five times slower than humans and recovers only 10 times faster, and 1D6x10 years are lost from the life span." }\n`,
  king: `  - { name: "The King Finger", description: "Males grow a third, middle finger that is roughly equal to the other two around age 70 and keeps growing, a mark of age and power. Its deliberate amputation by an elder brands a traitor for life; it does not grow back." }\n`,
  sleg: `  - { name: "Sleg: Natural Healing", description: "A gland under the tongue secretes Sleg, a blue healing fluid, during combat or once more than 35% of S.D.C. or H.P. is lost. Spread on a wound it stops bleeding in 5 seconds, gels within one melee round and forms a rubbery film after another, at which point that application restores 1D6 S.D.C. and the wound heals completely in 1D4+2 days, restoring all S.D.C. and Hit Points. It heals burns, rashes, bruises and minor cuts in 1D4 days and fills holes in the natural armor, healing it within a further 1D4 days. Females can secrete up to four gallons (15 liters) at will; males only when injured or in sustained combat. A Recovery Tub of Sleg and healing solution restores 20% of H.P. and/or S.D.C. per 12 hours. On humans it is only a liquid bandage. Equal to the minor super ability Healing Factor." }\n`,
  leap: (extra) => `  - { name: "Endurance and Leaping", description: ${JSON.stringify(`Can run without pause or exhaustion for two hours. Leaps up to 20 feet (6 m) lengthwise and 12 feet (3.6 m) high, +2 feet (0.6 m) per level of experience; +20% with a running start, -20% from a standing position.${extra || ''} Dislikes water but can learn to swim.`)} }\n`,
  armorPenalty: `  - { name: "Artificial Armor Penalty", description: "Artificial body armor gives -20% to most physical skills (prowl, climb, swim, gymnastics and the like) and -10% to skills needing touch and manual dexterity (pick pockets, palming, computer operation, mechanical work). Young warriors under 80 are commonly issued partial or full suits; many refuse them unless ordered or the environment is toxic." }\n`,
};
const TMA_MALE = `  - { name: "Tarlok Martial Arts (Male)", description: "The Tarlok's own hand to hand combat; its bonuses and attacks are in the class bonuses. Critical Strike (double damage) from behind, by surprise attack and on a natural 18, 19 or 20. Death Blow on a natural, unmodified 17-20. Knock Out/Stun on a natural, unmodified 18, 19 or 20, announced beforehand. Disarm, Entangle, Paired Weapons and all types of kicks. Body Flip/Judo-style throw: 2D6 damage (M.D. in Rifts), and the victim loses initiative and two melee attacks. Karate-style punch: 2D6 +P.S. bonus (Rifts: 1D6 plus the normal supernatural M.D. of a punch). Karate-style kick: 3D6 +P.S. bonus (Rifts: 2D6 M.D. plus the normal supernatural M.D. of a punch)." }\n`;
const TMA_FEMALE = `  - { name: "Tarlok Martial Arts (Female)", description: "Critical Strike (double damage) from behind, by surprise attack and on a natural 19 or 20. Death Blow on a natural, unmodified 19 or 20. Disarm, Entangle, Paired Weapons. Body Flip/Judo-style throw: 2D6 damage (M.D. in Rifts), and the victim loses initiative and two melee attacks. Females have no psionic abilities." }\n`;
const RANDOM_AGE = `## Random Age and Experience (NPC)

For the average male Tarlok warrior/grunt: 01-25 22 to 50 years old, 2nd or 3rd level; 26-50 90 +1D4x10 years, 4th-6th level; 51-75 130 +2D4x10 years, 1D4+5 level; 76-00 150 +2D4x10 years, 1D4+7 level.

For the average male Tarlok officer: 01-25 50-100 years old, 3rd-5th level; 26-50 130 +1D4x10 years, 6th-8th level; 51-75 170 +2D4x10 years, 1D4+7 level; 76-00 230 +2D4x10 years (Prime Elder), 1D4+9 level.

Most Tarlok over 70 are 4th to 10th level; rank is usually won on merit in combat.
`;

const TRAITOR = 'A Tarlok player character who stands against his own people is a traitor to his race: if captured he is branded by having the king finger cut off, enslaved, beaten and, if he remains trouble, tortured and executed. Known traitors working with freedom fighters are hunted as Public Enemies Number One.';

const files = {};

// ---------------------------------------------------------------------------
// 1. Tarlok Warrior R.C.C. (printed 11-17), male and female as variants.
{
  const femaleBonuses = bonusesYaml('    ', [{ specs: FEMALE }], { combat: { attacks_base: 2 } });
  files['tarlok-warrior'] = `---
id: tarlok-warrior
name: Tarlok Warrior
system: rifts
source_book: ${SRC} p.11-17
category: rcc
tags: [combat]
men_of_arms: false
${ATTR_MALE}hit_points_base: "P.E. + 2d6+20"
mdc_from_hp_sdc: true
ppe_base: "5d6"
horror_factor: 14
psionics_allowed: false
${XP_TARLOK}${bonusesYaml('', [{ specs: MALE }, { specs: MALE_ATTACKS }], { combat: { attacks_base: 4 }, pools: { sdc: '2d6x2+40' } })}skills:
  occ_skills:
${sk('Mathematics: Basic', 45, 5, 'Females take Mathematics: Basic with no bonus; the male variant restates it at +10%.')}  secondary_skills:
    count: 3
${EQUIP_SOLDIER}variants:
  - id: male
    name: "Tarlok Warrior (Male)"
    skill_overrides:
      - { name: "Mathematics: Basic", base: 55, per_level: 5, note: "Math: Basic (+10%), Tarlok Infantry Training." }
    skills_additional:
      occ_skills:
${ind(sk('Literacy: Native Language', 60, 5, 'Literacy: Tarlok (+20%).') + sk('Radio: Basic', 65, 5, '+20%') + sk('Jet Packs', 62, 4, 'Pilot: Jet Pack (+20%).') + sk('Hover Craft (ground)', 60, 5, 'Pilot: Hover Craft (+10%).') + sk('Military Etiquette', 55, 5, '+20%') + sk('Climbing', 50, 5, '+10%') + ch(2, 'categories: ["Physical"]', 'Physical: two skills of choice.') + sk('W.P. Axe', 0, 0) + sk('W.P. Energy Pistol', 0, 0) + sk('W.P. Energy Rifle', 0, 0) + ch(2, 'categories: ["Weapon Proficiencies"]', 'W.P.: two ancient weapons of choice. The catalog does not separate ancient from modern.') + ch(2, 'categories: ["Weapon Proficiencies"]', 'W.P.: two modern weapons of choice.') + ch(4, 'categories: ["Communications", "Electrical", "Espionage", "Mechanical", "Medical", "Military", "Physical", "Pilot", "Rogue", "Wilderness", "Weapon Proficiencies"]', 'Male MOS (Military Operations Specialty): four skills from ONE of these categories (or one Heroes Unlimited skill program); Pilot may draw on Basic and Advanced and also gives two Pilot Related skills. At age 100 or 6th level, whichever comes first, a second MOS or four more skills in the same MOS, starting at level one proficiency. In Rifts the Tarlok may instead take a military or Men at Arms O.C.C. other than Juicers, Crazies and Cyber-Knights.'), '    ')}
  - id: female
    name: "Tarlok Warrior (Female)"
    hit_points_base: "P.E. + 2d6+20"
${femaleBonuses.replace(/^    bonuses:\n    /, '    bonuses:\n    ').replace('pools: { sdc: "2d6x2+40" }', '')}    skills_additional:
      occ_skills:
${ind(ch(1, 'categories: ["Pilot"]', 'One non-military piloting skill (typically a hover vehicle).') + ch(3, 'categories: ["Domestic"]', 'Three Domestic skills.') + ch(3, 'categories: ["Technical"]', 'Three Technical skills.') + ch(2, 'from: ["Language: Other"]', 'Speaks two languages of choice.'), '    ')}
natural_abilities:
${NAT.armor('Male: A.R. 13 +1 for every 50 years of age beyond 50 (A.R. 14 at 100, 15 at 150). Female: A.R. 11 +1 for every 60 years of age.', 'Male S.D.C. is two points per year of age, female 1.5 per year, plus S.D.C. from physical skills.')}${NAT.age}${NAT.ps}${NAT.headbutt}${NAT.breath}${NAT.hearts}${NAT.king}${NAT.sleg}${NAT.leap()}${NAT.armorPenalty}special_abilities:
${TMA_MALE}${TMA_FEMALE}trackable_resources: []
restrictions:
  - "Alignment: Aberrant (55%), anarchist (15%), miscreant (15%), diabolic (10%), others (5%)."
  - "Magic: none; the Tarlok know nothing about magic and have no interest in it. Psionics: none (only Tarbulls and Dreadmasters have psionic powers)."
  - "Cybernetics: implants and bionics are reserved for Special Forces and medical prosthetics; most Tarlok refuse artificial augmentation. The Tarlok shy away from power armor, bionics and robots."
  - "In Rifts a female may take most Scholar or Adventurer O.C.C.s, except the Wilderness Scout. About 33% of females over 200 join the military in non-combat roles: two MOS from Communications, Electrical, Mechanical, Medical, Rogue, Science and Technical, at level two proficiency."
  - "Player characters start at first or second level, aged 20+2D6. ${TRAITOR}"
  - "Also issued: Loksuit environmental combat armor (A.R. 18, 230 S.D.C. or 115 M.D.C.; the tarlok-loksuit vehicle row), an energy pistol and an energy rifle of choice, and a large S.D.C. sword (3D6) and/or dagger (2D6). Money: the Military provides for every need in a Spartan way."
extraction_notes: "${SRC} printed 11-17 (cache p011-p017, page_offset 0, OCR of a scan). Every number checked against renders of printed 11-17 and 160; the one disagreement with the earlier draft, the male's Math: Basic (+10%), is restated on the male variant through skill_overrides at 55. Experience: the printed 160 'Average & Tarlok/Lokdog' table, stored as each band's lower bound (the 15th band's printed upper bound, 389,961, is not stored). The male and the female are variants because the book prints one R.C.C. with sex-split attacks, combat bonuses, skills and body armor; the parent block is the male, the female variant restates its own bonuses ladder. Hit Points (P.E. +1 per year of age) and S.D.C. (two per year, 1.5 for a female) depend on age, which the app does not roll: they are stored for the player-character starting age of 20+2D6 as P.E. + 2d6+20 and an S.D.C. pool bonus of 2d6x2+40, rolled independently of each other, and the female keeps the male S.D.C. figure (her 1.5 per year is prose). In Rifts H.P. and S.D.C. combine into M.D.C. (mdc_from_hp_sdc). A.R., age increases and old-age decline are prose. Tarlok Martial Arts is modelled in the class bonuses (attacks_base 4, +1 at 2-14 even levels; the printed per-level combat ladder), not as a catalog Hand to Hand row, because the style's bonuses differ by sex and are halved for the Shertar. ${HF_AGE} Secondary skills 1D4+1 stored as 3 (the count must be a number). The MOS rule 'four from ONE category' is not enforced; the choice group offers the union and says so. Literacy: Tarlok is Literacy: Native Language; Pilot: Jet Pack is Jet Packs; Pilot: Hover Craft is Hover Craft (ground). Female Tarlok skills carry no stated bonuses and her equipment is not stated separately, so the soldier's kit is shared."
---

## Lore

The Tarlok are a race bred by eons of war: huge, armored, long-lived humanoids from the planet Vuulok who grow stronger, tougher and more heavily plated the longer they live. A male can live to 350 and females to about 320, though most males die in combat. Their military society rules a growing empire in the Charizolon System, and four in five males serve in it. The average warrior, or Lokdog, is 8-9 feet tall and weighs 450-600 pounds.

${RANDOM_AGE}
## GM Notes

The Random Age table is for quick NPC soldiers; a G.M. may assign the level that fits the character's rank. ${HF_AGE} ${TRAITOR}
`;
}

// ---------------------------------------------------------------------------
// 2. Tarbull R.C.C. (printed 17-19)
{
  const TARBULL_ATTACKS = [['combat', 'attacks', 1, [3, 8, 15]]];
  files['tarbull'] = `---
id: tarbull
name: Tarbull
system: rifts
source_book: ${SRC} p.17-19
category: rcc
tags: [combat]
men_of_arms: false
${ATTR_MALE}hit_points_base: "P.E. + 2d6+20"
mdc_from_hp_sdc: true
ppe_base: "5d6"
horror_factor: 14
${XP_SHERTAR_TARBULL}${bonusesYaml('', [{ specs: MALE }, { specs: MALE_ATTACKS }, { specs: TARBULL_ATTACKS }], { attributes: { ME: '1d4', PS: '2d6', PE: '1d4' }, combat: { attacks_base: 4, initiative: 1, pull_punch: 2 }, pools: { sdc: '2d6x2+40', hp: '2d6' } })}psionics:
  type: "major"
  isp_base: "M.E. x3, +2d4 per level"
  powers_schedule:
    - { level: 3, count: 4, from: ["Meditation", "Mind Block", "Psi-Shield", "Psi-Sword"], note: "Tarbull psionics appear at 3rd level: Meditation, Mind Block, the Tarbull Psi-Shield and the Tarbull Psi-Sword/Axe (take all four). The Tarbull versions are described under special abilities." }
skills:
  occ_skills:
${sk('Mathematics: Basic', 70, 5, '+25%') + sk('Radio: Basic', 75, 5, '+30%') + sk('Radio: Scramblers', 50, 5, 'Radio: Scrambler (+15%).') + sk('Literacy: Native Language', 65, 5, 'Literacy: Tarlok (+25%).') + sk('Language: Native Tongue', 94, 0, 'Tarlok at 94%.') + ch(1, 'from: ["Language: Other"], bonus: 20', 'One language of choice (+20%).') + sk('Tarlok History', 50, 5, '+30%') + sk('Military Etiquette', 65, 5, '+30%') + sk('Land Navigation', 51, 4, '+15%') + sk('Detect Ambush', 45, 5, '+15%') + sk('Intelligence', 47, 4, '+15%') + sk('Interrogation', 45, 5, '+15%') + ch(2, 'categories: ["Pilot"], bonus: 15', 'Pilot: two of choice (+15%).') + ch(2, 'categories: ["Physical"], bonus: 5', 'Physical: two of choice (+5% when applicable).') + sk('Climbing', 50, 5, '+10%') + sk('W.P. Axe', 0, 0) + sk('W.P. Energy Rifle', 0, 0) + ch(2, 'categories: ["Weapon Proficiencies"]', 'W.P.: two ancient weapons of choice.') + ch(3, 'categories: ["Weapon Proficiencies"]', 'W.P.: three energy or modern weapons of choice.') + ch(4, 'categories: ["Espionage", "Military"], bonus: 20', 'MOS: four skills from Espionage or Military (+20%).') + ch(4, 'categories: ["Rogue", "Pilot"], bonus: 15', 'MOS: four skills from Rogue or Piloting (+15%).')}  secondary_skills:
    count: 4
    schedule: [{ level: 4, count: 1 }, { level: 8, count: 1 }, { level: 12, count: 1 }]
${EQUIP_SOLDIER}natural_abilities:
${NAT.armor('A.R. 13 +1 for every 50 years of age beyond 50 (A.R. 14 at 100, 15 at 150).', 'S.D.C. is two points per year of age plus S.D.C. from physical skills.')}${NAT.age}${NAT.ps}${NAT.headbutt}${NAT.breath}${NAT.hearts}${NAT.king}${NAT.sleg}${NAT.leap(' Tarbulls are one foot taller (9-10 feet, 2.7-3 m) and weigh 500-600 pounds.')}${NAT.armorPenalty}special_abilities:
${TMA_MALE}  - { name: "Tarbull Psionics", description: "From 3rd level (typically age 50+) a Tarbull is a major psychic: needs 12 or higher to save vs psionic attack, with I.S.P. of M.E. x3 +2D4 per level of experience. Meditation: self, restores six I.S.P. per hour of trance. Mind Block: self, ten minutes per level, 4 I.S.P. per duration; closes the mind to telepathy, empathy, hypnotic suggestion, induced nightmares and empathic transfer, +1 to save vs all psychic and mental attacks while up, and no psionics of his own meanwhile. Tarbull Psi-Shield: self, five minutes per level, 30 I.S.P.; an energy shield that parries all hand to hand attacks including those of demons, dragons and magic (fire balls and dragon's breath cannot damage it), and energy blasts and projectiles at -3; 100 S.D.C./80 M.D.C." }
  - { name: "Tarbull Psi-Sword/Axe", description: "30 I.S.P., five minutes per level of experience; formed in one melee round, usually as a Byomer axe or a large two-headed battle axe, sometimes a sword. 4D6 H.P./S.D.C. (M.D. in a Mega-Damage setting) at 3rd level, +2D6 at levels 4, 7, 9, 12 and 15; may be set as low as 2D6 or raised in 1D6 steps to the current maximum. Full damage to creatures of magic, demons, supernatural beings and anything impervious to normal weapons. Vanishes if he is knocked unconscious; dispelling and re-forming costs another 30 I.S.P.; cannot be given to another." }
trackable_resources: []
restrictions:
  - "Male only. Alignment: as the average Tarlok (Aberrant 55%, anarchist 15%, miscreant 15%, diabolic 10%, others 5%); Tarbulls are the most bloodthirsty and cruel of the Tarlok."
  - "Magic: none. Cybernetics: none except for extreme medical reasons; the most fanatical would rather be crippled or die."
  - "Player characters start at first or second level, aged 20+2D6. ${TRAITOR}"
  - "Standard equipment: the usual soldier gear plus heavy weapons and equipment for their MOS, and access to Military facilities. Money: the Military provides for every need in a Spartan way. Maximum rank: unlimited."
extraction_notes: "${SRC} printed 17-19 (cache p017-p019, page_offset 0, OCR of a scan); every number checked against renders of printed 12-19 and 160, which agreed. The page says to roll a Tarbull as the average male Tarlok, so this class carries the Tarlok Warrior male's attributes, pools, natural abilities and Tarlok Martial Arts ladder (see tarlok-warrior's notes for how age-based H.P. and S.D.C. are stored) plus the Tarbull bonuses: +1D4 M.E., +2D6 P.S., +1D4 P.E., +1 initiative, +2 pull punch, +2D6 H.P. one time, +1 attack at levels 3, 8 and 15. Its own skill list replaces the Tarlok Infantry Training. Secondary skills 1D4+2 stored as 4. Psionics: the four powers are granted through a level-3 schedule entry from a list of exactly four; the I.S.P. pool exists from level one although the book says the powers manifest at 3rd level. The Tarbull Psi-Shield and Psi-Sword/Axe differ from the catalog Psi-Shield and Psi-Sword (costs, durations, damage); the catalog rows are granted by name and the Tarbull figures are in special abilities. The book's equipment line is 'the usual soldier gear', taken as the Tarlok Warrior kit. Interrogation is the Espionage row Interrogation. Experience: the printed 160 'Shertar & Tarbull' table, stored as each band's lower bound; printed 19 sends the NPC level to the Random Age and Experience table. ${HF_AGE}"
---

## Lore

Tarbulls are the biggest, strongest and most ruthless Tarlok warriors, the elite infantry that makes up about 38% of the military. They train hardest, let their fins and spikes grow unchecked, and see themselves as the only true keepers of the Tarlok warrior heritage. They prefer high-tech versions of ancient melee weapons and close combat, but reach for energy rifles, jet packs and heavy weapons when the fight calls for them. They hold the Shertar in contempt and are uneasy around the Teklok, Dreadlor and Dreadmasters.

## GM Notes

Average NPC level: roll or select from the Random Age and Experience table under the Tarlok Warrior R.C.C. ${HF_AGE}
`;
}

// ---------------------------------------------------------------------------
// 3. Shertar R.C.C. (printed 20-21)
{
  files['shertar'] = `---
id: shertar
name: Shertar
system: rifts
source_book: ${SRC} p.20-21
category: rcc
tags: [scholar, tech]
men_of_arms: false
${ATTR_MALE}hit_points_base: "P.E. + 2d6+20"
mdc_from_hp_sdc: true
ppe_base: "5d6"
horror_factor: 14
psionics_allowed: false
${XP_SHERTAR_TARBULL}${bonusesYaml('', [{ specs: MALE, half: true }, { specs: MALE_ATTACKS }], { attributes: { IQ: 2, MA: '1d6', ME: '1d4', PS: '-2d4', PE: '-1d4' }, combat: { attacks_base: 2, pull_punch: 2 }, pools: { sdc: '2d6+20' } })}skills:
  occ_skills:
${sk('Mathematics: Basic', 75, 5, '+30%') + sk('Mathematics: Advanced', 75, 5, '+30%') + sk('Radio: Basic', 75, 5, '+30%') + sk('Literacy: Native Language', 70, 5, 'Literacy: Tarlok (+30%).') + sk('Language: Native Tongue', 98, 0, 'Tarlok at 98%.') + ch(3, 'from: ["Language: Other"], bonus: 20', 'Three languages of choice (+20%).') + sk('Tarlok History', 40, 5, '+20%') + sk('Military Etiquette', 45, 5, '+10%') + sk('Interrogation', 45, 5, '+15%') + ch(2, 'categories: ["Pilot"], bonus: 10', 'Pilot: two of choice (+10%).') + sk('Computer Operation', 70, 5, '+30%') + sk('Computer Programming', 50, 5, '+20%') + sk('Computer Hacking', 30, 5, '+15%') + sk('Climbing', 45, 5, '+5%') + sk('W.P. Axe', 0, 0) + sk('W.P. Energy Rifle', 0, 0) + ch(1, 'categories: ["Weapon Proficiencies"]', 'W.P. of choice (any).') + ch(4, 'categories: ["Communications", "Military"], bonus: 10', 'MOS one: four skills from Communications (+15%) or Military (+10%). The group adds 10%; add the other 5% by hand on a Communications pick.') + ch(4, 'categories: ["Electrical", "Mechanical", "Pilot", "Pilot Related"], bonus: 15', 'MOS two: four skills from Engineering, Electrical and/or Mechanical (+20%), or Piloting/Pilot Related (+15%). The group adds 15%; add the other 5% by hand on an engineering pick.') + ch(4, 'categories: ["Science", "Medical"], bonus: 20', 'MOS three: four skills from Science or Medical (+20%). Genetic Engineering may be taken as a Science or Medical skill; Shertar take it at +20% (requires Biology, Chemistry and Pathology).')}  secondary_skills:
    count: 4
    schedule: [{ level: 3, count: 1 }, { level: 6, count: 1 }, { level: 9, count: 1 }, { level: 12, count: 1 }]
${EQUIP_SOLDIER}natural_abilities:
${NAT.armor('Reduced: A.R. 11 +1 for every 50 years of age above 50 (A.R. 12 at 100, 13 at 150).', 'S.D.C. is only one point per year of age, plus S.D.C. from physical skills. Shertar trim and shave their fins, spikes and spines but keep the king finger.')}${NAT.age}${NAT.ps}${NAT.breath}${NAT.hearts}${NAT.king}${NAT.sleg}${NAT.leap()}${NAT.armorPenalty}special_abilities:
${TMA_MALE.replace('(Male)", description: "The Tarlok', '(Shertar)", description: "Shertar reduce every Tarlok Martial Arts combat bonus by half and attacks per melee by two; the halved bonuses and attacks are in the class bonuses. The Tarlok')}trackable_resources: []
restrictions:
  - "Male. Alignment: basically the same as the average Tarlok."
  - "Magic: none. Psionics: none."
  - "Cybernetics: typically none because Tarlok society frowns on them, but Shertar special operatives and officers may have 2-6 implants or minor bionics (one bionic hand or arm with 1-3 concealed weapons, implants, sensors or optics)."
  - "Civilian Shertar replace half the military skills (especially W.P., Physical and Espionage) with engineering, computer, science and technical skills; not modelled, by hand."
  - "Player characters start at first or second level, aged 20+2D6. ${TRAITOR}"
  - "Standard equipment: the usual soldier gear plus tools for their MOS and access to Military computers and laboratories. Money: the Military provides for every need. Maximum rank: UnderChief (DreadChief or TekChief), though few rise above Warlor Gar."
extraction_notes: "${SRC} printed 20-21 (cache p020-p021, page_offset 0, OCR of a scan); every number checked against renders of printed 12-16, 20-21 and 160, which agreed. Rolled as the average male Tarlok with the printed modifiers: +2 I.Q., +1D6 M.A., +1D4 M.E., -2D4 P.S., -1D4 P.E., +2 pull punch; A.R. 11 and one S.D.C. per year of age, stored for the starting age 20+2D6 as an S.D.C. pool bonus of 2d6+20. 'Reduce all Tarlok Martial Arts combat bonuses by half and attacks per melee by two': the male ladder is halved cumulatively, rounded down at each level (including its saves), and attacks_base is 2 with the male's +1 at even levels. The three MOS groups carry one bonus each; where a group's two categories print different bonuses the lower is stored and the note says to add the difference. Secondary skills 1D4+2 stored as 4. Average NPC level 1D4+5. Experience: the printed 160 'Shertar & Tarbull' table, stored as each band's lower bound. ${HF_AGE}"
---

## Lore

The Shertar are the Tarlok intelligentsia, a movement some seven and a half centuries old of Tarlok who treat the body as a temple, trim away their fins and spines, and turn the race's fury toward science, medicine and engineering. They make up about half of the Tarlok who do not join the military. Their geneticists created the Tarlok plague virus, the Dreadlor and the Teklok, and they are feared on the slave planets for their experiments and their inventive interrogations. Other Tarlok call them Snips and treat them as second-class citizens, yet they stay fiercely loyal to the Empire.

## GM Notes

Average NPC level: 1D4+5. ${HF_AGE}
`;
}

// ---------------------------------------------------------------------------
// 4. Teklok Cyborg R.C.C. (printed 21-23), origin as variants.
{
  const lok = sk('Mathematics: Basic', 55, 5, '+10%') + sk('Literacy: Native Language', 60, 5, 'Literacy: Tarlok (+20%).') + sk('Radio: Basic', 65, 5, '+20%') + sk('Jet Packs', 62, 4, 'Pilot: Jet Pack (+20%).') + sk('Hover Craft (ground)', 60, 5, 'Pilot: Hover Craft (+10%).') + sk('Military Etiquette', 55, 5, '+20%') + sk('Climbing', 50, 5, '+10%') + ch(2, 'categories: ["Physical"]', 'Physical: two skills of choice.') + sk('W.P. Axe', 0, 0) + sk('W.P. Energy Pistol', 0, 0) + sk('W.P. Energy Rifle', 0, 0) + ch(2, 'categories: ["Weapon Proficiencies"]', 'W.P.: two ancient of choice.') + ch(2, 'categories: ["Weapon Proficiencies"]', 'W.P.: two modern of choice.') + ch(4, 'categories: ["Communications", "Electrical", "Espionage", "Mechanical", "Medical", "Military", "Physical", "Pilot", "Rogue", "Wilderness", "Weapon Proficiencies"]', 'MOS: four skills from ONE category, as the Tarlok Warrior.');
  const bull = sk('Mathematics: Basic', 70, 5, '+25%') + sk('Radio: Basic', 75, 5, '+30%') + sk('Radio: Scramblers', 50, 5, '+15%') + sk('Literacy: Native Language', 65, 5, 'Literacy: Tarlok (+25%).') + sk('Language: Native Tongue', 94, 0, 'Tarlok at 94%.') + ch(1, 'from: ["Language: Other"], bonus: 20', 'One language of choice (+20%).') + sk('Tarlok History', 50, 5, '+30%') + sk('Military Etiquette', 65, 5, '+30%') + sk('Land Navigation', 51, 4, '+15%') + sk('Detect Ambush', 45, 5, '+15%') + sk('Intelligence', 47, 4, '+15%') + sk('Interrogation', 45, 5, '+15%') + ch(2, 'categories: ["Pilot"], bonus: 15', 'Pilot: two of choice (+15%).') + ch(2, 'categories: ["Physical"], bonus: 5', 'Physical: two of choice.') + sk('Climbing', 50, 5, '+10%') + sk('W.P. Axe', 0, 0) + sk('W.P. Energy Rifle', 0, 0) + ch(2, 'categories: ["Weapon Proficiencies"]', 'W.P.: two ancient of choice.') + ch(3, 'categories: ["Weapon Proficiencies"]', 'W.P.: three energy or modern of choice.') + ch(4, 'categories: ["Espionage", "Military"], bonus: 20', 'MOS: four from Espionage or Military (+20%).') + ch(4, 'categories: ["Rogue", "Pilot"], bonus: 15', 'MOS: four from Rogue or Piloting (+15%).');
  const sher = sk('Mathematics: Basic', 75, 5, '+30%') + sk('Mathematics: Advanced', 75, 5, '+30%') + sk('Radio: Basic', 75, 5, '+30%') + sk('Literacy: Native Language', 70, 5, 'Literacy: Tarlok (+30%).') + sk('Language: Native Tongue', 98, 0, 'Tarlok at 98%.') + ch(3, 'from: ["Language: Other"], bonus: 20', 'Three languages of choice (+20%).') + sk('Tarlok History', 40, 5, '+20%') + sk('Military Etiquette', 45, 5, '+10%') + sk('Interrogation', 45, 5, '+15%') + ch(2, 'categories: ["Pilot"], bonus: 10', 'Pilot: two of choice (+10%).') + sk('Computer Operation', 70, 5, '+30%') + sk('Computer Programming', 50, 5, '+20%') + sk('Computer Hacking', 30, 5, '+15%') + sk('Climbing', 45, 5, '+5%') + sk('W.P. Axe', 0, 0) + sk('W.P. Energy Rifle', 0, 0) + ch(1, 'categories: ["Weapon Proficiencies"]', 'W.P. of choice (any).') + ch(4, 'categories: ["Communications", "Military"], bonus: 10', 'MOS one: four from Communications (+15%) or Military (+10%).') + ch(4, 'categories: ["Electrical", "Mechanical", "Pilot", "Pilot Related"], bonus: 15', 'MOS two: four from Electrical/Mechanical (+20%) or Piloting/Pilot Related (+15%).');
  const variant = (id, name, xp, body) => `  - id: ${id}\n    name: ${JSON.stringify(name)}\n    ${xp}    skills_additional:\n      occ_skills:\n${ind(body, '    ')}`;
  files['teklok-cyborg'] = `---
id: teklok-cyborg
name: Teklok Cyborg
system: rifts
source_book: ${SRC} p.21-23
category: rcc
tags: [combat, augmented]
attribute_dice: { IQ: "3d6", ME: "2d6+6", MA: "2d6", PS: "2d6+24", PP: "1d6+20", PB: "1d4", Spd: "2d6+140" }
mdc_base: 200
ppe_base: "1d6"
horror_factor: 14
psionics_allowed: false
${XP_TARLOK}${bonusesYaml('', [{ specs: MALE }, { specs: MALE_ATTACKS }], { combat: { attacks_base: 4, initiative: 1, pull_punch: 3 }, saves: { possession: 3, horror_factor: 1 } })}skills:
  occ_skills: []
  secondary_skills:
    count: 3
equipment_starting:
  - { item_id: "e-clip", qty: 8, note: "Four E-clips each for the energy pistol sidearm and the energy rifle." }
  - { item_id: "jet-pack", qty: 1 }
  - { item_id: "uniform", qty: 1 }
  - { item_id: "utility-belt", qty: 1 }
  - { item_id: "backpack", qty: 1 }
  - { item_id: "gas-mask", qty: 1 }
  - { item_id: "hand-held-communicator", qty: 1 }
  - { item_id: "canteen", qty: 1 }
variants:
${variant('lokdog', 'Teklok Cyborg (from Tarlok Lokdog)', XP_TARLOK, lok)}
${variant('tarbull', 'Teklok Cyborg (from Tarbull)', XP_SHERTAR_TARBULL, bull)}
${variant('shertar', 'Teklok Cyborg (from Shertar)', XP_SHERTAR_TARBULL, sher)}
natural_abilities:
  - { name: "Full Conversion Bionic Body", description: "A Tarlok brain in a cyborg body with long, triple-jointed legs, thick artificial muscles, glistening plastic-like skin and a Tarlok head, without fins, spines or natural armor: 10 feet (3 m) erect, 6-7 feet crouching, one ton. Bionic body 200 S.D.C. (200 M.D.C. in a Mega-Damage setting), A.R. 12 unprotected. By location: head 100*, hand 25*, tentacles 7* each (3-4 per arm), blades 60* each (2 per arm), weapon appendage 85 each (1 or 2), legs 100 each, main body 200; those marked * can only be hit by a called shot at -4. Spd 2D6+140 is roughly 120 mph (192 km). A body lasts up to 200 years (possibly 4D6 more) before a new one is needed." }
  - { name: "Bionic Strength", description: "Bionic P.S. is not supernatural; at best it equals the minor super ability Extraordinary Strength. In Rifts the punches and kicks do not inflict Mega-Damage, though the blades and most weapon systems do; only a power punch or power kick inflicts 1D6 M.D. +1 per 10 P.S. points, and it counts as two melee attacks." }
  - { name: "Bionic Body Armor", description: "Partial suit (not environmental): A.R. 13, 200 S.D.C. (100 M.D.C.). Full environmental armor: A.R. 18, 420 S.D.C. (210 M.D.C.). Artificial M.D.C. armor is half its S.D.C. figure; A.R. does not apply in a Mega-Damage setting. One suit of each is standard." }
  - { name: "Bionic Resistances", description: "Leaps twice as far and high as normal. Endures cold to 100 degrees below freezing and fire and heat to 600 degrees Fahrenheit; plasma blasts and magical fire do half damage. Impervious to smoke, gases, disease, poison, psionic Bio-Manipulation and similar powers that affect the physical body (age, paralysis, pain). Susceptible to all mental attacks and most physical damage." }
  - { name: "Standard Bionic Systems", description: "Bionic lung features (all), amplified hearing, built-in wide-band radio and scrambler, built-in loudspeaker, multi-optic eyes, one eye weapon or special optic or sensor of choice, and modular hand and arm mounts for weapon appendages." }
special_abilities:
${TMA_MALE}  - { name: "Multi-Weapon Appendage", description: "At least one arm is a modular weapon housing: a pair of large blades (retractable or not; 6D6 S.D.C. or M.D. per dual blade strike) plus two or three arm weapons of choice, typically one short-range, one medium-range (or payload-limited: 2-4 mini-missiles or an ammo clip) and one long-range (laser, plasma or mini-missile); lasers, ion beams, plasma and particle beams are popular. 3-4 retractable prehensile tentacles in place of the hand, P.S. 12, reach about two feet (0.6 m), good for grasping and climbing." }
  - { name: "Bionic Hand and Arm or Second Weapon Appendage", description: "The other arm is a two-fingered bionic Tarlok hand with 2-3 hand or wrist weapons and one forearm weapon, or a second Multi-Weapon Appendage for heavy combat missions (not recommended otherwise)." }
trackable_resources: []
restrictions:
  - "Alignment: Aberrant (35%), anarchist (19%), miscreant (20%), diabolic (22%), others (4%)."
  - "Only male Tarlok become Teklok: females, Dreadlor and Dreadmasters never do, though life-saving partial bionics are available to them. The origin variant is the Tarlok class the character was before conversion: Lokdog, Tarbull, or Shertar minus one non-military MOS."
  - "Magic: none. Psionics: none. P.P.E. 1D6; bionics destroys most innate P.P.E."
  - "Teklok are second-class citizens and career soldiers, never respected as Prime Elders; maximum rank Warlor Gar. Deactivation means volunteering to be shut off and die."
  - "Also issued: an energy pistol sidearm, an energy rifle of choice and a large dagger (2D6). Money: the Military provides for every need."
extraction_notes: "${SRC} printed 21-23 (cache p021-p023, page_offset 0, OCR of a scan); every number checked against renders of printed 21-23 and 160, which agreed. P.E. is n/a in the book and no die is stored for it. The bionic body is mdc_base 200, the book's Mega-Damage reading of 200 S.D.C. Attacks and Tarlok Martial Arts are the average Tarlok warrior's, per the page, plus the bionic bonuses (+1 initiative, +3 save vs possession, +1 save vs Horror Factor, +3 pull punch). Skills come from the originating class, so each origin is a variant whose skills_additional copies that class's skill list as stored for tarlok-warrior (male), tarbull and shertar; the Shertar origin drops its Science/Medical MOS as the one non-military MOS removed (the page does not say which; that one was chosen as the least military). Secondary skills are limited to 1D4+1, stored as 3. Weapon appendage and bionic hand weapons are open choices recorded as special abilities, not gear rows. Horror Factor 14, +1 at levels 5, 10 and 15 (the increments are prose). Average NPC level 1D4+4. Experience: printed 160 gives no Teklok table, so each origin variant takes its origin's ladder, stored as each band's lower bound: the Lokdog the 'Average & Tarlok/Lokdog' table (also the class's own), the Tarbull and the Shertar the 'Shertar & Tarbull' table. Printed 160 also places Teklok in the Heroes Unlimited Bionic power category, which is not modelled."
---

## Lore

Teklok are Tarlok rebuilt as cyborgs. Some are warriors so badly maimed that the choice was death or Teklok Metamorphosis, and these often see themselves as abominations and fight with unchecked fury. Others, about half of them Shertar, volunteer because they embrace technology and see themselves as triumphs of Tarlok science. Out of deference to traditionalists the Teklok are built to look plainly unlike ordinary Tarlok. They make up about 5% of the military and are often sent to Seeron and other trouble spots to hunt freedom fighters.

## GM Notes

Average NPC level 1D4+4. Horror Factor 14, +1 at experience levels 5, 10 and 15.
`;
}

// ---------------------------------------------------------------------------
// 5. Dreadlor R.C.C. (printed 23-26)
{
  files['dreadlor'] = `---
id: dreadlor
name: Dreadlor
system: rifts
source_book: ${SRC} p.23-26
category: rcc
tags: [combat, hunter, evil]
men_of_arms: false
attribute_dice: { IQ: "1d6+3", ME: "2d6", MA: "2d4", PS: "3d6+32", PP: "1d6+21", PE: "1d6+20", PB: "1d4", Spd: "2d6+128" }
hit_points_base: "P.E. x3"
mdc_from_hp_sdc: true
ppe_base: "1d6x10"
horror_factor: 15
psionics_allowed: false
ignores_style_attacks: true
${XP_NAZEER_DREADLOR}bonuses:
  combat: { attacks_base: 5, initiative: 4, pull_punch: 4, roll: 3, strike: 2 }
  saves: { horror_factor: 7 }
  pools: { sdc: 300 }
  at_level:
    - { level: 3, combat: { attacks: 1 } }
    - { level: 6, combat: { attacks: 1 } }
    - { level: 9, combat: { attacks: 1 } }
    - { level: 12, combat: { attacks: 1 } }
    - { level: 15, combat: { attacks: 1 } }
skills:
  occ_skills:
${sk('Radio: Basic', 45, 5) + sk('Mathematics: Basic', 45, 5) + sk('Language: Native Tongue', 80, 0, 'Speaks and understands Tarlok at 80%.') + sk('Literacy: Native Language', 50, 2, 'Reads Tarlok at 50% +2% per level of experience.') + sk('Military Etiquette', 35, 5) + sk('Camouflage', 25, 5, '+5%') + sk('Detect Ambush', 40, 5, '+10%') + sk('Land Navigation', 46, 4, '+10%') + sk('Track & Trap Animals', 35, 5, 'Track Animals (+15%).') + sk('Tracking (people)', 45, 5, 'Tracking (humanoids; +20%).') + sk('Wilderness Survival', 60, 5, '+30%') + sk('Streetwise', 26, 4, '+6%') + sk('Climbing', 50, 5, '+10%') + sk('Prowl', 30, 5, '+5%') + sk('Swimming', 50, 5) + sk('W.P. Blunt', 0, 0) + ch(1, 'categories: ["Weapon Proficiencies"]', 'W.P.: one ancient weapon of choice.') + sk('W.P. Energy Rifle', 0, 0)}  secondary_skills:
    count: 2
    categories: ["Domestic", "Technical", "Wilderness", "Weapon Proficiencies"]
equipment_starting:
  - { item_id: "e-clip", qty: 10, note: "Ten E-clips for the energy rifle of choice." }
  - { item_id: "utility-belt", qty: 1 }
  - { item_id: "backpack", qty: 1 }
  - { item_id: "hand-held-communicator", qty: 1 }
  - { item_id: "canteen", qty: 1 }
natural_abilities:
  - { name: "Monster Tarlok Body", description: "Taller, leaner and quicker than a Tarlok, with natural armor plates thicker than a Tarbull's, a large flat shoulder plate, 6-8 dagger-like neck spines, a long head fin, armored forearms that cover the hands to the three clawed fingers, and long three-piece raptor legs with clawed toes. 12 feet (3.6 m) erect, 6-7 feet crouching, 500-700 pounds. P.S. and P.E. are supernatural in any setting. Hit Points are P.E. x3 +1 per year of age; the main body is 300 S.D.C./M.D.C. +50 per fifty years of age over 50, and in a Mega-Damage setting the Hit Points count as M.D.C. on the main body. By location: head 100*, head fin 100*, body spines 40* each (8-14), clawed fingers 15* each (3 per hand), forearms 125* each, legs 200 each; those marked * can only be hit by a called shot at -4 (fingers -7). Spd 2D6+128 is roughly 90 mph (148 km)." }
  - { name: "Leaping", description: "Leaps up to 40 feet (12.2 m) high and 60 feet (18.3 m) lengthwise; +25% with a running start." }
  - { name: "Hunter's Senses", description: "Track by smell alone 56% +2% per level of experience (+10% following a blood scent or other strong smell). Recognize the scent of an enemy race 40% +2% per level (-10% to recognize a specific individual)." }
  - { name: "Tarlok Features", description: "All the Special Tarlok R.C.C. Features and Abilities of the Tarlok Warrior (natural armor, two hearts, dual respiration, Sleg healing and the rest), with the Dreadlor's own figures above where they differ. The center finger is not a king finger. Cybernetic implants and prosthetics are torn out." }
special_abilities:
  - { name: "Instinctive Combat", description: "No hand to hand skill; the Dreadlor fights by instinct. Automatic Dodge. Bite 4D6 damage (S.D.C./H.P. or M.D.). Claw strike 3D6 plus normal P.S. damage. Kick 2D6 plus normal P.S. damage. Critical strike from behind, by surprise or on a natural, unmodified 18, 19 or 20. Death Blow: double damage direct to Hit Points (or triple M.D. that cannot be healed except by magic for 24 hours) on an announced attempt to kill and on a natural, unmodified 18, 19 or 20; uses two melee attacks whether or not it succeeds. The armored forearm is used as a bludgeon." }
  - { name: "Mutant Super Abilities", description: "Roll percentile: 01-51 no super abilities; 52-98 superpowered, roll (or pick) on the common table; 99-00 other super abilities, either two minor or one major of choice, never psionics. Common table: 01-10 minor Healing Factor and Nightstalking; 11-20 minor Extraordinary Speed and Advanced Sight; 21-30 minor Energy Resistance and Energy Expulsion: Energy; 31-40 major Invisibility; 41-50 major Energy Absorption; 51-60 major Growth; 61-70 major Sonic Power; 71-80 major Super-Energy Expulsion; 81-90 major Disruptive Touch; 91-00 major Teleport. Without Heroes Unlimited the G.M. may substitute other abilities or ignore this table." }
  - { name: "Bond to the Dreadmaster", description: "A Dreadlor takes the first person it sees on leaving the cocoon (it gravitates to psychics) as parent and life-master, a Dreadmaster, and obeys only him. Separated, it completes its last order and waits at a set point; after 36 hours it grows agitated, after 72 it stops eating, and only one third accept a new master. If it witnesses the master's death: about one third go berserk; 50% collapse into despair and die within 1D6 weeks; one third flee to the rendezvous and may accept a new master; 17% go slaughterhouse, rampaging against everyone resembling the killers and living as feral hunters." }
trackable_resources: []
restrictions:
  - "Alignment: generally miscreant or diabolic evil."
  - "Created only by the Dreadlor Metamorphosis: impaired Tarlok infants (or fetuses) genetically rebuilt in a five-year cocoon process; low intelligence, animal instincts and little personality. Never becomes a Teklok."
  - "Magic: none. Psionics: none. P.P.E. 1D6x10."
  - "Never wears body armor except in outer space; prefers tooth and claw, likes blunt and blade weapons, and uses energy rifles when its Dreadmaster directs. Also carries one blunt weapon and one blade weapon (energy types allowed), and a loincloth or shorts. Kept apart from the general population; maximum rank not applicable."
  - "Lives about as long as a Tarlok in theory, but most die in combat before 100 and none is known past 142. Never exceeds 10th level."
extraction_notes: "${SRC} printed 23-26 (cache p023-p026, page_offset 0, OCR of a scan); every number checked against renders of printed 23-26 and 160, which agreed. The Dreadlor heading is printed 23, its stat block 25-26. Hit Points P.E. x3 +1 per year of age: the age part is not stored, because the book gives no age roll for a Dreadlor (grown in five years, most die before 100); the main body 300 is an S.D.C. pool bonus and, by the page's M.D.C. conversion note ('same as the average Tarlok male'), H.P. and S.D.C. combine into M.D.C. Its +50 per fifty years over 50 is prose. Attacks 5 +1 at 3, 6, 9, 12, 15 with no hand to hand skill (ignores_style_attacks). Automatic Dodge, the bite, claw and kick, critical strike and Death Blow are prose under Instinctive Combat. The super-ability table nests a second table and is prose; the catalog super_abilities rows are not granted by roll. Horror Factor 15, +1 at levels 6 and 15 (prose). Secondary skills 1D4 stored as 2, limited to Domestic, Technical, Wilderness and W.P. Track Animals is Track & Trap Animals; Tracking (humanoids) is Tracking (people). Reads Tarlok 50% +2% per level is Literacy: Native Language at base 50, per_level 2. Playable by Nate's ruling of 2026-12-02 (the page does not mark it NPC-only); the evil tag follows the alignment line. Average NPC level 1D4+2. Experience: the printed 160 'Nazeer & Dreadlor' table, stored as each band's lower bound; the page's never-above-10th-level limit is prose."
---

## Lore

Dreadlor are the Monster Tarlok: impaired Tarlok children who would once have been mercifully killed, given instead to Shertar geneticists who rebuild them in a five-year cocoon into hunter-killers with raptor legs, near-impenetrable plating and primal instincts. Their creators believe they recapture the savage essence of the Tarlok of 300,000 years ago. About half manifest super abilities. They number about one for every thousand grunts, are kept apart from the general population, and are bonded for life to the Dreadmaster who commands them.

## GM Notes

Average NPC level 1D4+2, never above 10th. A Dreadlor that has gone slaughterhouse attacks anyone resembling its master's killers, including other Tarlok who interfere.
`;
}

// ---------------------------------------------------------------------------
// 6. Dreadmaster R.C.C. (printed 26-28)
{
  const HF = [['saves', 'horror_factor', 2, [1, 3, 5, 7, 9, 11, 13]]];
  files['dreadmaster'] = `---
id: dreadmaster
name: Dreadmaster
system: rifts
source_book: ${SRC} p.26-28
category: rcc
tags: [stealth, leader]
men_of_arms: false
${ATTR_MALE}hit_points_base: "P.E. + 2d6+20"
mdc_from_hp_sdc: true
ppe_base: "3d6"
horror_factor: 15
${XP_BIOFREAK_DREADMASTER}${bonusesYaml('', [{ specs: MALE }, { specs: MALE_ATTACKS }, { specs: HF }], { attributes: { IQ: 1, ME: '1d6', MA: '1d4' }, combat: { attacks_base: 4, initiative: 2, pull_punch: 3 }, saves: { possession: 5 }, saves_other: [{ label: 'vs illusions', bonus: 2 }], pools: { sdc: '2d6x2+40' } })}psionics:
  type: "master"
  isp_base: "M.E. x4, +2d6 per level"
  powers: ["Empathy", "Telepathy", "Mind Block", "Bio-Manipulation (the evil eye)", "Bio-Regeneration (Super)", "Empathic Transmission"]
  powers_starting: 5
  powers_starting_groups:
    - { count: 3, categories: ["Sensitive"], note: "Three Sensitive powers of choice." }
    - { count: 2, categories: ["Super"], note: "Two Super psionic powers of choice." }
  categories_allowed: ["Healing", "Physical", "Sensitive", "Super"]
  powers_schedule:
    - { level: 2, count: 2, categories: ["Healing", "Physical", "Sensitive"], note: "Two from Healing, Physical or Sensitive, or one Super power instead." }
    - { level: 4, count: 2, categories: ["Healing", "Physical", "Sensitive"], note: "Two from Healing, Physical or Sensitive, or one Super power instead." }
    - { level: 5, count: 2, categories: ["Healing", "Physical", "Sensitive"], note: "Two from Healing, Physical or Sensitive, or one Super power instead." }
    - { level: 6, count: 2, categories: ["Healing", "Physical", "Sensitive"], note: "Two from Healing, Physical or Sensitive, or one Super power instead." }
    - { level: 8, count: 2, categories: ["Healing", "Physical", "Sensitive"], note: "Two from Healing, Physical or Sensitive, or one Super power instead." }
    - { level: 10, count: 2, categories: ["Healing", "Physical", "Sensitive"], note: "Two from Healing, Physical or Sensitive, or one Super power instead." }
    - { level: 12, count: 2, categories: ["Healing", "Physical", "Sensitive"], note: "Two from Healing, Physical or Sensitive, or one Super power instead." }
    - { level: 14, count: 2, categories: ["Healing", "Physical", "Sensitive"], note: "Two from Healing, Physical or Sensitive, or one Super power instead." }
skills:
  occ_skills:
${sk('Mathematics: Basic', 65, 5, '+20%') + sk('Radio: Basic', 65, 5, '+20%') + sk('Radio: Scramblers', 50, 5, 'Radio: Scrambler (+15%).') + sk('Literacy: Native Language', 60, 5, 'Literacy: Tarlok (+20%).') + sk('Language: Native Tongue', 95, 0, 'Tarlok at 95%.') + ch(1, 'from: ["Language: Other"], bonus: 25', 'One language of choice (+25%).') + sk('Military Etiquette', 50, 5, '+15%') + sk('Land Navigation', 46, 4, '+10%') + sk('Intelligence', 52, 4, '+20%') + sk('Interrogation', 50, 5, '+20%') + sk('Track & Trap Animals', 30, 5, 'Track Animals (+10%).') + sk('Tracking (people)', 35, 5, 'Tracking (humanoids; +10%).') + sk('Wilderness Survival', 45, 5, '+15%') + sk('Streetwise', 30, 4, '+10%') + ch(2, 'categories: ["Pilot"], bonus: 5', 'Pilot: two of choice (+5%).') + sk('W.P. Axe', 0, 0) + sk('W.P. Energy Rifle', 0, 0) + ch(4, 'categories: ["Espionage", "Military", "Rogue", "Communications"], bonus: 10', 'MOS: four skills from Espionage or Military (+10%; demolitions are common), OR four from Rogue or Communications (+15%). The group adds 10%; add the other 5% by hand on a Rogue or Communications pick, and keep all four on one side.')}  secondary_skills:
    count: 3
    schedule: [{ level: 4, count: 1 }, { level: 8, count: 1 }, { level: 12, count: 1 }]
equipment_starting:
  - { item_id: "laser-scalpel", qty: 1 }
  - { item_id: "survival-knife", qty: "1d4", note: "1D4 knives." }
  - { item_id: "e-clip", qty: 10, note: "Ten E-clips for the energy rifle of choice." }
  - { item_id: "utility-belt", qty: 1 }
  - { item_id: "backpack", qty: 1 }
  - { item_id: "hand-held-communicator", qty: 1 }
  - { item_id: "canteen", qty: 1 }
natural_abilities:
${NAT.armor('A.R. 13 +1 for every 50 years of age beyond 50.', 'S.D.C. is two points per year of age plus physical skills, -10% (Dreadmasters rely on psionics more than physical power).')}${NAT.age}${NAT.ps}${NAT.headbutt}${NAT.breath}${NAT.hearts}${NAT.king}${NAT.sleg}${NAT.leap()}special_abilities:
${TMA_MALE}  - { name: "Dreadlor Bond", description: "A Dreadmaster bonded to Dreadlor (typically 10-20, up to 40) senses the death of any of them and any deep distress: life-threatening injury or torture, fear, and mental attacks or possession. He can usually identify the source of such an attack (01-70% +1% per level). A possessed Dreadlor cannot be made to harm him, and he cannot be controlled or possessed by the force that seized his minion (impervious to possession from any force that has possessed one of his Dreadlor). The Dreadlor sense his death. About 57% of Dreadmasters command Dreadlor; the rest serve as spies, assassins and Special Forces leaders." }
  - { name: "Psionic Attacks", description: "Considered a Master Psionic, though limited in power compared to most. Psionic attacks per melee round equal the hand to hand attacks." }
trackable_resources: []
restrictions:
  - "Alignment: miscreant (32%), diabolic (30%), aberrant (23%), anarchist (12%), other (3%)."
  - "An ordinary Tarlok of great psionic power: less than one percent of Tarlok. Magic: none. Cybernetics: none except for extreme medical reasons; cybernetics interfere with psionics. Never becomes a Teklok."
  - "Starting rank Swoopboss; maximum rank Warlor Gar."
  - "Also issued: the black leather Dreadmaster mask with a built-in two-way radio (impersonators are tortured and executed), boots and the blue-gray and black uniform with a combat harness, a small stun weapon, an energy melee weapon or vibro-blade, a set of picks and blades for torture, and an energy sidearm and energy rifle of choice. Money: the Military provides for every need."
  - "-10% to S.D.C. (or total M.D.C.); not applied by the sheet."
extraction_notes: "${SRC} printed 26-28 (cache p026-p028, page_offset 0, OCR of a scan). The survey's pass 1 found no Dreadmaster heading; the section heading is 'Dreadmasters' on printed 26 and the stat block is printed 27-28. Attributes, H.P. and S.D.C. are the standard Tarlok male (stored as tarlok-warrior's, see its notes) plus the printed modifiers: +1 I.Q., +1D6 M.E., +1D4 M.A., +2 initiative, +3 pull punch, +2 save vs illusions (saves.other), +2 save vs Horror Factor at levels 1, 3, 5, 7, 9, 11 and 13, +5 save vs possession, on top of the male Tarlok Martial Arts ladder. The -10% S.D.C. is prose. I.S.P. M.E. x4 +2D6 per level. Psionics: six powers granted by name (Bio-Manipulation is the catalog's Bio-Manipulation (the evil eye), Bio-Regeneration the Super row), five more at creation (three Sensitive, two Super), and at levels 2, 4, 5, 6, 8, 10, 12 and 14 two from Healing, Physical or Sensitive, stored as two from those three with the Super alternative in the note. The MOS either/or is one choice group across the four categories with the lower bonus. Secondary skills 1D4+1 stored as 3. Average NPC level 1D4+4. Experience: the printed 160 'Bio-Freak, Glinerach & Dreadmaster' table, stored as each band's lower bound (level 13 starts at 225,921, as printed). Every number checked against renders of printed 26-28 and 160, which agreed."
---

## Lore

Dreadmasters are ordinary Tarlok born with tremendous psionic power, fewer than one in a hundred, a respected class of warriors for over 90,000 years, serving as fightleaders, assassins, spies, saboteurs and interrogators. When the Dreadlor were created the psychic Dreadmasters became their natural commanders, and they come to regard their monstrous troops as their own children. Most are clever, crafty tacticians who drill small-squad stealth, ambush and guerrilla tactics; their weaknesses are underestimating opponents, overestimating themselves, and sloth. Many are posted to Seeron to root out resistance and superbeings.

## GM Notes

Average NPC level 1D4+4. Horror Factor 15, +1 at experience levels 6 and 15.
`;
}

for (const [id, md] of Object.entries(files)) {
  fs.writeFileSync(path.join(OUT, `${id}.md`), md.replace(/\r/g, ''), 'utf8');
  console.log(id, md.length);
}
