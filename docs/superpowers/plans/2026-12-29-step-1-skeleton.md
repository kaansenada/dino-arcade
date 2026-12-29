# Dino Arcade Step 1 (Skeleton) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A working Chrome extension that opens a three-card game menu when the internet drops, runs a simple test game in each card, keeps records, and returns to the site afterwards.

**Architecture:** Rules live in plain modules under `src/core/` with no DOM or `chrome` access, so `node --test` covers them. `src/main.js` connects them to the page: a canvas for the game field, ordinary HTML for menu, HUD and boxes (sharp text and clicks for free). `background.js` only passes Chrome events to `src/core/redirect.js`.

**Tech Stack:** Plain JavaScript ES modules, Canvas 2D, Manifest V3, Node's built-in test runner.

**Spec:** `docs/00-ana-tasarim.md` (step 1 of section 12). Race's full-window size comes from `docs/02-yaris.md`.

## Global Constraints

- No dependencies, image files, font files or sound files. Whole extension under 200 KB.
- Only permission: `webNavigation`. No `web_accessible_resources`.
- All visible text is Turkish and lives in `src/strings.js`.
- No character design: every dino is an empty box.
- Games never use `Math.random`, `localStorage`, `document` or `chrome`.
- Fixed step `1/60` s, at most `0.1` s of catch-up.
- Keys are read from `event.code`, never `event.key`.
- Colors: light `#ffffff` / `#535353` / `#b0b0b0`, dark `#202124` / `#d0d0d0` / `#6b6b6b`.
- Work on branch `adim-1-iskelet`. Commit messages in Turkish.

## Review Focus

1. The user opens another page while the connection check is still running: the game must not replace that page. (Task 5)
2. Ctrl+R, Ctrl+W, Ctrl+D and similar shortcuts: the browser must handle them, not the game. (Task 2)
3. Two quick key presses inside one slow frame: both must reach the game, in order. (Task 2)
4. `localStorage` holds garbage or throws: the game still runs and the record reads 0. (Task 2)
5. A closed tab, or a second tab with a higher record: no error, and the higher record is never overwritten. (Tasks 2 and 5)

## Files

| File | Responsibility |
|---|---|
| `package.json`, `LICENSE` | module type and test script; MIT text |
| `manifest.json`, `background.js` | extension entry; event wiring only |
| `index.html`, `style.css`, `src/main.js` | page, look, wiring of core to DOM |
| `src/strings.js` | Turkish texts |
| `src/core/rng.js`, `loop.js`, `input.js`, `scores.js` | seeded random, fixed steps, keys, records |
| `src/core/layout.js`, `theme.js`, `dino.js` | screen sizes, colors, placeholder box |
| `src/core/flow.js` | menu / countdown / playing / paused / over |
| `src/core/connection.js`, `redirect.js` | internet check, when to open the game |
| `src/games/index.js`, `src/games/demo/demo.js` | game list, test game |

---

### Task 1: Project base, random numbers and fixed steps

**Files:** Create `package.json`, `LICENSE`, `src/core/rng.js`, `src/core/loop.js`. Test `test/rng.test.js`, `test/loop.test.js`.

**Interfaces — Produces:**
- `createRng(seed: number): () => number` (0 inclusive to 1 exclusive; mulberry32)
- `STEP = 1/60`; `createStepper(): { advance(seconds: number): number, reset(): void }`, returning how many steps to run

- [ ] **Step 1:** Create branch `adim-1-iskelet`. Write `package.json` with `"name": "dino-arcade"`, `"private": true`, `"type": "module"`, `"license": "MIT"`, script `"test": "node --test"`. Write the standard MIT text to `LICENSE` with `Copyright (c) 2026 Dino Arcade`.
- [ ] **Step 2: Write the failing tests**

```js
// rng.test.js
const a = createRng(7), b = createRng(7), c = createRng(8);
const take = (r) => Array.from({ length: 100 }, r);
const xs = take(a);
assert.deepEqual(xs, take(b));
assert.notDeepEqual(xs, take(c));
assert.ok(xs.every((x) => x >= 0 && x < 1));

// loop.test.js, one test each
assert.equal(createStepper().advance(1 / 60), 1);
const s = createStepper();              // leftovers carry over
assert.equal(s.advance(1 / 120), 0);
assert.equal(s.advance(1 / 120), 1);
assert.equal(createStepper().advance(5), 6);   // 0.1 s cap
const t = createStepper(); let n = 0;   // 144 Hz for 10 s
for (let i = 0; i < 1440; i++) n += t.advance(1 / 144);
assert.ok(Math.abs(n - 600) <= 1);
```

