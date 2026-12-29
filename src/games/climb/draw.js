import { drawPlaceholder } from "../../core/dino.js";
import * as config from "./config.js";

const { DINO, HEIGHT } = config;
const LINE = 2;
const DASH = 6;
const DASH_GAP = 2;
const END = 4;
const STONE_PERIOD = 24;
const BAR = 2;
const NUMBER_ROOM = 20;

export function drawClimb(g, theme, rules) {
  // WHY: rounding the camera once makes all floors move in the same frame
  const camera = Math.round(rules.camera);
  const toScreen = (height) => HEIGHT - (Math.round(height) - camera);

  for (const floor of rules.floors) drawFloor(g, theme, floor, toScreen(floor.y));

  const x = Math.round(rules.x);
  const top = toScreen(rules.y) - DINO;
  drawTrail(g, theme, rules.vx, x, top);
  drawPlaceholder(g, x, top, DINO, DINO, theme);
  drawComboBar(g, theme, rules.comboLeft, x, top);
}

function drawFloor(g, theme, floor, top) {
  const { index, width, kind, age } = floor;
  const x = Math.round(floor.x);
  const fallen = age === null ? 0 : Math.max(0, age - config.CRUMBLE_AFTER);
  const y = top + Math.round((config.GRAVITY * fallen * fallen) / 2);
  if (y < -NUMBER_ROOM || y > HEIGHT) return;

  g.fillStyle = theme.ink;
  if (kind === "crumbling") {
    for (let at = 0; at < width; at += DASH + DASH_GAP) {
      g.fillRect(x + at, y, Math.min(DASH, width - at), LINE);
    }
  } else {
    g.fillRect(x, y, width, LINE);
  }
  if (kind === "moving") {
    g.fillRect(x, y, END, END);
    g.fillRect(x + width - END, y, END, END);
  }

  g.fillStyle = theme.muted;
  for (let at = 8 + ((index * 7) % 13); at < width - END - 2; at += STONE_PERIOD) {
    g.fillRect(x + at, y + LINE + 1, 2, 1);
  }
  if (index > 0 && index % config.NUMBER_EVERY === 0) {
    g.font = "10px monospace";
    g.textAlign = "center";
    g.textBaseline = "top";
    g.fillText(String(index), x + Math.round(width / 2), y + LINE + 4);
  }
}

function drawTrail(g, theme, vx, x, top) {
  if (Math.abs(vx) < config.TRAIL_SPEED) return;
  g.fillStyle = theme.muted;
  [3, 11, 7].forEach((down, i) => {
    const away = 3 + i * 4;
    g.fillRect(vx > 0 ? x - away - 2 : x + DINO + away, top + down, 2, 2);
  });
}

function drawComboBar(g, theme, left, x, top) {
  if (left <= 0) return;
  g.fillStyle = theme.ink;
  g.fillRect(x, top - BAR - 3, Math.ceil((DINO * left) / config.COMBO_TIME), BAR);
}
