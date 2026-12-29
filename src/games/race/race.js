import * as config from "./config.js";
import { RaceRules } from "./rules.js";
import { drawRace } from "./draw.js";

export const meta = {
  id: "race",
  title: "Yarış",
  view: { width: config.COLUMNS * config.BLOCK, height: config.ROWS * config.BLOCK, fill: true },
};

const EPSILON = 1e-6; // steps of 1/60 don't add up exactly
const BLINK_TIME = config.CRASH_TIME / config.CRASH_BLINKS;

export class RaceGame {
  rules;
  #crashAge = 0; // seconds

  constructor({ rng, notify }) {
    this.rules = new RaceRules({ rng, onCloseCall: () => notify(config.CLOSE_NOTICE) });
  }

  update(dt, input) {
    if (this.rules.crashed) {
      this.#crashAge += dt;
      return;
    }
    if (input.wasPressed("up")) this.rules.move(-1);
    if (input.wasPressed("down")) this.rules.move(1);
    this.rules.update(dt, input.isDown("right") || input.isDown("action"));
  }

  draw(g, theme) {
    // Each blink is a hidden half, then a visible half.
    const hidden = this.rules.crashed && !this.isOver
      && (this.#crashAge + EPSILON) % BLINK_TIME < BLINK_TIME / 2;
    drawRace(g, theme, this.rules, { dinoVisible: !hidden });
  }

  get score() {
    return this.rules.score;
  }

  get isOver() {
    return this.#crashAge >= config.CRASH_TIME - EPSILON;
  }
}
