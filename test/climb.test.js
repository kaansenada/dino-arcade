import test from "node:test";
import assert from "node:assert/strict";
import { createRng } from "../src/core/rng.js";
import { THEMES } from "../src/core/theme.js";
import * as config from "../src/games/climb/config.js";
import { ClimbRules, scrollSpeedFor, specialShareFor, widthFor } from "../src/games/climb/rules.js";
import { ClimbGame, meta } from "../src/games/climb/climb.js";
import { games } from "../src/games/index.js";

const DT = 1 / 60;
const { DINO, FLOOR_GAP, WIDTH, HEIGHT } = config;
const RIGHT = { run: 1 };
const JUMP = { jump: true };

function create({ seed = 1, onCombo } = {}) {
  return new ClimbRules({ rng: createRng(seed), onCombo });
}

function makeFloor(index, { x = 0, width = WIDTH, kind = "solid", minX = x, maxX = x } = {}) {
  return { index, y: index * FLOOR_GAP, width, kind, x, minX, maxX, dir: 1, age: null };
}

function build(rules, special = {}, count = 130) {
  rules.floors = Array.from({ length: count }, (_, i) => makeFloor(i, special[i]));
  rules.floor = rules.floors[0];
}

function run(rules, seconds, keys = {}) {
  for (let i = 0; i < Math.round(seconds / DT); i++) rules.update(DT, keys);
}

function land(rules, index) {
  const floor = rules.floors.find((f) => f.index === index);
  rules.floor = null;
  rules.y = floor.y + 0.01;
  rules.vy = -10;
  rules.vx = 0;
  rules.camera = Math.max(rules.camera, floor.y - 100);
  rules.update(DT);
  assert.equal(rules.floor, floor);
}

function stand(rules, index, x = 100) {
  rules.floor = rules.floors[index];
  rules.x = x;
  rules.y = rules.floor.y;
  rules.vx = 0;
  rules.vy = 0;
}

function jumpLanding(rules, keys = JUMP) {
  rules.update(DT, keys);
  assert.equal(rules.floor, null);
  for (let i = 0; i < 200 && !rules.floor; i++) rules.update(DT, keys);
  return rules.floor?.index;
}

function generate(count, seed) {
  const rules = create({ seed });
  const floors = [...rules.floors];
  while (floors.length < count) {
    rules.camera += HEIGHT / 2;
    rules.y = rules.camera + 100;
    rules.floor = null;
    rules.vy = 0;
    rules.update(DT);
    for (const f of rules.floors) if (f.index === floors.length) floors.push(f);
  }
  return floors;
}

test("10,000 floors: never more than 60 px apart, at both ends of every move", () => {
  const floors = generate(10_000, 7);
  floors.forEach((floor, i) => {
    assert.equal(floor.index, i);
    assert.equal(floor.y, i * FLOOR_GAP);
    assert.ok(floor.minX >= 0 && floor.maxX + floor.width <= WIDTH);
    assert.ok(floor.minX <= floor.x && floor.x <= floor.maxX);
    if (i === 0) return;
    const below = floors[i - 1];
    for (const a of [below.minX, below.maxX]) {
      for (const b of [floor.minX, floor.maxX]) {
        const gap = Math.max(b - (a + below.width), a - (b + floor.width));
        assert.ok(gap <= 60, `floor ${i}: ${gap}`);
      }
    }
  });
});

test("special floors: none below 50, only moving below 100, never two in a row", () => {
  const floors = generate(10_000, 3);
  const special = (f) => f.kind !== "solid";
  assert.ok(floors.slice(0, 50).every((f) => !special(f)));
  assert.ok(floors.slice(0, 100).every((f) => f.kind !== "crumbling"));
  floors.forEach((f, i) => assert.ok(i === 0 || !special(f) || !special(floors[i - 1])));
  for (const kind of ["moving", "crumbling"]) assert.ok(floors.some((f) => f.kind === kind));
  for (const f of floors) assert.equal(f.maxX > f.minX, f.kind === "moving");
});

test("the share of special floors is the real one, not lowered by the no-two-in-a-row rule", () => {
  assert.equal(specialShareFor(49), 0);
  assert.equal(specialShareFor(50), 0.1);
  assert.ok(Math.abs(specialShareFor(175) - 0.25) < 1e-9);
  assert.equal(specialShareFor(5000), 0.4);
  const floors = generate(10_000, 11).slice(300);
  const share = floors.filter((f) => f.kind !== "solid").length / floors.length;
  assert.ok(Math.abs(share - 0.4) < 0.02, String(share));
});

