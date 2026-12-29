import { STEP, createStepper } from "./core/loop.js";
import { createRng } from "./core/rng.js";
import { actionFor, createInput } from "./core/input.js";
import { createScores } from "./core/scores.js";
import { computeLayout } from "./core/layout.js";
import { THEMES } from "./core/theme.js";
import { Flow } from "./core/flow.js";
import { checkConnection, createWatch } from "./core/connection.js";
import { readTarget } from "./core/redirect.js";
import { games } from "./games/index.js";
import { strings } from "./strings.js";

const POLL_MS = 15_000;

const el = (id) => document.getElementById(id);
const canvas = el("field");
const g = canvas.getContext("2d");
const darkMode = matchMedia("(prefers-color-scheme: dark)");

const params = new URLSearchParams(location.search);
const target = readTarget(location.search);
const scores = createScores(() => localStorage);
const input = createInput();
const stepper = createStepper();
const flow = new Flow({
  games,
  scores,
  createRng: () => createRng(Math.floor(Math.random() * 2 ** 32)),
});

// ---- Screen ----

const pad = (score) => String(score).padStart(5, "0");

function setText(node, text) {
  if (node.textContent !== text) node.textContent = text;
}

const cards = games.map(({ meta }, index) => {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "card";
  card.tabIndex = -1; // the arrow keys move the selection
  const art = document.createElement("span");
  art.className = "art";
  const name = document.createElement("span");
  name.textContent = `${index + 1} ${meta.title}`;
  const record = document.createElement("span");
  card.append(art, name, record);
  card.addEventListener("click", () => {
    if (flow.state === "menu") flow.start(index);
    afterChange();
  });
  el("cards").append(card);
  return { card, record };
});

setText(el("menu-title"), target ? strings.offline : strings.appName);
setText(el("menu-hint"), strings.menuHint);
setText(el("return"), strings.online);

let layout;

function resize() {
  const ratio = devicePixelRatio;
  const width = Math.round(innerWidth * ratio);
  const height = Math.round(innerHeight * ratio);
  layout = computeLayout(width, height, flow.current?.meta.view);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;

  const css = document.documentElement.style;
  const set = (name, pixels) => css.setProperty(name, `${pixels / ratio}px`);
  const { hud, field, scale } = layout;
  set("--u", scale);
  set("--hud-x", hud.x);
  set("--hud-y", hud.y);
  set("--hud-w", hud.w);
  set("--hud-h", hud.h);
  set("--hud-right", width - hud.x - hud.w);
  set("--area-y", field.y);
  set("--area-h", field.h);
}

function drawField() {
  const theme = darkMode.matches ? THEMES.dark : THEMES.light;
  g.fillStyle = theme.background;
  g.fillRect(0, 0, canvas.width, canvas.height);
  if (!flow.current) return;

  const { field, scale, bleed } = layout;
  g.save();
  g.translate(field.x, field.y);
  g.scale(scale, scale);
  if (!flow.current.meta.view?.fill) {
    g.beginPath();
    g.rect(0, 0, field.w / scale, field.h / scale);
    g.clip();
  }
  g.view = bleed;
  flow.current.game.draw(g, theme);
  g.restore();
}

function resultText() {
  if (flow.result === "record") return strings.newRecord;
  if (flow.result === "tied") return strings.tiedRecord;
  if (flow.result === "none") return "";
  return strings.belowRecord(flow.result);
}

function drawPage() {
  const { state, current } = flow;

  el("menu").hidden = state !== "menu";
  if (state === "menu") {
    cards.forEach(({ card, record }, index) => {
      card.setAttribute("aria-current", String(index === flow.selected));
      setText(record, pad(scores.record(games[index].meta.id)));
    });
  }

  el("scores").hidden = !current;
  if (current) {
    setText(el("record"), `${strings.recordPrefix} ${pad(flow.record)}`);
    setText(el("score"), pad(current.game.score));
    el("score").classList.toggle("blink", flow.blinking && state === "playing");
  }
  el("return").hidden = !flow.canReturn;

  el("notice").hidden = !flow.notice || state !== "playing";
  setText(el("notice"), flow.notice ?? "");

  el("count").hidden = state !== "countdown";
  setText(el("count"), String(flow.count ?? ""));

  const over = state === "over";
  el("box").hidden = !over && state !== "paused";
  if (over || state === "paused") {
    setText(el("box-title"), over ? strings.gameOver : strings.paused);
    setText(el("box-score"), over ? String(current.game.score) : "");
    setText(el("box-result"), over ? resultText() : "");
    setText(el("box-hint"), over ? strings.overHint : strings.pausedHint);
    setText(el("box-return"), over && flow.canReturn ? strings.returnHint : "");
  }
}

// ---- Keys ----

let seenState = flow.state;
let seenGame = flow.current;

// Keys belong to the moment they were pressed in: a new screen starts clean.
// Only the end of the countdown keeps them, so a held key works at once.
function afterChange() {
  if (flow.state === seenState && flow.current === seenGame) return;
  const resumed = seenState === "countdown" && flow.state === "playing";
  if (!resumed) input.clear();
  if (flow.current !== seenGame) resize();
  seenState = flow.state;
  seenGame = flow.current;
}

const takesKeys = () => flow.state === "playing" || flow.state === "countdown";

addEventListener("keydown", (event) => {
  const action = actionFor(event);
  if (!action) return;
  event.preventDefault();
  const stateBefore = flow.state;
  if (takesKeys()) input.keyDown(action, event.repeat);
  if (!event.repeat) flow.press(action);
  if (flow.state !== stateBefore) afterChange();
});

addEventListener("keyup", (event) => {
  // Read the code alone: Ctrl may have gone down since the key was pressed.
  const action = actionFor({ code: event.code });
  if (action) input.keyUp(action);
});

function pause() {
  flow.pause();
  afterChange();
  input.clear();
}

addEventListener("blur", pause);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
addEventListener("pagehide", () => flow.save());
addEventListener("resize", resize);

// ---- Way back to the site ----

function goBack() {
  flow.save();
  location.replace(target);
}

if (target) {
  flow.onReturn = goBack;
  el("return").addEventListener("click", goBack);
  const watch = createWatch({
    check: checkConnection,
    isOnline: () => navigator.onLine,
    onChange(connected) {
      if (connected && !flow.started) goBack();
      else flow.canReturn = connected;
    },
  });
  addEventListener("online", () => watch.poll());
  addEventListener("offline", () => watch.offline());
  setInterval(() => watch.poll(), POLL_MS);
  watch.poll();
}

// ---- Loop ----

let last = performance.now();

function frame(now) {
  const steps = stepper.advance(Math.max(0, now - last) / 1000);
  last = now;
  for (let i = 0; i < steps; i++) {
    input.beginStep();
    flow.update(STEP, input);
    afterChange();
  }
  drawField();
  drawPage();
  requestAnimationFrame(frame);
}

const direct = games.findIndex(({ meta }) => meta.id === params.get("game"));
if (direct >= 0) flow.start(direct);
afterChange();
resize();
requestAnimationFrame(frame);
