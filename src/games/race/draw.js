import { drawPlaceholder } from "../../core/dino.js";
import * as config from "./config.js";

// Until the owner's drawings arrive the dino is an empty box and every
// obstacle is the same group of filled blocks.

const { BLOCK, COLUMNS, ROWS } = config;
const WALL_PERIOD = 3; // two blocks, then a hole
const PEBBLE_PERIOD = 9;

const laneRow = (lane) => config.FIRST_LANE_ROW + lane * config.LANE_ROWS;

export function drawRace(g, theme, rules, { dinoVisible }) {
  const { left, top, bottom } = g.view;
  // A block is a whole number of screen pixels; what is inside it must be too.
  const { a: scale } = g.getTransform();
  const snap = (size) => Math.max(1, Math.round(size * scale)) / scale;
  const area = {
    left: Math.floor(-left / BLOCK),
    top: Math.ceil(-top / BLOCK), // nothing may reach into the HUD
    bottom: ROWS + Math.ceil(bottom / BLOCK),
  };

  g.fillStyle = theme.muted;
  drawGround(g, area, rules.distance, snap);
  drawWalls(g, area, rules.distance, snap);

  g.fillStyle = theme.ink;
  for (const { column, blocked } of rules.waves) {
    if (column + config.LENGTH <= area.left) continue;
    for (const lane of blocked) drawObstacle(g, column, laneRow(lane), snap);
  }

  if (!dinoVisible) return;
  drawPlaceholder(g, config.DINO_COLUMN * BLOCK, laneRow(rules.lane) * BLOCK,
    config.LENGTH * BLOCK, config.HEIGHT * BLOCK, theme);
}

function drawBlock(g, column, row, snap) {
  const gap = snap(1);
  g.fillRect(column * BLOCK + gap, row * BLOCK + gap, BLOCK - 2 * gap, BLOCK - 2 * gap);
}

function drawObstacle(g, left, top, snap) {
  for (let row = top; row < top + config.HEIGHT; row++) {
    for (let column = left; column < Math.min(left + config.LENGTH, COLUMNS); column++) {
      drawBlock(g, column, row, snap);
    }
  }
}

function drawWalls(g, area, distance, snap) {
  for (let column = area.left; column < COLUMNS; column++) {
    if (mod(column + distance, WALL_PERIOD) === WALL_PERIOD - 1) continue;
    for (const row of config.WALL_ROWS) drawBlock(g, column, row, snap);
  }
}

// Pebbles on everything outside the walls. They move with the road.
function drawGround(g, area, distance, snap) {
  const [topWall, bottomWall] = config.WALL_ROWS;
  const size = snap(4);
  const inset = snap(8);
  for (let row = area.top; row < area.bottom; row++) {
    if (row >= topWall && row <= bottomWall) continue;
    for (let column = area.left; column < COLUMNS; column++) {
      // The row factor keeps neighbouring rows from lining up.
      if (mod(column + distance + row * 4, PEBBLE_PERIOD) !== 0) continue;
      g.fillRect(column * BLOCK + inset, row * BLOCK + inset, size, size);
    }
  }
}

function mod(value, by) {
  return ((value % by) + by) % by;
}