test("floors shrink from 200 to 64 px; every 100th is solid and full width", () => {
  assert.equal(widthFor(1), 200);
  assert.equal(widthFor(150), 132);
  assert.equal(widthFor(300), 64);
  assert.equal(widthFor(301), 64);
  for (const f of generate(1000, 5)) {
    if (f.index % 100 === 0) assert.deepEqual([f.width, f.kind], [WIDTH, "solid"]);
    else assert.equal(f.width, widthFor(f.index));
  }
});

test("a few floors wait above the screen and those far below are dropped", () => {
  const rules = create();
  rules.floor = null;
  rules.camera = 5000;
  rules.y = 5100;
  rules.vy = 0;
  rules.update(DT);
  assert.ok(rules.floors.at(-1).y >= rules.camera + HEIGHT + FLOOR_GAP);
  assert.ok(rules.floors[0].y >= rules.camera - 2 * FLOOR_GAP);
  assert.ok(rules.floors.length < 20);
});

test("a moving floor goes back and forth at 40 px/s and carries the dino", () => {
  const rules = create();
  build(rules, { 1: { x: 100, width: 100, kind: "moving", minX: 100, maxX: 140 } });
  stand(rules, 1, 140);
  run(rules, 0.5);
  assert.ok(Math.abs(rules.floor.x - 120) < 1e-6);
  assert.ok(Math.abs(rules.x - 160) < 1e-6);
  run(rules, 1);
  assert.ok(Math.abs(rules.floor.x - 120) < 1);
  assert.ok(Math.abs(rules.x - rules.floor.x - 40) < 1e-6);
});

test("a crumbling floor falls 0.6 s after the first step and is back 2 s later", () => {
  const rules = create();
  build(rules, { 1: { kind: "crumbling" } });
  land(rules, 1);
  const floor = rules.floor;
  run(rules, 0.55);
  assert.equal(rules.floor, floor);
  run(rules, 0.1);
  assert.equal(rules.floor, null);
  run(rules, 0.5);
  assert.equal(rules.floor.index, 0, "falls to the floor below");
  assert.notEqual(jumpLanding(rules), 1, "nothing to stand on while it is gone");
  run(rules, 1);
  assert.equal(jumpLanding(rules), 1);
});

test("the crumbling clock keeps running after the dino has left", () => {
  const rules = create();
  build(rules, { 1: { kind: "crumbling" } });
  land(rules, 1);
  const floor = rules.floor;
  rules.update(DT, JUMP);
  run(rules, 0.45);
  assert.equal(rules.floor, floor);
  run(rules, 0.2);
  assert.equal(rules.floor, null);
});

test("standing, the dino jumps 1 floor; at full speed 3", () => {
  const rules = create();
  build(rules);
  rules.x = 100;
  assert.equal(jumpLanding(rules), 1);

  build(rules);
  stand(rules, 0, 20);
  run(rules, 0.35, RIGHT);
  assert.equal(rules.vx, config.MAX_RUN);
  rules.x = 20;
  assert.equal(jumpLanding(rules, { run: 1, jump: true }), 3);
});

test("the widest gap can be jumped from a standstill, to both sides", () => {
  for (const side of [1, -1]) {
    const rules = create();
    const [low, high] = side > 0 ? [40, 164] : [216, 92];
    build(rules, { 1: { x: low, width: 64 }, 2: { x: high, width: 64 } });
    stand(rules, 1, side > 0 ? low + 64 - DINO : low);
    assert.equal(jumpLanding(rules, { run: side, jump: true }), 2);
  }
});

test("letting go early makes the jump shorter", () => {
  const top = (held) => {
    const rules = create();
    build(rules);
    let highest = 0;
    for (let i = 0; i < 60; i++) {
      rules.update(DT, { jump: i < held });
      highest = Math.max(highest, rules.y);
      if (i > 0 && rules.floor) break;
    }
    return highest;
  };
  assert.ok(top(60) > 60 && top(60) < 64);
  assert.ok(top(3) < top(8));
  assert.ok(top(8) < top(60));
});

test("a held jump key jumps again on landing", () => {
  const rules = create();
  build(rules);
  assert.equal(jumpLanding(rules), 1);
  assert.equal(jumpLanding(rules), 2);
});

test("a wall turns a fast dino around with 90% of its speed and stops a slow one", () => {
  const rules = create();
  build(rules);
  rules.floor = null;
  rules.y = 40;
  rules.vx = 200;
  rules.x = WIDTH - DINO - 1;
  rules.update(DT, RIGHT);
  assert.ok(Math.abs(rules.vx + (200 + 900 * DT) * 0.9) < 1e-6);
  assert.equal(rules.x, WIDTH - DINO);

  rules.y = 40;
  rules.vx = -80;
  rules.x = 1;
  rules.update(DT, { run: -1 });
  assert.equal(rules.vx, 0);
  assert.equal(rules.x, 0);
});

