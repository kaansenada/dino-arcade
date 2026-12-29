import test from "node:test";
import assert from "node:assert/strict";
import { findComments, lintProject, lintText, sourceFiles } from "../tools/lint-comments.js";

const found = (text, type) => findComments(text, type).map(({ start, end }) => text.slice(start, end));

test("the project has no comments except a few important ones", () => {
  assert.ok(sourceFiles().includes("src/main.js"));
  assert.deepEqual(lintProject(), []);
});

test("ordinary comments are rejected in every file type", () => {
  assert.equal(lintText("// note\nlet a; // px\n/* b */").length, 3);
  assert.equal(lintText("a { /* b */ }", ".css").length, 1);
  assert.equal(lintText("<p></p><!-- b -->", ".html").length, 1);
});

test("a WHY comment is allowed on its own line, short and at most twice", () => {
  const why = "// WHY: Chrome does it\n";
  assert.deepEqual(lintText(why.repeat(2)), []);
  assert.equal(lintText(why.repeat(3)).length, 1);
  assert.equal(lintText(`let a; ${why}`).length, 1);
  assert.equal(lintText(`// WHY: ${"x".repeat(100)}`).length, 1);
  assert.equal(lintText("// WHY:").length, 1);
});

test("text that only looks like a comment is left alone", () => {
  for (const code of [
    '"https://a.test"', "'/* a */'", '"\\"// a"', "`// ${`/* ${a} */`} // b`",
    "x = /[/]\\/\\//;", "return /\\/*a/;", "a / b / c", "(a) / 2 / b",
  ]) assert.deepEqual(found(code), [], code);
});

test("comments are found after strings, templates, regexes and divisions", () => {
  for (const code of ['"a"', "`a${{ b: 1 }}c`", "x = /[/]/", "a / b", "(a) / 2", "`${a}`"]) {
    assert.deepEqual(found(`${code} // c`), ["// c"], code);
  }
});
