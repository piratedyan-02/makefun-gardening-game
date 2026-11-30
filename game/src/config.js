// Sprout & Season — configuration. All tuning in one place.
export const STEP = 1 / 60;
export const VIEW_W = 1280;
export const VIEW_H = 480;

// --- garden layout ---
export const GARDEN = { x: 216, y: 92, cols: 6, rows: 4, plotW: 160, plotH: 82, gapX: 8, gapY: 6 };
export const SIDEBAR_W = 200;
export const HUD_H = 80;

// --- seasons: 4 seasons x 10 days, 3 seconds per day ---
export const SEASON_LEN = 30; // seconds per season
export const DAYS_PER_SEASON = 10;
export const SEASONS = [
  { key: 'spring', name: 'Spring', color: '#8fd694', dark: '#3f7d4a', sky: ['#bfe8c9', '#e8f7d9'] },
  { key: 'summer', name: 'Summer', color: '#ffd75e', dark: '#a67c00', sky: ['#ffe9a8', '#fff6cf'] },
  { key: 'autumn', name: 'Autumn', color: '#ff9d5c', dark: '#9a4d1a', sky: ['#ffd9b0', '#ffeeda'] },
  { key: 'winter', name: 'Winter', color: '#a8d8ff', dark: '#3d6a94', sky: ['#d6e9f7', '#eef6fd'] },
];
// growth multiplier per season (all crops); a crop's favourite season gets its bonus on top
export const SEASON_GROWTH = [1.15, 1.25, 1.0, 0.35];

// --- crops (original names) ---
export const CROPS = [
  {
    key: 'sunpetal', name: 'Sunpetal', color: '#ffd75e', leaf: '#4da34d',
    cost: 5, sell: 12, growTime: 12, favourite: 0, // Spring
    blurb: 'Quick golden bloom',
  },
  {
    key: 'embercarrot', name: 'Ember Carrot', color: '#ff7a3c', leaf: '#5da24a',
    cost: 8, sell: 22, growTime: 18, favourite: 2, // Autumn
    blurb: 'Sweet orange root',
  },
  {
    key: 'moonmelon', name: 'Moonmelon', color: '#7fe0a8', leaf: '#3f8f5f',
    cost: 12, sell: 38, growTime: 26, favourite: 1, // Summer
    blurb: 'Slow, heavy, prized',
  },
];
export const FAVOURITE_BONUS = 1.5;

// --- gardener ---
export const GARDENER = {
  speed: 420, // px per second
  radius: 26, // action reach is by plot centre distance
  actionRange: 78, // px from gardener centre to a plot centre to act on it
};
export const WATER = {
  max: 10, // units in the can
  perWatering: 1, // units spent per watering
  moisturePerWatering: 45, // moisture added to a plot
  refillPerSec: 0.8, // the can slowly refills from the rain barrel
  drainPerSec: 3.5, // moisture lost per second
  moistAt: 25, // moisture above this counts as watered
};
export const WEED = {
  spawnPerSec: 0.006, // per empty-or-growing plot, per second (scaled by season)
  summerBoost: 1.5,
};
export const START = {
  coins: 30,
  seeds: [5, 5, 5],
};
export const SCORE = {
  harvestBonus: 0, // coins are the score; harvests are counted separately
};
