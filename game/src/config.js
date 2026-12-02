// Sunnypatch Garden: every tunable number lives here, so balancing is one file.
// A season is 7 days; a full year is 4 seasons (28 days), then the final tally.
export const CANVAS = { width: 1280, height: 720 };

export const SEASONS = [
  { name: 'Spring', color: '#7ec850', sky: '#bfe8ff', ground: '#8fce62' },
  { name: 'Summer', color: '#f2b705', sky: '#a5dcf7', ground: '#79c94f' },
  { name: 'Autumn', color: '#e07b39', sky: '#f6d9a8', ground: '#a8b356' },
  { name: 'Winter', color: '#7fb2d9', sky: '#dfe9f2', ground: '#b9c4a8' },
];
export const DAYS_PER_SEASON = 7;
export const SEASON_GOAL_COINS = 120;

export const CROPS = {
  sunflower: {
    name: 'Sunflower', seedCost: 2, sellValue: 5, growDays: 2, favourite: 1,
    blurb: 'Fast and cheerful. Its neighbours grow faster.',
  },
  carrot: {
    name: 'Carrot', seedCost: 3, sellValue: 8, growDays: 3, favourite: 0,
    blurb: 'Steady spring root, quick to the basket.',
  },
  tomato: {
    name: 'Tomato', seedCost: 5, sellValue: 12, growDays: 4, favourite: 1,
    blurb: 'Summer favourite: worth half as much again in summer.',
  },
  pumpkin: {
    name: 'Pumpkin', seedCost: 8, sellValue: 22, growDays: 6, favourite: 2,
    blurb: 'Slow autumn giant. Plant early, harvest big.',
  },
};
// Growth stages shown on screen: 0 seed, 1 sprout, 2 young, 3 maturing, 4 ripe.
export const STAGES = 5;

export const TOOLS = [
  { id: 'hoe', name: 'Hoe', key: '1', blurb: 'Till bare grass into a bed' },
  { id: 'plant', name: 'Seeds', key: '2', blurb: 'Sow the chosen seed' },
  { id: 'water', name: 'Watering can', key: '3', blurb: 'Soak a plot so it grows' },
  { id: 'harvest', name: 'Basket', key: '4', blurb: 'Pick ripe crops' },
  { id: 'weed', name: 'Gloves', key: '5', blurb: 'Pull weeds choking a plot' },
];
export const CROP_ORDER = ['sunflower', 'carrot', 'tomato', 'pumpkin'];

export const GARDEN = {
  cols: 6, rows: 4,
  x: 300, y: 96, plot: 140, gap: 10,
};
export const START_COINS = 40;
export const WATER_PER_CAN = 100;
export const MOISTURE_LOSS_PER_DAY = 35;
export const WEED_CHANCE_PER_DAY = 0.12;
export const FAVOURITE_BONUS = 1.5;
export const BEST_KEY = 'sunnypatch-best';
