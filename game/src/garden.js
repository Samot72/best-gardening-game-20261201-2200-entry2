// garden.js — Bramblewick's state and rules: beds, soil moisture that
// carries between days, the watering can, both inventories, and the
// end-of-day growth step. Pure logic; rendering lives in render.js.

import { CROPS, cropById, isRipe, harvestValue } from './crops.js';
import { SEASON_DAYS, makeRng, rollWeather, weatherById } from './season.js';

export const COLS = 6;
export const ROWS = 4;
export const PLOT_COUNT = COLS * ROWS;
export const CAN_CAPACITY = 12;
export const MAX_MOISTURE = 4;

// Screen layout shared by the renderer and the input handlers.
export const LAYOUT = {
  gardenX: 24,
  gardenY: 116,
  plotW: 132,
  plotH: 116,
  plotGap: 10,
  panelX: 908,
  panelW: 348,
  well: { x: 24, y: 640, w: 210, h: 62 },
  endDay: { x: 908, y: 640, w: 348, h: 62 },
};

export function plotRect(index) {
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  return {
    x: LAYOUT.gardenX + col * (LAYOUT.plotW + LAYOUT.plotGap),
    y: LAYOUT.gardenY + row * (LAYOUT.plotH + LAYOUT.plotGap),
    w: LAYOUT.plotW,
    h: LAYOUT.plotH,
  };
}

export function emptyPlot() {
  return { plant: null, moisture: 1, dryDays: 0 };
}

export function createGarden(seed = 20261201) {
  const rng = makeRng(seed);
  const seeds = {};
  const basket = {};
  for (const crop of CROPS) {
    seeds[crop.id] = crop.startSeeds;
    basket[crop.id] = 0;
  }
  const today = rollWeather(rng);
  const tomorrow = rollWeather(rng);
  return {
    day: 1,
    coins: 40,
    plots: Array.from({ length: PLOT_COUNT }, emptyPlot),
    seeds,
    basket,
    can: CAN_CAPACITY,
    tool: 'seed', // 'seed' | 'water' | 'harvest' | 'clear'
    selectedCrop: 'dewberry',
    weather: today.id,
    forecast: tomorrow.id,
    rng,
    log: ['Welcome to Bramblewick! Plant seeds, keep the soil moist, harvest ripe crops.'],
    stats: { planted: 0, harvested: 0, earned: 0 },
    seasonOver: false,
    hover: -1,
    mouse: { x: 0, y: 0 },
  };
}

export function say(state, text) {
  state.log = [text, ...state.log].slice(0, 3);
}

export function plantAt(state, index) {
  const plot = state.plots[index];
  if (plot.plant) {
    say(state, 'That bed is already planted.');
    return false;
  }
  const crop = cropById(state.selectedCrop);
  if (state.seeds[crop.id] <= 0) {
    say(state, `No ${crop.name} seeds left — buy more in the Seed Satchel.`);
    return false;
  }
  state.seeds[crop.id] -= 1;
  plot.plant = { cropId: crop.id, progress: 0 };
  plot.dryDays = 0;
  state.stats.planted += 1;
  say(state, `Planted ${crop.name}. Keep its soil moist!`);
  return true;
}

export function waterAt(state, index) {
  const plot = state.plots[index];
  if (state.can <= 0) {
    say(state, 'The watering can is empty — click the Old Well to refill.');
    return false;
  }
  if (plot.moisture >= MAX_MOISTURE) {
    say(state, 'That soil is already soaked.');
    return false;
  }
  state.can -= 1;
  plot.moisture = Math.min(MAX_MOISTURE, plot.moisture + 2);
  plot.dryDays = 0;
  say(state, 'Watered. The soil drinks deep.');
  return true;
}

export function refillCan(state) {
  if (state.can >= CAN_CAPACITY) {
    say(state, 'The watering can is already full.');
    return false;
  }
  state.can = CAN_CAPACITY;
  say(state, 'Watering can refilled at the Old Well.');
  return true;
}

