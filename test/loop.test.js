import test from "node:test";
import assert from "node:assert/strict";
import { STEP, createStepper } from "../src/core/loop.js";

test("one step of time runs one step", () => {
  assert.equal(STEP, 1 / 60);
  assert.equal(createStepper().advance(1 / 60), 1);
});

test("leftover time carries over", () => {
  const s = createStepper();
  assert.equal(s.advance(1 / 120), 0);
  assert.equal(s.advance(1 / 120), 1);
});

test("catch-up is capped at 0.1 s", () => {
  assert.equal(createStepper().advance(5), 6);
});

test("144 Hz for 10 s runs about 600 steps", () => {
  const t = createStepper();
  let n = 0;
  for (let i = 0; i < 1440; i++) n += t.advance(1 / 144);
  assert.ok(Math.abs(n - 600) <= 1);
});

test("reset drops leftover time", () => {
  const s = createStepper();
  s.advance(1 / 120);
  s.reset();
  assert.equal(s.advance(1 / 120), 0);
});
