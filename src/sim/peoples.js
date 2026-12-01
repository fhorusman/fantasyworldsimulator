// Words for the nature of each people, shared by the guide, tooltips and cards. The numbers live in defs.js.
import { RACES } from './defs.js';

export const LIFESPAN = {
  short: { label: 'Short-lived', text: 'Lives a shorter life than humans and comes of age early.', game: 'Generations turn over fast. Warlike peoples are short-lived but bear many young.' },
  normal: { label: 'Normal lifespan', text: 'Lives about as long as humans.', game: 'The measure the others are compared with.' },
  long: { label: 'Long-lived', text: 'Lives two to four human lifetimes and comes of age late.', game: 'Grows slowly; its towns hold many years of skill.' },
  immortal: { label: 'Immortal', text: 'Does not die of age. After many centuries they grow weary of the world and fade.', game: 'Rulers never grow doddering with age. Children take generations to come of age, so towns hold many young.' },
  undead: { label: 'Ageless dead', text: 'Neither born nor aging. Their number grows only by raising the fallen.', game: 'No births, no age groups; every one of them can fight.' },
};
export const BODY = {
  strong: { label: 'Strong', text: 'Heavier blows and harder charges.', game: 'Fights 10% better in battle, raids and border clashes.' },
  tough: { label: 'Tough', text: 'Hard to kill and slow to sicken.', game: 'Loses 20% fewer soldiers in battle and 20% fewer people to plague.' },
  lithe: { label: 'Lithe', text: 'Quick, quiet and hard to pin down.', game: 'Raiding parties strike 20% harder.' },
  aquatic: { label: 'Aquatic', text: 'At home in water.', game: 'Merfolk live and fight under the sea. Lizardfolk are at home in marsh, mangrove and river delta.' },
  flight: { label: 'Flight', text: 'Takes to the air.', game: 'Raiding parties strike 25% harder, coming over walls and ridges.' },
  normal: { label: 'Ordinary build', text: 'Neither especially strong nor weak.', game: 'No change.' },
  weak: { label: 'Frail', text: 'Small or slight of build.', game: 'Fights 10% worse in battle, raids and border clashes.' },
};
export const DIET = {
  carnivore: { label: 'Carnivore', text: 'Lives on meat and fish.', game: 'Wild grassland, forest, hills and marsh feed it 12% better; tilled river basins 15% worse.' },
  vegetarian: { label: 'Vegetarian', text: 'Lives on fruit, roots and grain.', game: 'Forests, grassland and fertile basins feed it 12% better; steppe, tundra, desert and badlands 28% worse.' },
  omnivore: { label: 'Omnivore', text: 'Eats anything.', game: 'No land is better or worse for it than its habitat says.' },
  mana: { label: 'Mana-feeder', text: 'Feeds on magic as much as on food.', game: 'Land is worth 70% of its food, plus up to 90% more where ley energy runs strong.' },
  none: { label: 'Needs no food', text: 'The dead do not eat.', game: 'Never starves.' },
};
export const BROOD = {
  high: { label: 'High-yield', text: 'Bears many young.', game: 'Grows 22% faster than its lifespan alone would allow.' },
  normal: { label: 'Normal yield', text: 'Bears young at an ordinary rate.', game: 'Grows as fast as its lifespan allows.' },
  low: { label: 'Low-yield', text: 'Bears few young.', game: 'Grows 22% slower than its lifespan alone would allow.' },
  none: { label: 'Bears no young', text: 'Does not reproduce.', game: 'Grows only by raising the dead.' },
};

export const natureLine = (race) => {
  const r = RACES[race];
  return [LIFESPAN[r.lifespan].label, ...r.body.filter((b) => b !== 'normal').map((b) => BODY[b].label), DIET[r.diet].label, BROOD[r.brood].label].join(' · ');
};
