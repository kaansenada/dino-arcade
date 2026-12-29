import test from "node:test";
import assert from "node:assert/strict";
import { createRng } from "../src/core/rng.js";

test("same seed repeats, another seed differs, values stay in [0, 1)", () => {
  const a = createRng(7), b = createRng(7), c = createRng(8);
  const take = (r) => Array.from({ length: 100 }, r);
  const xs = take(a);
  assert.deepEqual(xs, take(b));
  assert.notDeepEqual(xs, take(c));
  assert.ok(xs.every((x) => x >= 0 && x < 1));
});
