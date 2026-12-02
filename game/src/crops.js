// crops.js — the Bramblewick crop catalogue.
// Every crop pays off on a different schedule: quick berries for early coin,
// slow moonmelons that only shine in the last week of Bloomtide.

export const STAGE_NAMES = ['Seed', 'Sprout', 'Leafy', 'Budding', 'Ripe'];

export const CROPS = [
  {
    id: 'dewberry',
    name: 'Dewberry',
    seedCost: 3,
    sellPrice: 9,
    growDays: 3,
    waterNeed: 1,
    startSeeds: 5,
    leaf: '#3f9e4d',
    fruit: '#e5487f',
    blurb: 'Fast and forgiving. Ripe in 3 days.',
  },
  {
    id: 'sunroot',
    name: 'Sunroot',
    seedCost: 5,
    sellPrice: 16,
    growDays: 4,
    waterNeed: 1,
    startSeeds: 4,
    leaf: '#57b34a',
    fruit: '#f28c28',
    blurb: 'A sunny root. Ripe in 4 days.',
  },
  {
    id: 'emberfruit',
    name: 'Emberfruit',
    seedCost: 8,
    sellPrice: 30,
    growDays: 5,
    waterNeed: 2,
    startSeeds: 3,
    leaf: '#2e8b57',
    fruit: '#e23b2e',
    blurb: 'Thirsty vine fruit. Ripe in 5 days.',
  },
  {
    id: 'glimmergourd',
    name: 'Glimmergourd',
    seedCost: 12,
    sellPrice: 55,
    growDays: 7,
    waterNeed: 2,
    startSeeds: 2,
    leaf: '#4a9e3f',
    fruit: '#f5b921',
    blurb: 'A heavy golden gourd. Ripe in 7 days.',
  },
  {
    id: 'moonmelon',
    name: 'Moonmelon',
    seedCost: 18,
    sellPrice: 95,
    growDays: 9,
    waterNeed: 3,
    startSeeds: 1,
    leaf: '#3f7f6e',
    fruit: '#9fd8c9',
    blurb: 'Slow and thirsty. Double price in the last week!',
    lateBonusFromDay: 22,
    lateBonusMult: 2,
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

// Growth stage 0..4 for a plant, from its accumulated growth points.
export function stageOf(plant) {
  if (!plant) return -1;
  const crop = cropById(plant.cropId);
  if (plant.progress >= crop.growDays) return 4;
  return Math.min(3, Math.floor((plant.progress / crop.growDays) * 4));
}

export function isRipe(plant) {
  return stageOf(plant) === 4;
}

// What a ripe plant sells for today (late-season bonuses included).
export function harvestValue(plant, day) {
  const crop = cropById(plant.cropId);
  let value = crop.sellPrice;
  if (crop.lateBonusFromDay && day >= crop.lateBonusFromDay) {
    value *= crop.lateBonusMult;
  }
  return value;
}
