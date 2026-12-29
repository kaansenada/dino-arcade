import { readFileSync, readdirSync } from "node:fs";
import { extname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const FOLDERS = ["src", "test", "tools"];
const TYPES = [".js", ".css", ".html"];
const MAX_PER_FILE = 2;
const MAX_LENGTH = 100;
const ALLOWED = /^\/\/ WHY: \S/;
const REGEX_BEFORE = /(^|[([{,;=:!&|?+\-*%<>~^}]|\b(return|typeof|case|in|of|await|yield))$/;

export function findComments(text, type = ".js") {
  if (type === ".css") return findBlocks(text, /\/\*[\s\S]*?(\*\/|$)|"[^"\n]*"|'[^'\n]*'/g, "/*");
  if (type === ".html") return findBlocks(text, /<!--[\s\S]*?(-->|$)/g, "<!--");
  return findInScript(text);
}

function findBlocks(text, pattern, opening) {
  return [...text.matchAll(pattern)]
    .filter(([match]) => match.startsWith(opening))
    .map((match) => ({ start: match.index, end: match.index + match[0].length }));
}

function findInScript(text) {
  const comments = [];
  const braces = [];
  let code = "";
  let i = 0;

  function skipTo(pattern) {
    pattern.lastIndex = i;
    const match = pattern.exec(text);
    i = match ? pattern.lastIndex : text.length;
    return match?.[0];
  }

  function skipTemplate() {
    if (skipTo(/(?:[^\\`$]|\\[\s\S]|\$(?!\{))*(`|\$\{)/y)?.endsWith("${")) {
      braces.push("template");
      code = "{";
    } else {
      code = "x";
    }
  }

  while (i < text.length) {
    const char = text[i];
    const pair = text.slice(i, i + 2);
    if (pair === "//" || pair === "/*") {
      const start = i;
      i += 2;
      if (pair === "//") skipTo(/[^\n\r]*/y);
      else skipTo(/[\s\S]*?\*\//y);
      comments.push({ start, end: i });
    } else if (char === '"' || char === "'") {
      skipTo(char === '"' ? /"(?:[^"\\\n]|\\[\s\S])*"/y : /'(?:[^'\\\n]|\\[\s\S])*'/y);
      code = "x";
    } else if (char === "`") {
      i++;
      skipTemplate();
    } else if (char === "/" && REGEX_BEFORE.test(code.trimEnd())) {
      skipTo(/\/(?:[^\\/[\n]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\/\w*/y);
      code = "x";
    } else {
      i++;
      if (char === "{") braces.push("block");
      if (char === "}" && braces.pop() === "template") skipTemplate();
      else code += char;
    }
  }
  return comments;
}

export function lintText(text, type = ".js") {
  const problems = [];
  let allowed = 0;
  for (const { start, end } of findComments(text, type)) {
    const line = text.slice(0, start).split("\n").length;
    const comment = text.slice(start, end);
    const before = text.slice(text.lastIndexOf("\n", start - 1) + 1, start);
    const report = (message) => problems.push({ line, message });
    if (!ALLOWED.test(comment)) report("comment is not allowed, let the code say it");
    else if (before.trim() !== "") report("a WHY comment needs its own line");
    else if (comment.length > MAX_LENGTH) report(`a WHY comment has at most ${MAX_LENGTH} characters`);
    else if (++allowed > MAX_PER_FILE) report(`at most ${MAX_PER_FILE} WHY comments in a file`);
  }
  return problems;
}

export function sourceFiles() {
  const inFolders = FOLDERS.flatMap((folder) => (
    readdirSync(join(ROOT, folder), { recursive: true }).map((name) => join(folder, name))
  ));
  return [...readdirSync(ROOT), ...inFolders]
    .filter((name) => TYPES.includes(extname(name)))
    .map((name) => name.replaceAll("\\", "/"));
}

export function lintProject() {
  return sourceFiles().flatMap((name) => (
    lintText(readFileSync(join(ROOT, name), "utf8"), extname(name))
      .map(({ line, message }) => `${name}:${line} ${message}`)
  ));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const problems = lintProject();
  for (const problem of problems) console.error(problem);
  if (problems.length > 0) process.exitCode = 1;
}
