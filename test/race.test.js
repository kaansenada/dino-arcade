import test from "node:test";
import assert from "node:assert/strict";
import { createRng } from "../src/core/rng.js";
import { computeLayout } from "../src/core/layout.js";
import { THEMES } from "../src/core/theme.js";
import * as config from "../src/games/race/config.js";
import { RaceRules, gapFor, speedFor } from "../src/games/race/rules.js";
import { RaceGame, meta } from "../src/games/race/race.js";
import { games } from "../src/games/index.js";

const DT = 1 / 60;
const LANES = [0, 1, 2];

function create({ seed = 1, onCloseCall } = {}) {
  return new RaceRules({ rng: createRng(seed), onCloseCall });
}

// One wave at the given column. The next one enters far behind it.
function place(rules, column, blocked, lane = 1) {
  rules.waves = [{ index: 0, column, blocked, passed: false, closeCall: false }];
  rules.lane = lane;
}

const openLanes = (wave) => LANES.filter((lane) => !wave.blocked.includes(lane));
const nextWave = (rules) => rules.waves.find((wave) => !wave.passed);

// Moves column by column, always in an open lane, until enough waves have entered.
function collectWaves(count, seed) {
  const rules = create({ seed });
  const waves = [];
  while (waves.length < count) {
    const last = rules.waves.at(-1);
    if (last.index === waves.length) waves.push({ ...last, entered: rules.distance });
    rules.lane = openLanes(nextWave(rules))[0];
    rules.step();
    assert.equal(rules.crashed, false);
  }
  return waves;
}

function input({ down = [], pressed = [] } = {}) {
  return { isDown: (a) => down.includes(a), wasPressed: (a) => pressed.includes(a) };
}

test("10,000 waves: an open lane, the right gap, no lane alone open 4 times", () => {
  const waves = collectWaves(10_000, 7);
  let streak = 0;
  let last = null;
  waves.forEach((wave, i) => {
    assert.ok(wave.blocked.length === 1 || wave.blocked.length === 2);
    assert.equal(new Set(wave.blocked).size, wave.blocked.length);
    assert.ok(wave.blocked.every((lane) => LANES.includes(lane)));
    if (i > 0) {
      const gap = wave.entered - waves[i - 1].entered - config.LENGTH;
      assert.equal(gap, gapFor(speedFor(i)));
    }
    const open = openLanes(wave);
    const only = open.length === 1 ? open[0] : null;
    streak = only === null ? 0 : only === last ? streak + 1 : 1;
    last = only;
    assert.ok(streak <= 3, `wave ${i}`);
  });
});

test("waves that block two lanes go from 30% to 70% in 100 waves", () => {
  let early = 0;
  let late = 0;
  for (let seed = 0; seed < 300; seed++) {
    const waves = collectWaves(150, seed);
    early += waves.slice(0, 10).filter(({ blocked }) => blocked.length === 2).length;
    late += waves.slice(100).filter(({ blocked }) => blocked.length === 2).length;
  }
  assert.ok(Math.abs(early / 3000 - 0.318) < 0.04, `${early / 3000}`);
  assert.ok(Math.abs(late / 15000 - 0.7) < 0.02, `${late / 15000}`);
});

test("speed: 10 at first, a little more after every wave, 20 at most", () => {
  assert.equal(speedFor(0), 10);
  for (let i = 1; i <= 200; i++) {
    assert.ok(Math.abs(speedFor(i) - speedFor(i - 1) - 0.05) < 1e-9, `wave ${i}`);
  }
  assert.equal(speedFor(200), 20);
  assert.equal(speedFor(5000), 20);
});

test("gap: 8 columns at first, 11 at the top speed", () => {
  assert.equal(gapFor(10), 8);
  assert.equal(gapFor(11.5), 9);
  assert.equal(gapFor(20), 11);
});

test("even with gas there are 0.25 seconds to change lanes between two waves", () => {
  for (let i = 0; i <= 300; i++) {
    const speed = speedFor(i);
    const freeColumns = gapFor(speed) - config.LENGTH;
    assert.ok(freeColumns / (speed * config.GAS) >= 0.25, `wave ${i}`);
  }
});

test("with gas held all along, a careful player gets past the top speed", () => {
  const rules = create({ seed: 3 });
  while (rules.passed < 600) {
    const open = openLanes(nextWave(rules));
    // Only in the free stretch after a wave, one lane per step.
    if (!open.includes(rules.lane)) rules.move(Math.sign(open[0] - rules.lane));
    rules.update(DT, true);
    assert.equal(rules.crashed, false, `wave ${rules.passed}`);
  }
});

