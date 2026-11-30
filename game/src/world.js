// Sprout & Season — game state and rules. Fixed 1/60 s step, seeded RNG,
// no network, no assets. Tend 24 beds through four seasons: plant seeds,
// keep the soil watered, pull the weeds, harvest ripe crops for coins.
// The year ends after Winter, Day 10 — the best gardener wins.
import {
  CROPS, DAYS_PER_SEASON, FAVOURITE_BONUS, GARDEN, GARDENER, SEASONS,
  SEASON_GROWTH, SEASON_LEN, START, STEP, VIEW_H, VIEW_W, WATER, WEED,
} from './config.js';
import { clamp, mulberry32, range } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_WEED = 8;
export const EVENT_SEASON = 16;
export const EVENT_OVER = 32;
export const EVENT_START = 64;
export const EVENT_BUY = 128;

export const N_PLOTS = GARDEN.cols * GARDEN.rows;

export function plotCentre(i) {
  const col = i % GARDEN.cols;
  const row = Math.floor(i / GARDEN.cols);
  return {
    x: GARDEN.x + col * (GARDEN.plotW + GARDEN.gapX) + GARDEN.plotW / 2,
    y: GARDEN.y + row * (GARDEN.plotH + GARDEN.gapY) + GARDEN.plotH / 2,
  };
}

/** A fixed demo garden for the title screen: every crop, every stage. */
function demoGarden(world) {
  const pattern = [
    // row 1: sunpetals at each stage
    [0, 0.08], [0, 0.35], [0, 0.62], [0, 0.88], [0, 1], [0, 0.5],
    // row 2: ember carrots, one weedy
    [1, 0.2], [1, 0.55], [1, 1], [1, 0.75], [1, 0.05], [1, 0.4],
    // row 3: moonmelons, one dry
    [2, 0.15], [2, 0.45], [2, 0.7], [2, 1], [2, 0.3], [2, 0.9],
    // row 4: mixed, one empty weedy bed
    [0, 1], [1, 0.65], [2, 0.55], [0, 0.25], [1, 1], [-1, 0],
  ];
  for (let i = 0; i < N_PLOTS; i++) {
    const [crop, growth] = pattern[i];
    world.plots[i] = {
      crop, growth, moisture: crop < 0 ? 20 : 55 + ((i * 37) % 40),
      weed: i === 10 || i === 23, wobble: (i * 0.7) % (Math.PI * 2),
    };
  }
}

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const butterflies = [];
  for (let i = 0; i < 5; i++) {
    butterflies.push({
      x: range(rng, GARDEN.x, VIEW_W - 60), y: range(rng, 110, 300),
      phase: rng() * Math.PI * 2, speed: range(rng, 0.4, 0.9),
      color: ['#ff9ecf', '#ffd75e', '#a8d8ff', '#c9a8ff', '#ffb27a'][i],
    });
  }
  const world = {
    seed, rng, butterflies,
    screen: SCREEN_TITLE,
    paused: false,
    time: 0,
    seasonIdx: 0,
    seasonT: 0,
    coins: START.coins,
    earned: 0,
    seeds: [...START.seeds],
    harvested: [0, 0, 0],
    planted: 0,
    harvests: 0,
    weedsPulled: 0,
    waterings: 0,
    selectedSeed: 0,
    water: WATER.max,
    gardener: { x: VIEW_W / 2, y: 430, facing: 1, walking: 0 },
    plots: [],
    particles: [],
    texts: [],
    banner: null,
    actCooldown: 0,
    mouseTarget: null,
  };
  for (let i = 0; i < N_PLOTS; i++) {
    world.plots.push({ crop: -1, growth: 0, moisture: 40, weed: false, wobble: 0 });
  }
  demoGarden(world);
  return world;
}

