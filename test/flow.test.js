import test from "node:test";
import assert from "node:assert/strict";
import { Flow } from "../src/core/flow.js";
import { createScores } from "../src/core/scores.js";

const DT = 1 / 60;
const INPUT = { isDown: () => false, wasPressed: () => false };

function setup({ records = {}, lastGame = null } = {}) {
  const store = new Map(Object.entries(records).map(([id, n]) => [`rekor.${id}`, String(n)]));
  if (lastGame !== null) store.set("sonOyun", lastGame);
  const scores = createScores(() => ({
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
  }));

  class StubGame {
    score = 0;
    isOver = false;
    updates = [];
    constructor({ rng, notify }) {
      this.rng = rng;
      this.notify = notify;
    }
    update(dt, input) {
      this.updates.push([dt, input]);
    }
  }
  const games = ["a", "b", "c"].map((id) => ({ meta: { id, title: id }, Game: StubGame }));
  let rngs = 0;
  const flow = new Flow({ games, scores, createRng: () => { rngs++; return () => 0.5; } });
  let returns = 0;
  flow.onReturn = () => returns++;
  return { flow, games, scores, returns: () => returns, rngs: () => rngs };
}

function step(flow, count = 1) {
  for (let i = 0; i < count; i++) flow.update(DT, INPUT);
}

function playing(options) {
  const all = setup(options);
  all.flow.start(0);
  return all;
}

function over(score = 0, options) {
  const all = playing(options);
  all.flow.current.game.score = score;
  all.flow.current.game.isOver = true;
  step(all.flow);
  assert.equal(all.flow.state, "over");
  return all;
}

// menu

test("left and right move the selection and stop at the ends", () => {
  const { flow } = setup();
  assert.equal(flow.state, "menu");
  flow.press("left");
  assert.equal(flow.selected, 0);
  flow.press("right");
  assert.equal(flow.selected, 1);
  flow.press("right");
  flow.press("right");
  assert.equal(flow.selected, 2);
  flow.press("left");
  assert.equal(flow.selected, 1);
});

test("Space starts the selected game", () => {
  const { flow, games } = setup();
  flow.press("right");
  flow.press("action");
  assert.equal(flow.state, "playing");
  assert.equal(flow.current.meta, games[1].meta);
});

test("pick3 starts the third game and remembers it", () => {
  const { flow, games, scores } = setup();
  flow.press("pick3");
  assert.equal(flow.state, "playing");
  assert.equal(flow.current.meta, games[2].meta);
  assert.equal(flow.selected, 2);
  assert.equal(scores.lastGame(), "c");
});

test("the last game is selected, an unknown one selects the first", () => {
  assert.equal(setup({ lastGame: "b" }).flow.selected, 1);
  assert.equal(setup({ lastGame: "gone" }).flow.selected, 0);
  assert.equal(setup().flow.selected, 0);
});

test("start works only in the menu and only for a known game", () => {
  const { flow } = setup();
  flow.start(3);
  assert.equal(flow.state, "menu");
  flow.start(1);
  const { game } = flow.current;
  flow.start(2);
  assert.equal(flow.current.game, game);
  flow.pause();
  flow.start(2);
  assert.equal(flow.current.game, game);

  const ended = over().flow;
  step(ended, 60);
  ended.start(2);
  assert.equal(ended.state, "over");
});

// pause

test("only a playing flow updates the game", () => {
  const { flow } = playing();
  const { game } = flow.current;
  step(flow);
  assert.deepEqual(game.updates, [[DT, INPUT]]);
  flow.pause();
  assert.equal(flow.state, "paused");
  step(flow, 10);
  assert.equal(game.updates.length, 1);
  flow.press("action");
  step(flow, 90);
  assert.equal(game.updates.length, 1);
  step(flow);
  assert.equal(game.updates.length, 2);
});

test("back pauses, then leaves to the menu", () => {
  const { flow } = playing();
  flow.press("back");
  assert.equal(flow.state, "paused");
  assert.ok(flow.current);
  flow.press("back");
  assert.equal(flow.state, "menu");
  assert.equal(flow.current, null);
});

for (const key of ["action", "pause"]) {
  test(`${key} while paused counts 3-2-1 and resumes the same game`, () => {
    const { flow } = playing();
    const { game } = flow.current;
    flow.press("pause");
    assert.equal(flow.state, "paused");
    assert.equal(flow.count, null);
    flow.press(key);
    assert.equal(flow.state, "countdown");
    assert.equal(flow.count, 3);
    step(flow, 29);
    assert.equal(flow.count, 3);
    step(flow);
    assert.equal(flow.count, 2);
    step(flow, 29);
    assert.equal(flow.count, 2);
    step(flow);
    assert.equal(flow.count, 1);
    step(flow, 29);
    assert.equal(flow.state, "countdown");
    step(flow);
    assert.equal(flow.state, "playing");
    assert.equal(flow.count, null);
    assert.equal(flow.current.game, game);
  });
}

test("pausing during the countdown pauses again and restarts the count", () => {
  for (const interrupt of [(f) => f.pause(), (f) => f.press("back"), (f) => f.press("pause")]) {
    const { flow } = playing();
    flow.pause();
    flow.press("action");
    step(flow, 45);
    interrupt(flow);
    assert.equal(flow.state, "paused");
    assert.equal(flow.count, null);
    flow.press("action");
    assert.equal(flow.count, 3);
    step(flow, 29);
    assert.equal(flow.count, 3);
  }
});

test("pause() changes nothing in the menu or after game over", () => {
  const { flow } = setup();
  flow.pause();
  assert.equal(flow.state, "menu");
  const ended = over().flow;
  ended.pause();
  assert.equal(ended.state, "over");
});

// over

