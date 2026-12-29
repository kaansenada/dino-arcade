import { drawPlaceholder } from "../../core/dino.js";
import { strings } from "../../strings.js";

const BOX = 32;
const SPEED = 120; // px per second
const DEFAULT_VIEW = { width: 320, height: 400 };
const EPSILON = 1e-6; // sixty steps of 1/60 don't add up to exactly 1

export function createDemo({ id, title, view }) {
  const meta = view ? { id, title, view } : { id, title };
  const { width, height } = view ?? DEFAULT_VIEW;

  class Game {
    #notify;
    #x = (width - BOX) / 2;
    #y = (height - BOX) / 2;
    #time = 0;

    constructor({ notify }) {
      this.#notify = notify;
    }

    update(dt, input) {
      const direction = (minus, plus) => Number(input.isDown(plus)) - Number(input.isDown(minus));
      this.#x += direction("left", "right") * SPEED * dt;
      this.#y += direction("up", "down") * SPEED * dt;
      this.#time += dt;
      if (input.wasPressed("action")) this.#notify(strings.demoNotice);
    }

    draw(g, theme) {
      drawPlaceholder(g, Math.round(this.#x), Math.round(this.#y), BOX, BOX, theme);
    }

    get score() {
      return Math.floor(this.#time + EPSILON) * 10;
    }

    get isOver() {
      return this.#x <= 0 || this.#y <= 0 || this.#x + BOX >= width || this.#y + BOX >= height;
    }
  }

  return { meta, Game };
}
