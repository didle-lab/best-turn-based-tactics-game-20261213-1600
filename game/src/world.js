// The battle itself: whose turn it is, what each action did, the log and the floating damage
// numbers. Nothing here draws; the renderer reads this state and the input module calls these
// methods. One world per battle, built from a seed so a run can be replayed exactly.

import { PHASE, SCREEN } from './config.js';
import { createRandom } from './random.js';
import { buildMap, terrainAt } from './map.js';
import { createUnit } from './units.js';
import { forecast, inRange, reachable, rollDamage, rollHit, distance } from './rules.js';
import { takeEnemyTurn } from './ai.js';

const PLAYER_ROSTER = ['vanguard', 'ranger', 'mage', 'priest'];
const FOE_ROSTER = ['brute', 'archer', 'brute', 'warden', 'archer'];

export function createWorld(seed) {
  const random = createRandom(seed);
  const map = buildMap(random);
  const units = [];
  PLAYER_ROSTER.forEach((key, i) => {
    const [x, y] = map.playerSpawns[i];
    units.push(createUnit(key, 'player', x, y));
  });
  FOE_ROSTER.forEach((key, i) => {
    const [x, y] = map.foeSpawns[i];
    units.push(createUnit(key, 'foe', x, y));
  });

  const world = {
    seed,
    map,
    units,
    random,
    phase: PHASE.PLAYER,
    turn: 1,
    screen: SCREEN.PLAY,
    selected: null,
    preview: null,
    log: [`Seed ${seed}: the ridge is contested.`],
    effects: [],
    over: null,
  };

  function unitsOf(side) {
    return world.units.filter((u) => u.side === side && u.hp > 0);
  }

  function unitAt(x, y) {
    for (const u of world.units) {
      if (u.hp > 0 && u.x === x && u.y === y) return u;
    }
    return null;
  }

  function logPush(line) {
    world.log.push(line);
    if (world.log.length > 60) world.log.shift();
  }

  function floater(x, y, text, color, off = 0) {
    world.effects.push({ x, y, text, color, age: 0, off });
  }

  function canAct(unit) {
    return world.phase === PHASE.PLAYER && unit.side === 'player' && unit.hp > 0 && !unit.acted && !world.over;
  }

  function inRangeFor(att, def) {
    return inRange(att, def, world.map);
  }

  function reachableFor(unit) {
    return reachable(world.map, world.units, unit);
  }

  function move(unit, x, y) {
    unit.x = x;
    unit.y = y;
    unit.acted = true;
    world.selected = null;
    world.preview = null;
    logPush(`${unit.name} moves — ${terrainAt(world.map, x, y).name.toLowerCase()}.`);
  }

  function attack(att, def) {
    const shot = forecast(world.map, att, def);
    att.acted = true;
    if (!rollHit(world.random, shot)) {
      floater(def.x, def.y, 'miss', '#94a3b8');
      logPush(`${att.name} misses ${def.name}.`);
      return;
    }
    let damage = rollDamage(world.random, shot);
    if (def.key === 'vanguard' && distance(att, def) >= 2) damage = Math.max(1, damage - 2);
    def.hp -= damage;
    floater(def.x, def.y, `-${damage}`, def.side === 'player' ? '#f87171' : '#fbbf24');
    logPush(`${att.name} hits ${def.name} for ${damage} (${Math.max(0, def.hp)}/${def.maxHp}).`);
    if (def.hp <= 0) {
      floater(def.x, def.y, 'down', '#f87171', 18);
      logPush(`${def.name} falls.`);
      checkOver();
    }
  }

  function heal(att, target) {
    att.acted = true;
    const amount = Math.min(att.heal, target.maxHp - target.hp);
    target.hp += amount;
    floater(target.x, target.y, `+${amount}`, '#4ade80');
    logPush(`${att.name} mends ${target.name} for ${amount}.`);
  }

  function checkOver() {
    if (unitsOf('foe').length === 0) {
      world.over = 'victory';
      world.screen = SCREEN.VICTORY;
    } else if (unitsOf('player').length === 0) {
      world.over = 'defeat';
      world.screen = SCREEN.DEFEAT;
    }
  }

  function endTurn() {
    world.selected = null;
    world.preview = null;
    world.phase = PHASE.ENEMY;
    for (const foe of unitsOf('foe')) takeEnemyTurn(world, foe);
    if (world.over) return;
    world.phase = PHASE.PLAYER;
    world.turn += 1;
    for (const u of world.units) u.acted = false;
    logPush(`Turn ${world.turn}: your move.`);
  }

  world.unitsOf = unitsOf;
  world.unitAt = unitAt;
  world.logPush = logPush;
  world.canAct = canAct;
  world.inRangeFor = inRangeFor;
  world.reachableFor = reachableFor;
  world.move = move;
  world.attack = attack;
  world.heal = heal;
  world.checkOver = checkOver;
  world.endTurn = endTurn;
  return world;
}