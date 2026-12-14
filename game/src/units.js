// One unit: a roster entry (health, movement, attack range, damage) plus its position on the
// board and the flag that says whether it has acted this turn.

import { CLASSES, FOE_CLASSES } from './config.js';

let nextId = 1;

export function createUnit(key, side, x, y) {
  const cls = side === 'player' ? CLASSES[key] : FOE_CLASSES[key];
  nextId += 1;
  return {
    id: nextId,
    side,
    key,
    name: cls.name,
    silhouette: cls.silhouette,
    trait: cls.trait ?? '',
    maxHp: cls.hp,
    hp: cls.hp,
    move: cls.move,
    minRange: cls.min,
    maxRange: cls.max,
    atk: cls.atk,
    heal: cls.heal ?? 0,
    x,
    y,
    acted: false,
  };
}