test("moves 10 columns in the first second, 13 with gas", () => {
  for (const [gas, columns] of [[false, 10], [true, 13]]) {
    const rules = create();
    for (let i = 0; i < 60; i++) rules.update(DT, gas);
    assert.equal(rules.distance, columns);
  }
});

test("the edge lanes stop the dino", () => {
  const rules = create();
  assert.equal(rules.lane, 1);
  for (const lane of [0, 0]) { rules.move(-1); assert.equal(rules.lane, lane); }
  for (const lane of [1, 2, 2]) { rules.move(1); assert.equal(rules.lane, lane); }
  assert.equal(rules.crashed, false);
});

test("hitting a wave from behind the gap ends the run at contact", () => {
  const rules = create();
  place(rules, 8, [1]);
  rules.step(); // touching, not overlapping
  assert.equal(rules.crashed, false);
  rules.step();
  assert.equal(rules.crashed, true);
});

test("sliding into an obstacle alongside is a crash, just behind it is not", () => {
  for (const [column, crashed] of [[7, false], [6, true], [3, true], [0, true], [-1, false]]) {
    const rules = create();
    place(rules, column, [0]);
    rules.move(-1);
    assert.equal(rules.crashed, crashed, `column ${column}`);
  }
});

test("a long step cannot jump through an obstacle", () => {
  const rules = create();
  place(rules, 12, [1]);
  rules.update(3, true);
  assert.equal(rules.crashed, true);
  assert.equal(rules.waves[0].column, 6);
  assert.equal(rules.score, 0);
});

test("after a crash nothing moves or scores", () => {
  const rules = create();
  place(rules, 6, [0]);
  rules.move(-1);
  const { distance, lane } = rules;
  rules.move(1);
  rules.update(1, true);
  assert.deepEqual([rules.distance, rules.lane, rules.score], [distance, lane, 0]);
});

test("a wave gives 10 points when its last column is behind the dino", () => {
  const rules = create();
  for (let i = 0; i < 120; i++) rules.update(DT, false); // past the gas grace
  place(rules, 1, [0]);
  rules.update(1 / 10, false);
  assert.equal(rules.score, 0);
  rules.update(1 / 10, false);
  assert.equal(rules.score, 10);
  assert.equal(rules.passed, 1);
  rules.update(1 / 10, false);
  assert.equal(rules.score, 10);
});

// Points for the first two waves; gas(rules) says whether gas is down.
function pointsWithGas(gas) {
  const rules = create();
  const points = [];
  while (points.length < 2) {
    const before = rules.score;
    rules.lane = openLanes(nextWave(rules))[0]; // no close calls
    rules.update(DT, gas(rules));
    if (rules.score > before) points.push(rules.score - before);
  }
  return points;
}

test("15 points only if gas was held for the whole wave", () => {
  assert.deepEqual(pointsWithGas(() => true), [15, 15]);
  assert.deepEqual(pointsWithGas(() => false), [10, 10]);
  assert.deepEqual(pointsWithGas((r) => r.passed === 0), [15, 10]);
  let released = false;
  assert.deepEqual(pointsWithGas((r) => {
    if (r.passed === 1 && !released) {
      released = true;
      return false;
    }
    return true;
  }), [15, 10]); // one step is enough to lose it
});

test("the first wave forgives 1 second without gas at the start", () => {
  const startingAfter = (steps) => {
    let step = 0;
    return pointsWithGas(() => step++ >= steps);
  };
  assert.deepEqual(startingAfter(60), [15, 15]);
  assert.deepEqual(startingAfter(61), [10, 15]);
});

test("close call: leaving a lane with 3 or fewer free columns ahead", () => {
  // The dino's front is column 6, so column 10 leaves 7, 8 and 9 free.
  for (const [column, score] of [[11, 0], [10, 5], [7, 5]]) {
    let calls = 0;
    const rules = create({ onCloseCall: () => calls++ });
    place(rules, column, [1]);
    rules.move(-1);
    assert.equal(rules.score, score, `column ${column}`);
    assert.equal(calls, score / 5);
  }
});

test("close call: once per wave", () => {
  const rules = create();
  place(rules, 10, [1]);
  for (const by of [-1, 1, -1, 1, 1]) rules.move(by);
  assert.equal(rules.score, 5);
});

test("close call: only counts on reaching an open lane", () => {
  const rules = create();
  place(rules, 9, [0, 1], 0);
  rules.move(1);
  assert.equal(rules.score, 0);
  rules.move(1);
  assert.equal(rules.score, 5);
});

test("close call: no points at the edge or from an open lane", () => {
  const rules = create();
  place(rules, 9, [0], 0);
  rules.move(-1);
  assert.equal(rules.score, 0);
  place(rules, 9, [0], 1);
  rules.move(1);
  assert.equal(rules.score, 0);
});

