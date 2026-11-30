// Sprout & Season — canvas rendering. One logical stage, 1280x480, scaled
// to the window. A sunny allotment: tilled beds, crops at every stage, the
// gardener with their watering can, a seed pouch and harvest basket on the
// left, and the season's calendar across the top.
import { CROPS, DAYS_PER_SEASON, GARDEN, SEASONS, SEASON_LEN, SIDEBAR_W, VIEW_H, VIEW_W, WATER } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, dayOfSeason, plotCentre } from './world.js';

const TITLE_FONT = '"Trebuchet MS", Verdana, sans-serif';
const NUM_FONT = '"Courier New", monospace';

export function createRenderer(canvas) {
  return { canvas, g: canvas.getContext('2d') };
}

function stageOf(growth) {
  if (growth >= 1) return 4; // ripe
  if (growth >= 0.75) return 3;
  if (growth >= 0.5) return 2;
  if (growth >= 0.25) return 1;
  return 0; // seed
}

/** One crop plant, drawn at (cx, cy) — cy is the soil line of its plot. */
function drawCrop(g, crop, growth, wobble, time, cx, cy) {
  const stage = stageOf(growth);
  const sway = Math.sin(time * 1.6 + wobble) * (stage >= 2 ? 2.5 : 1);
  g.save();
  g.translate(cx, cy);
  g.translate(sway, 0);
  if (stage === 0) {
    // three seeds in the soil
    g.fillStyle = '#e8d8a8';
    for (const [dx, dy] of [[-12, 4], [0, 7], [12, 4]]) {
      g.beginPath();
      g.ellipse(dx, dy, 3.4, 2.4, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
    return;
  }
  // stem
  const h = [10, 18, 28, 34][stage - 1];
  g.strokeStyle = crop.leaf;
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, 8);
  g.quadraticCurveTo(3, -h * 0.5, 0, -h);
  g.stroke();
  // leaves
  g.fillStyle = crop.leaf;
  for (const dir of [-1, 1]) {
    const ly = -h * (stage >= 3 ? 0.45 : 0.35);
    g.beginPath();
    g.ellipse(dir * 8, ly, 8, 3.6, dir * 0.5, 0, Math.PI * 2);
    g.fill();
  }
  if (stage === 1) { g.restore(); return; }
  if (stage === 2) {
    // second pair of leaves, higher
    for (const dir of [-1, 1]) {
      g.beginPath();
      g.ellipse(dir * 7, -h * 0.75, 6.5, 3, dir * 0.6, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
    return;
  }
  if (crop.key === 'sunpetal') {
    if (stage === 3) {
      // closed bud
      g.fillStyle = '#f7e08a';
      g.beginPath();
      g.ellipse(0, -h - 4, 5, 7, 0, 0, Math.PI * 2);
      g.fill();
    } else {
      // open golden flower, gently pulsing
      const pulse = 1 + 0.06 * Math.sin(time * 3 + wobble);
      g.save();
      g.translate(0, -h - 6);
      g.scale(pulse, pulse);
      g.fillStyle = '#ffcf3d';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        g.beginPath();
        g.ellipse(Math.cos(a) * 10, Math.sin(a) * 10, 6, 3.4, a, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = '#a86400';
      g.beginPath();
      g.arc(0, 0, 6.5, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#5c3a00';
      g.beginPath();
      g.arc(-2, -2, 1.6, 0, Math.PI * 2);
      g.arc(2, 1, 1.6, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  } else if (crop.key === 'embercarrot') {
    // leafy top, orange shoulder pushing out of the soil
    g.fillStyle = '#6fbf5a';
    for (const dir of [-1, 0, 1]) {
      g.beginPath();
      g.ellipse(dir * 5, -h - 4, 3.4, 8, dir * 0.35, 0, Math.PI * 2);
      g.fill();
    }
    if (stage === 4) {
      g.fillStyle = '#ff7a3c';
      g.beginPath();
      g.moveTo(-8, 2);
      g.quadraticCurveTo(0, -6, 8, 2);
      g.quadraticCurveTo(4, 10, 0, 11);
      g.quadraticCurveTo(-4, 10, -8, 2);
      g.fill();
      g.strokeStyle = '#d94f16';
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(-4, 4);
      g.lineTo(4, 4);
      g.moveTo(-3, 8);
      g.lineTo(3, 8);
      g.stroke();
    }
  } else {
    // moonmelon: a vine that curls, and a pale round melon when ripe
    g.strokeStyle = crop.leaf;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, -h * 0.4);
    g.quadraticCurveTo(14, -h * 0.7, 20, -h * 0.3);
    g.stroke();
    if (stage === 4) {
      g.fillStyle = '#7fe0a8';
      g.beginPath();
      g.ellipse(6, 2, 13, 10, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#3f8f5f';
      g.lineWidth = 1.6;
      g.beginPath();
      g.ellipse(6, 2, 13, 10, 0, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.moveTo(-4, -3);
      g.quadraticCurveTo(6, -8, 15, -4);
      g.stroke();
    }
  }
  g.restore();
}

function drawWeed(g, x, y, time, wobble) {
  g.save();
  g.translate(x, y);
  g.strokeStyle = '#5c8a3c';
  g.lineWidth = 2.4;
  for (let i = -1; i <= 1; i++) {
    const sway = Math.sin(time * 2 + wobble + i) * 2;
    g.beginPath();
    g.moveTo(i * 6, 6);
    g.quadraticCurveTo(i * 6 + sway, -8, i * 9 + sway, -16 - Math.abs(i) * -2);
    g.stroke();
  }
  g.fillStyle = '#7fae5a';
  g.beginPath();
  g.arc(0, -2, 3, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

/** The gardener, watering can always in hand. */
function drawGardener(g, world) {
  const gd = world.gardener;
  const bob = Math.sin(gd.walking) * 2;
  const dir = gd.facing;
  g.save();
  g.translate(gd.x, gd.y + bob * 0.4);
  // soft shadow
  g.fillStyle = 'rgba(0,0,0,0.18)';
  g.beginPath();
  g.ellipse(0, 16, 20, 5, 0, 0, Math.PI * 2);
  g.fill();
  // legs
  g.fillStyle = '#4a6b8a';
  g.fillRect(-9, 6, 7, 11);
  g.fillRect(2, 6, 7, 11);
  // overalls
  g.fillStyle = '#5b8bc0';
  g.beginPath();
  g.roundRect(-11, -8, 22, 16, 5);
  g.fill();
  // shirt sleeves
  g.fillStyle = '#e8e0c8';
  g.beginPath();
  g.arc(-11, -2, 5, 0, Math.PI * 2);
  g.arc(11, -2, 5, 0, Math.PI * 2);
  g.fill();
  // head
  g.fillStyle = '#f2c89b';
  g.beginPath();
  g.arc(0, -16, 9, 0, Math.PI * 2);
  g.fill();
  // straw hat
  g.fillStyle = '#e8c95a';
  g.beginPath();
  g.ellipse(0, -20, 14, 4.5, 0, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.arc(0, -21, 7.5, Math.PI, 0);
  g.fill();
  g.fillStyle = '#c98a2e';
  g.fillRect(-7.5, -22, 15, 2.4);
  // watering can in hand, on the facing side
  g.save();
  g.translate(dir * 16, -4);
  g.scale(dir, 1);
  g.fillStyle = '#7fa8c9';
  g.beginPath();
  g.roundRect(-6, -6, 15, 12, 3);
  g.fill();
  g.strokeStyle = '#5d84a8';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(9, -2);
  g.lineTo(17, 4);
  g.stroke();
  // rose (sprinkler head)
  g.fillStyle = '#9dc3dd';
  g.beginPath();
  g.arc(18, 5, 3.4, 0, Math.PI * 2);
  g.fill();
  // handle
  g.strokeStyle = '#5d84a8';
  g.beginPath();
  g.arc(-2, -6, 6, Math.PI * 1.1, Math.PI * 1.9);
  g.stroke();
  g.restore();
  g.restore();
}

function panel(g, x, y, w, h, fill = 'rgba(255, 253, 240, 0.92)') {
  g.fillStyle = fill;
  g.strokeStyle = 'rgba(90, 70, 40, 0.45)';
  g.lineWidth = 1.6;
  g.beginPath();
  g.roundRect(x, y, w, h, 10);
  g.fill();
  g.stroke();
}

function drawSidebar(g, world) {
  const x = 8;
  const w = SIDEBAR_W - 16;
  // --- seed pouch ---
  panel(g, x, 88, w, 168);
  g.textAlign = 'left';
  g.fillStyle = '#5a4632';
  g.font = `bold 13px ${NUM_FONT}`;
  g.fillText('SEED POUCH', x + 12, 108);
  for (let i = 0; i < CROPS.length; i++) {
    const crop = CROPS[i];
    const y = 118 + i * 46;
    if (world.selectedSeed === i) {
      g.fillStyle = 'rgba(255, 215, 94, 0.45)';
      g.beginPath();
      g.roundRect(x + 6, y - 4, w - 12, 40, 7);
      g.fill();
    }
    g.fillStyle = crop.color;
    g.strokeStyle = 'rgba(90,70,40,0.5)';
    g.lineWidth = 1;
    g.beginPath();
    g.arc(x + 24, y + 14, 9, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = '#4a3a28';
    g.font = `bold 13px ${TITLE_FONT}`;
    g.fillText(crop.name, x + 40, y + 12);
    g.font = `11px ${NUM_FONT}`;
    g.fillStyle = '#7a6a52';
    g.fillText(`${crop.cost} coins · sells ${crop.sell}`, x + 40, y + 28);
    g.textAlign = 'right';
    g.fillStyle = '#4a3a28';
    g.font = `bold 16px ${NUM_FONT}`;
    g.fillText(`×${world.seeds[i]}`, x + w - 10, y + 18);
    g.textAlign = 'left';
    g.fillStyle = '#6a5a42';
    g.font = `10px ${NUM_FONT}`;
    g.fillText(`[${i + 1}]`, x + w - 10, y + 32);
  }
  // --- harvest basket ---
  panel(g, x, 264, w, 92);
  g.fillStyle = '#5a4632';
  g.font = `bold 13px ${NUM_FONT}`;
  g.fillText('HARVEST BASKET', x + 12, 284);
  for (let i = 0; i < CROPS.length; i++) {
    const crop = CROPS[i];
    const y = 296 + i * 20;
    g.fillStyle = crop.color;
    g.beginPath();
    g.arc(x + 22, y + 2, 5.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#4a3a28';
    g.font = `13px ${TITLE_FONT}`;
    g.fillText(crop.name, x + 36, y + 6);
    g.textAlign = 'right';
    g.font = `bold 14px ${NUM_FONT}`;
    g.fillText(String(world.harvested[i]), x + w - 12, y + 6);
    g.textAlign = 'left';
  }
  // --- watering can ---
  panel(g, x, 364, w, 64);
  g.fillStyle = '#5a4632';
  g.font = `bold 13px ${NUM_FONT}`;
  g.fillText('WATERING CAN', x + 12, 384);
  g.fillStyle = 'rgba(90, 70, 40, 0.25)';
  g.beginPath();
  g.roundRect(x + 12, 392, w - 24, 12, 6);
  g.fill();
  g.fillStyle = '#5d9bd6';
  g.beginPath();
  g.roundRect(x + 12, 392, (w - 24) * (world.water / WATER.max), 12, 6);
  g.fill();
  g.fillStyle = '#7a6a52';
  g.font = `11px ${NUM_FONT}`;
  g.fillText(`${Math.floor(world.water)} / ${WATER.max} · refills itself`, x + 12, 420);
}

function drawCalendar(g, world) {
  const boxW = 126;
  const boxH = 46;
  const totalW = boxW * 4 + 12;
  const x0 = (VIEW_W - totalW) / 2 + 60;
  const y0 = 12;
  g.textAlign = 'left';
  for (let i = 0; i < SEASONS.length; i++) {
    const s = SEASONS[i];
    const x = x0 + i * (boxW + 4);
    const current = i === world.seasonIdx && world.screen !== SCREEN_OVER;
    const past = i < world.seasonIdx || world.screen === SCREEN_OVER;
    g.fillStyle = current ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.55)';
    g.strokeStyle = current ? s.dark : 'rgba(90,70,40,0.35)';
    g.lineWidth = current ? 2.4 : 1.2;
    g.beginPath();
    g.roundRect(x, y0, boxW, boxH, 9);
    g.fill();
    g.stroke();
    g.fillStyle = s.dark;
    g.font = `bold 13px ${TITLE_FONT}`;
    g.fillText(s.name, x + 10, y0 + 19);
    // day dots: 10 per season
    const day = current ? dayOfSeason(world) : past ? DAYS_PER_SEASON : 0;
    for (let d = 0; d < DAYS_PER_SEASON; d++) {
      g.fillStyle = d < day ? s.color : 'rgba(90,70,40,0.18)';
      g.beginPath();
      g.arc(x + 12 + d * 10.6, y0 + 34, 3.6, 0, Math.PI * 2);
      g.fill();
    }
    if (current) {
      g.fillStyle = s.dark;
      g.font = `bold 10px ${NUM_FONT}`;
      g.textAlign = 'right';
      g.fillText(`DAY ${day}/10`, x + boxW - 8, y0 + 19);
      g.textAlign = 'left';
    }
  }
  // year progress bar under the calendar
  const yearFrac = (world.seasonIdx + world.seasonT / SEASON_LEN) / SEASONS.length;
  g.fillStyle = 'rgba(255,255,255,0.4)';
  g.beginPath();
  g.roundRect(x0, y0 + boxH + 5, totalW, 5, 2.5);
  g.fill();
  g.fillStyle = '#5a8a3c';
  g.beginPath();
  g.roundRect(x0, y0 + boxH + 5, totalW * Math.min(1, yearFrac), 5, 2.5);
  g.fill();
}

function drawHud(g, world) {
  // --- coins, top right: icon on the left, number clear of it ---
  g.fillStyle = '#fff3c4';
  g.beginPath();
  g.arc(VIEW_W - 168, 34, 14, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#c98a2e';
  g.lineWidth = 2;
  g.stroke();
  g.fillStyle = '#a86400';
  g.font = `bold 15px ${NUM_FONT}`;
  g.textAlign = 'center';
  g.fillText('¢', VIEW_W - 168, 39);
  g.textAlign = 'right';
  g.fillStyle = '#3d2f1a';
  g.font = `bold 30px ${NUM_FONT}`;
  g.fillText(String(world.coins), VIEW_W - 16, 44);
  g.font = `11px ${NUM_FONT}`;
  g.fillStyle = 'rgba(61,47,26,0.75)';
  g.fillText(`earned ${world.earned}`, VIEW_W - 16, 62);
  // --- title, top left ---
  g.textAlign = 'left';
  g.fillStyle = '#3d5a26';
  g.font = `bold 22px ${TITLE_FONT}`;
  g.fillText('SPROUT & SEASON', 14, 34);
  g.fillStyle = 'rgba(61,90,38,0.8)';
  g.font = `12px ${NUM_FONT}`;
  g.fillText('a year in the allotment', 14, 52);
  // --- calendar ---
  drawCalendar(g, world);
  // --- hint, bottom ---
  if (world.screen === SCREEN_PLAY) {
    g.textAlign = 'center';
    g.fillStyle = 'rgba(61,47,26,0.6)';
    g.font = `12px ${NUM_FONT}`;
    g.fillText('ARROWS / WASD or mouse move  ·  CLICK / SPACE acts on a bed  ·  1 2 3 pick a seed  ·  P pause', VIEW_W / 2 + 80, VIEW_H - 8);
  }
}

function drawTitle(g, world) {
  g.fillStyle = 'rgba(30, 50, 20, 0.42)';
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(g, VIEW_W / 2 - 350, 96, 700, 288, 'rgba(255, 253, 240, 0.94)');
  g.textAlign = 'center';
  g.fillStyle = '#3d5a26';
  g.font = `bold 58px ${TITLE_FONT}`;
  g.fillText('SPROUT & SEASON', VIEW_W / 2, 168);
  g.fillStyle = '#a86400';
  g.font = `bold 19px ${TITLE_FONT}`;
  g.fillText('Four seasons. Twenty-four beds. One watering can.', VIEW_W / 2, 200);
  g.fillStyle = '#4a3a28';
  g.font = `16px ${NUM_FONT}`;
  g.fillText('Plant seeds · keep the soil watered · pull the weeds', VIEW_W / 2, 240);
  g.fillText('Harvest ripe crops for coins before Winter ends the year.', VIEW_W / 2, 264);
  g.fillText('Sunpetals love Spring · Moonmelons love Summer', VIEW_W / 2, 288);
  g.fillText('Ember Carrots love Autumn · nothing loves Winter', VIEW_W / 2, 312);
  const blink = Math.sin(world.time * 4) > -0.2;
  if (blink) {
    g.fillStyle = '#3d5a26';
    g.font = `bold 23px ${TITLE_FONT}`;
    g.fillText('PRESS SPACE OR CLICK TO START', VIEW_W / 2, 360);
  }
}

function drawOver(g, world) {
  g.fillStyle = 'rgba(30, 50, 20, 0.5)';
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(g, VIEW_W / 2 - 330, 84, 660, 312, 'rgba(255, 253, 240, 0.95)');
  g.textAlign = 'center';
  g.fillStyle = '#3d5a26';
  g.font = `bold 52px ${TITLE_FONT}`;
  g.fillText('END OF THE YEAR', VIEW_W / 2, 152);
  g.fillStyle = '#a86400';
  g.font = `bold 16px ${NUM_FONT}`;
  g.fillText('THE FROST HAS COME — THE ALLOTMENT RESTS', VIEW_W / 2, 184);
  g.fillStyle = '#4a3a28';
  g.font = `bold 15px ${NUM_FONT}`;
  g.fillText('COINS EARNED', VIEW_W / 2, 222);
  g.fillStyle = '#a86400';
  g.font = `bold 48px ${NUM_FONT}`;
  g.fillText(String(world.earned), VIEW_W / 2, 272);
  g.fillStyle = '#4a3a28';
  g.font = `18px ${NUM_FONT}`;
  g.fillText(`Crops harvested:  ${world.harvests}        Seeds planted:  ${world.planted}`, VIEW_W / 2, 308);
  g.fillText(`Weeds pulled:  ${world.weedsPulled}        Times watered:  ${world.waterings}`, VIEW_W / 2, 334);
  const blink = Math.sin(world.time * 4) > -0.2;
  if (blink) {
    g.fillStyle = '#3d5a26';
    g.font = `bold 21px ${TITLE_FONT}`;
    g.fillText('PRESS SPACE TO GARDEN AGAIN', VIEW_W / 2, 372);
  }
}

export function render(renderer, world, view) {
  const { g } = renderer;
  const scale = Math.min(view.w / VIEW_W, view.h / VIEW_H);
  const ox = (view.w - VIEW_W * scale) / 2;
  const oy = (view.h - VIEW_H * scale) / 2;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#e8f7d9';
  g.fillRect(0, 0, view.w, view.h);
  g.setTransform(scale, 0, 0, scale, ox, oy);

  // --- sky by season ---
  const season = SEASONS[Math.min(world.seasonIdx, 3)];
  const sky = g.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, season.sky[0]);
  sky.addColorStop(1, season.sky[1]);
  g.fillStyle = sky;
  g.fillRect(-20, -20, VIEW_W + 40, VIEW_H + 40);
  // sun
  g.fillStyle = world.seasonIdx === 3 ? '#fff8dc' : '#ffdf6b';
  g.beginPath();
  g.arc(1180, 46, 26, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(255, 223, 107, 0.35)';
  g.beginPath();
  g.arc(1180, 46, 36, 0, Math.PI * 2);
  g.fill();
  // drifting clouds
  g.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 3; i++) {
    const cx = ((i * 430 + world.time * 6) % (VIEW_W + 200)) - 100;
    const cy = 30 + i * 18;
    g.beginPath();
    g.ellipse(cx, cy, 46, 13, 0, 0, Math.PI * 2);
    g.ellipse(cx + 30, cy + 4, 34, 11, 0, 0, Math.PI * 2);
    g.fill();
  }
  // distant hills + fence
  g.fillStyle = '#9ccb7a';
  g.beginPath();
  g.moveTo(0, 92);
  g.quadraticCurveTo(320, 52, 640, 88);
  g.quadraticCurveTo(960, 116, VIEW_W, 84);
  g.lineTo(VIEW_W, 92);
  g.lineTo(0, 92);
  g.fill();
  g.strokeStyle = '#8a6a48';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, 88);
  g.lineTo(VIEW_W, 88);
  g.stroke();
  for (let x = 30; x < VIEW_W; x += 90) {
    g.beginPath();
    g.moveTo(x, 78);
    g.lineTo(x, 92);
    g.stroke();
  }
  // grass
  g.fillStyle = '#7fb95c';
  g.fillRect(0, 92, VIEW_W, VIEW_H - 92);
  g.fillStyle = 'rgba(255,255,255,0.08)';
  for (let i = 0; i < 40; i++) {
    const gx = (i * 173) % VIEW_W;
    const gy = 100 + ((i * 61) % 340);
    g.fillRect(gx, gy, 26, 3);
  }

  // --- beds ---
  for (let i = 0; i < world.plots.length; i++) {
    const plot = world.plots[i];
    const c = plotCentre(i);
    const px = c.x - GARDEN.plotW / 2;
    const py = c.y - GARDEN.plotH / 2;
    // soil: darker when damp
    const damp = plot.moisture / 100;
    const r = Math.round(122 - 52 * damp);
    const gg = Math.round(92 - 38 * damp);
    const b = Math.round(62 - 24 * damp);
    g.fillStyle = `rgb(${r}, ${gg}, ${b})`;
    g.strokeStyle = 'rgba(60, 40, 20, 0.55)';
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect(px, py, GARDEN.plotW, GARDEN.plotH, 10);
    g.fill();
    g.stroke();
    // furrows
    g.strokeStyle = 'rgba(0,0,0,0.12)';
    g.lineWidth = 2;
    for (let f = 1; f <= 2; f++) {
      const fy = py + (GARDEN.plotH / 3) * f;
      g.beginPath();
      g.moveTo(px + 8, fy);
      g.lineTo(px + GARDEN.plotW - 8, fy);
      g.stroke();
    }
    // dry soil cracks when thirsty and planted
    if (plot.crop >= 0 && plot.moisture < 25) {
      g.strokeStyle = 'rgba(40, 25, 10, 0.5)';
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(c.x - 20, c.y + 18);
      g.lineTo(c.x - 8, c.y + 26);
      g.lineTo(c.x + 2, c.y + 20);
      g.moveTo(c.x + 14, c.y + 22);
      g.lineTo(c.x + 24, c.y + 28);
      g.stroke();
    }
    // the crop itself
    if (plot.crop >= 0) {
      const crop = CROPS[plot.crop];
      if (plot.growth >= 1) {
        g.save();
        g.shadowColor = crop.color;
        g.shadowBlur = 14 + 6 * Math.sin(world.time * 3 + plot.wobble);
        drawCrop(g, crop, plot.growth, plot.wobble, world.time, c.x, c.y + 14);
        g.restore();
      } else {
        drawCrop(g, crop, plot.growth, plot.wobble, world.time, c.x, c.y + 14);
      }
    }
    // weed tuft on top
    if (plot.weed) drawWeed(g, c.x + 34, c.y + 8, world.time, plot.wobble);
    // ripe marker
    if (plot.crop >= 0 && plot.growth >= 1) {
      g.fillStyle = '#fff3c4';
      g.font = `bold 11px ${NUM_FONT}`;
      g.textAlign = 'center';
      g.fillText('RIPE!', c.x, py + 13);
    }
  }

  // --- butterflies ---
  for (const bf of world.butterflies) {
    const bx = bf.x + Math.sin(world.time * bf.speed + bf.phase) * 40;
    const by = bf.y + Math.cos(world.time * bf.speed * 1.3 + bf.phase) * 14;
    const flap = Math.sin(world.time * 14 + bf.phase) * 0.7;
    g.save();
    g.translate(bx, by);
    g.fillStyle = bf.color;
    g.beginPath();
    g.ellipse(-4, 0, 5, 3.4, -0.5 - flap * 0.3, 0, Math.PI * 2);
    g.ellipse(4, 0, 5, 3.4, 0.5 + flap * 0.3, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#3d2f1a';
    g.fillRect(-1, -3, 2, 6);
    g.restore();
  }

  // --- gardener (not on the game-over screen) ---
  if (world.screen !== SCREEN_OVER) drawGardener(g, world);

  // --- particles ---
  for (const p of world.particles) {
    g.globalAlpha = Math.max(0, p.life / p.maxLife);
    g.fillStyle = p.color;
    g.beginPath();
    g.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;

  // --- floating texts ---
  for (const t of world.texts) {
    g.globalAlpha = Math.max(0, Math.min(1, t.life / 0.5));
    g.fillStyle = t.color;
    g.font = `bold 14px ${NUM_FONT}`;
    g.textAlign = 'center';
    g.fillText(t.text, t.x, t.y);
  }
  g.globalAlpha = 1;

  // --- season banner ---
  if (world.banner) {
    g.globalAlpha = Math.min(1, world.banner.t);
    g.textAlign = 'center';
    g.fillStyle = '#3d2f1a';
    g.font = `bold 34px ${TITLE_FONT}`;
    g.fillText(world.banner.text, VIEW_W / 2 + 80, 200);
    g.globalAlpha = 1;
  }

  drawSidebar(g, world);
  drawHud(g, world);
  if (world.screen === SCREEN_TITLE) drawTitle(g, world);
  if (world.screen === SCREEN_OVER) drawOver(g, world);
  if (world.paused && world.screen === SCREEN_PLAY) {
    g.fillStyle = 'rgba(30, 50, 20, 0.5)';
    g.fillRect(0, 0, VIEW_W, VIEW_H);
    g.textAlign = 'center';
    g.fillStyle = '#ffffff';
    g.font = `bold 44px ${TITLE_FONT}`;
    g.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2);
  }
}
