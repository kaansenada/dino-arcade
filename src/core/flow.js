const LOCK_TIME = 0.5;
const COUNT_TIME = 0.5;
const BLINK_TIME = 1.5;
const NOTICE_TIME = 1;
const EPSILON = 1e-6; // steps of 1/60 don't add up exactly

function countDown(time, dt) {
  const left = time - dt;
  return left > EPSILON ? left : 0;
}

export class Flow {
  state = "menu";
  selected = 0;
  current = null;
  started = false;
  canReturn = false;
  record = 0;
  notice = null;
  count = null;
  result = null; // set on game over
  onReturn = () => {};

  #games;
  #scores;
  #createRng;
  #lockLeft = 0;
  #countLeft = 0;
  #blinkLeft = 0;
  #noticeLeft = 0;
  #hasBlinked = false;

  constructor({ games, scores, createRng }) {
    this.#games = games;
    this.#scores = scores;
    this.#createRng = createRng;
    const last = scores.lastGame();
    this.selected = Math.max(0, games.findIndex(({ meta }) => meta.id === last));
  }

  get blinking() {
    return this.#blinkLeft > 0;
  }

  press(action) {
    switch (this.state) {
      case "menu": return this.#pressInMenu(action);
      case "playing":
      case "countdown":
        if (action === "back" || action === "pause") this.pause();
        return;
      case "paused":
        if (action === "action" || action === "pause") this.#resume();
        else if (action === "back") this.#leave();
        return;
      case "over":
        if (this.#lockLeft > 0) return;
        if (action === "action") this.#begin(this.selected);
        else if (action === "back") this.#leave();
        else if (action === "enter" && this.canReturn) this.onReturn();
    }
  }

  start(index) {
    if (this.state === "menu" && this.#games[index]) this.#begin(index);
  }

  pause() {
    if (this.state !== "playing" && this.state !== "countdown") return;
    this.state = "paused";
    this.count = null;
  }

  update(dt, input) {
    switch (this.state) {
      case "countdown":
        this.#updateCountdown(dt);
        break;
      case "playing":
        // First, so that a notice sent in this step gets its full time.
        this.#updateEffects(dt);
        this.#updateGame(dt, input);
        break;
      case "over":
        this.#updateEffects(dt);
        this.#lockLeft = countDown(this.#lockLeft, dt);
    }
  }

  save() {
    if (this.current) this.#scores.save(this.current.meta.id, this.current.game.score);
  }

  #pressInMenu(action) {
    switch (action) {
      case "left":
        this.selected = Math.max(0, this.selected - 1);
        break;
      case "right":
        this.selected = Math.min(this.#games.length - 1, this.selected + 1);
        break;
      case "action": return this.start(this.selected);
      case "pick1": return this.start(0);
      case "pick2": return this.start(1);
      case "pick3": return this.start(2);
    }
  }

  #begin(index) {
    const { meta, Game } = this.#games[index];
    this.#clearEffects();
    this.#hasBlinked = false;
    this.result = null;
    this.selected = index;
    this.record = this.#scores.record(meta.id);
    this.#scores.setLastGame(meta.id);
    const notify = (text) => {
      this.notice = text;
      this.#noticeLeft = NOTICE_TIME;
    };
    this.current = { meta, game: new Game({ rng: this.#createRng(), notify }) };
    this.started = true;
    this.state = "playing";
  }

  #resume() {
    this.state = "countdown";
    this.count = 3;
    this.#countLeft = COUNT_TIME;
  }

  #leave() {
    this.save();
    this.#clearEffects();
    this.current = null;
    this.result = null;
    this.state = "menu";
  }

  #updateCountdown(dt) {
    this.#countLeft = countDown(this.#countLeft, dt);
    if (this.#countLeft > 0) return;
    if (this.count > 1) {
      this.count--;
      this.#countLeft = COUNT_TIME;
    } else {
      this.count = null;
      this.state = "playing";
    }
  }

  #updateGame(dt, input) {
    const { game } = this.current;
    game.update(dt, input);
    if (!this.#hasBlinked && this.record > 0 && game.score > this.record) {
      this.#hasBlinked = true;
      this.#blinkLeft = BLINK_TIME;
    }
    if (game.isOver) this.#finish(game.score);
  }

  #finish(score) {
    this.state = "over";
    this.#lockLeft = LOCK_TIME;
    if (score > this.record) this.result = "record";
    else if (score < this.record) this.result = this.record - score;
    else this.result = score > 0 ? "tied" : "none";
    this.save();
  }

  #updateEffects(dt) {
    this.#blinkLeft = countDown(this.#blinkLeft, dt);
    this.#noticeLeft = countDown(this.#noticeLeft, dt);
    if (this.#noticeLeft === 0) this.notice = null;
  }

  #clearEffects() {
    this.#blinkLeft = 0;
    this.#noticeLeft = 0;
    this.notice = null;
  }
}
