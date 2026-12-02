// render.js — everything Bramblewick draws: the beds and their crops at
// every growth stage, the season calendar, the watering can in hand, the
// seed satchel and the harvest basket. Pure canvas, no assets.

import { CROPS, cropById, stageOf, isRipe, harvestValue, STAGE_NAMES } from './crops.js';
import { SEASON_NAME, SEASON_DAYS, seasonPhase, weatherById } from './season.js';
import { LAYOUT, CAN_CAPACITY, MAX_MOISTURE, plotRect, basketValue } from './garden.js';

const INK = '#2d2013';
const PAPER = '#f7ecd2';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// The hit regions input.js clicks against, in draw order.
export function computeHits(state) {
  const hits = [];
  for (let i = 0; i < state.plots.length; i++) {
    hits.push({ kind: 'plot', index: i, rect: plotRect(i) });
  }
  hits.push({ kind: 'well', rect: LAYOUT.well });
  hits.push({ kind: 'endday', rect: LAYOUT.endDay });
  const tools = ['seed', 'water', 'harvest', 'clear'];
  tools.forEach((id, i) => {
    hits.push({ kind: 'tool', id, rect: { x: LAYOUT.panelX + i * 87, y: 176, w: 81, h: 44 } });
  });
  CROPS.forEach((crop, i) => {
    const y = 248 + i * 36;
    hits.push({ kind: 'seedrow', id: crop.id, rect: { x: LAYOUT.panelX, y, w: 348, h: 34 } });
    hits.push({ kind: 'buy', id: crop.id, rect: { x: LAYOUT.panelX + 306, y: y + 3, w: 36, h: 28 } });
  });
  hits.push({ kind: 'sell', rect: { x: LAYOUT.panelX, y: 556, w: 348, h: 40 } });
  if (state.seasonOver) {
    hits.push({ kind: 'newseason', rect: { x: 440, y: 430, w: 400, h: 56 } });
  }
  return hits;
}

export function drawWateringCan(ctx, x, y, s, levelFrac) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#3f7fbf';
  ctx.strokeStyle = '#27567f';
  ctx.lineWidth = 2;
  // body
  roundRect(ctx, -16, -8, 34, 26, 5);
  ctx.fill();
  ctx.stroke();
  // spout
  ctx.beginPath();
  ctx.moveTo(-16, 2);
  ctx.lineTo(-30, 12);
  ctx.lineTo(-27, 17);
  ctx.lineTo(-14, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // rose head
  ctx.fillStyle = '#27567f';
  ctx.beginPath();
  ctx.ellipse(-30, 15, 5, 3.4, 0.6, 0, Math.PI * 2);
  ctx.fill();
  // handle
  ctx.beginPath();
  ctx.arc(8, -12, 11, Math.PI, 0);
  ctx.stroke();
  // water gauge
  ctx.fillStyle = '#bfe3ff';
  const h = 20 * Math.max(0, Math.min(1, levelFrac));
  ctx.fillRect(10, 14 - h, 5, h);
  ctx.restore();
}

