import test from "node:test";
import assert from "node:assert/strict";
import { createDemo } from "../src/games/demo/demo.js";
import { games } from "../src/games/index.js";

const DT = 1 / 60;
const holding = (...actions) => ({
  isDown: (action) => actions.includes(action),
  wasPressed: () => false,
});

function create({ view, notify = () => {} } = {}) {
  const { Game } = createDemo({ id: "demo", title: "Demo", view });
  return new Game({ rng: () => 0.5, notify });
}

function stepsUntilOver(game, input) {
  for (let step = 1; step <= 1000; step++) {
    game.update(DT, input);
    if (game.isOver) return step;
  }
  return null;
}

test("the same input gives the same score", () => {
  const play = () => {
    const game = create();
    for (let i = 0; i < 400; i++) game.update(DT, holding(i % 60 < 30 ? "left" : "right"));
    return game.score;
  };
  assert.equal(play(), 60);
  assert.equal(play(), 60);
});

test("holding a direction ends the game at the edge", () => {
  // 144 px to the side and 184 px up or down, at 2 px a step.
  assert.equal(stepsUntilOver(create(), holding("left")), 72);
  assert.equal(stepsUntilOver(create(), holding("right")), 72);
  assert.equal(stepsUntilOver(create(), holding("up")), 92);
  assert.equal(stepsUntilOver(create(), holding("down")), 92);
});

test("the game goes on while the box touches no edge", () => {
  assert.equal(stepsUntilOver(create(), holding()), null);
});

test("meta.view sets the size of the area", () => {
  const view = { width: 720, height: 320, fill: true };
  assert.equal(stepsUntilOver(create({ view }), holding("left")), 172);
  assert.equal(stepsUntilOver(create({ view }), holding("up")), 72);
});

test("the score is 10 per full second and never falls", () => {
  const game = create();
  let last = 0;
  for (let step = 1; step <= 36000; step++) {
    game.update(DT, holding());
    assert.ok(game.score >= last);
    last = game.score;
    assert.equal(game.score, Math.floor(step / 60) * 10);
  }
});

test("Space sends a notice once per press", () => {
  const notices = [];
  const game = create({ notify: (text) => notices.push(text) });
  game.update(DT, { isDown: () => true, wasPressed: (action) => action === "action" });
  game.update(DT, holding("action"));
  assert.deepEqual(notices, ["Deneme"]);
});

test("draws the box at the center", () => {
  const boxes = [];
  const g = { strokeRect: (...box) => boxes.push(box) };
  create().draw(g, { ink: "#535353" });
  assert.deepEqual(boxes, [[144.5, 184.5, 31, 31]]);
});

test("the game list has the three test games in order", () => {
  assert.deepEqual(games.map(({ meta }) => meta), [
    { id: "demo-snake", title: "Yılan" },
    { id: "demo-race", title: "Yarış", view: { width: 720, height: 320, fill: true } },
    { id: "demo-climb", title: "Tırman" },
  ]);
});