test("without a key the dino stops fast on the ground and glides in the air", () => {
  const rules = create();
  build(rules);
  rules.vx = 200;
  run(rules, 0.2);
  assert.equal(rules.vx, 0);
  rules.floor = null;
  rules.y = 45;
  rules.vx = 200;
  run(rules, 0.2);
  assert.ok(rules.vx > 150 && rules.vx < 200);
});

test("the fastest fall does not go through a floor", () => {
  for (let offset = 0; offset < 20; offset++) {
    const rules = create();
    build(rules);
    rules.floor = null;
    rules.y = FLOOR_GAP * 1.9 + offset / 20;
    rules.vy = -4000;
    rules.update(DT, { down: true });
    assert.equal(rules.floor?.index, 1);
    assert.equal(rules.y, FLOOR_GAP);
  }
});

test("S doubles gravity in the air", () => {
  const speedAfter = (keys) => {
    const rules = create();
    build(rules);
    rules.floor = null;
    rules.y = 45;
    rules.update(DT, keys);
    return rules.vy;
  };
  assert.ok(Math.abs(speedAfter({}) + 1400 * DT) < 1e-6);
  assert.ok(Math.abs(speedAfter({ down: true }) + 2800 * DT) < 1e-6);
});

test("pressing S goes down one floor, holding it goes no further, the ground holds", () => {
  const rules = create();
  build(rules);
  stand(rules, 3);
  rules.update(DT, { down: true, drop: true });
  run(rules, 1, { down: true });
  assert.equal(rules.floor.index, 2);
  stand(rules, 0);
  rules.update(DT, { down: true, drop: true });
  assert.equal(rules.floor.index, 0);
});

test("the dino falls when it walks off the edge", () => {
  const rules = create();
  build(rules, { 1: { x: 0, width: 64 } });
  stand(rules, 1, 40);
  run(rules, 0.7, RIGHT);
  assert.equal(rules.floor.index, 0);
});

test("each new highest floor gives 10 points, old ones nothing", () => {
  const rules = create();
  build(rules);
  land(rules, 1);
  assert.equal(rules.score, 10);
  land(rules, 1);
  land(rules, 0);
  land(rules, 1);
  assert.equal(rules.score, 10);
  land(rules, 2);
  assert.equal(rules.score, 20);
});

test("a combo of 2 + 3 floors adds 25 once, when a small step ends it", () => {
  const combos = [];
  const rules = create({ onCombo: (points) => combos.push(points) });
  build(rules);
  land(rules, 2);
  land(rules, 5);
  assert.equal(rules.score, 50);
  land(rules, 6);
  assert.equal(rules.score, 60 + 25);
  land(rules, 7);
  run(rules, 4);
  assert.equal(rules.score, 70 + 25);
  assert.deepEqual(combos, [25]);
});

test("a single high jump is no combo", () => {
  const rules = create();
  build(rules);
  land(rules, 3);
  land(rules, 4);
  assert.equal(rules.score, 40);
});

test("going down, the same floor again and 3 seconds each end a combo", () => {
  const enders = [
    (rules) => land(rules, 3),
    (rules) => land(rules, 4),
    (rules) => run(rules, 3.05),
  ];
  for (const end of enders) {
    const rules = create();
    build(rules);
    land(rules, 2);
    run(rules, 2.9);
    land(rules, 4);
    assert.ok(rules.comboLeft > 0.9);
    assert.equal(rules.score, 40);
    end(rules);
    assert.equal(rules.comboLeft, 0);
    assert.equal(rules.score, 40 + 16);
  }
});

test("a combo still open at the end of the game counts once", () => {
  const rules = create();
  build(rules);
  land(rules, 2);
  land(rules, 4);
  rules.camera = rules.y + 100;
  run(rules, 1);
  assert.equal(rules.over, true);
  assert.equal(rules.score, 40 + 16);
});

test("no scrolling below floor 5, then 30 px/s", () => {
  const rules = create();
  build(rules);
  land(rules, 4);
  const before = rules.camera;
  run(rules, 5);
  assert.equal(rules.camera, before);
  land(rules, 5);
  const start = rules.camera;
  run(rules, 1);
  assert.ok(Math.abs(rules.camera - start - 30) < 0.01);
});

test("the first combo points start the scrolling below floor 5 too", () => {
  const rules = create();
  build(rules);
  land(rules, 2);
  land(rules, 4);
  assert.equal(rules.scrollSpeed, 0, "the combo is still open");
  land(rules, 3);
  assert.equal(rules.score, 40 + 16);
  assert.equal(rules.scrollSpeed, 30);
});

