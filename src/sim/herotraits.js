// The traits a hero earns from trials, as data. `kind`: gift or scar. The numbers are tuning choices:
// grow, fall, love multiply; throne, flee, dare, fame, room, bond, grief, accord add; `w` multiplies errand pulls.
export const MAX_TRAITS = 5;
export const STRAIN_BREAK = 3;

const T = (label, kind, what, mod) => ({ label, kind, what, mod });
export const HERO_TRAITS = {
  steadfast: T('Steadfast', 'gift', 'Rebuilds what falls and does not waver.', { throne: 0.03, flee: -0.05, w: { aid: 1.3 } }),
  vengeful: T('Vengeful', 'gift', 'Hunts whoever did the harm.', { grow: 1.05, dare: -0.03, fall: 1.25, w: { column: 1.8, free: 1.3 } }),
  haunted: T('Haunted', 'scar', 'Carries the blame for those not saved.', { grow: 0.95, throne: -0.03, fall: 1.2, flee: 0.08 }),
  resolute: T('Resolute', 'gift', 'Carries the dreams of the fallen.', { throne: 0.04, flee: -0.08, grow: 1.03 }),
  lonewolf: T('Lone wolf', 'scar', 'Will not let anyone else die at their side.', { room: -10, grow: 1.08, throne: -0.02, accord: -4 }),
  despairing: T('Despairing', 'scar', 'Can no longer see the end of the road.', { grow: 0.9, throne: -0.05, fall: 1.4, flee: 0.12 }),
  merciful: T('Merciful', 'gift', 'Forgives, and is trusted for it.', { bond: 1.5, fall: 0.7, accord: 2 }),
  merciless: T('Merciless', 'gift', 'Gives no second chance.', { grow: 1.04, fall: 1.35, bond: -1, grief: 2, accord: -3 }),
  paranoid: T('Paranoid', 'scar', 'Trusts nobody by the fire.', { room: -2, love: 0.6, grief: 4, accord: -5 }),
  tempered: T('Tempered', 'gift', 'Grief hardened into skill.', { grow: 1.1, w: { train: 1.8 } }),
  tainted: T('Tainted', 'scar', 'Has touched a power that should have been left alone.', { grow: 1.15, throne: 0.05, fall: 3, accord: -3 }),
  withdrawn: T('Withdrawn', 'scar', 'Would rather not walk this road at all.', { grow: 0.92, dare: 0.05, love: 0.5, flee: 0.1, w: { home: 2, ally: 0.5 } }),
  pragmatic: T('Pragmatic', 'gift', 'Counts the living and chooses.', { flee: 0.08, throne: 0.02, w: { ally: 1.4 } }),
  devoted: T('Devoted', 'gift', 'Will give anything for those held dear.', { love: 1.3, bond: 2, throne: 0.02 }),
  reckless: T('Reckless', 'scar', 'Gambles with every life, the hero\u2019s own included.', { dare: -0.07, flee: -0.12, grief: 2 }),
  legendary: T('Legendary', 'gift', 'Did what could not be done, and everyone heard.', { fame: 0.6, throne: 0.04, room: 1 }),
  saintly: T('Saintly', 'gift', 'Endures every insult and keeps helping.', { fall: 0.4, fame: 0.25, accord: 3, w: { aid: 1.6, seize: 0.2 } }),
  cynical: T('Cynical', 'scar', 'Expects nothing good of those being saved.', { fall: 1.3, accord: -2, w: { aid: 0.5, charm: 0.7 } }),
  tyrannical: T('Tyrannical', 'scar', 'Rules by fear whoever stands in the way.', { fall: 1.8, grief: 4, accord: -6, w: { seize: 3, aid: 0.6 } }),
  hopeful: T('Hopeful', 'gift', 'Believes anyone can still be turned back.', { fall: 0.6, bond: 1, room: 1, accord: 3 }),
  hardened: T('Hardened', 'gift', 'Does what must be done without flinching.', { throne: 0.03, grow: 1.03, love: 0.85 }),
  secretive: T('Secretive', 'scar', 'Keeps a thing hidden even from friends.', { grief: 2, fall: 1.2, accord: -3 }),
  cunning: T('Cunning', 'gift', 'Studies the enemy before striking again.', { throne: 0.06, dare: 0.03, w: { train: 1.5 } }),
  broken: T('Broken', 'scar', 'Drinks to forget the day the fight was lost. It can be healed.', { grow: 0.85, throne: -0.06, flee: 0.1, fame: -0.2 }),
  oathbound: T('Oathbound', 'gift', 'Has sworn to end it or die.', { throne: 0.04, dare: -0.04, flee: -0.2, fall: 0.7 }),
};
export const OPPOSED = [['merciful', 'merciless'], ['merciful', 'tyrannical'], ['saintly', 'tyrannical'], ['saintly', 'cynical'], ['hopeful', 'despairing'], ['hopeful', 'cynical'], ['resolute', 'despairing'], ['devoted', 'withdrawn'], ['oathbound', 'broken'], ['steadfast', 'broken']];

export const traitsOf = (h) => h.traits || [];
export const has = (h, k) => traitsOf(h).some((t) => t.key === k);
export const add = (h, k) => traitsOf(h).reduce((n, t) => n + (HERO_TRAITS[t.key].mod[k] || 0), 0);
export const mul = (h, k) => traitsOf(h).reduce((n, t) => n * (HERO_TRAITS[t.key].mod[k] ?? 1), 1);
export const pull = (h, errand) => traitsOf(h).reduce((n, t) => n * (HERO_TRAITS[t.key].mod.w?.[errand] ?? 1), 1);