function drawSeedPacket(ctx, x, y, s, crop) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#fdf6df';
  ctx.strokeStyle = '#a5824a';
  ctx.lineWidth = 1.6;
  roundRect(ctx, -13, -17, 26, 34, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = crop.fruit;
  ctx.beginPath();
  ctx.arc(0, -2, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = crop.leaf;
  ctx.beginPath();
  ctx.ellipse(0, -10, 6, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFruit(ctx, crop, x, y, r) {
  ctx.fillStyle = crop.fruit;
  if (crop.id === 'sunroot') {
    ctx.beginPath();
    ctx.moveTo(x - r, y - r * 0.4);
    ctx.quadraticCurveTo(x, y + r * 1.6, x + r * 0.2, y + r * 1.4);
    ctx.quadraticCurveTo(x + r, y, x + r, y - r * 0.4);
    ctx.closePath();
    ctx.fill();
  } else if (crop.id === 'glimmergourd') {
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.25, r * 0.95, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(160,100,10,0.55)';
    ctx.lineWidth = 1.4;
    for (const off of [-0.6, 0, 0.6]) {
      ctx.beginPath();
      ctx.ellipse(x + off * r, y, r * 0.4, r * 0.92, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (crop.id === 'moonmelon') {
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.3, r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,110,90,0.6)';
    ctx.lineWidth = 2;
    for (const off of [-0.65, 0, 0.65]) {
      ctx.beginPath();
      ctx.moveTo(x + off * r, y - r * 0.9);
      ctx.quadraticCurveTo(x + off * r * 1.25, y, x + off * r, y + r * 0.9);
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
  }
}

// One plant, drawn for its crop and growth stage. cy is the soil line.
export function drawPlant(ctx, crop, stage, cx, cy, wilted) {
  const leaf = wilted ? '#8a8a5f' : crop.leaf;
  ctx.strokeStyle = wilted ? '#7a7a52' : '#2e7d3a';
  ctx.fillStyle = leaf;
  if (stage === 0) {
    ctx.fillStyle = '#6d4c2f';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2a18';
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy - 1, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (stage === 1) {
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.quadraticCurveTo(cx, cy - 10, cx, cy - 14);
    ctx.stroke();
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + dir * 6, cy - 13, 6.5, 3.2, dir * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  // leafy bush, stages 2..4
  const bushR = stage === 2 ? 15 : 19;
  const top = cy - (stage === 2 ? 16 : 22);
  for (const [dx, dy, r] of [[-11, 4, bushR * 0.62], [11, 4, bushR * 0.62], [0, -4, bushR * 0.78], [-5, 8, bushR * 0.55], [6, 9, bushR * 0.55]]) {
    ctx.beginPath();
    ctx.arc(cx + dx, top + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 3) {
    // pale buds, fruit colour at half strength
    ctx.globalAlpha = 0.55;
    drawFruit(ctx, crop, cx - 8, top + 6, 5);
    drawFruit(ctx, crop, cx + 9, top + 10, 4.4);
    ctx.globalAlpha = 1;
  }
  if (stage === 4) {
    if (crop.id === 'dewberry') {
      drawFruit(ctx, crop, cx - 10, top + 4, 6);
      drawFruit(ctx, crop, cx + 2, top + 12, 6.6);
      drawFruit(ctx, crop, cx + 11, top + 2, 5.6);
    } else if (crop.id === 'sunroot') {
      drawFruit(ctx, crop, cx - 6, cy - 6, 8);
      drawFruit(ctx, crop, cx + 9, cy - 5, 7);
    } else {
      drawFruit(ctx, crop, cx, top + 10, crop.id === 'emberfruit' ? 9 : 12);
      if (crop.id === 'emberfruit') drawFruit(ctx, crop, cx - 13, top + 14, 7);
    }
  }
}

function drawWeatherIcon(ctx, id, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (id === 'sunny') {
    ctx.strokeStyle = '#f5a623';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 9, Math.sin(a) * 9);
      ctx.lineTo(Math.cos(a) * 13, Math.sin(a) * 13);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = id === 'rain' ? '#9db8c9' : '#cfd6da';
    ctx.beginPath();
    ctx.arc(-6, 2, 7, 0, Math.PI * 2);
    ctx.arc(2, -3, 9, 0, Math.PI * 2);
    ctx.arc(8, 3, 6.5, 0, Math.PI * 2);
    ctx.fill();
    if (id === 'rain') {
      ctx.strokeStyle = '#3f7fbf';
      ctx.lineWidth = 2.2;
      for (const dx of [-7, 0, 7]) {
        ctx.beginPath();
        ctx.moveTo(dx, 11);
        ctx.lineTo(dx - 2.5, 17);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawPlot(ctx, state, index) {
  const plot = state.plots[index];
  const r = plotRect(index);
  const wet = plot.moisture / MAX_MOISTURE;
  const dry = [154, 107, 66];
  const soaked = [93, 61, 34];
  const soil = dry.map((d, i) => Math.round(d + (soaked[i] - d) * wet));
  // bed frame
  ctx.fillStyle = '#7c5a36';
  roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10);
  ctx.fill();
  ctx.fillStyle = `rgb(${soil[0]},${soil[1]},${soil[2]})`;
  roundRect(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  // tilled rows
  ctx.strokeStyle = 'rgba(0,0,0,0.13)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(r.x + 8, r.y + (r.h / 4) * i);
    ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 4) * i);
    ctx.stroke();
  }
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h - 22;
  if (plot.plant) {
    const crop = cropById(plot.plant.cropId);
    const stage = stageOf(plot.plant);
    const wilted = plot.dryDays >= 1;
    drawPlant(ctx, crop, stage, cx, cy, wilted);
    // stage label
    text(ctx, `${crop.name} · ${STAGE_NAMES[stage]}`, cx, r.y + 13, 12.5, PAPER, 'center', true);
    if (isRipe(plot.plant)) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 2.6;
      roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 8);
      ctx.stroke();
      ctx.fillStyle = '#ffd94d';
      roundRect(ctx, cx - 24, r.y + r.h - 20, 48, 15, 7);
      ctx.fill();
      text(ctx, 'RIPE!', cx, r.y + r.h - 12, 11, '#5d4300', 'center', true);
    } else if (wilted) {
      text(ctx, 'thirsty!', cx, r.y + r.h - 12, 11.5, '#ffb3a0', 'center', true);
    }
  } else {
    text(ctx, 'empty bed', cx, r.y + 15, 12, 'rgba(247,236,210,0.75)', 'center');
  }
  // moisture pips
  for (let i = 0; i < MAX_MOISTURE; i++) {
    ctx.fillStyle = i < plot.moisture ? '#57b6e8' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(r.x + r.w - 12 - i * 11, r.y + r.h - 11, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
  if (state.hover === index) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2.4;
    roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10);
    ctx.stroke();
  }
}

function drawCalendar(ctx, state) {
  const x0 = LAYOUT.gardenX;
  const y = 78;
  const w = 860;
  const cell = w / SEASON_DAYS;
  text(ctx, `${SEASON_NAME} — season calendar`, x0, y - 8, 13, INK, 'left', true);
  for (let d = 1; d <= SEASON_DAYS; d++) {
    const x = x0 + (d - 1) * cell;
    ctx.fillStyle = d < state.day ? '#8fce6e' : d === state.day ? '#ffd94d' : '#e8dcbc';
    roundRect(ctx, x + 1, y + 2, cell - 2, 20, 4);
    ctx.fill();
    if (d % 7 === 0 || d === 1 || d === state.day) {
      text(ctx, String(d), x + cell / 2, y + 12, 10.5, INK, 'center', d === state.day);
    }
  }
  text(ctx, '★ market fair', x0 + w, y - 8, 12, '#8a6d1f', 'right', true);
}

function drawPanel(ctx, state) {
  const px = LAYOUT.panelX;
  ctx.fillStyle = '#efe3c2';
  roundRect(ctx, px - 10, 104, LAYOUT.panelW + 20, 520, 12);
  ctx.fill();
  ctx.strokeStyle = '#b89b5e';
  ctx.lineWidth = 2;
  roundRect(ctx, px - 10, 104, LAYOUT.panelW + 20, 520, 12);
  ctx.stroke();

  // In Hand card
  ctx.fillStyle = '#fff8e6';
  roundRect(ctx, px, 108, LAYOUT.panelW, 60, 9);
  ctx.fill();
  text(ctx, 'IN HAND', px + LAYOUT.panelW - 12, 122, 11, '#8a6d1f', 'right', true);
  const toolNames = { seed: 'Seed Packet', water: 'Watering Can', harvest: 'Harvest Basket', clear: 'Garden Hoe' };
  if (state.tool === 'water') {
    drawWateringCan(ctx, px + 42, 140, 1.05, state.can / CAN_CAPACITY);
    text(ctx, `Watering Can — ${state.can}/${CAN_CAPACITY} water`, px + 78, 140, 15.5, INK, 'left', true);
    text(ctx, 'Click a bed to water · click the well to refill', px + 78, 158, 11, '#6b5836');
  } else if (state.tool === 'seed') {
    const crop = cropById(state.selectedCrop);
    drawSeedPacket(ctx, px + 42, 140, 1.05, crop);
    text(ctx, `${crop.name} Seeds × ${state.seeds[crop.id]}`, px + 78, 140, 15.5, INK, 'left', true);
    text(ctx, 'Click an empty bed to plant', px + 78, 158, 11, '#6b5836');
  } else if (state.tool === 'harvest') {
    drawFruit(ctx, cropById('emberfruit'), px + 42, 140, 13);
    text(ctx, 'Harvest Basket — gather ripe crops', px + 78, 140, 15, INK, 'left', true);
    text(ctx, 'Click a glowing RIPE bed', px + 78, 158, 11, '#6b5836');
  } else {
    text(ctx, '✕', px + 42, 142, 30, '#a33b2e', 'center', true);
    text(ctx, 'Garden Hoe — clear a bed', px + 78, 140, 15.5, INK, 'left', true);
    text(ctx, 'Click a bed to clear it', px + 78, 158, 11, '#6b5836');
  }

  // Tool buttons
  const tools = [
    ['seed', 'Seeds', '#7cb350'],
    ['water', 'Water', '#3f7fbf'],
    ['harvest', 'Harvest', '#e08a2e'],
    ['clear', 'Clear', '#a35a4a'],
  ];
  tools.forEach(([id, label, color], i) => {
    const x = px + i * 87;
    ctx.fillStyle = state.tool === id ? color : '#d9c491';
    roundRect(ctx, x, 176, 81, 44, 8);
    ctx.fill();
    if (id === 'water') drawWateringCan(ctx, x + 40, 192, 0.62, state.can / CAN_CAPACITY);
    else if (id === 'seed') drawSeedPacket(ctx, x + 40, 193, 0.62, cropById(state.selectedCrop));
    else if (id === 'harvest') drawFruit(ctx, cropById('glimmergourd'), x + 40, 193, 8.5);
    else {
      ctx.strokeStyle = state.tool === id ? '#ffffff' : '#a33b2e';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(x + 33, 186);
      ctx.lineTo(x + 47, 200);
      ctx.moveTo(x + 47, 186);
      ctx.lineTo(x + 33, 200);
      ctx.stroke();
    }
    text(ctx, label, x + 40, 208, 12.5, state.tool === id ? '#ffffff' : INK, 'center', true);
  });

  // Seed satchel
  text(ctx, 'SEED SATCHEL — pick a seed, + buys one', px + 2, 238, 13, INK, 'left', true);
  CROPS.forEach((crop, i) => {
    const y = 248 + i * 36;
    const selected = state.selectedCrop === crop.id && state.tool === 'seed';
    ctx.fillStyle = selected ? '#ffe9a8' : '#fbf3da';
    roundRect(ctx, px, y, LAYOUT.panelW, 34, 7);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#d9a521';
      ctx.lineWidth = 2;
      roundRect(ctx, px, y, LAYOUT.panelW, 34, 7);
      ctx.stroke();
    }
    drawFruit(ctx, crop, px + 18, y + 17, 8);
    text(ctx, crop.name, px + 34, y + 12, 14, INK, 'left', true);
    text(ctx, `${crop.growDays}d · sells ${crop.sellPrice}c`, px + 34, y + 27, 10.5, '#6b5836');
    text(ctx, `× ${state.seeds[crop.id]}`, px + 262, y + 17, 15, INK, 'right', true);
    ctx.fillStyle = state.coins >= crop.seedCost ? '#7cb350' : '#b9ac8d';
    roundRect(ctx, px + 306, y + 3, 36, 28, 6);
    ctx.fill();
    text(ctx, `+${crop.seedCost}c`, px + 324, y + 17, 12, '#ffffff', 'center', true);
  });

  // Selected crop info
  const sel = cropById(state.selectedCrop);
  ctx.fillStyle = '#f3e7c8';
  roundRect(ctx, px, 434, LAYOUT.panelW, 52, 8);
  ctx.fill();
  text(ctx, `${sel.name}: ${sel.blurb}`, px + 12, 452, 13, INK, 'left', true);
  text(ctx, `Needs ${sel.waterNeed}+ moisture to grow each night · seed ${sel.seedCost}c · sells ${sel.sellPrice}c`, px + 12, 472, 11.5, '#6b5836');

  // Harvest basket
  text(ctx, 'HARVEST BASKET — fresh produce to sell', px + 2, 502, 13, INK, 'left', true);
  CROPS.forEach((crop, i) => {
    const x = px + i * 69;
    ctx.fillStyle = '#fbf3da';
    roundRect(ctx, x, 512, 64, 38, 7);
    ctx.fill();
    drawFruit(ctx, crop, x + 16, 531, 7.5);
    const bonus = crop.lateBonusFromDay && state.day >= crop.lateBonusFromDay;
    text(ctx, `×${state.basket[crop.id]}`, x + 44, 531, 14.5, bonus ? '#b8860b' : INK, 'center', true);
  });
  const value = basketValue(state);
  ctx.fillStyle = value > 0 ? '#7cb350' : '#b9ac8d';
  roundRect(ctx, px, 556, LAYOUT.panelW, 40, 8);
  ctx.fill();
  text(ctx, value > 0 ? `Sell harvest at the stall — ${value} coins` : 'Sell harvest (basket is empty)', px + LAYOUT.panelW / 2, 576, 15, '#ffffff', 'center', true);
  text(ctx, 'Keys: 1 seeds · 2 water · 3 harvest · 4 hoe · R refill · Space ends the day', px + LAYOUT.panelW / 2, 612, 11, '#6b5836', 'center');
}

export function render(ctx, state, W, H) {
  // sky + grass
  ctx.fillStyle = '#a8d98a';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#97cc76';
  for (let i = 0; i < 40; i++) {
    const x = ((i * 173) % 900) + 10;
    const y = 120 + ((i * 97) % 560);
    ctx.fillRect(x, y, 3, 9);
  }
  // top bar
  ctx.fillStyle = '#5d7a3a';
  ctx.fillRect(0, 0, W, 60);
  text(ctx, '🌱 Bramblewick Garden', 24, 30, 25, '#ffffff', 'left', true);
  const weather = weatherById(state.weather);
  const forecast = weatherById(state.forecast);
  drawWeatherIcon(ctx, weather.id, 480, 30, 1.15);
  text(ctx, `Day ${state.day} of ${SEASON_DAYS} · ${seasonPhase(state.day)}`, 508, 22, 16.5, '#ffffff', 'left', true);
  text(ctx, `Today: ${weather.name} · Tomorrow: ${forecast.name}`, 508, 44, 13, '#dcebc8');
  drawWateringCan(ctx, 1010, 26, 0.8, state.can / CAN_CAPACITY);
  text(ctx, `Can ${state.can}/${CAN_CAPACITY}`, 1036, 30, 15, '#ffffff', 'left', true);
  text(ctx, `● ${state.coins} coins`, 1256, 30, 19, '#ffd94d', 'right', true);

  drawCalendar(ctx, state);

  for (let i = 0; i < state.plots.length; i++) drawPlot(ctx, state, i);
  drawPanel(ctx, state);

  // Old Well button
  const well = LAYOUT.well;
  ctx.fillStyle = '#8d99a6';
  roundRect(ctx, well.x, well.y, well.w, well.h, 10);
  ctx.fill();
  ctx.fillStyle = '#5d6a76';
  ctx.beginPath();
  ctx.ellipse(well.x + 34, well.y + 33, 17, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'The Old Well', well.x + 62, well.y + 24, 15.5, '#ffffff', 'left', true);
  text(ctx, 'Click to refill the can', well.x + 62, well.y + 44, 11.5, '#e6edf2');

  // End Day button
  const ed = LAYOUT.endDay;
  ctx.fillStyle = '#e08a2e';
  roundRect(ctx, ed.x, ed.y, ed.w, ed.h, 10);
  ctx.fill();
  text(ctx, `End Day ${state.day} ☾`, ed.x + ed.w / 2, ed.y + 26, 19, '#ffffff', 'center', true);
  text(ctx, 'Crops grow overnight if the soil is moist', ed.x + ed.w / 2, ed.y + 48, 12, '#ffe9c9', 'center');

  // Message log
  state.log.forEach((line, i) => {
    text(ctx, i === 0 ? `» ${line}` : line, 252, 652 + i * 17, 13.5, i === 0 ? INK : '#57703c', 'left', i === 0);
  });

  // The tool rides in the gardener's hand, at the cursor.
  const { x: mx, y: my } = state.mouse;
  if (mx > 0 && mx < LAYOUT.panelX - 16 && my > 100 && my < 630 && !state.seasonOver) {
    if (state.tool === 'water') {
      drawWateringCan(ctx, mx + 16, my + 10, 1.25, state.can / CAN_CAPACITY);
      ctx.fillStyle = 'rgba(87,182,232,0.8)';
      for (const [dx, dy] of [[-14, 26], [-8, 33], [-19, 34]]) {
        ctx.beginPath();
        ctx.arc(mx + dx, my + dy, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (state.tool === 'seed') {
      drawSeedPacket(ctx, mx + 12, my + 12, 1.15, cropById(state.selectedCrop));
    }
  }

  if (state.seasonOver) {
    ctx.fillStyle = 'rgba(30,40,20,0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = PAPER;
    roundRect(ctx, 340, 190, 600, 320, 16);
    ctx.fill();
    text(ctx, 'Bloomtide Complete!', 640, 240, 30, INK, 'center', true);
    text(ctx, `Crops planted: ${state.stats.planted}`, 640, 300, 18, INK, 'center');
    text(ctx, `Crops harvested: ${state.stats.harvested}`, 640, 334, 18, INK, 'center');
    text(ctx, `Coins earned at the stall: ${state.stats.earned}`, 640, 368, 18, INK, 'center');
    text(ctx, `Purse at season's end: ${state.coins} coins`, 640, 402, 18, INK, 'center');
    ctx.fillStyle = '#7cb350';
    roundRect(ctx, 440, 430, 400, 56, 10);
    ctx.fill();
    text(ctx, 'Plant a New Season', 640, 458, 19, '#ffffff', 'center', true);
  }
}
