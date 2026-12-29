const FIXED_WIDTH = 320;
const FIXED_HEIGHT = 400;
const HUD_HEIGHT = 32;
const BLOCK = 20; // game pixels per block; a whole block keeps the art sharp

// width and height are physical pixels. Rectangles too; bleed is in game pixels.
export function computeLayout(width, height, view) {
  return view?.fill ? fillLayout(width, height, view) : fixedLayout(width, height);
}

function fixedLayout(width, height) {
  const totalHeight = FIXED_HEIGHT + HUD_HEIGHT;
  const scale = Math.max(1, Math.floor(Math.min(width / FIXED_WIDTH, height / totalHeight)));
  const w = FIXED_WIDTH * scale;
  const x = Math.floor((width - w) / 2);
  // In a window that is too short, cut the bottom rather than the HUD.
  const y = Math.max(0, Math.floor((height - totalHeight * scale) / 2));
  const hud = { x, y, w, h: HUD_HEIGHT * scale };
  return {
    scale,
    hud,
    field: { x, y: y + hud.h, w, h: FIXED_HEIGHT * scale },
    bleed: { left: 0, right: 0, top: 0, bottom: 0 },
  };
}

function fillLayout(width, height, view) {
  const block = Math.max(1, Math.floor(Math.min(
    (width * BLOCK) / view.width,
    (height * BLOCK) / (view.height + HUD_HEIGHT),
  )));
  const scale = block / BLOCK;
  const hud = { x: 0, y: 0, w: width, h: Math.ceil(HUD_HEIGHT * scale) };
  const w = Math.round(view.width * scale);
  const h = Math.round(view.height * scale);
  const x = width - w;
  const y = hud.h + Math.max(0, Math.floor((height - hud.h - h) / 2));
  return {
    scale,
    hud,
    field: { x, y, w, h },
    bleed: {
      left: Math.max(0, x) / scale,
      right: 0,
      top: (y - hud.h) / scale,
      bottom: Math.max(0, height - y - h) / scale,
    },
  };
}
