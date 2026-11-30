// Screenshot scenes behind ?shot=start|play|harvest|end. Each plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot: pull weeds first, harvest ripe crops next, water thirsty
// beds, then plant the best seed for the season. The same seed always gives
// the same frame.
import { CROPS, STEP } from './config.js';
import { EVENT_OVER, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, plotCentre, reset, step } from './world.js';

/** The seed the bot plants: the current season's favourite when it can, else the cheapest. */
function pickSeed(world) {
  for (let i = 0; i < CROPS.length; i++) {
    if (CROPS[i].favourite === world.seasonIdx && (world.seeds[i] > 0 || world.coins >= CROPS[i].cost)) return i;
  }
  for (let i = 0; i < CROPS.length; i++) {
    if (world.seeds[i] > 0 || world.coins >= CROPS[i].cost) return i;
  }
  return world.selectedSeed;
}

export function autopilot(world, opts = {}) {
  const g = world.gardener;
  const ctl = { x: 0, y: 0, act: false, seed: -1, startPressed: false, mouseActive: false, mouseX: g.x, mouseY: g.y };
  // priority 1: a weed to pull (nearest)
  // priority 2: a ripe crop to harvest (nearest) — skipped while holding harvests
  // priority 3: an empty bed to plant (nearest) — fill the garden before maintaining it
  // priority 4: the thirstiest growing bed (lowest moisture)
  let target = -1;
  let bestScore = Infinity;
  for (let i = 0; i < world.plots.length; i++) {
    const p = world.plots[i];
    const c = plotCentre(i);
    const d = Math.hypot(c.x - g.x, c.y - g.y);
    if (p.weed) {
      if (d < bestScore) { bestScore = d; target = i; }
    }
  }
  if (target < 0 && !opts.holdHarvest) {
    for (let i = 0; i < world.plots.length; i++) {
      const p = world.plots[i];
      if (p.crop < 0 || p.growth < 1 || p.weed) continue;
      const c = plotCentre(i);
      const d = Math.hypot(c.x - g.x, c.y - g.y);
      if (d < bestScore) { bestScore = d; target = i; }
    }
  }
  if (target < 0) {
    for (let i = 0; i < world.plots.length; i++) {
      const p = world.plots[i];
      if (p.crop >= 0 || p.weed) continue;
      const c = plotCentre(i);
      const d = Math.hypot(c.x - g.x, c.y - g.y);
      if (d < bestScore) { bestScore = d; target = i; }
    }
    if (target >= 0) ctl.seed = pickSeed(world);
  }
  if (target < 0) {
    for (let i = 0; i < world.plots.length; i++) {
      const p = world.plots[i];
      if (p.crop < 0 || p.growth >= 1 || p.weed || p.moisture >= 45) continue;
      // thirstiest first, distance as the tiebreak
      const score = p.moisture * 10 + Math.hypot(plotCentre(i).x - g.x, plotCentre(i).y - g.y) / 50;
      if (score < bestScore) { bestScore = score; target = i; }
    }
  }
  if (target < 0) {
    // nothing to do: wait by the rain barrel, centre of the garden
    const dx = 640 - g.x;
    const dy = 300 - g.y;
    ctl.x = dx > 8 ? 1 : dx < -8 ? -1 : 0;
    ctl.y = dy > 8 ? 1 : dy < -8 ? -1 : 0;
    return ctl;
  }
  const c = plotCentre(target);
  const dx = c.x - g.x;
  const dy = c.y - g.y;
  const dist = Math.hypot(dx, dy);
  // stop close to the plot's centre: doAction acts on the nearest plot, and
  // the rows are only 88 px apart, so standing within 30 px is what makes
  // the action land on the plot the bot aimed at
  if (dist < 30) {
    ctl.act = true;
  } else {
    ctl.x = dx > 6 ? 1 : dx < -6 ? -1 : 0;
    ctl.y = dy > 6 ? 1 : dy < -6 ? -1 : 0;
  }
  return ctl;
}

function runFor(world, seconds) {
  for (let i = 0; i < seconds / STEP; i++) {
    const ev = step(world, autopilot(world));
    if (ev & EVENT_OVER) return ev;
  }
  return 0;
}

/** Like runFor, but the bot leaves ripe crops standing so they show on screen. */
function runForHolding(world, seconds) {
  for (let i = 0; i < seconds / STEP; i++) {
    const ev = step(world, autopilot(world, { holdHarvest: true }));
    if (ev & EVENT_OVER) return ev;
  }
  return 0;
}

/** Step in small chunks until `done(world)` holds, or the cap runs out. */
function runUntil(world, done, capSeconds, chunk = 0.5) {
  for (let t = 0; t < capSeconds; t += chunk) {
    const ev = runFor(world, chunk);
    if (ev & EVENT_OVER) return ev;
    if (done(world)) return 0;
  }
  return 0;
}

function launch(world) {
  // start through the real rules: title -> play, first row pre-dampened
  step(world, { x: 0, y: 0, act: false, seed: -1, startPressed: true, mouseActive: false, mouseX: 640, mouseY: 300 });
}

export function stageShot(name, world) {
  reset(world);
  if (name === 'start') {
    // title over the demo garden: every crop, every stage, one weedy bed
    world.screen = SCREEN_TITLE;
    return { screen: SCREEN_TITLE };
  }
  if (name === 'harvest') {
    // well into the year: summer, moonmelons in favour — the bot plays on,
    // then leaves the ripe beds standing for the last stretch so they show
    launch(world);
    runFor(world, 46);
    runForHolding(world, 12);
    return { screen: world.screen === SCREEN_PLAY ? SCREEN_PLAY : world.screen };
  }
  if (name === 'end') {
    // play the whole year out; for the last stretch the bot leaves the ripe
    // beds standing, so the final garden shows its last harvest waiting
    launch(world);
    runUntil(world, (w) => w.time >= 110, 115);
    if (world.screen !== SCREEN_OVER) runForHolding(world, 15);
    if (world.screen !== SCREEN_OVER) {
      // the year is nearly done: step through the last winter day for real
      world.seasonIdx = 3;
      world.seasonT = 29.8;
      runFor(world, 2);
    }
    return { screen: world.screen === SCREEN_OVER ? SCREEN_OVER : world.screen };
  }
  // 'play': spring in full swing — the bot plays thirteen seconds, then
  // leaves the ripe beds standing for the last stretch so they show
  launch(world);
  runFor(world, 13);
  runForHolding(world, 7);
  return { screen: world.screen === SCREEN_PLAY ? SCREEN_PLAY : world.screen };
}
