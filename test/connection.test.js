import test from "node:test";
import assert from "node:assert/strict";
import { checkConnection, createWatch } from "../src/core/connection.js";

const never = () => new Promise(() => {});
const settle = () => new Promise((resolve) => setImmediate(resolve));

function deferred() {
  let resolve, reject;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

function watchWith(check, isOnline = () => true) {
  const changes = [];
  const watch = createWatch({ check, isOnline, onChange: (value) => changes.push(value) });
  return { watch, changes };
}

test("both addresses are requested with private, uncached options", async () => {
  const calls = [];
  await checkConnection(async (url, options) => { calls.push({ url, options }); });
  assert.deepEqual(calls.map((call) => call.url), [
    "https://www.gstatic.com/generate_204",
    "https://cp.cloudflare.com/generate_204",
  ]);
  for (const { options } of calls) {
    const { signal, ...rest } = options;
    assert.ok(signal instanceof AbortSignal);
    assert.deepEqual(rest, {
      mode: "no-cors",
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
  }
});

test("one address rejects, the other answers: true", async () => {
  for (const blocked of ["gstatic", "cloudflare"]) {
    const result = await checkConnection(async (url) => {
      if (url.includes(blocked)) throw new TypeError("Failed to fetch");
      return {};
    });
    assert.equal(result, true);
  }
});

test("one address answers while the other hangs: true, and the requests are aborted", async () => {
  const signals = [];
  const result = await checkConnection((url, { signal }) => {
    signals.push(signal);
    return url.includes("gstatic") ? never() : Promise.resolve({});
  });
  assert.equal(result, true);
  assert.deepEqual(signals.map((signal) => signal.aborted), [true, true]);
});

test("both addresses reject: false", async () => {
  assert.equal(await checkConnection(() => Promise.reject(new TypeError("Failed to fetch"))), false);
});

test("a fetch that throws synchronously counts as a failure", async () => {
  assert.equal(await checkConnection(() => { throw new TypeError("bad"); }), false);
});

test("neither address ever answers: false after 3 s, requests aborted", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const signals = [];
  let result;
  const done = checkConnection((url, { signal }) => { signals.push(signal); return never(); })
    .then((value) => { result = value; });
  t.mock.timers.tick(2999);
  await settle();
  assert.equal(result, undefined);
  t.mock.timers.tick(1);
  await done;
  assert.equal(result, false);
  assert.deepEqual(signals.map((signal) => signal.aborted), [true, true]);
});

test("the timer is cleared once the result is known", async (t) => {
  const clear = t.mock.method(globalThis, "clearTimeout");
  const set = t.mock.method(globalThis, "setTimeout");
  await checkConnection(async () => ({}));
  assert.equal(set.mock.callCount(), 1);
  assert.equal(clear.mock.calls[0].arguments[0], set.mock.calls[0].result);
});

test("the default fetch is called without a foreign receiver", async (t) => {
  const receivers = [];
  t.mock.method(globalThis, "fetch", async function () { receivers.push(this); });
  assert.equal(await checkConnection(), true);
  // Browsers throw "Illegal invocation" for any other receiver.
  assert.ok(receivers.every((self) => self === undefined || self === globalThis));
});

test("onChange fires only when the value changes", async () => {
  const { watch, changes } = watchWith(async () => true);
  await watch.poll();
  await watch.poll();
  assert.deepEqual(changes, [true]);
  watch.offline();
  watch.offline();
  assert.deepEqual(changes, [true, false]);
});

test("the watch starts from false", async () => {
  const { watch, changes } = watchWith(async () => false);
  await watch.poll();
  watch.offline();
  assert.deepEqual(changes, []);
});

test("isOnline false: check is not called", async () => {
  let online = true;
  let checks = 0;
  const { watch, changes } = watchWith(async () => { checks++; return true; }, () => online);
  await watch.poll();
  online = false;
  await watch.poll();
  assert.equal(checks, 1);
  assert.deepEqual(changes, [true, false]);
});

test("offline() while check is pending: onChange(true) never fires", async () => {
  const pending = deferred();
  const { watch, changes } = watchWith(() => pending.promise);
  const poll = watch.poll();
  watch.offline();
  pending.resolve(true);
  await poll;
  assert.deepEqual(changes, []);
});

test("an older poll result does not overwrite a newer one", async () => {
  const checks = [deferred(), deferred()];
  let next = 0;
  const { watch, changes } = watchWith(() => checks[next++].promise);
  const older = watch.poll();
  const newer = watch.poll();
  checks[1].resolve(true);
  await newer;
  checks[0].resolve(false);
  await older;
  assert.deepEqual(changes, [true]);
});

test("a check that rejects counts as offline", async () => {
  const { watch, changes } = watchWith(() => Promise.reject(new Error("x")));
  await watch.poll();
  assert.deepEqual(changes, []);
});
