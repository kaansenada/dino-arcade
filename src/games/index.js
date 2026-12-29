import * as snake from "./snake/snake.js";
import * as race from "./race/race.js";
import * as climb from "./climb/climb.js";

export const games = [
  { meta: snake.meta, Game: snake.SnakeGame },
  { meta: race.meta, Game: race.RaceGame },
  { meta: climb.meta, Game: climb.ClimbGame },
];