export function harvestAt(state, index) {
  const plot = state.plots[index];
  if (!plot.plant) {
    say(state, 'Nothing grows in that bed yet.');
    return false;
  }
  if (!isRipe(plot.plant)) {
    say(state, 'Not ripe yet — give it more days and water.');
    return false;
  }
  const crop = cropById(plot.plant.cropId);
  state.basket[crop.id] += 1;
  state.stats.harvested += 1;
  say(state, `Harvested a ${crop.name}! It waits in your Harvest Basket.`);
  plot.plant = null;
  plot.dryDays = 0;
  return true;
}

export function clearAt(state, index) {
  const plot = state.plots[index];
  if (!plot.plant) {
    say(state, 'That bed is already clear.');
    return false;
  }
  plot.plant = null;
  plot.dryDays = 0;
  say(state, 'Bed cleared and ready for new seeds.');
  return true;
}

export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (state.coins < crop.seedCost) {
    say(state, `Not enough coins for ${crop.name} seeds.`);
    return false;
  }
  state.coins -= crop.seedCost;
  state.seeds[cropId] += 1;
  say(state, `Bought 1 ${crop.name} seed for ${crop.seedCost} coins.`);
  return true;
}

export function sellBasket(state) {
  let total = 0;
  let count = 0;
  for (const crop of CROPS) {
    const n = state.basket[crop.id];
    if (n > 0) {
      total += n * harvestValue({ cropId: crop.id, progress: crop.growDays }, state.day);
      count += n;
      state.basket[crop.id] = 0;
    }
  }
  if (count === 0) {
    say(state, 'Your Harvest Basket is empty.');
    return false;
  }
  state.coins += total;
  state.stats.earned += total;
  say(state, `Sold ${count} crops at the market stall for ${total} coins!`);
  return true;
}

export function basketValue(state) {
  let total = 0;
  for (const crop of CROPS) {
    total += state.basket[crop.id] * harvestValue({ cropId: crop.id, progress: crop.growDays }, state.day);
  }
  return total;
}

// One night passes: rain soaks the beds, fed plants grow, dry soil dries
// further, and a plant left dry three nights running withers away.
export function endDay(state) {
  if (state.seasonOver) return;
  const weather = weatherById(state.weather);
  for (const plot of state.plots) {
    if (weather.rainBonus > 0) {
      plot.moisture = Math.min(MAX_MOISTURE, plot.moisture + weather.rainBonus);
    }
    if (plot.plant) {
      const crop = cropById(plot.plant.cropId);
      if (plot.moisture >= crop.waterNeed) {
        plot.plant.progress += 1;
      } else if (plot.moisture > 0) {
        plot.plant.progress += 0.5;
      }
      if (plot.moisture <= 0) {
        plot.dryDays += 1;
        if (plot.dryDays >= 3) {
          plot.plant = null;
          plot.dryDays = 0;
        }
      } else {
        plot.dryDays = 0;
      }
    }
    plot.moisture = Math.max(0, plot.moisture - weather.dryRate);
  }
  state.day += 1;
  state.weather = state.forecast;
  state.forecast = rollWeather(state.rng).id;
  if (state.day > SEASON_DAYS) {
    state.seasonOver = true;
    say(state, 'Bloomtide has ended. What a season in Bramblewick!');
  } else {
    say(state, `Day ${state.day} of Bloomtide dawns — ${weatherById(state.weather).name.toLowerCase()} skies.`);
  }
}

export function newSeason(state) {
  const fresh = createGarden((Math.random() * 1e9) | 0);
  Object.assign(state, fresh);
}

