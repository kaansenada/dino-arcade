import test from "node:test";
import assert from "node:assert/strict";
import { actionFor, createInput } from "../src/core/input.js";

const ev = (code, extra = {}) => ({ code, ctrlKey: false, altKey: false, metaKey: false, ...extra });

test("keys map to actions", () => {
  for (const [code, want] of [["KeyA","left"],["ArrowLeft","left"],["KeyD","right"],["ArrowRight","right"],
    ["KeyW","up"],["ArrowUp","up"],["KeyS","down"],["ArrowDown","down"],["Space","action"],["KeyP","pause"],
    ["Escape","back"],["Enter","enter"],["Digit1","pick1"],["Digit2","pick2"],["Numpad3","pick3"],["KeyQ",null]])
    assert.equal(actionFor(ev(code)), want);
});

test("browser shortcuts are left alone", () => {
  for (const code of ["KeyR", "KeyW", "KeyD"]) assert.equal(actionFor(ev(code, { ctrlKey: true })), null);
  for (const key of ["altKey", "metaKey"]) assert.equal(actionFor(ev("KeyD", { [key]: true })), null);
});

test("quick presses are delivered one per step, in order", () => {
  const i = createInput();
  i.keyDown("up", false); i.keyDown("left", false);
  i.beginStep(); assert.ok(i.wasPressed("up") && !i.wasPressed("left"));
  i.beginStep(); assert.ok(i.wasPressed("left") && !i.wasPressed("up"));
  i.beginStep(); assert.ok(!i.wasPressed("left") && i.isDown("left"));
});

test("a repeat holds but never presses", () => {
  const r = createInput();
  r.keyDown("right", true); r.beginStep();
  assert.ok(r.isDown("right") && !r.wasPressed("right"));
  r.clear(); assert.ok(!r.isDown("right"));
});

test("a tap released before the step still counts as a press", () => {
  const i = createInput();
  i.keyDown("up", false); i.keyUp("up"); i.beginStep();
  assert.ok(i.wasPressed("up") && !i.isDown("up"));
});

test("releasing one of two keys for the same action ends it", () => {
  const i = createInput();
  i.keyDown("up", false); i.keyDown("up", false); i.keyUp("up");
  assert.ok(!i.isDown("up"));
});

test("clear drops current and waiting presses", () => {
  const i = createInput();
  i.keyDown("up", false); i.keyDown("left", false); i.beginStep();
  i.clear(); assert.ok(!i.wasPressed("up"));
  i.beginStep(); assert.ok(!i.wasPressed("left"));
});
