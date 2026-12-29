import { SnakeRules } from "./rules.js";
import { drawSnake } from "./draw.js";

export const meta = { id: "snake", title: "Yılan" };

const TURNS = ["up", "down", "left", "right"];

export class SnakeGame {
  #rules;

  constructor({ rng }) {
    this.#rules = new SnakeRules({ rng });
  }

  update(dt, input) {
    for (const dir of TURNS) if (input.wasPressed(dir)) this.#rules.press(dir);
    this.#rules.update(dt);
  }

  draw(g, theme) {
    drawSnake(g, theme, this.#rules);
  }

  get score() {
    return this.#rules.score;
  }

  get isOver() {
    return this.#rules.over;
  }
}
