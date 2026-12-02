// main.js — boots Bramblewick Garden: builds the garden state, wires the
// input, runs the draw loop, and stages the maker's screenshot scenes
// when the page is opened with ?shot=cover|plant|harvest|late.

import { createGarden, stageScene } from './garden.js';
import { render } from './render.js';
import { attachInput } from './input.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed') || '20261201');

const state = createGarden(Number.isFinite(seedParam) ? seedParam : 20261201);

const scene = params.get('shot');
if (scene) {
  stageScene(state, scene);
  // Capture mode: the canvas fills the window exactly, no page frame,
  // so the maker's screenshots are clean renders of the game alone.
  document.body.classList.add('capture');
}

attachInput(canvas, state);

function frame() {
  render(ctx, state, canvas.width, canvas.height);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A hook the maker's screenshot script reads to confirm a clean boot.
window.__bramblewick = { state, ready: true };
