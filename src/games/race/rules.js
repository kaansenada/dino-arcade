import * as config from "./config.js";

const EPSILON = 1e-6; // steps of 1/60 don't add up exactly
const DINO_FRONT = config.DINO_COLUMN + config.LENGTH - 1;

// Speed while wave number `index` is the next one to pass.
export function speedFor(index) {
  return Math.min(config.MAX_SPEED, config.START_SPEED + index * config.SPEED_GAIN);
}

export function gapFor(speed) {
  return Math.max(config.MIN_GAP, Math.ceil(config.GAP_BASE + config.GAP_GAIN * speed));
}

export class RaceRules {
  lane = 1; // 0 is the top one
  waves = []; // { index, column, blocked, passed, closeCall }, nearest first
  distance = 0; // columns
  passed = 0;
  score = 0;
  crashed = false;

  #rng;
  #onCloseCall;
  #progress = 0; // part of the next column that has passed
  #time = 0; // seconds
  #fullGas = true; // gas has been down since the last wave was passed
  #onlyOpen = null; // the single open lane of the newest wave
  #onlyOpenCount = 0;

  constructor({ rng, onCloseCall = () => {} }) {
    this.#rng = rng;
    this.#onCloseCall = onCloseCall;
    this.#addWave(0, config.COLUMNS);
  }

  get speed() {
    return speedFor(this.passed);
  }

  // -1 is up, 1 is down.
  move(by) {
    const to = this.lane + by;
    if (this.crashed || to < 0 || to >= config.LANES) return;
    const next = this.waves.find((wave) => !wave.passed);
    const free = next.column - DINO_FRONT - 1;
    const escapes = free >= 0 && free <= config.CLOSE_RANGE
      && next.blocked.includes(this.lane) && !next.blocked.includes(to);
    this.lane = to;
    this.#checkCrash();
    if (!escapes || next.closeCall) return;
    next.closeCall = true;
    this.score += config.CLOSE_POINTS;
    this.#onCloseCall();
  }

  update(dt, gas) {
    if (this.crashed) return;
    this.#time += dt;
    if (!gas && this.#time > config.GAS_GRACE + EPSILON) this.#fullGas = false;
    this.#progress += dt * this.speed * (gas ? config.GAS : 1);
    // Column by column, so that no speed can jump through an obstacle.
    while (this.#progress >= 1 - EPSILON && !this.crashed) {
      this.#progress = Math.max(0, this.#progress - 1);
      this.step(gas);
    }
  }

  // The road moves by one column.
  step(gas = false) {
    this.distance++;
    for (const wave of this.waves) wave.column--;
    this.#checkCrash();
    if (this.crashed) return;
    const next = this.waves.find((wave) => !wave.passed);
    if (next.column + config.LENGTH <= config.DINO_COLUMN) this.#pass(next, gas);
    if (this.waves[0].column < -config.KEEP_BEHIND) this.waves.shift();
    this.#fillRoad();
  }

  #pass(wave, gas) {
    wave.passed = true;
    this.passed++;
    this.score += this.#fullGas ? config.GAS_WAVE_POINTS : config.WAVE_POINTS;
    this.#fullGas = gas;
  }

  #checkCrash() {
    this.crashed = this.waves.some(({ column, blocked }) => (
      column <= DINO_FRONT
      && column + config.LENGTH > config.DINO_COLUMN
      && blocked.includes(this.lane)
    ));
  }

  #fillRoad() {
    const { index, column } = this.waves.at(-1);
    const nextColumn = column + config.LENGTH + gapFor(speedFor(index + 1));
    if (nextColumn <= config.COLUMNS) this.#addWave(index + 1, nextColumn);
  }

  #addWave(index, column) {
    const blocked = this.#chooseBlocked(index);
    this.waves.push({ index, column, blocked, passed: false, closeCall: false });
  }

  #chooseBlocked(index) {
    const lanes = Array.from({ length: config.LANES }, (_, lane) => lane);
    const grown = Math.min(1, index / config.DOUBLE_WAVES);
    const share = config.DOUBLE_START + (config.DOUBLE_END - config.DOUBLE_START) * grown;
    if (this.#rng() >= share) {
      this.#onlyOpen = null;
      return [this.#pick(lanes)];
    }
    const worn = this.#onlyOpen !== null && this.#onlyOpenCount >= config.MAX_SAME_OPEN;
    const open = this.#pick(worn ? lanes.filter((lane) => lane !== this.#onlyOpen) : lanes);
    this.#onlyOpenCount = open === this.#onlyOpen ? this.#onlyOpenCount + 1 : 1;
    this.#onlyOpen = open;
    return lanes.filter((lane) => lane !== open);
  }

  #pick(list) {
    return list[Math.floor(this.#rng() * list.length)];
  }
}
