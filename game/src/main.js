// Boot and the loop: read the pointer and keys every frame, age the floating damage numbers and
// paint. ?seed=N fixes the map and the dice. ?shot=name&seed=N stages a screenshot scene instead:
// it paints the frame twice and sets window.__shotReady for the screenshot tool.

import { SCREEN } from './config.js';
import { createWorld } from './world.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 1 + Math.floor(Math.random() * 4294967295);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);
let screen = SCREEN.TITLE;

function announce(message) {
  status.textContent = message;
}

if (shot) {
  const scene = stageShot(shot, world);
  screen = scene.screen;
  let painted = 0;
  const paint = () => {
    renderer.draw(world, screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
} else {
  createInput(canvas, world, {
    isPlaying: () => screen === SCREEN.PLAY,
    start: () => {
      if (world.over) {
        window.location.reload();
        return;
      }
      screen = SCREEN.PLAY;
      announce('Your move. Click a unit, then a tile.');
    },
  });

  let last = performance.now();
  const frame = (now) => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    for (const effect of world.effects) effect.age += dt;
    world.effects = world.effects.filter((e) => e.age < 1.1);
    if (world.over && screen === SCREEN.PLAY) {
      screen = world.over === 'victory' ? SCREEN.VICTORY : SCREEN.DEFEAT;
      announce(world.over === 'victory' ? 'Victory. The ridge is yours.' : 'Defeat. The ridge is lost.');
    }
    renderer.draw(world, screen);
  };
  announce('Emberfall Tactics. Press Enter or click to begin.');
  requestAnimationFrame(frame);
}