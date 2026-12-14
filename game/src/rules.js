// The movement and combat maths: how far a unit can walk over terrain, what it can hit from where
// it stands, and the damage and hit chance a shot would do. No drawing and no state changes: the
// world calls these to decide what is allowed, the renderer calls them to draw the overlays.

import { COMBAT } from './config.js';
import { terrainAt } from './map.js';

export function keyOf(map, x, y) {
  return y * map.cols + x;
}

export function distance(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

/** Dijkstra over terrain costs. Allies can be walked through, enemies block, water does not. */
export function reachable(map, units, unit) {
  const start = keyOf(map, unit.x, unit.y);
  const costs = new Map([[start, 0]]);
  const frontier = [{ cost: 0, x: unit.x, y: unit.y }];
  const blocked = new Set();
  for (const other of units) {
    if (other.id !== unit.id && other.side !== unit.side) blocked.add(keyOf(map, other.x, other.y));
  }
  while (frontier.length > 0) {
    frontier.sort((a, b) => a.cost - b.cost);
    const node = frontier.shift();
    if (node.cost > (costs.get(keyOf(map, node.x, node.y)) ?? Infinity)) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = node.x + dx;
      const ny = node.y + dy;
      if (nx < 0 || ny < 0 || nx >= map.cols || ny >= map.rows) continue;
      const k = keyOf(map, nx, ny);
      if (blocked.has(k)) continue;
      const cost = node.cost + terrainAt(map, nx, ny).cost;
      if (cost > unit.move) continue;
      if (cost < (costs.get(k) ?? Infinity)) {
        costs.set(k, cost);
        frontier.push({ cost, x: nx, y: ny });
      }
    }
  }
  // Units may pass through allies but may only stop on a tile nobody occupies.
  const result = new Map();
  for (const [k, cost] of costs) {
    if (k === start || blocked.has(k)) continue;
    const x = k % map.cols;
    const y = Math.floor(k / map.cols);
    let occupied = false;
    for (const other of units) {
      if (other.id !== unit.id && other.x === x && other.y === y) occupied = true;
    }
    if (!occupied) result.set(k, cost);
  }
  return result;
}

/** A unit standing on a hill reaches one tile further with whatever it carries. */
export function rangeOf(unit, map) {
  return unit.maxRange + (terrainAt(map, unit.x, unit.y).rangeBonus ?? 0);
}

export function inRange(att, def, map) {
  const d = distance(att, def);
  return d >= att.minRange && d <= rangeOf(att, map);
}

/** Every tile a unit could strike from where it stands now, for the red overlay. */
export function attackTiles(unit, map) {
  const tiles = [];
  const max = rangeOf(unit, map);
  for (let y = 0; y < map.rows; y += 1) {
    for (let x = 0; x < map.cols; x += 1) {
      const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
      if (d >= unit.minRange && d <= max) tiles.push([x, y]);
    }
  }
  return tiles;
}

/** What a shot would do before any dice: a damage range and a hit chance. */
export function forecast(map, att, def) {
  const pierce = att.key === 'mage';
  const ground = pierce ? { def: 0, cover: 0 } : terrainAt(map, def.x, def.y);
  let base = att.atk - ground.def;
  if (att.key === 'ranger' && def.hp * 2 <= def.maxHp) base += 3;
  const low = Math.max(1, base);
  const high = low + COMBAT.damageSpread;
  const hit = pierce ? COMBAT.mageHit : Math.max(COMBAT.hitFloor, COMBAT.baseHit - ground.cover);
  return { low, high, hit };
}

export function rollDamage(random, shot) {
  return shot.low + Math.floor(random() * (shot.high - shot.low + 1));
}

export function rollHit(random, shot) {
  return random() < shot.hit;
}