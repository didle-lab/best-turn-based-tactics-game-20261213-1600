// Drawing only: the world in, pixels out, on a fixed 1280x480 canvas. The 14x9 board sits on the
// left; a panel on the right holds the turn, the selected unit's card and the battle log. Flat
// colours and canvas paths, no images, so a frame is cheap and a screenshot stays small.

import { BOARD, PHASE, SCREEN, TERRAIN } from './config.js';
import { attackTiles } from './rules.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

const C = {
  bg: '#0b0e14',
  boardEdge: '#2a3a52',
  grid: 'rgba(148, 163, 184, 0.10)',
  checker: 'rgba(0, 0, 0, 0.10)',
  plain: '#2e3d33',
  forest: '#1e3a2a',
  hill: '#4a4132',
  water: '#1d3a52',
  panel: '#111722',
  panelEdge: '#223047',
  text: '#e5e7eb',
  muted: '#8fa0b3',
  gold: '#fbbf24',
  player: '#38bdf8',
  foe: '#f87171',
  move: 'rgba(56, 189, 248, 0.34)',
  attack: 'rgba(248, 113, 113, 0.34)',
  heal: 'rgba(74, 222, 128, 0.36)',
  good: '#4ade80',
};

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function text(value, x, y, size, color, align = 'left', weight = '') {
    ctx.font = `${weight ? `${weight} ` : ''}${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(value, x, y);
  }

  function tileOrigin(x, y) {
    return [BOARD.x + x * BOARD.tile, BOARD.y + y * BOARD.tile];
  }

  function tileCenter(x, y) {
    return [BOARD.x + x * BOARD.tile + BOARD.tile / 2, BOARD.y + y * BOARD.tile + BOARD.tile / 2];
  }

  function hash(x, y) {
    return ((x * 73856093) ^ (y * 19349663)) >>> 0;
  }

  function drawTerrain(map) {
    for (let y = 0; y < map.rows; y += 1) {
      for (let x = 0; x < map.cols; x += 1) {
        const [px, py] = tileOrigin(x, y);
        const kind = map.tiles[y * map.cols + x];
        ctx.fillStyle = kind === TERRAIN.FOREST ? C.forest : kind === TERRAIN.HILL ? C.hill : kind === TERRAIN.WATER ? C.water : C.plain;
        ctx.fillRect(px, py, BOARD.tile, BOARD.tile);
        if ((x + y) % 2 === 1) {
          ctx.fillStyle = C.checker;
          ctx.fillRect(px, py, BOARD.tile, BOARD.tile);
        }
        if (kind === TERRAIN.FOREST) drawTree(px, py, hash(x, y));
        else if (kind === TERRAIN.HILL) drawHill(px, py);
        else if (kind === TERRAIN.WATER) drawWater(px, py, hash(x, y));
      }
    }
    ctx.strokeStyle = C.grid;
    ctx.lineWidth = 1;
    for (let x = 0; x <= map.cols; x += 1) {
      ctx.beginPath();
      ctx.moveTo(BOARD.x + x * BOARD.tile + 0.5, BOARD.y);
      ctx.lineTo(BOARD.x + x * BOARD.tile + 0.5, BOARD.y + map.rows * BOARD.tile);
      ctx.stroke();
    }
    for (let y = 0; y <= map.rows; y += 1) {
      ctx.beginPath();
      ctx.moveTo(BOARD.x, BOARD.y + y * BOARD.tile + 0.5);
      ctx.lineTo(BOARD.x + map.cols * BOARD.tile, BOARD.y + y * BOARD.tile + 0.5);
      ctx.stroke();
    }
    ctx.strokeStyle = C.boardEdge;
    ctx.lineWidth = 2;
    ctx.strokeRect(BOARD.x - 1, BOARD.y - 1, map.cols * BOARD.tile + 2, map.rows * BOARD.tile + 2);
  }

  function drawTree(px, py, h) {
    ctx.fillStyle = '#14532d';
    const ox = px + 14 + (h % 12);
    const oy = py + 16 + ((h >> 4) % 10);
    ctx.beginPath();
    ctx.moveTo(ox, oy - 10);
    ctx.lineTo(ox + 8, oy + 6);
    ctx.lineTo(ox - 8, oy + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#166534';
    ctx.beginPath();
    ctx.moveTo(ox + 16, oy - 4);
    ctx.lineTo(ox + 23, oy + 8);
    ctx.lineTo(ox + 9, oy + 8);
    ctx.closePath();
    ctx.fill();
  }

  function drawHill(px, py) {
    ctx.strokeStyle = 'rgba(214, 190, 140, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px + BOARD.tile / 2, py + BOARD.tile + 6, 20, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px + BOARD.tile / 2, py + BOARD.tile + 12, 12, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }

  function drawWater(px, py, h) {
    ctx.strokeStyle = 'rgba(125, 180, 220, 0.45)';
    ctx.lineWidth = 2;
    const oy = py + 16 + (h % 10);
    ctx.beginPath();
    ctx.moveTo(px + 8, oy);
    ctx.quadraticCurveTo(px + 16, oy - 4, px + 24, oy);
    ctx.quadraticCurveTo(px + 32, oy + 4, px + 40, oy);
    ctx.stroke();
  }

  function drawOverlays(world) {
    const sel = world.selected;
    if (!sel || world.phase !== PHASE.PLAYER || world.over) return;
    for (const [k] of world.reachableFor(sel)) {
      const x = k % world.map.cols;
      const y = Math.floor(k / world.map.cols);
      const [px, py] = tileOrigin(x, y);
      ctx.fillStyle = C.move;
      ctx.fillRect(px + 2, py + 2, BOARD.tile - 4, BOARD.tile - 4);
    }
    const healMode = sel.heal > 0;
    for (const [x, y] of attackTiles(sel, world.map)) {
      const [px, py] = tileOrigin(x, y);
      ctx.fillStyle = healMode ? C.heal : C.attack;
      ctx.fillRect(px + 2, py + 2, BOARD.tile - 4, BOARD.tile - 4);
    }
    const [sx, sy] = tileOrigin(sel.x, sel.y);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2;
    ctx.strokeRect(sx + 1, sy + 1, BOARD.tile - 2, BOARD.tile - 2);
  }

  function drawSilhouette(kind, cx, cy) {
    ctx.fillStyle = '#0b0e14';
    ctx.strokeStyle = '#0b0e14';
    ctx.beginPath();
    if (kind === 'shield') {
      ctx.moveTo(cx, cy - 9);
      ctx.lineTo(cx + 8, cy - 5);
      ctx.lineTo(cx + 8, cy + 2);
      ctx.quadraticCurveTo(cx + 8, cy + 8, cx, cy + 10);
      ctx.quadraticCurveTo(cx - 8, cy + 8, cx - 8, cy + 2);
      ctx.lineTo(cx - 8, cy - 5);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'bow') {
      ctx.lineWidth = 2.5;
      ctx.arc(cx - 2, cy, 8, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.lineWidth = 1.5;
      ctx.moveTo(cx - 2, cy - 8);
      ctx.lineTo(cx - 2, cy + 8);
      ctx.stroke();
    } else if (kind === 'staff') {
      ctx.lineWidth = 2.5;
      ctx.moveTo(cx, cy - 6);
      ctx.lineTo(cx, cy + 10);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy - 9, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'chalice') {
      ctx.moveTo(cx - 7, cy - 8);
      ctx.lineTo(cx + 7, cy - 8);
      ctx.lineTo(cx + 2, cy + 1);
      ctx.lineTo(cx + 2, cy + 6);
      ctx.lineTo(cx + 6, cy + 9);
      ctx.lineTo(cx - 6, cy + 9);
      ctx.lineTo(cx - 2, cy + 6);
      ctx.lineTo(cx - 2, cy + 1);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'horns') {
      ctx.moveTo(cx - 9, cy + 7);
      ctx.quadraticCurveTo(cx - 11, cy - 5, cx - 3, cy - 9);
      ctx.quadraticCurveTo(cx - 5, cy - 2, cx - 2, cy + 3);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx + 9, cy + 7);
      ctx.quadraticCurveTo(cx + 11, cy - 5, cx + 3, cy - 9);
      ctx.quadraticCurveTo(cx + 5, cy - 2, cx + 2, cy + 3);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'tower') {
      ctx.rect(cx - 7, cy - 6, 14, 15);
      ctx.rect(cx - 8, cy - 10, 4, 4);
      ctx.rect(cx - 2, cy - 10, 4, 4);
      ctx.rect(cx + 4, cy - 10, 4, 4);
      ctx.fill();
    }
  }

  function drawUnits(world) {
    for (const u of world.units) {
      if (u.hp <= 0) continue;
      const [cx, cy] = tileCenter(u.x, u.y);
      const spent = u.side === 'player' && u.acted && world.phase === PHASE.PLAYER && !world.over;
      ctx.globalAlpha = spent ? 0.45 : 1;
      ctx.fillStyle = u.side === 'player' ? C.player : C.foe;
      ctx.beginPath();
      ctx.arc(cx, cy, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0b0e14';
      ctx.lineWidth = 2;
      ctx.stroke();
      drawSilhouette(u.silhouette, cx, cy);
      const w = 30;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect(cx - w / 2, cy + 19, w, 5);
      const ratio = u.hp / u.maxHp;
      ctx.fillStyle = ratio > 0.5 ? C.good : ratio > 0.25 ? C.gold : C.foe;
      ctx.fillRect(cx - w / 2 + 1, cy + 20, (w - 2) * ratio, 3);
      ctx.globalAlpha = 1;
    }
  }

  function drawEffects(world) {
    for (const e of world.effects) {
      const [cx, cy] = tileCenter(e.x, e.y);
      ctx.globalAlpha = Math.max(0, 1 - e.age / 1.1);
      text(e.text, cx, cy - 22 - e.age * 26 + (e.off ?? 0), 14, e.color, 'center', '700');
      ctx.globalAlpha = 1;
    }
  }

  function drawPreview(world) {
    const p = world.preview;
    if (!p) return;
    const [cx, cy] = tileCenter(p.x, p.y);
    const label = p.kind === 'heal' ? `+${p.amount}` : `-${p.shot.low}-${p.shot.high}  ${Math.round(p.shot.hit * 100)}%`;
    const color = p.kind === 'heal' ? C.good : C.gold;
    ctx.font = `700 13px ${FONT}`;
    const width = ctx.measureText(label).width + 16;
    const bx = Math.min(BOARD.x + BOARD.cols * BOARD.tile - width, Math.max(BOARD.x, cx - width / 2));
    const by = Math.max(BOARD.y + 2, cy - 44);
    ctx.fillStyle = 'rgba(8, 11, 17, 0.9)';
    ctx.fillRect(bx, by, width, 22);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.strokeRect(bx + 0.5, by + 0.5, width - 1, 21);
    ctx.font = `700 13px ${FONT}`;
    text(label, bx + width / 2, by + 15, 13, color, 'center');
  }

  function wrap(value, width) {
    const words = value.split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
      if ((line + ' ' + word).trim().length > width) {
        lines.push(line.trim());
        line = word;
      } else {
        line = `${line} ${word}`;
      }
    }
    if (line.trim()) lines.push(line.trim());
    return lines;
  }

  function drawPanel(world) {
    const px = 712;
    const py = 24;
    const pw = 548;
    const ph = 432;
    ctx.fillStyle = C.panel;
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = C.panelEdge;
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);

    text('EMBERFALL TACTICS', px + 16, py + 30, 19, C.gold, 'left', '700');
    const phaseLabel = world.over
      ? world.over === 'victory' ? 'The ridge is held' : 'The ridge is lost'
      : world.phase === PHASE.PLAYER ? `Turn ${world.turn} — your move` : 'Enemy move';
    text(phaseLabel, px + 16, py + 52, 13, C.muted);
    const mine = world.unitsOf('player').length;
    const foes = world.unitsOf('foe').length;
    ctx.fillStyle = C.player;
    ctx.beginPath();
    ctx.arc(px + pw - 116, py + 47, 5, 0, Math.PI * 2);
    ctx.fill();
    text(`You ${mine}`, px + pw - 106, py + 52, 13, C.text);
    ctx.fillStyle = C.foe;
    ctx.beginPath();
    ctx.arc(px + pw - 56, py + 47, 5, 0, Math.PI * 2);
    ctx.fill();
    text(`Foes ${foes}`, px + pw - 46, py + 52, 13, C.text);

    ctx.strokeStyle = C.panelEdge;
    ctx.beginPath();
    ctx.moveTo(px + 12, py + 64.5);
    ctx.lineTo(px + pw - 12, py + 64.5);
    ctx.stroke();

    const sel = world.selected;
    if (sel) {
      text(sel.name, px + 16, py + 88, 16, C.text, 'left', '700');
      const stats = sel.heal > 0
        ? `HP ${sel.hp}/${sel.maxHp}   MOVE ${sel.move}   RNG ${sel.minRange}-${sel.maxRange}   HEAL ${sel.heal}`
        : `HP ${sel.hp}/${sel.maxHp}   MOVE ${sel.move}   RNG ${sel.minRange}-${sel.maxRange}   ATK ${sel.atk}`;
      text(stats, px + 16, py + 108, 12, C.muted);
      let ty = py + 126;
      for (const line of wrap(sel.trait, 62)) {
        text(line, px + 16, ty, 11, '#67e8f9');
        ty += 14;
      }
    } else {
      const hint = world.phase === PHASE.PLAYER && !world.over
        ? 'Click one of your units: blue tiles move it, red tiles strike from there.'
        : 'The enemy is moving.';
      let hy = py + 92;
      for (const line of wrap(hint, 62)) {
        text(line, px + 16, hy, 12, C.muted);
        hy += 16;
      }
    }

    const logTop = py + 168;
    ctx.strokeStyle = C.panelEdge;
    ctx.beginPath();
    ctx.moveTo(px + 12, logTop - 8.5);
    ctx.lineTo(px + pw - 12, logTop - 8.5);
    ctx.stroke();
    const lines = world.log.slice(-13);
    let ly = logTop + 10;
    for (const line of lines) {
      text(line, px + 16, ly, 11.5, C.muted);
      ly += 17;
    }

    text('Click: select / move / strike   ·   E: end turn   ·   Esc: cancel', px + 16, py + ph - 14, 11, '#5b6b7d');
  }

  function drawTitle(world) {
    text('EMBERFALL', 640, 170, 58, C.gold, 'center', '800');
    text('T A C T I C S', 640, 214, 30, C.text, 'center', '700');
    text('Hold the ridge: four heroes, one river, five foes.', 640, 258, 15, C.muted, 'center');
    text('Click a unit, then a blue tile to move or a red tile to strike.', 640, 300, 13, C.muted, 'center');
    text('Forests give cover, hills reach further, the priest mends instead of striking.', 640, 322, 13, C.muted, 'center');
    text('Press Enter or click to begin', 640, 372, 16, C.player, 'center', '700');
    text(`seed ${world.seed}`, 640, 404, 11, '#5b6b7d', 'center');
  }

  function drawEnd(world, screen) {
    ctx.fillStyle = 'rgba(5, 8, 13, 0.82)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const victory = screen === SCREEN.VICTORY;
    text(victory ? 'VICTORY' : 'DEFEAT', 640, 200, 52, victory ? C.gold : C.foe, 'center', '800');
    text(victory ? 'The ridge is held. The enemy line is broken.' : 'The ridge is lost. The company falls back.', 640, 240, 15, C.muted, 'center');
    const survivors = world.unitsOf('player').length;
    text(`Turns ${world.turn}   ·   survivors ${survivors}/4`, 640, 272, 14, C.text, 'center');
    text('Click to play again', 640, 320, 14, C.player, 'center', '700');
  }

  function draw(world, screen) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (screen === SCREEN.TITLE) {
      drawTitle(world);
      return;
    }
    drawTerrain(world.map);
    drawOverlays(world);
    drawUnits(world);
    drawEffects(world);
    drawPreview(world);
    drawPanel(world);
    if (screen === SCREEN.VICTORY || screen === SCREEN.DEFEAT) drawEnd(world, screen);
  }

  return { draw };
}