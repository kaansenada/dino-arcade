import test from "node:test";
import assert from "node:assert/strict";
import { createRedirect, gameUrl, readTarget } from "../src/core/redirect.js";

const url = "https://a.test/x?y=1&z=2";
const base = { tabId: 1, frameId: 0, url };
const disconnected = { ...base, error: "net::ERR_INTERNET_DISCONNECTED" };
const unresolved = { ...base, error: "net::ERR_NAME_NOT_RESOLVED" };

function setup({ online = false, open = async () => {} } = {}) {
  const opened = [];
  const checks = [];
  const redirect = createRedirect({
    check: (...args) => {
      assert.deepEqual(args, []);
      return new Promise((resolve, reject) => {
        checks.push({ resolve, reject });
        if (online !== "pending") resolve(online);
      });
    },
    open: (tabId, target) => { opened.push([tabId, target]); return open(); },
  });
  return { redirect, opened, checks };
}

test("no network at all: opens the game without a check", async () => {
  const { redirect, opened, checks } = setup();
  await redirect.navigationFailed(disconnected);
  assert.deepEqual(opened, [[1, url]]);
  assert.equal(checks.length, 0);
});

test("unresolved name: opens the game only when the check says offline", async () => {
  const offline = setup({ online: false });
  await offline.redirect.navigationFailed(unresolved);
  assert.deepEqual(offline.opened, [[1, url]]);

  const online = setup({ online: true });
  await online.redirect.navigationFailed(unresolved);
  assert.deepEqual(online.opened, []);
  assert.equal(online.checks.length, 1);
});

for (const [name, change] of [
  ["net::ERR_ABORTED", { error: "net::ERR_ABORTED" }],
  ["net::ERR_CONNECTION_REFUSED", { error: "net::ERR_CONNECTION_REFUSED" }],
  ["a subframe", { frameId: 5 }],
  ["a chrome: page", { url: "chrome://settings" }],
  ["a file: page", { url: "file:///a" }],
  ["a prerendered page", { documentLifecycle: "prerender" }],
]) {
  test(`${name} is ignored: neither check nor open`, async () => {
    const { redirect, opened, checks } = setup();
    for (const failure of [disconnected, unresolved]) {
      await redirect.navigationFailed({ ...failure, ...change });
    }
    assert.deepEqual(opened, []);
    assert.equal(checks.length, 0);
  });
}

test("a newer navigation in the tab wins over a running check", async () => {
  const { redirect, opened, checks } = setup({ online: "pending" });
  const failed = redirect.navigationFailed(unresolved);
  redirect.navigationStarted({ tabId: 1, frameId: 0 });
  checks[0].resolve(false);
  await failed;
  assert.deepEqual(opened, []);
});

// Chrome reloads its own error page about 1 s after a failure and reports the
// failed reload as ERR_ABORTED.
test("Chrome reloading its error page does not cancel the check", async () => {
  const { redirect, opened, checks } = setup({ online: "pending" });
  const failed = redirect.navigationFailed(unresolved);
  redirect.navigationStarted(base);
  await redirect.navigationFailed({ ...base, error: "net::ERR_ABORTED" });
  checks[0].resolve(false);
  await failed;
  assert.equal(checks.length, 1);
  assert.deepEqual(opened, [[1, url]]);
});

test("a reload that succeeds during the check wins", async () => {
  const { redirect, opened, checks } = setup({ online: "pending" });
  const failed = redirect.navigationFailed(unresolved);
  redirect.navigationStarted(base);
  redirect.navigationCommitted(base);
  checks[0].resolve(false);
  await failed;
  assert.deepEqual(opened, []);
});

test("a commit in a subframe or another tab does not cancel the check", async () => {
  for (const change of [{ frameId: 5 }, { tabId: 2 }]) {
    const { redirect, opened, checks } = setup({ online: "pending" });
    const failed = redirect.navigationFailed(unresolved);
    redirect.navigationCommitted({ ...base, ...change });
    checks[0].resolve(false);
    await failed;
    assert.deepEqual(opened, [[1, url]]);
  }
});

for (const [name, started] of [
  ["another tab", { tabId: 2, frameId: 0 }],
  ["a subframe", { tabId: 1, frameId: 5 }],
  ["a prerender", { tabId: 1, frameId: 0, documentLifecycle: "prerender" }],
]) {
  test(`a navigation in ${name} does not cancel the check`, async () => {
    const { redirect, opened, checks } = setup({ online: "pending" });
    const failed = redirect.navigationFailed(unresolved);
    redirect.navigationStarted(started);
    checks[0].resolve(false);
    await failed;
    assert.deepEqual(opened, [[1, url]]);
  });
}

test("a new failure in the same tab gets its own check, the old one is dropped", async () => {
  const { redirect, opened, checks } = setup({ online: "pending" });
  const second = "https://b.test/";
  const first = redirect.navigationFailed(unresolved);
  redirect.navigationStarted({ tabId: 1, frameId: 0 });
  const next = redirect.navigationFailed({ ...unresolved, url: second });
  assert.equal(checks.length, 2);
  checks[0].resolve(false);
  await first;
  assert.deepEqual(opened, []);
  checks[1].resolve(false);
  await next;
  assert.deepEqual(opened, [[1, second]]);
});

test("open rejects or throws (tab closed): navigationFailed still resolves", async () => {
  for (const open of [
    () => Promise.reject(new Error("No tab with id: 1")),
    () => { throw new Error("No tab with id: 1"); },
  ]) {
    const { redirect, opened } = setup({ open });
    await redirect.navigationFailed(disconnected);
    await redirect.navigationFailed(unresolved);
    assert.equal(opened.length, 2);
  }
});

test("check rejects: the game is not opened and nothing surfaces", async () => {
  const { redirect, opened, checks } = setup({ online: "pending" });
  const failed = redirect.navigationFailed(unresolved);
  checks[0].reject(new Error("x"));
  await failed;
  assert.deepEqual(opened, []);
});

test("the target survives the round trip through the game address", () => {
  for (const target of [url, "http://a.test/?q=a+b%20c&target=x#part", "https://a.test/ş?q=ğ"]) {
    assert.equal(readTarget(new URL(gameUrl("https://p.test/index.html", target)).search), target);
  }
});

test("readTarget accepts only http and https", () => {
  assert.equal(readTarget("?target=javascript%3Aalert(1)"), null);
  assert.equal(readTarget("?target=%20JavaScript%3Aalert(1)"), null);
  assert.equal(readTarget("?target=nonsense"), null);
  assert.equal(readTarget("?target="), null);
  assert.equal(readTarget(""), null);
});