export function reset(world) {
  const fresh = createWorld(world.seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
  world.rng = mulberry32(world.seed);
}

export function dayOfSeason(world) {
  return Math.min(DAYS_PER_SEASON, Math.floor(world.seasonT / (SEASON_LEN / DAYS_PER_SEASON)) + 1);
}

function startGame(world) {
  reset(world);
  world.screen = SCREEN_PLAY;
  world.banner = { text: 'SPRING — DAY 1 · PLANT YOUR FIRST SEEDS', t: 2.4 };
  // a fresh year starts with empty beds: the demo garden was only for the title
  for (const plot of world.plots) {
    plot.crop = -1;
    plot.growth = 0;
    plot.moisture = 40;
    plot.weed = false;
  }
  // the first row is pre-tilled and damp so the opening seconds already play
  for (let i = 0; i < GARDEN.cols; i++) world.plots[i].moisture = 70;
}

function nearestPlot(world, x, y) {
  let best = -1;
  let bestD = Infinity;
  for (let i = 0; i < N_PLOTS; i++) {
    const c = plotCentre(i);
    const d = Math.hypot(c.x - x, c.y - y);
    if (d < bestD) { bestD = d; best = i; }
  }
  return bestD <= GARDENER.actionRange ? best : -1;
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = world.rng() * Math.PI * 2;
    const v = speed * range(world.rng, 0.3, 1);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 50,
      life: range(world.rng, 0.35, 0.8),
      maxLife: 0.8,
      color,
      size: range(world.rng, 1.5, 3.5),
    });
  }
}

function addText(world, x, y, text, color) {
  world.texts.push({ x, y, text, color, life: 1.1 });
}

/** One action on the plot under the gardener: pull weed, harvest, water, plant. */
function doAction(world) {
  const g = world.gardener;
  const i = nearestPlot(world, g.x, g.y);
  if (i < 0) return 0;
  const plot = world.plots[i];
  const c = plotCentre(i);
  if (plot.weed) {
    plot.weed = false;
    world.weedsPulled += 1;
    burst(world, c.x, c.y - 10, '#7fae5a', 10, 130);
    addText(world, c.x, c.y - 30, 'WEED PULLED', '#cfe8a8');
    return EVENT_WEED;
  }
  if (plot.crop >= 0 && plot.growth >= 1) {
    const crop = CROPS[plot.crop];
    world.coins += crop.sell;
    world.earned += crop.sell;
    world.harvested[plot.crop] += 1;
    world.harvests += 1;
    plot.crop = -1;
    plot.growth = 0;
    plot.moisture = 35;
    burst(world, c.x, c.y - 12, crop.color, 16, 180);
    addText(world, c.x, c.y - 30, `+${crop.sell} COINS`, '#ffd75e');
    return EVENT_HARVEST;
  }
  if (plot.crop >= 0) {
    if (world.water < WATER.perWatering) {
      addText(world, c.x, c.y - 30, 'CAN EMPTY — REFILLING…', '#a8d8ff');
      return 0;
    }
    if (plot.moisture >= 98) return 0;
    world.water -= WATER.perWatering;
    plot.moisture = Math.min(100, plot.moisture + WATER.moisturePerWatering);
    world.waterings += 1;
    for (let k = 0; k < 8; k++) {
      world.particles.push({
        x: g.x + 18 + world.rng() * 10 - 5, y: g.y - 6,
        vx: range(world.rng, -8, 26), vy: range(world.rng, 60, 130),
        life: 0.45, maxLife: 0.45, color: '#7fc4ff', size: 2.4,
      });
    }
    return EVENT_WATER;
  }
  // empty bed: plant the selected seed (buy one first if the pouch is empty)
  const sel = world.selectedSeed;
  const crop = CROPS[sel];
  if (world.seeds[sel] <= 0) {
    if (world.coins < crop.cost) {
      addText(world, c.x, c.y - 30, `NEED ${crop.cost} COINS FOR A SEED`, '#ff9d9d');
      return 0;
    }
    world.coins -= crop.cost;
    world.seeds[sel] += 1;
    addText(world, c.x, c.y - 52, `BOUGHT ${crop.name.toUpperCase()} SEED −${crop.cost}`, '#ffd75e');
  }
  world.seeds[sel] -= 1;
  plot.crop = sel;
  plot.growth = 0;
  plot.moisture = Math.max(plot.moisture, 60);
  world.planted += 1;
  burst(world, c.x, c.y - 6, '#b9e39a', 8, 110);
  addText(world, c.x, c.y - 30, `${crop.name.toUpperCase()} PLANTED`, '#d8f7b0');
  return EVENT_PLANT;
}

