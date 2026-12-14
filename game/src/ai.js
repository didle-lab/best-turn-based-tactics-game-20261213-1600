// The enemy phase: each foe either shoots a player unit it can reach (the weakest one, so the
// attack counts) or walks toward the nearest one over the cheapest ground it can stop on.

import { distance, inRange, reachable } from './rules.js';

export function takeEnemyTurn(world, foe) {
  const players = world.unitsOf('player');
  if (players.length === 0) return;
  let target = players[0];
  for (const p of players) {
    if (distance(foe, p) < distance(foe, target)) target = p;
  }

  if (!inRange(foe, target, world.map)) {
    const cells = reachable(world.map, world.units, foe);
    let bestX = foe.x;
    let bestY = foe.y;
    let bestScore = distance(foe, target);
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
    if (bestX !== foe.x || bestY !== foe.y) {
      foe.x = bestX;
      foe.y = bestY;
      world.logPush(`${foe.name} advances.`);
    }
  }

  let victim = null;
  for (const p of world.unitsOf('player')) {
    if (!inRange(foe, p, world.map)) continue;
    if (victim === null || p.hp < victim.hp) victim = p;
  }
  if (victim !== null) world.attack(foe, victim);
}