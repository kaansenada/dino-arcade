import * as config from "./config.js";
import { ClimbRules } from "./rules.js";
import { drawClimb } from "./draw.js";

export const meta = { id: "climb", title: "Tırman" };

export class ClimbGame {
  rules;

  constructor({ rng, notify }) {
    this.rules = new ClimbRules({ rng, onCombo: (points) => notify(config.comboNotice(points)) });
  }

  update(dt, input) {
    // WHY: a quick tap may be over before its step comes, so isDown alone misses it
    const active = (action) => input.isDown(action) || input.wasPressed(action);
    this.rules.update(dt, {
      run: Number(input.isDown("right")) - Number(input.isDown("left")),
      jump: active("action") || active("up"),
      down: input.isDown("down"),
      drop: input.wasPressed("down"),
    });
  }

  draw(g, theme) {
    drawClimb(g, theme, this.rules);
  }

  get score() {
    return this.rules.score;
  }

  get isOver() {
    return this.rules.over;
  }
}