export function step(world, ctl) {
  let ev = 0;
  if (world.screen === SCREEN_TITLE) {
    world.time += STEP;
    if (ctl.startPressed) {
      startGame(world);
      return EVENT_START;
    }
    return 0;
  }
  if (world.screen === SCREEN_OVER) {
    world.time += STEP;
    for (const p of world.particles) {
      p.x += p.vx * STEP;
      p.y += p.vy * STEP;
      p.life -= STEP;
    }
    world.particles = world.particles.filter((p) => p.life > 0);
    if (ctl.startPressed) {
      startGame(world);
      return EVENT_START;
    }
    return 0;
  }
  if (world.paused) return 0;

  world.time += STEP;

  // --- seasons ---
  world.seasonT += STEP;
  if (world.seasonT >= SEASON_LEN) {
    world.seasonT = 0;
    world.seasonIdx += 1;
    if (world.seasonIdx >= SEASONS.length) {
      world.screen = SCREEN_OVER;
      burst(world, VIEW_W / 2, VIEW_H / 2, '#ffd75e', 40, 260);
      return EVENT_OVER;
    }
    const s = SEASONS[world.seasonIdx];
    world.banner = { text: `${s.name.toUpperCase()} — DAY 1`, t: 2.0 };
    ev |= EVENT_SEASON;
  }
  if (world.banner) {
    world.banner.t -= STEP;
    if (world.banner.t <= 0) world.banner = null;
  }

  // --- gardener movement: keys, or mouse target ---
  const g = world.gardener;
  let vx = 0;
  let vy = 0;
  if (ctl.x !== 0 || ctl.y !== 0) {
    vx = ctl.x * GARDENER.speed;
    vy = ctl.y * GARDENER.speed;
    world.mouseTarget = null;
  } else if (ctl.mouseActive) {
    const dx = ctl.mouseX - g.x;
    const dy = ctl.mouseY - g.y;
    const d = Math.hypot(dx, dy);
    if (d > 6) {
      const sp = Math.min(GARDENER.speed, d * 8);
      vx = (dx / d) * sp;
      vy = (dy / d) * sp;
    }
  }
  if (vx !== 0 || vy !== 0) {
    g.facing = vx < -4 ? -1 : vx > 4 ? 1 : g.facing;
    g.walking += STEP * 10;
  }
  g.x = clamp(g.x + vx * STEP, 30, VIEW_W - 30);
  g.y = clamp(g.y + vy * STEP, GARDEN.y - 14, VIEW_H - 14);

  // --- seed selection + watering can refill ---
  if (ctl.seed >= 0 && ctl.seed < CROPS.length) world.selectedSeed = ctl.seed;
  world.water = Math.min(WATER.max, world.water + WATER.refillPerSec * STEP);
  if (world.actCooldown > 0) world.actCooldown -= STEP;
  if (ctl.act && world.actCooldown <= 0) {
    const aev = doAction(world);
    if (aev !== 0) {
      ev |= aev;
      world.actCooldown = 0.28;
    }
  }

  // --- crops: drink, grow, weeds ---
  const seasonGrowth = SEASON_GROWTH[world.seasonIdx];
  const weedChance = WEED.spawnPerSec * (world.seasonIdx === 1 ? WEED.summerBoost : 1);
  for (const plot of world.plots) {
    if (plot.crop >= 0) {
      const crop = CROPS[plot.crop];
      const fav = crop.favourite === world.seasonIdx ? FAVOURITE_BONUS : 1;
      const drain = WATER.drainPerSec * (plot.weed ? 1.5 : 1);
      plot.moisture = Math.max(0, plot.moisture - drain * STEP);
      if (!plot.weed && plot.moisture >= WATER.moistAt && plot.growth < 1) {
        plot.growth = Math.min(1, plot.growth + (STEP * seasonGrowth * fav) / crop.growTime);
      }
      plot.wobble += STEP * (plot.growth >= 1 ? 1.2 : 0.5);
    } else {
      plot.moisture = Math.max(0, plot.moisture - WATER.drainPerSec * 0.5 * STEP);
    }
    if (!plot.weed && world.rng() < weedChance * STEP) plot.weed = true;
  }

  // --- particles and floating texts ---
  for (const p of world.particles) {
    p.x += p.vx * STEP;
    p.y += p.vy * STEP;
    p.vy += 60 * STEP;
    p.life -= STEP;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const t of world.texts) {
    t.y -= 26 * STEP;
    t.life -= STEP;
  }
  world.texts = world.texts.filter((t) => t.life > 0);

  return ev;
}
