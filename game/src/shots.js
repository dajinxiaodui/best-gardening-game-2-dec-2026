// The screenshot scenes behind ?shot=start|play|harvest|end. Each one plays
// the real rules forward from a fresh world — tilling, sowing, watering and
// harvesting through the world's own functions — so the frame is what a real
// game looks like, and the same seed always gives the same frame.
import { CROP_ORDER } from './config.js';
import { SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE } from './render.js';

function tillRow(world, from, count) {
  for (let i = from; i < from + count; i += 1) world.till(i);
}

function waterAll(world) {
  for (let i = 0; i < world.state.plots.length; i += 1) {
    if (world.state.plots[i].tilled) world.water(i);
  }
}

function tendDay(world) {
  const state = world.state;
  for (let i = 0; i < state.plots.length; i += 1) {
    const plot = state.plots[i];
    if (!plot.tilled) continue;
    if (plot.weed) world.weed(i);
    if (plot.crop && world.stageOf(plot) >= 4) world.harvest(i);
    if (plot.crop && plot.moisture < 60) world.water(i);
  }
}

// Water and weed only, never harvest: the shot keeps its ripe crops standing.
function waterOnly(world) {
  const state = world.state;
  for (let i = 0; i < state.plots.length; i += 1) {
    const plot = state.plots[i];
    if (!plot.tilled) continue;
    if (plot.weed) world.weed(i);
    if (plot.crop && plot.moisture < 60) world.water(i);
  }
}

// A day of sensible gardening: water what is thirsty, harvest what is ripe,
// pull weeds, sow into empty beds, and sell when the basket fills.
function gardenDay(world) {
  const state = world.state;
  for (let i = 0; i < state.plots.length; i += 1) {
    const plot = state.plots[i];
    if (!plot.tilled) world.till(i);
    else if (plot.weed) world.weed(i);
    else if (plot.crop && world.stageOf(plot) >= 4) world.harvest(i);
  }
  for (let i = 0; i < state.plots.length; i += 1) {
    const plot = state.plots[i];
    if (!plot.crop) {
      const crop = CROP_ORDER[i % CROP_ORDER.length];
      if ((state.seeds[crop] ?? 0) <= 0) world.buySeed(crop);
      world.plant(i, crop);
    }
    if (plot.crop && plot.moisture < 60) world.water(i);
  }
  const basket = CROP_ORDER.reduce((n, c) => n + state.harvest[c], 0);
  if (basket >= 6) world.sellHarvest();
  world.nextDay();
}

function stageStart(world) {
  tillRow(world, 0, 12);
  world.plant(0, 'tomato');
  world.plant(1, 'tomato');
  world.plant(2, 'carrot');
  world.plant(3, 'carrot');
  world.plant(6, 'sunflower');
  world.plant(7, 'sunflower');
  waterAll(world);
  world.nextDay();
  tendDay(world);
  world.nextDay();
  return { screen: SCREEN_TITLE, best: 0, tool: 'water', seed: 'tomato' };
}

function stagePlay(world) {
  tillRow(world, 0, 15);
  // Sow day one so the frame shows every stage at once: pumpkins and
  // tomatoes take days, carrots and sunflowers are quick.
  world.buySeed('pumpkin');
  world.buySeed('pumpkin');
  world.plant(0, 'pumpkin');
  world.plant(1, 'pumpkin');
  world.buySeed('tomato');
  world.plant(2, 'tomato');
  world.plant(3, 'tomato');
  world.plant(4, 'carrot');
  world.plant(5, 'carrot');
  world.plant(6, 'sunflower');
  world.plant(7, 'sunflower');
  world.buySeed('carrot');
  world.plant(10, 'carrot');
  world.plant(11, 'sunflower');
  waterAll(world);
  world.nextDay();
  waterOnly(world);
  world.nextDay();
  waterOnly(world);
  world.nextDay();
  // Late sowings: fresh sprouts beside ripening crops.
  world.buySeed('carrot');
  world.plant(12, 'carrot');
  world.buySeed('sunflower');
  world.plant(13, 'sunflower');
  world.buySeed('tomato');
  world.plant(14, 'tomato');
  waterOnly(world);
  world.nextDay();
  // Pick two ripe sunflowers so the basket is not empty; leave the rest standing.
  world.harvest(6);
  world.harvest(7);
  waterAll(world);
  return { screen: SCREEN_PLAY, best: 0, tool: 'water', seed: 'tomato' };
}

function stageHarvest(world) {
  stagePlay(world);
  waterOnly(world);
  world.nextDay();
  waterOnly(world);
  world.nextDay();
  // A fuller basket now, but most ripe crops stay standing in their beds.
  world.harvest(2);
  world.harvest(4);
  world.harvest(13);
  return { screen: SCREEN_PLAY, best: 0, tool: 'harvest', seed: 'pumpkin' };
}

function stageEnd(world) {
  for (let day = 0; day < 30 && !world.state.yearOver; day += 1) gardenDay(world);
  world.sellHarvest();
  return { screen: SCREEN_SUMMARY, best: world.state.earnedTotal, tool: 'water', seed: 'tomato' };
}

/** Set `world` to the named scene and return what to draw over it. */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') return stagePlay(world);
  if (name === 'harvest') return stageHarvest(world);
  if (name === 'end') return stageEnd(world);
  return stageStart(world);
}
