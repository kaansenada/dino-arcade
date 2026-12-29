import test from "node:test";
import assert from "node:assert/strict";
import { createRng } from "../src/core/rng.js";
import { SnakeRules } from "../src/games/snake/rules.js";
import { SnakeGame, meta } from "../src/games/snake/snake.js";
import { games } from "../src/games/index.js";

const DT = 1 / 60;

function create({ columns = 20, rows = 25, seed = 1 } = {}) {
  return new SnakeRules({ rng: createRng(seed), columns, rows });
}

// Leader first. Fruit goes to a corner, out of the way, unless given.
function place(rules, cells, { dir = "right", fruit = { x: 0, y: 0 }, bonus = null } = {}) {
  rules.herd = cells.map(([x, y]) => ({ x, y, dir }));
  rules.fruit = fruit;
  rules.bonus = bonus;
}

const same = (a, b) => a.x === b.x && a.y === b.y;
const cellsOf = (rules) => rules.herd.map(({ x, y }) => [x, y]);

function eat(rules) {
  const { x, y } = rules.herd[0];
  rules.fruit = { x: (x + 1) % rules.columns, y };
  rules.step();
}

test("starts in the middle with 4 dinos facing right", () => {
  const rules = create();
  assert.deepEqual(cellsOf(rules), [[11, 12], [10, 12], [9, 12], [8, 12]]);
  assert.ok(rules.herd.every(({ dir }) => dir === "right"));
  assert.equal(rules.score, 0);
  assert.equal(rules.over, false);
});

test("a quick up, left is handled as two turns", () => {
  const rules = create();
  rules.fruit = { x: 0, y: 0 };
  rules.press("up");
  rules.press("left");
  rules.step();
  assert.deepEqual(cellsOf(rules)[0], [11, 11]);
  rules.step();
  assert.deepEqual(cellsOf(rules)[0], [10, 11]);
});

test("the herd cannot reverse, not even with quick turns", () => {
  const rules = create();
  rules.fruit = { x: 0, y: 0 };
  rules.press("left"); // against the current direction
  rules.step();
  assert.deepEqual(cellsOf(rules)[0], [12, 12]);
  rules.press("up");
  rules.press("down"); // against the queued turn
  rules.step();
  rules.step();
  assert.deepEqual(cellsOf(rules)[0], [12, 10]);
});

test("at most 2 turns wait, and repeating a direction takes no place", () => {
  const rules = create();
  rules.fruit = { x: 0, y: 0 };
  for (const dir of ["right", "up", "up", "left", "down"]) rules.press(dir);
  for (let i = 0; i < 3; i++) rules.step();
  assert.deepEqual(cellsOf(rules)[0], [9, 11]);
});

test("each dino turns when it reaches the corner", () => {
  const rules = create();
  rules.fruit = { x: 0, y: 0 };
  rules.press("up");
  rules.step();
  assert.deepEqual(rules.herd.map(({ dir }) => dir), ["up", "right", "right", "right"]);
  rules.step();
  assert.deepEqual(rules.herd.map(({ dir }) => dir), ["up", "up", "right", "right"]);
});

test("the leader comes back in from the opposite edge on all four sides", () => {
  const cases = [
    ["right", [19, 5], [0, 5]],
    ["left", [0, 5], [19, 5]],
    ["up", [5, 0], [5, 24]],
    ["down", [5, 24], [5, 0]],
  ];
  for (const [dir, from, to] of cases) {
    const rules = create();
    place(rules, [from], { dir, fruit: { x: 10, y: 10 } });
    rules.step();
    assert.deepEqual(cellsOf(rules), [to], dir);
    assert.equal(rules.over, false, dir);
  }
});

test("hitting the herd across the edge ends the game", () => {
  const rules = create();
  place(rules, [[19, 5], [19, 6], [0, 6], [0, 5], [0, 4], [0, 3]], { fruit: { x: 10, y: 10 } });
  const before = cellsOf(rules);
  rules.step();
  assert.equal(rules.over, true);
  assert.deepEqual(cellsOf(rules), before); // frozen as it was
});

test("entering the cell the tail leaves is safe", () => {
  const rules = create();
  place(rules, [[5, 5], [5, 6], [6, 6], [6, 5]]);
  rules.step();
  assert.equal(rules.over, false);
  assert.deepEqual(cellsOf(rules), [[6, 5], [5, 5], [5, 6], [6, 6]]);
});

test("a fruit gives 10 points and one dino at the end of the line", () => {
  const rules = create();
  const tail = cellsOf(rules).at(-1);
  eat(rules);
  assert.equal(rules.score, 10);
  assert.equal(rules.herd.length, 5);
  assert.deepEqual(cellsOf(rules).at(-1), tail);
});

test("every 5th fruit brings a bonus that leaves after 6 seconds", () => {
  const rules = create();
  for (let i = 0; i < 4; i++) eat(rules);
  assert.equal(rules.bonus, null);
  eat(rules);
  assert.ok(rules.bonus);
  rules.age(5.9);
  assert.ok(rules.bonus);
  rules.age(0.1);
  assert.equal(rules.bonus, null);
});

test("the bonus loses 7 points a second, never below 10, and adds no dino", () => {
  for (const [age, points] of [[0, 50], [0.9, 50], [1, 43], [3, 29], [5, 15], [5.9, 15]]) {
    const rules = create();
    place(rules, [[5, 5], [4, 5]], { bonus: { x: 6, y: 5, age } });
    rules.step();
    assert.equal(rules.score, points, `age ${age}`);
    assert.equal(rules.herd.length, 2);
    assert.equal(rules.bonus, null);
  }
});

