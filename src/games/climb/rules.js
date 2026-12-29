import * as config from "./config.js";

// WHY: steps of 1/60 don't add up exactly
const EPSILON = 1e-6;
const { WIDTH, HEIGHT, DINO, FLOOR_GAP } = config;

const isRest = (index) => index % config.REST_EVERY === 0;
const isGone = (floor) => floor.age !== null && floor.age >= config.CRUMBLE_AFTER - EPSILON;

export function widthFor(index) {
  const grown = Math.min(1, index / config.HARDEST_FLOOR);
  return Math.round(config.START_WIDTH + (config.END_WIDTH - config.START_WIDTH) * grown);
}

export function specialShareFor(index) {
  if (index < config.FIRST_MOVING) return 0;
  const span = config.HARDEST_FLOOR - config.FIRST_MOVING;
  const grown = Math.min(1, (index - config.FIRST_MOVING) / span);
  return config.SPECIAL_START + (config.SPECIAL_END - config.SPECIAL_START) * grown;
}

export function scrollSpeedFor(seconds) {
  const rises = Math.floor((seconds + EPSILON) / config.SCROLL_GAIN_EVERY);
  return Math.min(config.SCROLL_MAX, config.SCROLL_START + rises * config.SCROLL_GAIN);
}

export class ClimbRules {
  floors = [];
  x = (WIDTH - DINO) / 2;
  y = 0;
  vx = 0;
  vy = 0;
  floor;
  camera = config.CAMERA_START;
  comboLeft = 0;
  over = false;

  #rng;
  #onCombo;
  #highest = 0;
  #lastLanded = 0;
  #comboPoints = 0;
  #comboJumps = 0;
  #comboFloors = 0;
  #jumpHeld = false;
  #scrolling = false;
  #scrollTime = 0;
  #restingOn = null;
  #highestRested = 0;

  constructor({ rng, onCombo = () => {} }) {
    this.#rng = rng;
    this.#onCombo = onCombo;
    this.#fillTower();
    this.floor = this.floors[0];
  }

  get score() {
    return this.#highest * config.FLOOR_POINTS + this.#comboPoints;
  }

  get scrollSpeed() {
    if (!this.#scrolling || this.#restingOn !== null) return 0;
    return scrollSpeedFor(this.#scrollTime);
  }

  update(dt, { run = 0, jump = false, down = false, drop = false } = {}) {
    if (this.over) return;
    this.#updateFloors(dt);
    this.#run(dt, run);
    if (this.floor) this.#leaveFloor(jump, drop);
    if (!this.floor) this.#fly(dt, jump, down);
    this.#updateCombo(dt);
    this.#moveCamera(dt);
    this.#fillTower();
    if (this.y + DINO <= this.camera) {
      this.#endCombo();
      this.over = true;
    }
  }

  #updateFloors(dt) {
    for (const floor of this.floors) {
      if (floor.kind === "moving") this.#moveFloor(floor, dt);
      if (floor.age === null) continue;
      floor.age += dt;
      if (floor.age >= config.CRUMBLE_AFTER + config.CRUMBLE_GONE - EPSILON) floor.age = null;
      else if (isGone(floor) && this.floor === floor) this.floor = null;
    }
  }

  #moveFloor(floor, dt) {
    const before = floor.x;
    floor.x += floor.dir * config.MOVE_SPEED * dt;
    if (floor.x >= floor.maxX) {
      floor.x = floor.maxX;
      floor.dir = -1;
    } else if (floor.x <= floor.minX) {
      floor.x = floor.minX;
      floor.dir = 1;
    }
    if (this.floor === floor) this.x += floor.x - before;
  }

  #run(dt, run) {
    const against = run !== 0 && this.vx * run < 0;
    if (this.floor && (run === 0 || against)) this.#slow(config.GROUND_BRAKE * dt);
    else if (run === 0) this.#slow(config.AIR_DRAG * dt);
    else {
      const speed = this.vx + run * config.RUN_ACCEL * dt;
      this.vx = Math.max(-config.MAX_RUN, Math.min(config.MAX_RUN, speed));
    }

