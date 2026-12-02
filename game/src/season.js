// season.js — the Bloomtide calendar and its weather.
// One season is 28 days. Weather is rolled with a seeded rng so a staged
// screenshot always shows the same sky, while real play stays surprising.

export const SEASON_NAME = 'Bloomtide';
export const SEASON_DAYS = 28;

export const WEATHERS = [
  { id: 'sunny', name: 'Sunny', icon: 'sun', dryRate: 2, rainBonus: 0 },
  { id: 'cloudy', name: 'Cloudy', icon: 'cloud', dryRate: 1, rainBonus: 0 },
  { id: 'rain', name: 'Rain', icon: 'rain', dryRate: 0, rainBonus: 2 },
];

// Small deterministic rng (mulberry32) so scenes can be staged by seed.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rollWeather(rng) {
  const r = rng();
  if (r < 0.45) return WEATHERS[0];
  if (r < 0.75) return WEATHERS[1];
  return WEATHERS[2];
}

export function weatherById(id) {
  return WEATHERS.find((w) => w.id === id) || WEATHERS[0];
}

// A friendly label for where the season stands.
export function seasonPhase(day) {
  if (day <= 7) return 'Early Bloomtide';
  if (day <= 14) return 'Mid Bloomtide';
  if (day <= 21) return 'Late Bloomtide';
  return 'Final Week';
}
