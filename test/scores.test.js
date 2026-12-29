import test from "node:test";
import assert from "node:assert/strict";
import { createScores } from "../src/core/scores.js";

function fake(initial) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
  };
}

test("only a higher score replaces the record, even one from another tab", () => {
  const st = fake({}); const s = createScores(() => st);
  assert.equal(s.record("snake"), 0);
  s.save("snake", 50); s.save("snake", 30); assert.equal(s.record("snake"), 50);
  assert.equal(st.getItem("rekor.snake"), "50");
  st.setItem("rekor.snake", "90");
  s.save("snake", 70); assert.equal(s.record("snake"), 90);
});

test("garbage in storage reads as 0", () => {
  for (const bad of ["abc", "-5", "NaN", "", "Infinity"])
    assert.equal(createScores(() => fake({ "rekor.snake": bad })).record("snake"), 0);
});

test("blocked storage: values are remembered until the page closes", () => {
  const broken = createScores(() => { throw new Error("blocked"); });
  assert.equal(broken.record("snake"), 0);
  assert.equal(broken.lastGame(), null);
  broken.save("snake", 10); broken.save("snake", 5);
  broken.setLastGame("snake");
  assert.equal(broken.record("snake"), 10);
  assert.equal(broken.lastGame(), "snake");
});

test("full storage: reads work but writes throw", () => {
  const st = fake({ "rekor.snake": "20", sonOyun: "race" });
  st.setItem = () => { throw new Error("quota"); };
  const s = createScores(() => st);
  s.save("snake", 30); s.setLastGame("snake");
  assert.equal(s.record("snake"), 30);
  assert.equal(s.lastGame(), "snake");
});

test("last game is stored", () => {
  const st = fake({}); const s = createScores(() => st);
  assert.equal(s.lastGame(), null);
  s.setLastGame("race");
  assert.equal(s.lastGame(), "race");
  assert.equal(st.getItem("sonOyun"), "race");
});
