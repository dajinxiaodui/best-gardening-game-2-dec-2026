// Sunnypatch Garden's rules: beds, water, growth, weeds, seasons and the coin
// economy. No drawing here, no input here — just the state and what a day does
// to it, so the live game and the screenshot scenes play by the same rules.
import {
  CROP_ORDER, CROPS, DAYS_PER_SEASON, FAVOURITE_BONUS, GARDEN,
  MOISTURE_LOSS_PER_DAY, SEASONS, START_COINS, WATER_PER_CAN,
  WEED_CHANCE_PER_DAY,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_PLANTED = 1;
export const EVENT_WATERED = 2;
export const EVENT_HARVEST = 4;
export const EVENT_WEED = 8;
export const EVENT_DAY = 16;
export const EVENT_SEASON = 32;
export const EVENT_YEAR_END = 64;
export const EVENT_SOLD = 128;
export const EVENT_FAILED = 256;

const PLOT_COUNT = GARDEN.cols * GARDEN.rows;

function blankPlot() {
  return { tilled: false, crop: null, growth: 0, moisture: 0, weed: false, dryDays: 0 };
}

export function createWorld(random) {
  const state = {
    plots: Array.from({ length: PLOT_COUNT }, blankPlot),
    coins: START_COINS,
    seeds: { sunflower: 3, carrot: 2, tomato: 1, pumpkin: 0 },
    harvest: { sunflower: 0, carrot: 0, tomato: 0, pumpkin: 0 },
    day: 1,
    season: 0,
    earnedThisSeason: 0,
    earnedTotal: 0,
    harvestedTotal: 0,
    plantedTotal: 0,
    soldTotal: 0,
    yearOver: false,
    message: 'Welcome to Sunnypatch! Till a bed, sow a seed, water it.',
    random,
  };

  function plotAt(index) {
    return state.plots[index] ?? null;
  }

  function neighbours(index) {
    const col = index % GARDEN.cols;
    const row = Math.floor(index / GARDEN.cols);
    const out = [];
    if (col > 0) out.push(index - 1);
    if (col < GARDEN.cols - 1) out.push(index + 1);
    if (row > 0) out.push(index - GARDEN.cols);
    if (row < GARDEN.rows - 1) out.push(index + GARDEN.cols);
    return out;
  }

  function stageOf(plot) {
    if (!plot.crop) return -1;
    const crop = CROPS[plot.crop];
    if (plot.growth >= crop.growDays) return 4;
    return Math.floor((plot.growth / crop.growDays) * 4);
  }

  function valueOf(cropId) {
    const crop = CROPS[cropId];
    const bonus = crop.favourite === state.season ? FAVOURITE_BONUS : 1;
    return Math.round(crop.sellValue * bonus);
  }

  function fail(message) {
    state.message = message;
    return EVENT_FAILED;
  }

  function till(index) {
    const plot = plotAt(index);
    if (!plot) return fail('No bed there.');
    if (plot.tilled) return fail('Already tilled — sow a seed here.');
    plot.tilled = true;
    plot.moisture = 20;
    state.message = 'Tilled! Now sow a seed.';
    return EVENT_NONE;
  }

  function plant(index, cropId) {
    const plot = plotAt(index);
    if (!plot) return fail('No bed there.');
    if (!plot.tilled) return fail('Till the grass first (hoe).');
    if (plot.crop) return fail('Something already grows here.');
    if ((state.seeds[cropId] ?? 0) <= 0) return fail(`No ${CROPS[cropId].name} seeds left — buy more.`);
    state.seeds[cropId] -= 1;
    plot.crop = cropId;
    plot.growth = 0;
    plot.dryDays = 0;
    state.plantedTotal += 1;
    state.message = `${CROPS[cropId].name} sown. Water it every day!`;
    return EVENT_PLANTED;
  }

  function water(index) {
    const plot = plotAt(index);
    if (!plot) return fail('No bed there.');
    if (!plot.tilled) return fail('Nothing to water — till it first.');
    if (plot.moisture >= WATER_PER_CAN) return fail('Already soaked.');
    plot.moisture = WATER_PER_CAN;
    plot.dryDays = 0;
    state.message = 'Splish! The soil drinks it in.';
    return EVENT_WATERED;
  }

  function harvest(index) {
    const plot = plotAt(index);
    if (!plot) return fail('No bed there.');
    if (!plot.crop || stageOf(plot) < 4) return fail('Not ripe yet — wait for it to glow.');
    state.harvest[plot.crop] += 1;
    state.harvestedTotal += 1;
    state.message = `${CROPS[plot.crop].name} picked! Sell the basket when it fills.`;
    plot.crop = null;
    plot.growth = 0;
    plot.weed = false;
    return EVENT_HARVEST;
  }

  function weed(index) {
    const plot = plotAt(index);
    if (!plot) return fail('No bed there.');
    if (!plot.weed) return fail('No weeds here.');
    plot.weed = false;
    state.message = 'Weed pulled. The crop can breathe again.';
    return EVENT_WEED;
  }

  function buySeed(cropId) {
    const crop = CROPS[cropId];
    if (state.coins < crop.seedCost) return fail(`Need ${crop.seedCost} coins for ${crop.name} seeds.`);
    state.coins -= crop.seedCost;
    state.seeds[cropId] += 1;
    state.message = `Bought a ${crop.name} seed for ${crop.seedCost} coins.`;
    return EVENT_PLANTED;
  }

  function sellHarvest() {
    let total = 0;
    let count = 0;
    for (const cropId of CROP_ORDER) {
      const n = state.harvest[cropId];
      if (n > 0) {
        total += n * valueOf(cropId);
        count += n;
        state.harvest[cropId] = 0;
      }
    }
    if (count === 0) return fail('Basket is empty — harvest something ripe first.');
    state.coins += total;
    state.earnedThisSeason += total;
    state.earnedTotal += total;
    state.soldTotal += count;
    state.message = `Sold ${count} crops for ${total} coins!`;
    return EVENT_SOLD;
  }

  // One night passes: water drains, watered crops grow, weeds sprout, seasons turn.
  function nextDay() {
    if (state.yearOver) return EVENT_NONE;
    let events = EVENT_DAY;
    for (let index = 0; index < state.plots.length; index += 1) {
      const plot = state.plots[index];
      if (plot.crop) {
        const sunnyNeighbour = neighbours(index).some((n) => {
          const other = state.plots[n];
          return other.crop === 'sunflower' && stageOf(other) >= 2;
        });
        // Winter days are short: half of them a crop simply does not grow.
        const winterSlow = state.season === 3 && state.random() < 0.5;
        if (plot.moisture > 0 && !plot.weed && !winterSlow) {
          plot.growth += sunnyNeighbour ? 2 : 1;
          plot.dryDays = 0;
        } else if (plot.moisture <= 0) {
          plot.dryDays += 1;
          if (plot.dryDays >= 2 && plot.growth > 0) plot.growth -= 1;
        }
        if (plot.moisture <= 0 && !plot.weed && state.random() < WEED_CHANCE_PER_DAY) {
          plot.weed = true;
        }
      } else if (plot.tilled && state.random() < WEED_CHANCE_PER_DAY / 2) {
        plot.weed = true;
      }
      plot.moisture = Math.max(0, plot.moisture - MOISTURE_LOSS_PER_DAY);
    }
    state.day += 1;
    if (state.day > DAYS_PER_SEASON) {
      state.day = 1;
      state.season += 1;
      events |= EVENT_SEASON;
      if (state.season >= SEASONS.length) {
        state.season = SEASONS.length - 1;
        state.day = DAYS_PER_SEASON;
        state.yearOver = true;
        state.message = 'The year is done — see how your garden did!';
        return events | EVENT_YEAR_END;
      }
      state.earnedThisSeason = 0;
      const star = { 0: 'carrot', 1: 'tomato', 2: 'pumpkin' }[state.season];
      state.message = star
        ? `${SEASONS[state.season].name} arrives! ${CROPS[star].name} pays best now.`
        : `${SEASONS[state.season].name} arrives — cold days, slow growth.`;
    } else {
      state.message = `Day ${state.day} of ${SEASONS[state.season].name}. Water anything thirsty.`;
    }
    return events;
  }

  function reset() {
    const freshState = createWorld(state.random).state;
    for (const key of Object.keys(freshState)) {
      state[key] = freshState[key];
    }
  }

  return {
    state, stageOf, valueOf, till, plant, water, harvest, weed,
    buySeed, sellHarvest, nextDay, reset,
  };
}