// Deterministic scenes for the maker's screenshots: real game states,
// staged through the same rules a player uses.
export function stageScene(state, scene) {
  const put = (index, cropId, progress, moisture) => {
    state.plots[index].plant = { cropId, progress };
    state.plots[index].moisture = moisture;
    state.plots[index].dryDays = 0;
  };
  if (scene === 'cover') {
    state.day = 9;
    state.coins = 86;
    state.weather = 'sunny';
    state.forecast = 'rain';
    put(0, 'dewberry', 3, 3); put(1, 'sunroot', 2.5, 2); put(2, 'emberfruit', 5, 3);
    put(3, 'glimmergourd', 3.5, 2); put(4, 'moonmelon', 4, 4); put(5, 'dewberry', 1, 1);
    put(6, 'sunroot', 4, 2); put(7, 'emberfruit', 2, 1); put(8, 'dewberry', 0.5, 2);
    put(9, 'glimmergourd', 7, 3); put(10, 'moonmelon', 1.5, 2); put(12, 'sunroot', 0, 1);
    put(13, 'emberfruit', 3.5, 2); put(18, 'dewberry', 2, 3);
    state.seeds.dewberry = 4; state.seeds.sunroot = 3; state.seeds.emberfruit = 2;
    state.seeds.glimmergourd = 2; state.seeds.moonmelon = 1;
    state.basket.dewberry = 2; state.basket.sunroot = 1;
    state.tool = 'water';
    state.can = 8;
    state.mouse = { x: 320, y: 330 };
    say(state, 'A fine Bloomtide morning — the gourds are nearly there.');
  } else if (scene === 'plant') {
    state.day = 3;
    state.coins = 52;
    state.weather = 'cloudy';
    state.forecast = 'sunny';
    put(0, 'dewberry', 1.5, 3); put(1, 'dewberry', 2, 2); put(6, 'sunroot', 1, 2);
    put(7, 'sunroot', 0.5, 1); put(12, 'emberfruit', 0, 2);
    state.tool = 'seed';
    state.selectedCrop = 'emberfruit';
    state.can = 11;
    state.mouse = { x: 460, y: 470 };
    say(state, 'Planting day! Emberfruit goes in while the soil is soft.');
  } else if (scene === 'harvest') {
    state.day = 16;
    state.coins = 148;
    state.weather = 'sunny';
    state.forecast = 'cloudy';
    put(0, 'dewberry', 3, 2); put(1, 'dewberry', 3, 3); put(2, 'sunroot', 4, 2);
    put(3, 'emberfruit', 5, 3); put(4, 'glimmergourd', 5.5, 2); put(5, 'moonmelon', 6, 3);
    put(6, 'sunroot', 4, 2); put(7, 'emberfruit', 5, 2); put(8, 'dewberry', 3, 1);
    put(9, 'glimmergourd', 7, 3); put(10, 'moonmelon', 3, 2); put(13, 'sunroot', 2.5, 2);
    put(14, 'emberfruit', 1.5, 1); put(19, 'dewberry', 0.5, 2);
    state.seeds.dewberry = 2; state.seeds.sunroot = 1; state.seeds.emberfruit = 3;
    state.seeds.glimmergourd = 1; state.seeds.moonmelon = 2;
    state.basket.dewberry = 3; state.basket.sunroot = 2; state.basket.emberfruit = 1;
    state.tool = 'harvest';
    state.can = 5;
    state.mouse = { x: 200, y: 240 };
    say(state, 'Harvest morning — the beds are heavy with ripe crops.');
  } else if (scene === 'late') {
    state.day = 24;
    state.coins = 231;
    state.weather = 'rain';
    state.forecast = 'sunny';
    put(0, 'moonmelon', 9, 4); put(1, 'moonmelon', 9, 3); put(2, 'glimmergourd', 7, 3);
    put(3, 'emberfruit', 5, 2); put(4, 'moonmelon', 7.5, 4); put(5, 'glimmergourd', 6, 2);
    put(6, 'dewberry', 3, 3); put(8, 'sunroot', 4, 2); put(9, 'moonmelon', 9, 4);
    put(10, 'emberfruit', 3.5, 2); put(15, 'glimmergourd', 4.5, 3); put(20, 'sunroot', 1, 1);
    state.seeds.dewberry = 3; state.seeds.sunroot = 2; state.seeds.emberfruit = 1;
    state.seeds.glimmergourd = 0; state.seeds.moonmelon = 1;
    state.basket.moonmelon = 1; state.basket.glimmergourd = 2; state.basket.emberfruit = 2;
    state.tool = 'water';
    state.can = 10;
    state.mouse = { x: 590, y: 250 };
    say(state, 'Final week! Moonmelons sell for double — pick them ripe.');
  }
}