- [ ] **Step 3:** Run `npm test`. Expected: FAIL, modules not found.
- [ ] **Step 4:** Implement both files. Compare the accumulator with a `1e-9` tolerance so rounding cannot drop a step.
- [ ] **Step 5:** Run `npm test`. Expected: PASS.
- [ ] **Step 6:** Commit: `Proje temelini, rng ve sabit adımı ekle`.

### Task 2: Keys and records

**Files:** Create `src/core/input.js`, `src/core/scores.js`. Test `test/input.test.js`, `test/scores.test.js`.

**Interfaces — Produces:**
- `actionFor(event: {code, ctrlKey, altKey, metaKey}): string | null`. Actions: `left right up down action pause back enter pick1 pick2 pick3`. `KeyP` is `pause`, `Escape` is `back`. Any of Ctrl/Alt/Meta gives `null`.
- `createInput(): { keyDown(action, repeat), keyUp(action), beginStep(), isDown(action), wasPressed(action), clear() }`. Presses wait in a queue; each `beginStep()` delivers one, so order survives. A repeat sets `isDown` but never queues a press.
- `createScores(getStorage: () => Storage): { record(id): number, save(id, score): void, lastGame(): string | null, setLastGame(id): void }`. Keys `rekor.<id>` and `sonOyun`.

- [ ] **Step 1: Write the failing tests**

```js
// input.test.js
const ev = (code, extra = {}) => ({ code, ctrlKey: false, altKey: false, metaKey: false, ...extra });
for (const [code, want] of [["KeyA","left"],["ArrowLeft","left"],["KeyD","right"],["ArrowRight","right"],
  ["KeyW","up"],["ArrowUp","up"],["KeyS","down"],["ArrowDown","down"],["Space","action"],["KeyP","pause"],
  ["Escape","back"],["Enter","enter"],["Digit1","pick1"],["Numpad3","pick3"],["KeyQ",null]])
  assert.equal(actionFor(ev(code)), want);
for (const code of ["KeyR", "KeyW", "KeyD"]) assert.equal(actionFor(ev(code, { ctrlKey: true })), null);

const i = createInput();                 // order is kept
i.keyDown("up", false); i.keyDown("left", false);
i.beginStep(); assert.ok(i.wasPressed("up") && !i.wasPressed("left"));
i.beginStep(); assert.ok(i.wasPressed("left") && !i.wasPressed("up"));
i.beginStep(); assert.ok(!i.wasPressed("left") && i.isDown("left"));

const r = createInput();                 // a repeat holds, never presses
r.keyDown("right", true); r.beginStep();
assert.ok(r.isDown("right") && !r.wasPressed("right"));
r.clear(); assert.ok(!r.isDown("right"));

// scores.test.js: fake(initial) is a Map-backed getItem/setItem object
const st = fake({}); const s = createScores(() => st);
s.save("snake", 50); s.save("snake", 30); assert.equal(s.record("snake"), 50);
st.setItem("rekor.snake", "90");         // another tab did better
s.save("snake", 70); assert.equal(s.record("snake"), 90);
for (const bad of ["abc", "-5", "NaN", ""])
  assert.equal(createScores(() => fake({ "rekor.snake": bad })).record("snake"), 0);
const broken = createScores(() => { throw new Error("blocked"); });
broken.save("snake", 10);                // remembered until the page closes
assert.equal(broken.record("snake"), 10);
```

- [ ] **Step 2:** Run `npm test`. Expected: the new files FAIL.
- [ ] **Step 3:** Implement both. `W`+`ArrowUp` share one action: releasing either ends it.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit: `Tuşları ve rekor kaydını ekle`.

### Task 3: Screen sizes and colors

**Files:** Create `src/core/layout.js`, `src/core/theme.js`, `src/core/dino.js`. Test `test/layout.test.js`.

**Interfaces — Produces:**
- `computeLayout(width, height, view?): { scale, hud: {x,y,w,h}, field: {x,y,w,h}, bleed: {left,right,top,bottom} }`. Input and rectangles are physical pixels; `bleed` is in game pixels. `view` is `{ width, height, fill: true }` or absent (320x400 fixed).
- `THEMES = { light, dark }`, each `{ background, ink, muted }`
- `drawPlaceholder(g, x, y, w, h, theme): void`, an outlined empty box

