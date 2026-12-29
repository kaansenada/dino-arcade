import test from "node:test";
import assert from "node:assert/strict";
import { computeLayout } from "../src/core/layout.js";
import { THEMES } from "../src/core/theme.js";
import { drawPlaceholder } from "../src/core/dino.js";

const race = { width: 720, height: 320, fill: true };

test("fixed view: largest whole scale, centered, no bleed", () => {
  const l = computeLayout(1920, 950);
  assert.equal(l.scale, 2);
  assert.deepEqual(l.hud, { x: 640, y: 43, w: 640, h: 64 });
  assert.deepEqual(l.field, { x: 640, y: 107, w: 640, h: 800 });
  assert.deepEqual(l.bleed, { left: 0, right: 0, top: 0, bottom: 0 });
  assert.equal(computeLayout(1920, 917).scale, 2); // 1536x734 at 125%
  assert.equal(computeLayout(300, 300).scale, 1);
});

test("fill view: field at the right edge, centered below the HUD", () => {
  const l = computeLayout(1920, 950, race);
  assert.equal(l.scale, 53 / 20);
  assert.deepEqual(l.hud, { x: 0, y: 0, w: 1920, h: 85 });
  assert.deepEqual(l.field, { x: 12, y: 93, w: 1908, h: 848 });
});

test("fill view: sharp blocks, and bleed reaches the window edges", () => {
  for (const [w, h] of [[800, 900], [1920, 950], [3440, 1300]]) {
    const { scale, hud, field, bleed } = computeLayout(w, h, race);
    assert.ok(Number.isInteger(Math.round(scale * 20 * 1e6) / 1e6)); // sharp blocks
    assert.equal(field.x + field.w, w); // spare width on the left
    assert.equal(bleed.right, 0);
    assert.ok(Math.abs(bleed.left * scale - field.x) < 1e-6);
    assert.ok(Math.abs(field.y - bleed.top * scale - hud.h) < 1e-6);
    assert.ok(Math.abs((field.y + field.h) + bleed.bottom * scale - h) < 1e-6);
  }
});

test("rectangles are whole pixels at any window size", () => {
  for (let w = 200; w < 2600; w += 37) for (let h = 150; h < 1500; h += 41)
    for (const view of [undefined, race]) {
      const { hud, field, bleed } = computeLayout(w, h, view);
      for (const rect of [hud, field])
        assert.ok(Object.values(rect).every(Number.isInteger), `${w}x${h}`);
      assert.ok(hud.y >= 0 && field.y >= hud.y + hud.h, `${w}x${h}`);
      assert.ok(Object.values(bleed).every((b) => b >= 0), `${w}x${h}`);
    }
});

test("themes use the agreed palette", () => {
  assert.deepEqual(THEMES, {
    light: { background: "#ffffff", ink: "#535353", muted: "#b0b0b0" },
    dark: { background: "#202124", ink: "#d0d0d0", muted: "#6b6b6b" },
  });
});

test("the placeholder is an outline inside the given box", () => {
  const calls = [];
  const g = { strokeRect: (...args) => calls.push(args) };
  drawPlaceholder(g, 10, 20, 30, 40, THEMES.light);
  assert.equal(g.strokeStyle, "#535353");
  assert.deepEqual(calls, [[10.5, 20.5, 29, 39]]);
});