test("game: holding a key moves one lane, pressing moves again", () => {
  const game = new RaceGame({ rng: createRng(1), notify() {} });
  game.update(DT, input({ down: ["up"], pressed: ["up"] }));
  assert.equal(game.rules.lane, 0);
  game.update(DT, input({ down: ["down"], pressed: ["down"] }));
  for (let i = 0; i < 30; i++) game.update(DT, input({ down: ["down"] }));
  assert.equal(game.rules.lane, 1);
});

test("game: right and action are gas, left is not", () => {
  const columnsWith = (key) => {
    const g = recorder();
    const game = new RaceGame({ rng: createRng(1), notify() {} });
    for (let i = 0; i < 60; i++) game.update(DT, input({ down: [key] }));
    game.draw(g, THEMES.light);
    return Math.min(...obstacleColumns(g));
  };
  assert.equal(columnsWith("left"), 26);
  assert.equal(columnsWith("right"), 23);
  assert.equal(columnsWith("action"), 23);
});

test("game: a crash blinks the dino 3 times, then the game is over", () => {
  const game = new RaceGame({ rng: createRng(1), notify() {} });
  let steps = 0;
  while (!game.rules.crashed && steps++ < 60 * 120) game.update(DT, input());
  assert.equal(game.rules.crashed, true);
  assert.equal(game.isOver, false);
  const score = game.score;
  let blinks = 0;
  let visible = true;
  for (steps = 0; !game.isOver && steps < 600; steps++) {
    game.update(DT, input({ pressed: ["up"], down: ["right"] }));
    const g = recorder();
    game.draw(g, THEMES.light);
    const now = g.strokes.length === 1;
    if (visible && !now) blinks++;
    visible = now;
  }
  assert.equal(blinks, 3);
  assert.equal(visible, true); // stays on screen behind the result box
  assert.equal(game.isOver, true);
  assert.equal(game.score, score);
  assert.ok(Math.abs(steps * DT - config.CRASH_TIME) < 0.05);
});

// ---- Drawing ----

function recorder({ scale = 1, view = { left: 0, right: 0, top: 0, bottom: 0 } } = {}) {
  return {
    view,
    rects: [],
    strokes: [],
    fillStyle: null,
    getTransform: () => ({ a: scale }),
    fillRect(x, y, w, h) { this.rects.push({ x, y, w, h, color: this.fillStyle }); },
    strokeRect(...box) { this.strokes.push(box); },
  };
}

const obstacleColumns = (g) => g.rects
  .filter(({ color }) => color === THEMES.light.ink)
  .map(({ x }) => Math.floor(x / config.BLOCK));

test("drawing: any window is filled, obstacles appear at the same distance", () => {
  for (const [w, h] of [[800, 900], [1280, 720], [1920, 950], [3440, 1300], [3440, 400]]) {
    const { scale, bleed } = computeLayout(w, h, meta.view);
    const game = new RaceGame({ rng: createRng(1), notify() {} });
    const frames = [];
    for (let i = 0; i < 60; i++) {
      game.update(DT, input());
      const g = recorder({ scale, view: bleed });
      game.draw(g, THEMES.light);
      frames.push(g);
    }
    const first = frames.find((g) => obstacleColumns(g).length > 0);
    assert.ok(obstacleColumns(first).every((c) => c === 35), `${w}x${h}`);

    const { rects } = frames.at(-1);
    const near = (value, edge) => Math.abs(value - edge) <= 3 * config.BLOCK;
    assert.ok(near(Math.min(...rects.map(({ x }) => x)), -bleed.left), `${w}x${h} left`);
    assert.ok(near(Math.max(...rects.map((r) => r.x + r.w)), 720), `${w}x${h} right`);
    assert.ok(near(Math.min(...rects.map(({ y }) => y)), -bleed.top), `${w}x${h} top`);
    assert.ok(near(Math.max(...rects.map((r) => r.y + r.h)), 320 + bleed.bottom), `${w}x${h} bottom`);
  }
});

test("drawing: every filled block lies on whole screen pixels", () => {
  const { scale, bleed } = computeLayout(1920, 950, meta.view);
  const game = new RaceGame({ rng: createRng(1), notify() {} });
  for (let i = 0; i < 90; i++) game.update(DT, input());
  const g = recorder({ scale, view: bleed });
  game.draw(g, THEMES.light);
  for (const { x, y, w, h } of g.rects)
    for (const value of [x, y, w, h])
      assert.ok(Math.abs(value * scale - Math.round(value * scale)) < 1e-6);
});

test("the menu has the race second, in full window", () => {
  assert.equal(games[1].Game, RaceGame);
  assert.deepEqual(meta, {
    id: "race", title: "Yarış", view: { width: 720, height: 320, fill: true },
  });
});
