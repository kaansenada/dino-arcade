import { createDemo } from "./demo/demo.js";

export const games = [
  createDemo({ id: "demo-snake", title: "Yılan" }),
  createDemo({ id: "demo-race", title: "Yarış", view: { width: 720, height: 320, fill: true } }),
  createDemo({ id: "demo-climb", title: "Tırman" }),
];