Rules. **Fixed:** scale is the largest whole number fitting 320x432, at least 1, centered; HUD is 32 game pixels tall, bleed is 0. **Fill:** block is `floor(min(width / 36, height / 17.6))`, at least 1; scale is `block / 20`; HUD spans the window at the top with height `ceil(32 * scale)`; the field sits at the right edge, so spare width lands behind the dino, and is centered in the height below the HUD.

- [ ] **Step 1: Write the failing tests**

```js
const race = { width: 720, height: 320, fill: true };
let l = computeLayout(1920, 950);
assert.equal(l.scale, 2);
assert.deepEqual(l.hud, { x: 640, y: 43, w: 640, h: 64 });
assert.deepEqual(l.field, { x: 640, y: 107, w: 640, h: 800 });
assert.equal(computeLayout(1920, 917).scale, 2);  // 1536x734 at 125%
assert.equal(computeLayout(300, 300).scale, 1);

l = computeLayout(1920, 950, race);
assert.equal(l.scale, 53 / 20);
assert.deepEqual(l.hud, { x: 0, y: 0, w: 1920, h: 85 });
assert.deepEqual(l.field, { x: 12, y: 93, w: 1908, h: 848 });
for (const [w, h] of [[800, 900], [1920, 950], [3440, 1300]]) {
  const { scale, field, bleed } = computeLayout(w, h, race);
  assert.ok(Number.isInteger(Math.round(scale * 20 * 1e6) / 1e6)); // sharp blocks
  assert.equal(field.x + field.w, w);                              // spare width on the left
  assert.equal(bleed.right, 0);
  assert.ok(Math.abs(bleed.left * scale - field.x) < 1e-6);
  assert.ok(Math.abs((field.y + field.h) + bleed.bottom * scale - h) < 1e-6);
}
```

- [ ] **Step 2:** Run `npm test`. Expected: layout FAILS.
- [ ] **Step 3:** Implement the three files with the palette from Global Constraints. Round rectangle edges to whole pixels.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit: `Ekran ölçekleme ve temayı ekle`.

### Task 4: Test game and screen flow

**Files:** Create `src/games/demo/demo.js`, `src/games/index.js`, `src/core/flow.js`, `src/strings.js`. Test `test/demo.test.js`, `test/flow.test.js`.

**Interfaces**
- Consumes: `createScores` (Task 2), `drawPlaceholder` (Task 3).
- Produces: `createDemo({ id, title, view? }): { meta, Game }`. `Game` follows the spec's interface: `constructor({ rng, notify })`, `update(dt, input)`, `draw(g, theme)`, `score`, `isOver`.
- Produces: `games: Array<{ meta, Game }>`, in order `demo-snake` "Yılan", `demo-race` "Yarış" (view `{ width: 720, height: 320, fill: true }`), `demo-climb` "Tırman". The `demo-` ids keep test records away from real ones. Steps 2–4 each replace one line.
- Produces: `class Flow`, constructed with `{ games, scores, createRng: () => rng }`:
  - `state`: `"menu" | "countdown" | "playing" | "paused" | "over"`; `selected: number`; `current: { meta, game } | null`
  - `press(action)`, `start(index)`, `pause()`, `update(dt, input)`, `save()`
  - `started: boolean` (any game started in this tab), `canReturn: boolean` (set by `main.js`)
  - `record: number` (before this game), `blinking: boolean`, `notice: string | null`, `count: 3 | 2 | 1 | null`
  - `result: "record" | "tied" | "none" | number` (number = points below the record)
  - `onReturn: () => void` callback

**Test game:** a 32x32 box starts in the center and moves 120 px/s with the direction keys. Score is 10 per full second. Space calls `notify("Deneme")`. Touching any edge ends the game. It uses `meta.view` size when present.

- [ ] **Step 1: Write the failing tests** (demo: two games with the same input give the same score; holding `left` ends the game; score never falls). For the flow, use a stub game whose `score` and `isOver` the test sets, and one test per line:

```js
// menu
right from index 0 -> selected 1; right at 2 -> stays 2; left at 0 -> stays 0
pick3 -> state "playing", current.meta is games[2], scores.lastGame() is its id
new Flow with lastGame of games[1] -> selected 1; unknown lastGame -> selected 0
// pause
playing + pause() -> "paused"; game.update is not called while paused
playing + "back" -> "paused"; paused + "back" -> "menu"
paused + "action" -> "countdown" with count 3; after 0.5 s 2; after 1.0 s 1; after 1.5 s "playing"
countdown + pause() -> "paused"; menu + pause() -> "menu"
// over
isOver -> "over"; "action" after 0.4 s ignored; after 0.5 s -> "playing" with a new game object
"back" when over: ignored before 0.5 s, then -> "menu"
"enter" while playing never calls onReturn
"enter" when over: calls onReturn only after 0.5 s and only if canReturn
// record
record 100, score 101 -> blinking for 1.5 s, once per game; record 0 -> never blinks
score 80 -> result 20; score 100 -> "tied"; score 101 -> "record"; score 0 with record 0 -> "none"
record is saved on over, on leaving to the menu, and by save()
// other
notify("x") -> notice "x", null after 1 s of play
started is false in the menu, true after start, still true back in the menu
```

- [ ] **Step 2:** Run `npm test`. Expected: the new files FAIL.
- [ ] **Step 3:** Write `src/strings.js` with these exact texts: `İnternet yok`, `Dino Arcade`, `A/D seç, Space başlat`, `Oyun bitti`, `Yeni rekor`, `Rekora {n} kaldı`, `Rekora eşit`, `Space tekrar, Esc menü`, `Duraklatıldı`, `Space devam, Esc menü`, `Bağlantı geldi`, `Enter: siteye dön`, HUD prefix `R`.
- [ ] **Step 4:** Implement the demo, game list and `Flow`. `P` while paused also resumes.
- [ ] **Step 5:** Run `npm test`. Expected: PASS.
- [ ] **Step 6:** Commit: `Deneme oyununu ve ekran akışını ekle`.

### Task 5: When to open the game, and the internet check

**Files:** Create `src/core/connection.js`, `src/core/redirect.js`, `manifest.json`, `background.js`. Test `test/connection.test.js`, `test/redirect.test.js`.

**Interfaces — Produces:**
- `checkConnection(fetchFn = fetch): Promise<boolean>`. Requests `https://www.gstatic.com/generate_204` and `https://cp.cloudflare.com/generate_204` together with `{ mode: "no-cors", cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer" }`; true as soon as one answers, false when both fail or after 3 s. Two addresses, so one being blocked does not look like an outage.
- `createWatch({ check, isOnline, onChange }): { poll(): Promise<void>, offline(): void }`. Calls `onChange(boolean)` only when the value changes, starting from false. Skips `check` when `isOnline()` is false. An `offline()` during a running check wins over its result.
- `readTarget(search: string): string | null`, `gameUrl(pageUrl: string, target: string): string`. Only `http:` and `https:` are accepted.
- `createRedirect({ check, open }): { navigationStarted(details), navigationFailed(details): Promise<void> }`. `open(tabId, target)` opens the game.

- [ ] **Step 1: Write the failing tests**

```js
// redirect.test.js, base = { tabId: 1, frameId: 0, url: "https://a.test/x?y=1&z=2" }
ERR_INTERNET_DISCONNECTED -> open(1, url), check not called
ERR_NAME_NOT_RESOLVED, check false -> open called; check true -> not called
net::ERR_ABORTED, ERR_CONNECTION_REFUSED -> neither check nor open
frameId 5 -> ignored; url "chrome://settings" or "file:///a" -> ignored
documentLifecycle "prerender" -> ignored
check pending, navigationStarted({ tabId: 1, frameId: 0 }), check resolves false -> not opened
same, but the new navigation is in tab 2, or has frameId 5 -> opened
open rejects (tab closed) -> navigationFailed still resolves
readTarget(new URL(gameUrl("https://p.test/index.html", url)).search) === url
readTarget("?target=javascript%3Aalert(1)") === null; readTarget("") === null

// connection.test.js
one address rejects, the other answers -> true; both reject -> false
neither ever answers -> false after 3 s (use node:test mock timers)
poll true, true -> onChange(true) once; then offline() -> onChange(false)
isOnline false -> check not called
offline() while check is pending -> onChange(true) never fires
```