test("the scroll speed grows by 5 every 20 s up to 80", () => {
  assert.equal(scrollSpeedFor(0), 30);
  assert.equal(scrollSpeedFor(19.9), 30);
  assert.equal(scrollSpeedFor(20), 35);
  assert.equal(scrollSpeedFor(199.9), 75);
  assert.equal(scrollSpeedFor(200), 80);
  assert.equal(scrollSpeedFor(100_000), 80);
});

test("the camera keeps the dino out of the top 40% and never goes down", () => {
  const rules = create();
  build(rules);
  let last = rules.camera;
  for (let i = 0; i < 1500; i++) {
    const right = Math.floor(i / 60) % 2 === 0;
    rules.update(DT, { run: right ? 1 : -1, jump: i % 400 < 300 });
    assert.ok(rules.camera >= last);
    assert.ok(rules.y + DINO <= rules.camera + HEIGHT * 0.6 + 1e-6);
    last = rules.camera;
  }
  assert.ok(last > 500);
});

test("the game ends when the dino is below the screen", () => {
  const rules = create();
  build(rules);
  land(rules, 5);
  run(rules, 3);
  assert.equal(rules.over, false);
  run(rules, 3);
  assert.equal(rules.over, true);
  assert.ok(rules.y + DINO <= rules.camera);
});

test("floor 100 stops the scrolling until another floor is stepped on", () => {
  const rules = create();
  build(rules);
  land(rules, 99);
  for (let i = 0; i < 25; i++) {
    rules.camera = 99 * FLOOR_GAP - 100;
    run(rules, 1);
  }
  assert.equal(rules.scrollSpeed, 35);
  land(rules, 100);
  assert.equal(rules.scrollSpeed, 0);
  const still = rules.camera;
  run(rules, 60);
  assert.equal(jumpLanding(rules, { jump: true, down: true }), 100);
  assert.equal(rules.camera, still);

  land(rules, 101);
  assert.equal(rules.scrollSpeed, 35);
  land(rules, 100);
  assert.equal(rules.scrollSpeed, 35, "only the first visit stops it");
});

test("the combo clock runs on while resting", () => {
  const rules = create();
  build(rules);
  land(rules, 98);
  land(rules, 100);
  assert.ok(rules.comboLeft > 0);
  run(rules, 3.1);
  assert.equal(rules.comboLeft, 0);
});

const input = (down = [], pressed = []) => ({
  isDown: (a) => down.includes(a),
  wasPressed: (a) => pressed.includes(a),
});

test("Space and W jump, also when the key is already up again", () => {
  for (const keys of [input(["action"]), input(["up"]), input([], ["action"]), input([], ["up"])]) {
    const game = new ClimbGame({ rng: createRng(1), notify() {} });
    game.update(DT, keys);
    assert.equal(game.rules.floor, null);
  }
});

test("A and D run, both together cancel out", () => {
  const speed = (...down) => {
    const game = new ClimbGame({ rng: createRng(1), notify() {} });
    game.update(DT, input(down));
    return Math.sign(game.rules.vx);
  };
  assert.deepEqual([speed("left"), speed("right"), speed("left", "right")], [-1, 1, 0]);
});

test("a combo is announced", () => {
  const notices = [];
  const game = new ClimbGame({ rng: createRng(1), notify: (text) => notices.push(text) });
  build(game.rules);
  for (const index of [2, 4, 5]) land(game.rules, index);
  assert.deepEqual(notices, ["Kombo +16"]);
  assert.equal(game.score, 66);
  assert.equal(game.isOver, false);
});

test("the same seed and keys give the same game", () => {
  const play = () => {
    const game = new ClimbGame({ rng: createRng(9), notify() {} });
    for (let i = 0; i < 900; i++) {
      game.update(DT, input(["action", i % 100 < 50 ? "right" : "left"]));
    }
    const { x, y, camera } = game.rules;
    return [x, y, camera, game.score];
  };
  assert.deepEqual(play(), play());
});

test("draws only whole pixels, floor numbers every 10 floors", () => {
  const game = new ClimbGame({ rng: createRng(1), notify() {} });
  build(game.rules, { 9: { kind: "crumbling" }, 11: { kind: "moving", width: 64, maxX: 90 } });
  land(game.rules, 10);
  game.rules.vx = 250;
  game.rules.camera += 0.4;
  const rects = [];
  const texts = [];
  const g = {
    fillRect: (...rect) => rects.push(rect),
    strokeRect() {},
    fillText: (text) => texts.push(text),
  };
  game.draw(g, THEMES.light);
  assert.ok(rects.length > 0);
  assert.ok(rects.flat().every(Number.isInteger));
  assert.deepEqual(texts, ["10"]);
});

test("is in the game list", () => {
  assert.deepEqual(meta, { id: "climb", title: "Tırman" });
  assert.equal(games[2].meta, meta);
  assert.equal(games[2].Game, ClimbGame);
});