test("a new bonus replaces the old one", () => {
  const rules = create();
  for (let i = 0; i < 4; i++) eat(rules);
  const old = { x: 0, y: 24, age: 3 };
  rules.bonus = old;
  eat(rules);
  assert.notEqual(rules.bonus, old);
  assert.equal(rules.bonus.age, 0);
});

test("the fruit takes the last empty cell from the bonus", () => {
  const rules = create({ columns: 3, rows: 2 });
  // After this fruit only the bonus cell is free.
  place(rules, [[1, 0], [0, 0], [0, 1], [1, 1]], {
    fruit: { x: 2, y: 0 },
    bonus: { x: 2, y: 1, age: 0 },
  });
  rules.step();
  assert.deepEqual(rules.fruit, { x: 2, y: 1 });
  assert.equal(rules.bonus, null);
});

test("no bonus appears when there is no empty cell for it", () => {
  const rules = create({ columns: 3, rows: 2 });
  place(rules, [[1, 0], [0, 0], [0, 1], [1, 1]], { fruit: { x: 2, y: 0 } });
  rules.eaten = 4;
  rules.step();
  assert.deepEqual(rules.fruit, { x: 2, y: 1 });
  assert.equal(rules.bonus, null);
});

test("filling the area gives 500 and leaves 4 dinos, over and over", () => {
  // On a 5x5 area "4 right, 1 down" visits every cell and closes on itself.
  const rules = create({ columns: 5, rows: 5 });
  place(rules, [[3, 0], [2, 0], [1, 0], [0, 0]], { fruit: { x: 4, y: 4 } });
  let fills = 0;
  for (let i = 1; fills < 5; i++) {
    assert.ok(i < 5000, "the area never filled");
    const { score, speed, herd: { length } } = rules;
    rules.press(i % 5 === 2 ? "down" : "right");
    rules.step();
    assert.equal(rules.over, false);
    if (rules.herd.length < length) {
      fills++;
      assert.equal(length, 24);
      assert.equal(rules.herd.length, 4);
      assert.equal(rules.score, score + 10 + 500);
      assert.ok(rules.speed >= speed);
      assert.ok(rules.fruit);
    }
  }
});

test("speed: 4, a little more with every fruit, never above 14", () => {
  const rules = create();
  const at = (eaten) => {
    rules.eaten = eaten;
    return rules.speed;
  };
  assert.equal(at(0), 4);
  for (let eaten = 1; eaten < 167; eaten++) assert.ok(at(eaten) > at(eaten - 1));
  assert.ok(Math.abs(at(50) - 7) < 1e-9);
  assert.ok(at(166) < 14);
  assert.equal(at(167), 14);
  assert.equal(at(100000), 14);
});

test("the mouth opens 2 cells from a fruit, also across an edge", () => {
  const rules = create();
  const near = (leader, fruit, bonus = null) => {
    place(rules, [leader], { fruit, bonus });
    return rules.nearFruit;
  };
  assert.equal(near([5, 5], { x: 7, y: 5 }), true);
  assert.equal(near([5, 5], { x: 6, y: 6 }), true);
  assert.equal(near([5, 5], { x: 8, y: 5 }), false);
  assert.equal(near([19, 5], { x: 1, y: 5 }), true);
  assert.equal(near([5, 5], { x: 15, y: 5 }, { x: 5, y: 3, age: 0 }), true);
});

test("random play keeps every rule", () => {
  const dirs = ["up", "down", "left", "right"];
  for (let seed = 1; seed <= 200; seed++) {
    const rules = create({ columns: 6, rows: 6, seed });
    const random = createRng(seed + 1000);
    let score = 0;
    for (let i = 0; i < 3000 && !rules.over; i++) {
      rules.press(dirs[Math.floor(random() * 4)]);
      rules.update(DT);
      const { herd, fruit, bonus } = rules;
      assert.ok(fruit);
      assert.ok(!herd.some((dino) => same(dino, fruit)), "fruit on the herd");
      if (bonus) {
        assert.ok(!herd.some((dino) => same(dino, bonus)), "bonus on the herd");
        assert.ok(!same(fruit, bonus), "bonus on the fruit");
      }
      assert.equal(new Set(herd.map(({ x, y }) => `${x},${y}`)).size, herd.length);
      assert.ok(rules.speed <= 14);
      assert.ok(rules.score >= score);
      score = rules.score;
    }
  }
});

test("the game moves 4 cells in the first second and takes key presses", () => {
  const game = new SnakeGame({ rng: () => 0, notify: () => {} });
  const boxes = () => {
    const calls = [];
    const g = new Proxy({}, {
      get: (_, name) => (...args) => calls.push([name, ...args]),
      set: () => true,
    });
    game.draw(g, { background: "#fff", ink: "#000", muted: "#888" });
    return JSON.stringify(calls);
  };
  const none = { isDown: () => false, wasPressed: () => false };
  let moves = 0;
  let last = boxes();
  for (let i = 0; i < 60; i++) {
    game.update(DT, none);
    const now = boxes();
    if (now !== last) moves++;
    last = now;
  }
  assert.equal(moves, 4);

  // Turning into itself: up, left, down needs a herd of 5 or more to be fatal.
  for (const action of ["up", "left", "down"]) {
    game.update(DT, { isDown: () => false, wasPressed: (a) => a === action });
    for (let i = 0; i < 15; i++) game.update(DT, none);
  }
  assert.equal(game.isOver, false);
  assert.equal(game.score, 0);
});

test("the menu has the real snake game first", () => {
  assert.deepEqual(meta, { id: "snake", title: "Yılan" });
  assert.equal(games[0].meta, meta);
  assert.equal(games[0].Game, SnakeGame);
});
