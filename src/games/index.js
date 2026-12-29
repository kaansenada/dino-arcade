import { createDemo } from "./demo/demo.js";
import * as snake from "./snake/snake.js";

export const games = [
  { meta: snake.meta, Game: snake.SnakeGame },
  createDemo({ id: "demo-race", title: "Yarış", view: { width: 720, height: 320, fill: true } }),
  createDemo({ id: "demo-climb", title: "Tırman" }),
];