test("Space after game over waits 0.5 s, then starts a new game", () => {
  const { flow, rngs } = over();
  const { game } = flow.current;
  step(flow, 24);
  flow.press("action");
  step(flow, 5);
  flow.press("action");
  assert.equal(flow.state, "over");
  step(flow);
  assert.equal(flow.state, "over");
  flow.press("action");
  assert.equal(flow.state, "playing");
  assert.notEqual(flow.current.game, game);
  assert.equal(flow.current.meta.id, "a");
  assert.equal(rngs(), 2);
});

test("back after game over waits 0.5 s, then goes to the menu", () => {
  const { flow } = over();
  step(flow, 29);
  flow.press("back");
  assert.equal(flow.state, "over");
  step(flow);
  flow.press("back");
  assert.equal(flow.state, "menu");
  assert.equal(flow.current, null);
});

test("the lock applies again after every game over", () => {
  const { flow } = over();
  step(flow, 30);
  flow.press("action");
  flow.current.game.isOver = true;
  step(flow);
  flow.press("action");
  assert.equal(flow.state, "over");
});

test("enter while playing never returns to the site", () => {
  const { flow, returns } = playing();
  flow.canReturn = true;
  flow.press("enter");
  assert.equal(returns(), 0);
  assert.equal(flow.state, "playing");
});

test("enter after game over returns only after 0.5 s and only if possible", () => {
  const { flow, returns } = over();
  assert.equal(flow.canReturn, false);
  flow.canReturn = true;
  step(flow, 29);
  flow.press("enter");
  assert.equal(returns(), 0);
  step(flow);
  flow.canReturn = false;
  flow.press("enter");
  assert.equal(returns(), 0);
  flow.canReturn = true;
  flow.press("enter");
  assert.equal(returns(), 1);
});

test("enter in the menu does nothing", () => {
  const { flow, returns } = setup();
  flow.canReturn = true;
  flow.press("enter");
  assert.equal(returns(), 0);
  assert.equal(flow.state, "menu");
});

// record

test("passing the record blinks for 1.5 s, once per game", () => {
  const { flow } = playing({ records: { a: 100 } });
  assert.equal(flow.record, 100);
  flow.current.game.score = 100;
  step(flow);
  assert.equal(flow.blinking, false);
  flow.current.game.score = 101;
  step(flow);
  assert.equal(flow.blinking, true);
  step(flow, 89);
  assert.equal(flow.blinking, true);
  step(flow);
  assert.equal(flow.blinking, false);
  flow.current.game.score = 200;
  step(flow);
  assert.equal(flow.blinking, false);
  assert.equal(flow.record, 100);
});

test("a first game never blinks", () => {
  const { flow } = playing();
  flow.current.game.score = 50;
  step(flow);
  assert.equal(flow.blinking, false);
});

test("the result compares with the record from before the game", () => {
  const result = (score, record) => over(score, { records: { a: record } }).flow.result;
  assert.equal(result(80, 100), 20);
  assert.equal(result(100, 100), "tied");
  assert.equal(result(101, 100), "record");
  assert.equal(result(0, 100), 100);
  assert.equal(result(5, 0), "record");
  assert.equal(result(0, 0), "none");
});

test("the next game compares with the new record", () => {
  const { flow } = over(101, { records: { a: 100 } });
  step(flow, 30);
  flow.press("action");
  assert.equal(flow.record, 101);
});

test("the record is saved on game over", () => {
  assert.equal(over(70).scores.record("a"), 70);
});

test("the record is saved on leaving to the menu", () => {
  const { flow, scores } = playing();
  flow.current.game.score = 70;
  flow.press("back");
  flow.press("back");
  assert.equal(scores.record("a"), 70);
});

test("save() saves the record and is harmless in the menu", () => {
  const { flow, scores } = setup();
  flow.save();
  flow.start(0);
  flow.current.game.score = 70;
  flow.save();
  assert.equal(scores.record("a"), 70);
  assert.equal(flow.state, "playing");
});

// other

test("a notice disappears after 1 s of play", () => {
  const { flow } = playing();
  assert.equal(flow.notice, null);
  flow.current.game.notify("x");
  assert.equal(flow.notice, "x");
  step(flow, 30);
  flow.pause();
  step(flow, 100);
  assert.equal(flow.notice, "x");
  flow.press("action");
  step(flow, 90);
  step(flow, 29);
  assert.equal(flow.notice, "x");
  step(flow);
  assert.equal(flow.notice, null);
});

test("a notice sent during a step still lasts 60 steps", () => {
  const { flow } = playing();
  const { game } = flow.current;
  game.update = () => game.notify("x");
  step(flow);
  game.update = () => {};
  step(flow, 59);
  assert.equal(flow.notice, "x");
  step(flow);
  assert.equal(flow.notice, null);
});

test("blink and notice finish after game over", () => {
  const { flow } = playing({ records: { a: 100 } });
  const { game } = flow.current;
  game.notify("x");
  game.score = 101;
  game.isOver = true;
  step(flow);
  assert.equal(flow.blinking, true);
  assert.equal(flow.notice, "x");
  step(flow, 90);
  assert.equal(flow.blinking, false);
  assert.equal(flow.notice, null);
});

test("leaving to the menu clears blink and notice", () => {
  const { flow } = playing({ records: { a: 100 } });
  flow.current.game.score = 101;
  step(flow);
  flow.current.game.notify("x");
  flow.press("back");
  flow.press("back");
  assert.equal(flow.blinking, false);
  assert.equal(flow.notice, null);
});

test("started stays true once a game was started", () => {
  const { flow } = setup();
  assert.equal(flow.started, false);
  flow.start(0);
  assert.equal(flow.started, true);
  flow.press("back");
  flow.press("back");
  assert.equal(flow.state, "menu");
  assert.equal(flow.started, true);
});
