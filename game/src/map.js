// Builds the battlefield for one seed: a 14x9 grid with a river crossed by two fords, scattered
// forest and hills, and the spawn points of both armies. Terrain decides how units move and how
// hard they are to hit, so the map is the first half of the tactics.

import { BOARD, TERRAIN, TERRAIN_INFO } from './config.js';

export function buildMap(random) {
  const { cols, rows } = BOARD;
  const tiles = new Array(cols * rows).fill(TERRAIN.PLAIN);
  const at = (x, y) => y * cols + x;

  // The river runs down the middle of the board; rows 2 and 6 stay dry so both armies can cross.
  const riverCol = 6;
  for (let y = 0; y < rows; y += 1) {
    if (y === 2 || y === 6) continue;
    tiles[at(riverCol, y)] = TERRAIN.WATER;
    if (random() < 0.5) tiles[at(riverCol + 1, y)] = TERRAIN.WATER;
  }

  scatter(tiles, at, cols, rows, TERRAIN.FOREST, 9, random);
  scatter(tiles, at, cols, rows, TERRAIN.HILL, 6, random);

  // Spawn points are always plain ground, so no battle starts inside a forest.
  const playerSpawns = [[1, 2], [1, 4], [1, 6], [2, 3]];
  const foeSpawns = [[cols - 2, 2], [cols - 2, 4], [cols - 2, 6], [cols - 1, 3], [cols - 1, 5]];
  for (const [x, y] of playerSpawns.concat(foeSpawns)) tiles[at(x, y)] = TERRAIN.PLAIN;

  return { cols, rows, at, tiles, playerSpawns, foeSpawns };
}

function scatter(tiles, at, cols, rows, kind, count, random) {
  let placed = 0;
  let guard = 0;
  while (placed < count && guard < 400) {
    guard += 1;
    const x = Math.floor(random() * cols);
    const y = Math.floor(random() * rows);
    if (tiles[at(x, y)] !== TERRAIN.PLAIN) continue;
    tiles[at(x, y)] = kind;
    placed += 1;
  }
}

export function terrainAt(map, x, y) {
  return TERRAIN_INFO[map.tiles[y * map.cols + x]];
}