// Every number the rules and the renderer share: the board size, the terrain table (move cost,
// defence and cover of each tile), the two rosters and the combat constants. One place to look
// when a rule changes, so balance tweaks never touch logic or drawing.

export const BOARD = { cols: 14, rows: 9, tile: 48, x: 20, y: 24 };

export const TERRAIN = { PLAIN: 0, FOREST: 1, HILL: 2, WATER: 3 };

export const TERRAIN_INFO = [
  { name: 'Plain', cost: 1, def: 0, cover: 0 },
  { name: 'Forest', cost: 2, def: 2, cover: 0.15 },
  { name: 'Hill', cost: 1, def: 0, cover: 0.1, rangeBonus: 1 },
  { name: 'Water', cost: 99, def: 0, cover: 0 },
];

// Player roster. `min`/`max` are the attack range in tiles (Manhattan); `heal` replaces the
// attack for the Priest. The trait is a small rule the rest of the code reads by key.
export const CLASSES = {
  vanguard: { name: 'Vanguard', silhouette: 'shield', hp: 14, move: 3, min: 1, max: 1, atk: 6, trait: 'Bulwark: takes 2 less damage from attacks at range 2 or more' },
  ranger: { name: 'Ranger', silhouette: 'bow', hp: 9, move: 4, min: 1, max: 3, atk: 4, trait: 'Hunt: +3 damage against units below half health' },
  mage: { name: 'Mage', silhouette: 'staff', hp: 8, move: 3, min: 2, max: 3, atk: 5, trait: 'Pyre: ignores forest and hill defence and cover' },
  priest: { name: 'Priest', silhouette: 'chalice', hp: 10, move: 3, min: 1, max: 2, atk: 0, heal: 5, trait: 'Mend: heals an ally in range instead of attacking' },
};

export const FOE_CLASSES = {
  brute: { name: 'Brute', silhouette: 'horns', hp: 12, move: 3, min: 1, max: 1, atk: 5 },
  archer: { name: 'Archer', silhouette: 'bow', hp: 7, move: 3, min: 1, max: 3, atk: 4 },
  warden: { name: 'Warden', silhouette: 'tower', hp: 16, move: 2, max: 1, min: 1, atk: 6 },
};

export const COMBAT = { baseHit: 0.92, hitFloor: 0.55, damageSpread: 2, mageHit: 0.95 };

export const PHASE = { PLAYER: 'player', ENEMY: 'enemy' };

export const SCREEN = { TITLE: 'title', PLAY: 'play', VICTORY: 'victory', DEFEAT: 'defeat' };