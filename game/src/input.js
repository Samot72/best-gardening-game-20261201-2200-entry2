// input.js — mouse and keyboard for Bramblewick: click a bed to use the
// tool in hand, keys 1-4 swap tools, R refills the can, Space ends the day.

import { computeHits } from './render.js';
import {
  plantAt, waterAt, harvestAt, clearAt, refillCan,
  buySeed, sellBasket, endDay, newSeason, say,
} from './garden.js';
import { sfx } from './audio.js';

function hitAt(hits, x, y) {
  // Later hits are drawn on top (buy buttons sit inside seed rows).
  for (let i = hits.length - 1; i >= 0; i--) {
    const r = hits[i].rect;
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return hits[i];
  }
  return null;
}

export function attachInput(canvas, state) {
  const pos = (ev) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * canvas.width,
      y: ((ev.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  canvas.addEventListener('mousemove', (ev) => {
    const p = pos(ev);
    state.mouse = p;
    const hit = hitAt(computeHits(state), p.x, p.y);
    state.hover = hit && hit.kind === 'plot' ? hit.index : -1;
    canvas.style.cursor = hit ? 'pointer' : 'default';
  });

  canvas.addEventListener('click', (ev) => {
    const p = pos(ev);
    const hit = hitAt(computeHits(state), p.x, p.y);
    if (!hit) return;
    switch (hit.kind) {
      case 'plot': {
        if (state.seasonOver) break;
        const i = hit.index;
        if (state.tool === 'seed' && plantAt(state, i)) sfx.plant();
        else if (state.tool === 'water' && waterAt(state, i)) sfx.water();
        else if (state.tool === 'harvest' && harvestAt(state, i)) sfx.harvest();
        else if (state.tool === 'clear' && clearAt(state, i)) sfx.thud();
        else sfx.thud();
        break;
      }
      case 'well':
        if (refillCan(state)) sfx.water();
        break;
      case 'endday':
        endDay(state);
        sfx.dawn();
        break;
      case 'tool':
        state.tool = hit.id;
        say(state, `You pick up the ${{ seed: 'seed packet', water: 'watering can', harvest: 'harvest basket', clear: 'garden hoe' }[hit.id]}.`);
        break;
      case 'seedrow':
        state.selectedCrop = hit.id;
        state.tool = 'seed';
        break;
      case 'buy':
        if (buySeed(state, hit.id)) sfx.coin();
        break;
      case 'sell':
        if (sellBasket(state)) sfx.coin();
        break;
      case 'newseason':
        newSeason(state);
        sfx.dawn();
        break;
    }
  });

  window.addEventListener('keydown', (ev) => {
    if (ev.repeat) return;
    const tools = { 1: 'seed', 2: 'water', 3: 'harvest', 4: 'clear' };
    if (tools[ev.key]) {
      state.tool = tools[ev.key];
    } else if (ev.key === 'r' || ev.key === 'R') {
      if (refillCan(state)) sfx.water();
    } else if (ev.key === ' ') {
      ev.preventDefault();
      if (!state.seasonOver) {
        endDay(state);
        sfx.dawn();
      }
    }
  });
}
