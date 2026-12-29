import * as config from "./config.js";

const DIRECTIONS = {
  up: { x: 0, y: -1, opposite: "down" },
  down: { x: 0, y: 1, opposite: "up" },
  left: { x: -1, y: 0, opposite: "right" },
  right: { x: 1, y: 0, opposite: "left" },
};
const EPSILON = 1e-6; // steps of 1/60 don't add up exactly

const same = (a, b) => a.x === b.x && a.y === b.y;

export class SnakeRules {
  herd = []; // { x, y, dir }, leader first; dir is the way the dino walked in
  fruit = null;
  bonus = null; // { x, y, age }
  score = 0;
  eaten = 0;
  over = false;

  #rng;
  #turns = [];
  #progress = 0; // part of the next move that has passed

  constructor({ rng, columns = config.COLUMNS, rows = config.ROWS }) {
    this.#rng = rng;
    this.columns = columns;
    this.rows = rows;
    const leaderX = Math.floor((columns + config.START_LENGTH) / 2) - 1;
    const y = Math.floor(rows / 2);
    for (let i = 0; i < config.START_LENGTH; i++) {
      this.herd.push({ x: leaderX - i, y, dir: "right" });
    }
    this.#placeFruit();
  }

  get speed() {
    return Math.min(config.MAX_SPEED, config.START_SPEED + this.eaten * config.SPEED_GAIN);
  }

  get nearFruit() {
    return this.#isNear(this.fruit) || (this.bonus !== null && this.#isNear(this.bonus));
  }

  press(dir) {
    if (this.#turns.length >= config.MAX_QUEUED_TURNS) return;
    const last = this.#turns.at(-1) ?? this.herd[0].dir;
    if (dir !== last && dir !== DIRECTIONS[last].opposite) this.#turns.push(dir);
  }

  update(dt) {
    if (this.over) return;
    this.age(dt);
    this.#progress += dt * this.speed;
    if (this.#progress < 1 - EPSILON) return;
    this.#progress = Math.max(0, this.#progress - 1);
    this.step();
  }

  age(dt) {
    if (!this.bonus) return;
    this.bonus.age += dt;
    if (this.bonus.age >= config.BONUS_LIFE - EPSILON) this.bonus = null;
  }

  // One move of the whole herd.
  step() {
    const [leader] = this.herd;
    const dir = this.#turns.shift() ?? leader.dir;
    const next = {
      x: (leader.x + DIRECTIONS[dir].x + this.columns) % this.columns,
      y: (leader.y + DIRECTIONS[dir].y + this.rows) % this.rows,
      dir,
    };
    const eats = same(next, this.fruit);
    // The tail leaves its cell in this same move, unless the herd grows.
    const staying = eats ? this.herd : this.herd.slice(0, -1);
    if (staying.some((dino) => same(dino, next))) {
      this.over = true;
      return;
    }
    this.herd = [next, ...staying];
    if (eats) this.#eatFruit();
    else if (this.bonus && same(next, this.bonus)) this.#eatBonus();
  }

  #eatFruit() {
    this.score += config.FRUIT_POINTS;
    this.eaten++;
    if (this.herd.length === this.columns * this.rows) {
      this.score += config.FILL_POINTS;
      this.herd.length = config.START_LENGTH;
    }
    this.#placeFruit();
    if (this.eaten % config.BONUS_EVERY === 0) this.#placeBonus();
  }

  #eatBonus() {
    const lost = Math.floor(this.bonus.age + EPSILON) * config.BONUS_LOSS;
    this.score += Math.max(config.BONUS_MIN, config.BONUS_POINTS - lost);
    this.bonus = null;
  }

  #placeFruit() {
    let cell = this.#emptyCell([...this.herd, this.bonus]);
    if (!cell) {
      cell = this.#emptyCell(this.herd); // the bonus has the last one
      this.bonus = null;
    }
    this.fruit = cell;
  }

  #placeBonus() {
    const cell = this.#emptyCell([...this.herd, this.fruit]);
    this.bonus = cell && { ...cell, age: 0 };
  }

  #emptyCell(taken) {
    const used = new Set(taken.filter(Boolean).map(({ x, y }) => y * this.columns + x));
    const free = [];
    for (let i = 0; i < this.columns * this.rows; i++) if (!used.has(i)) free.push(i);
    if (free.length === 0) return null;
    const index = free[Math.floor(this.#rng() * free.length)];
    return { x: index % this.columns, y: Math.floor(index / this.columns) };
  }

  #isNear(cell) {
    const [leader] = this.herd;
    const dx = Math.abs(leader.x - cell.x);
    const dy = Math.abs(leader.y - cell.y);
    const distance = Math.min(dx, this.columns - dx) + Math.min(dy, this.rows - dy);
    return distance <= config.MOUTH_RANGE;
  }
}
