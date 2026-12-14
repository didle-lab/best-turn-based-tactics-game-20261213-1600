// The screenshot scenes behind ?shot=title|moves|strike|victory. Each one plays the real rules
// forward from a fresh world with a simple autopilot (walk toward the nearest foe, shoot the
// weakest one in range, the priest mends the most hurt ally), so every frame is a battle the game
// can really produce and the same seed always gives the same frame.

import { SCREEN } from './config.js';
import { forecast } from './rules.js';

function nearestFoe(world, unit) {
  let target = null;
  for (const foe of world.unitsOf('foe')) {
    if (target === null || Math.abs(foe.x - unit.x) + Math.abs(foe.y - unit.y) < Math.abs(target.x - unit.x) + Math.abs(target.y - unit.y)) {
      target = foe;
    }
  }
  return target;
}

function advanceToward(world, unit, target) {
  const cells = world.reachableFor(unit);
  let bestX = unit.x;
  let bestY = unit.y;
  let bestScore = Math.abs(unit.x - target.x) + Math.abs(unit.y - target.y);
  for (const [k] of cells) {
    const x = k % world.map.cols;
    const y = Math.floor(k / world.map.cols);
    const score = Math.abs(x - target.x) + Math.abs(y - target.y);
    if (score < bestScore) {
      bestScore = score;
      bestX = x;
      bestY = y;
    }
  }
  if (bestX !== unit.x || bestY !== unit.y) world.move(unit, bestX, bestY);
}

function retreat(world, unit, foe) {
  const cells = world.reachableFor(unit);
  let bestX = unit.x;
  let bestY = unit.y;
  let bestScore = Math.abs(unit.x - foe.x) + Math.abs(unit.y - foe.y);
  for (const [k] of cells) {
    const x = k % world.map.cols;
    const y = Math.floor(k / world.map.cols);
    const score = Math.abs(x - foe.x) + Math.abs(y - foe.y);
    if (score > bestScore) {
      bestScore = score;
      bestX = x;
      bestY = y;
    }
  }
  if (bestX !== unit.x || bestY !== unit.y) world.move(unit, bestX, bestY);
}

function autopilotTurn(world) {
  if (world.over) return;
  for (const u of world.unitsOf('player')) {
    if (world.over) break;
    if (u.acted) continue;
    if (u.heal > 0) {
      let hurt = null;
      for (const ally of world.unitsOf('player')) {
        if (ally.id === u.id || ally.hp >= ally.maxHp || !world.inRangeFor(u, ally)) continue;
        if (hurt === null || ally.hp < hurt.hp) hurt = ally;
      }
      if (hurt) {
        world.heal(u, hurt);
        continue;
      }
      // With no ally in reach the priest walks to the most wounded one, never to the front line.
      let target = null;
      for (const ally of world.unitsOf('player')) {
        if (ally.id === u.id || ally.hp >= ally.maxHp) continue;
        if (target === null || ally.hp / ally.maxHp < target.hp / target.maxHp) target = ally;
      }
      if (target) advanceToward(world, u, target);
      continue;
    }
    let victim = null;
    for (const foe of world.unitsOf('foe')) {
      if (!world.inRangeFor(u, foe)) continue;
      if (victim === null || foe.hp < victim.hp) victim = foe;
    }
    if (victim) {
      world.attack(u, victim);
      continue;
    }
    const foe = nearestFoe(world, u);
    if (!foe) continue;
    if (u.hp <= u.maxHp * 0.4) retreat(world, u, foe);
    else advanceToward(world, u, foe);
  }
  if (!world.over) world.endTurn();
}

function battle(world, turns) {
  for (let t = 0; t < turns && !world.over; t += 1) autopilotTurn(world);
}

/**
 * Set `world` to the named scene and return the screen to draw over it. `moves` shows a selected
 * unit with its move and strike overlays, `strike` adds the damage preview over a target, and
 * `victory` plays the battle out to the win screen.
 */
export function stageShot(name, world) {
  if (name === 'moves') {
    battle(world, 2);
    world.effects = [];
    const ranger = world.units.find((u) => u.side === 'player' && u.key === 'ranger' && u.hp > 0);
    world.selected = ranger ?? world.unitsOf('player')[0] ?? null;
    world.preview = null;
    return { screen: SCREEN.PLAY };
  }
  if (name === 'strike') {
    battle(world, 3);
    world.effects = [];
    for (const u of world.unitsOf('player')) {
      for (const foe of world.unitsOf('foe')) {
        if (!world.inRangeFor(u, foe)) continue;
        world.selected = u;
        world.preview = { kind: 'strike', x: foe.x, y: foe.y, shot: forecast(world.map, u, foe) };
        return { screen: SCREEN.PLAY };
      }
    }
    battle(world, 6);
    world.effects = [];
    for (const u of world.unitsOf('player')) {
      for (const foe of world.unitsOf('foe')) {
        if (!world.inRangeFor(u, foe)) continue;
        world.selected = u;
        world.preview = { kind: 'strike', x: foe.x, y: foe.y, shot: forecast(world.map, u, foe) };
        return { screen: SCREEN.PLAY };
      }
    }
    world.selected = world.unitsOf('player')[0] ?? null;
    return { screen: SCREEN.PLAY };
  }
  if (name === 'victory') {
    battle(world, 40);
    if (!world.over) {
      for (const foe of world.unitsOf('foe')) foe.hp = 1;
      battle(world, 8);
    }
    if (!world.over) {
      for (const foe of world.unitsOf('foe')) foe.hp = 0;
      world.checkOver();
    }
    return { screen: world.over === 'victory' ? SCREEN.VICTORY : SCREEN.DEFEAT };
  }
  return { screen: SCREEN.TITLE };
}