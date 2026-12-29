import { drawPlaceholder } from "../../core/dino.js";
import { CELL } from "./config.js";

// Plain boxes until the owner's drawings arrive: the leader is filled, the
// herd is hollow, the fruit is small and filled, the bonus is a box in a box.

const GAP = 1; // around a dino, so neighbours stay apart but look closed
const DINO = CELL - 2 * GAP;
const MOUTH = 6;

// Where the open mouth is cut out of the leader's box.
const MOUTHS = {
  up: [(DINO - MOUTH) / 2, 0],
  down: [(DINO - MOUTH) / 2, DINO - MOUTH],
  left: [0, (DINO - MOUTH) / 2],
  right: [DINO - MOUTH, (DINO - MOUTH) / 2],
};

export function drawSnake(g, theme, rules) {
  drawFrame(g, theme, rules.columns * CELL, rules.rows * CELL);
  drawFruit(g, theme, rules.fruit);
  if (rules.bonus) drawBonus(g, theme, rules.bonus);
  const [leader, ...others] = rules.herd;
  for (const { x, y } of others) {
    drawPlaceholder(g, x * CELL + GAP, y * CELL + GAP, DINO, DINO, theme);
  }
  drawLeader(g, theme, leader, rules.nearFruit);
}

function drawLeader(g, theme, { x, y, dir }, mouthOpen) {
  const left = x * CELL + GAP;
  const top = y * CELL + GAP;
  g.fillStyle = theme.ink;
  g.fillRect(left, top, DINO, DINO);
  if (!mouthOpen) return;
  const [mouthX, mouthY] = MOUTHS[dir];
  g.fillStyle = theme.background;
  g.fillRect(left + mouthX, top + mouthY, MOUTH, MOUTH);
}

function drawFruit(g, theme, { x, y }) {
  g.fillStyle = theme.ink;
  g.fillRect(x * CELL + 4, y * CELL + 4, 8, 8);
}

function drawBonus(g, theme, { x, y }) {
  drawPlaceholder(g, x * CELL + 2, y * CELL + 2, 12, 12, theme);
  g.fillStyle = theme.ink;
  g.fillRect(x * CELL + 5, y * CELL + 5, 6, 6);
}

// Dashed, because the edges can be walked through.
function drawFrame(g, theme, width, height) {
  g.fillStyle = theme.muted;
  for (let x = 2; x < width; x += 8) {
    g.fillRect(x, 0, 4, 1);
    g.fillRect(x, height - 1, 4, 1);
  }
  for (let y = 2; y < height; y += 8) {
    g.fillRect(0, y, 1, 4);
    g.fillRect(width - 1, y, 1, 4);
  }
}
