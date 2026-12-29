const ACTIONS = new Map([
  ["KeyA", "left"], ["ArrowLeft", "left"],
  ["KeyD", "right"], ["ArrowRight", "right"],
  ["KeyW", "up"], ["ArrowUp", "up"],
  ["KeyS", "down"], ["ArrowDown", "down"],
  ["Space", "action"],
  ["KeyP", "pause"],
  ["Escape", "back"],
  ["Enter", "enter"],
  ["Digit1", "pick1"], ["Numpad1", "pick1"],
  ["Digit2", "pick2"], ["Numpad2", "pick2"],
  ["Digit3", "pick3"], ["Numpad3", "pick3"],
]);

export function actionFor(event) {
  // Ctrl+R, Ctrl+W and the like belong to the browser.
  if (event.ctrlKey || event.altKey || event.metaKey) return null;
  return ACTIONS.get(event.code) ?? null;
}

export function createInput() {
  const held = new Set();
  let queue = [];
  let pressed = null; // the press delivered to the current step

  return {
    keyDown(action, repeat) {
      held.add(action);
      if (!repeat) queue.push(action);
    },
    keyUp(action) {
      held.delete(action);
    },
    beginStep() {
      pressed = queue.shift() ?? null;
    },
    isDown: (action) => held.has(action),
    wasPressed: (action) => pressed === action,
    clear() {
      held.clear();
      queue = [];
      pressed = null;
    },
  };
}
