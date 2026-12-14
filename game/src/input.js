// Pointer and keyboard: which tile the pointer is on, what a click should do (select, move,
// strike, mend) and the shortcuts. The world decides what is legal; this module only translates.

import { BOARD, PHASE } from './config.js';
import { forecast } from './rules.js';

export function createInput(canvas, world, hooks) {
  function cellFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    const px = (event.clientX - rect.left) * (canvas.width / rect.width);
    const py = (event.clientY - rect.top) * (canvas.height / rect.height);
    const x = Math.floor((px - BOARD.x) / BOARD.tile);
    const y = Math.floor((py - BOARD.y) / BOARD.tile);
    if (x < 0 || y < 0 || x >= BOARD.cols || y >= BOARD.rows) return null;
    return { x, y };
  }

  canvas.addEventListener('pointermove', (event) => {
    const cell = cellFromEvent(event);
    world.preview = null;
    const sel = world.selected;
    if (!cell || !sel || world.phase !== PHASE.PLAYER || world.over) return;
    const unit = world.unitAt(cell.x, cell.y);
    if (!unit || unit.id === sel.id) return;
    if (unit.side === 'foe' && world.inRangeFor(sel, unit)) {
      world.preview = { kind: 'strike', x: cell.x, y: cell.y, shot: forecast(world.map, sel, unit) };
    } else if (
      unit.side === 'player' && unit.id !== sel.id && sel.heal > 0 &&
      unit.hp < unit.maxHp && world.inRangeFor(sel, unit)
    ) {
      world.preview = { kind: 'heal', x: cell.x, y: cell.y, amount: Math.min(sel.heal, unit.maxHp - unit.hp) };
    }
  });

  canvas.addEventListener('pointerdown', (event) => {
    if (!hooks.isPlaying()) {
      hooks.start();
      return;
    }
    const cell = cellFromEvent(event);
    if (!cell) return;
    const sel = world.selected;
    const unit = world.unitAt(cell.x, cell.y);
    if (unit && unit.side === 'player' && world.canAct(unit)) {
      world.selected = unit;
      world.preview = null;
      return;
    }
    if (!sel) return;
    if (unit && unit.side === 'foe' && world.inRangeFor(sel, unit)) {
      world.attack(sel, unit);
      world.selected = null;
      world.preview = null;
      return;
    }
    if (
      unit && unit.side === 'player' && unit.id !== sel.id && sel.heal > 0 &&
      unit.hp < unit.maxHp && world.inRangeFor(sel, unit)
    ) {
      world.heal(sel, unit);
      world.selected = null;
      world.preview = null;
      return;
    }
    if (!unit) {
      const k = cell.y * BOARD.cols + cell.x;
      if (world.reachableFor(sel).has(k)) world.move(sel, cell.x, cell.y);
    }
  });

  window.addEventListener('keydown', (event) => {
    if (!hooks.isPlaying()) {
      if (event.code === 'Enter' || event.code === 'Space') hooks.start();
      return;
    }
    if (event.code === 'KeyE' || event.code === 'Enter') {
      if (world.phase === PHASE.PLAYER && !world.over) world.endTurn();
    } else if (event.code === 'Escape') {
      world.selected = null;
      world.preview = null;
    } else if (event.code === 'Tab') {
      event.preventDefault();
      const ready = world.unitsOf('player').filter((u) => world.canAct(u));
      if (ready.length > 0) {
        world.selected = ready[(ready.indexOf(world.selected) + 1) % ready.length];
        world.preview = null;
      }
    }
  });
}