- [ ] **Step 2:** Run `npm test`. Expected: the new files FAIL.
- [ ] **Step 3:** Implement both modules.
- [ ] **Step 4:** Write `manifest.json`: version 3, name `Dino Arcade`, version `0.1.0`, description `İnternet kopunca üç küçük dino oyunu.`, permissions `["webNavigation"]`, background `{ "service_worker": "background.js", "type": "module" }`. Write `background.js`: register `onBeforeNavigate` and `onErrorOccurred` at top level; `open` is `chrome.tabs.update(tabId, { url: gameUrl(chrome.runtime.getURL("index.html"), target) })`.
- [ ] **Step 5:** Run `npm test`. Expected: PASS.
- [ ] **Step 6:** Commit: `Bağlantı denetimini ve eklenti yönlendirmesini ekle`.

### Task 6: The page

**Files:** Create `index.html`, `style.css`, `src/main.js`, `.claude/launch.json` (local server for the preview).

**Interfaces — Consumes:** everything above. Produces nothing for later tasks.

- [ ] **Step 1:** Build `index.html` and `style.css`: one full-window canvas; above it the menu (title, three card buttons with empty box, number, name and 5-digit record, hint line), the HUD (left: underlined `Bağlantı geldi` button; right: muted record, then score), the notice line and one shared box for pause and game over. Sizes follow a `--scale` variable set from the layout. System monospace font. No inline scripts, because extension pages block them. The menu title is `İnternet yok` when there is a target address, otherwise `Dino Arcade`.
- [ ] **Step 2:** Write `src/main.js`:
  - Canvas size is window size times `devicePixelRatio`; recompute on resize. Use the game's `view` during a game, the fixed area in the menu.
  - Before `draw`, move and scale the context to the field and set `g.view = bleed`. Fixed games are clipped to the field; full-window games are not.
  - While `state` is `playing`, feed keys to the game input; always send new (non-repeat) presses to `flow.press`. Call `preventDefault` for every key with an action. Clear input whenever the state changes.
  - Window `blur` and a hidden page call `flow.pause()`. `pagehide` calls `flow.save()`.
  - `?game=<id>` starts that game directly; an unknown id shows the menu.
  - With a target address only: poll the connection at load, on `online`, and every 15 s; `offline` calls `watch.offline()`. When connected and `flow.started` is false, `location.replace(target)`. Otherwise show `Bağlantı geldi` and set `flow.canReturn`.
- [ ] **Step 3:** Run `npm test`. Expected: PASS.
- [ ] **Step 4:** Check in the browser preview, with screenshots, in light and dark and at 1920x950, 1366x640 and 800x900:
  - Menu: keys, mouse, 1/2/3, last game selected after a reload
  - Yarış fills the window without empty borders; the other two stay in the fixed area
  - Pause, 3-2-1, game over, record blink, record kept after a reload
  - `?target=https%3A%2F%2Fexample.com`: returns by itself from the menu; after a game has started it only shows `Bağlantı geldi`
  - `?game=demo-race` and `?game=nope`; no console errors
- [ ] **Step 5:** Commit: `Menü, HUD ve oyun sayfasını ekle`.

### Task 7: Real outage test

Needs the project owner: loading the extension and cutting the connection happen on their computer.

- [ ] **Step 1:** The owner loads the folder at `chrome://extensions` (Developer mode, Load unpacked). Expected: no errors on the card.
- [ ] **Step 2:** The owner goes through this list and reports each result:

| Situation | Expected |
|---|---|
| Wi-Fi off, open a site | Menu opens |
| Wi-Fi on, router's internet cable out, open a site | Menu opens within about 3 s |
| Internet on, open `https://yok-boyle-bir-site-123.com` | Chrome's normal error page, no game |
| Wi-Fi off, open links in background tabs | Each shows the menu |
| Internet returns, no game started | Tabs return to their sites |
| Internet returns during a game | Game continues, `Bağlantı geldi` appears, clicking it opens the site |
| Wi-Fi off, press Back on the game page | Note what happens |

- [ ] **Step 3:** Fix what failed, each with a test where the cause is in `src/core/`. If Back traps the user, bring the options to the owner instead of choosing one.
- [ ] **Step 4:** Check the packed size: tracked files outside `docs/` and `test/` total under 200 KB.
- [ ] **Step 5:** In `docs/00-ana-tasarim.md` section 8, record the two check addresses, the 3 s limit and the 15 s interval. Commit: `1. adımı tamamla`.
