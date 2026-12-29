import { createDemo } from "./demo/demo.js";
import * as snake from "./snake/snake.js";
import * as race from "./race/race.js";

export const games = [
  { meta: snake.meta, Game: snake.SnakeGame },
  { meta: race.meta, Game: race.RaceGame },
  createDemo({ id: "demo-climb", title: "Tırman" }),
];