    this.x += this.vx * dt;
    const inside = Math.max(0, Math.min(WIDTH - DINO, this.x));
    if (inside === this.x) return;
    const pushedByFloor = this.vx * (this.x - inside) <= 0;
    this.x = inside;
    if (pushedByFloor) return;
    const bounces = Math.abs(this.vx) >= config.BOUNCE_MIN;
    this.vx = bounces ? -this.vx * config.BOUNCE_KEEP : 0;
  }

  #slow(by) {
    this.vx = Math.sign(this.vx) * Math.max(0, Math.abs(this.vx) - by);
  }

  #leaveFloor(jump, drop) {
    if (drop && this.floor.index > 0) {
      this.y -= 1;
      this.vy = 0;
      this.floor = null;
    } else if (jump) {
      this.vy = config.JUMP_BASE + config.JUMP_PER_RUN * Math.abs(this.vx);
      this.#jumpHeld = true;
      this.floor = null;
    } else if (!this.#isOver(this.floor)) {
      this.vy = 0;
      this.floor = null;
    }
  }

  #isOver(floor) {
    return this.x + DINO > floor.x && this.x < floor.x + floor.width;
  }

  #fly(dt, jump, down) {
    if (this.vy <= 0) this.#jumpHeld = false;
    if (this.#jumpHeld && !jump) {
      this.vy *= config.JUMP_CUT;
      this.#jumpHeld = false;
    }
    const gravity = config.GRAVITY * (down ? config.FAST_FALL : 1);
    const before = this.y;
    this.y += this.vy * dt - (gravity * dt * dt) / 2;
    this.vy -= gravity * dt;
    if (this.vy > 0) return;
    const hit = this.floors.findLast((floor) => (
      floor.y <= before && floor.y >= this.y && !isGone(floor) && this.#isOver(floor)
    ));
    if (hit) this.#land(hit);
  }

  #land(floor) {
    const { index } = floor;
    this.floor = floor;
    this.y = floor.y;
    this.vy = 0;
    if (floor.kind === "crumbling") floor.age ??= 0;

    const rise = index - this.#lastLanded;
    this.#lastLanded = index;
    this.#highest = Math.max(this.#highest, index);
    if (rise >= config.COMBO_MIN_RISE) {
      this.#comboJumps++;
      this.#comboFloors += rise;
      this.comboLeft = config.COMBO_TIME;
    } else {
      this.#endCombo();
    }

    if (index >= config.SCROLL_FROM_FLOOR) this.#scrolling = true;
    if (index !== this.#restingOn) this.#restingOn = null;
    if (isRest(index) && index > this.#highestRested) {
      this.#highestRested = index;
      this.#restingOn = index;
    }
  }

  #updateCombo(dt) {
    if (this.comboLeft === 0) return;
    this.comboLeft -= dt;
    if (this.comboLeft <= EPSILON) this.#endCombo();
  }

  #endCombo() {
    if (this.#comboJumps >= config.COMBO_MIN_JUMPS) {
      const points = this.#comboFloors ** 2;
      this.#comboPoints += points;
      this.#onCombo(points);
      this.#scrolling = true;
    }
    this.#comboJumps = 0;
    this.#comboFloors = 0;
    this.comboLeft = 0;
  }

  #moveCamera(dt) {
    const speed = this.scrollSpeed;
    if (speed > 0) {
      this.camera += speed * dt;
      this.#scrollTime += dt;
    }
    const highestHead = HEIGHT * (1 - config.CAMERA_TOP_SHARE);
    this.camera = Math.max(this.camera, this.y + DINO - highestHead);
  }

  #fillTower() {
    const top = this.camera + HEIGHT + config.FLOORS_AHEAD * FLOOR_GAP;
    while (this.floors.length === 0 || this.floors.at(-1).y < top) this.#addFloor();
    const bottom = this.camera - config.FLOORS_BEHIND * FLOOR_GAP;
    while (this.floors[0].y < bottom) this.floors.shift();
  }

  #addFloor() {
    const below = this.floors.at(-1);
    const index = below ? below.index + 1 : 0;
    const base = { index, y: index * FLOOR_GAP, dir: 1, age: null };
    if (isRest(index)) {
      this.floors.push({ ...base, width: WIDTH, kind: "solid", x: 0, minX: 0, maxX: 0 });
      return;
    }

    const width = widthFor(index);
    const kind = this.#chooseKind(index, below);
    const lowest = Math.max(0, below.maxX - config.MAX_SIDE_GAP - width);
    const highest = Math.min(WIDTH - width, below.minX + below.width + config.MAX_SIDE_GAP);
    const range = kind === "moving" ? Math.min(config.MOVE_RANGE, highest - lowest) : 0;
    const minX = this.#randomBetween(lowest, highest - range);
    const maxX = minX + range;
    const x = this.#randomBetween(minX, maxX);
    if (range > 0 && this.#rng() < 0.5) base.dir = -1;
    this.floors.push({ ...base, width, kind, x, minX, maxX });
  }

  #chooseKind(index, below) {
    const share = specialShareFor(index);
    if (share === 0 || below.kind !== "solid") return "solid";
    // WHY: the floor after a special one is never special, so this chance must be higher
    if (this.#rng() >= share / (1 - share)) return "solid";
    if (index < config.FIRST_CRUMBLING) return "moving";
    return this.#rng() < 0.5 ? "moving" : "crumbling";
  }

  #randomBetween(low, high) {
    return low + Math.floor(this.#rng() * (high - low + 1));
  }
}
