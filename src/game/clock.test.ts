/** 0.1.227 shared visible-tab clock: next-delay math, the market chip at the last minute, and hidden-tab pause. */
import { afterEach, beforeEach, describe, mock, test } from "node:test";
import assert from "node:assert/strict";
import { createClock, nextDelay, visibleInterval } from "./clock.ts";
import { clock as mss } from "./nightMarket.ts";

const T0 = Date.UTC(2026, 11, 5, 21, 0, 0);

describe("nextDelay", () => {
  test("final minute: the next whole-second flip (1 s on the second)", () => {
    assert.equal(nextDelay([T0 + 45_000], T0), 1000);
    assert.equal(nextDelay([T0 + 60_000], T0), 1000);
    assert.equal(nextDelay([T0 + 45_500], T0), 500);
    assert.equal(nextDelay([T0 + 1], T0), 1);
  });
  test("far deadline: slower, at most one step", () => {
    assert.equal(nextDelay([T0 + 10 * 60_000], T0), 5000);
    assert.equal(nextDelay([T0 + 10 * 60_000 + 1200], T0), 1200);
    assert.equal(nextDelay([T0 + 10 * 60_000], T0, 30_000), 30_000);
    assert.equal(nextDelay([T0 + 14 * 60_000 + 30_000], T0, 60_000), 30_000);
  });
  test("never overshoots the final-minute boundary", () => {
    assert.equal(nextDelay([T0 + 62_000], T0), 2000);
    assert.equal(nextDelay([T0 + 70_000], T0, 30_000), 10_000);
    for (let left = 60_001; left < 200_000; left += 337) {
      for (const step of [5000, 30_000, 60_000]) {
        const d = nextDelay([T0 + left], T0, step)!;
        assert.ok(d > 0 && d <= step && left - d >= 60_000, `${left} ${step} → ${d}`);
      }
    }
  });
  test("soonest of several; past and missing deadlines need no timer", () => {
    assert.equal(nextDelay([T0 + 10 * 60_000, T0 + 30_000], T0), 1000);
    assert.equal(nextDelay(null, T0), null);
    assert.equal(nextDelay([], T0), null);
    assert.equal(nextDelay([T0 - 5, T0], T0), null);
    assert.equal(nextDelay([T0 + 9 * 60_000], T0, Infinity), 9 * 60_000);
  });
  test("an m:ss chip driven by it flips every second in the last minute and lands on 0:00", () => {
    const end = T0 + 3 * 60_000 + 250;
    let t = T0;
    const shown: string[] = [];
    for (let d = nextDelay([end], t); d != null; d = nextDelay([end], t)) {
      t += d;
      shown.push(mss(end - t));
    }
    const last = shown.slice(shown.indexOf("1:00"));
    assert.deepEqual(last, Array.from({ length: 61 }, (_, i) => mss((60 - i) * 1000)));
    assert.ok(shown.slice(0, shown.indexOf("1:00")).every((s) => Number(s.slice(-1)) % 5 === 0), "5 s steps before it");
  });
});

/** A fake page: document.hidden + visibilitychange, on node:test's fake timers. */
let doc: EventTarget & { hidden: boolean };
/** mock.timers moves Date to the end of a tick before running callbacks, so walk in small steps. */
const walk = (ms: number, by = 100) => {
  for (let i = 0; i < ms; i += by) mock.timers.tick(by);
};
const setHidden = (h: boolean) => {
  doc.hidden = h;
  doc.dispatchEvent(new Event("visibilitychange"));
};
beforeEach(() => {
  doc = Object.assign(new EventTarget(), { hidden: false });
  (globalThis as { document?: unknown }).document = doc;
  mock.timers.enable({ apis: ["setTimeout", "setInterval", "Date"], now: T0 });
});
afterEach(() => {
  mock.timers.reset();
  delete (globalThis as { document?: unknown }).document;
});

describe("createClock", () => {
  test("one timer, notifies only on a bucket change; none while hidden; catches up at once on return", () => {
    const c = createClock();
    const end = T0 + 2 * 60_000;
    const seen: number[] = [];
    const stop = c.watch(() => [end], 5000, (t) => seen.push(t));
    mock.timers.tick(4999);
    assert.deepEqual(seen, []);
    mock.timers.tick(1);
    assert.deepEqual(seen, [T0 + 5000]);
    walk(55_000);
    assert.equal(seen.length, 12, "every 5 s before the last minute");

    setHidden(true);
    assert.equal(c.armed(), false);
    walk(50_000);
    assert.equal(seen.length, 12, "nothing fires while hidden");

    setHidden(false);
    assert.equal(seen.at(-1), T0 + 110_000, "immediate catch-up to the wall clock");
    assert.equal(mss(end - seen.at(-1)!), "0:10");
    walk(1000);
    assert.equal(mss(end - seen.at(-1)!), "0:09");
    stop();
    assert.equal(c.armed(), false);
  });
  test("a return inside the same bucket re-renders nothing", () => {
    const c = createClock();
    const seen: number[] = [];
    c.watch(() => [T0 + 10 * 60_000], 60_000, (t) => seen.push(t));
    setHidden(true);
    mock.timers.tick(20_000);
    setHidden(false);
    assert.deepEqual(seen, []);
    assert.equal(c.armed(), true);
  });
});

describe("visibleInterval", () => {
  test("runs every ms while visible, stops hidden, resumes with one immediate call", () => {
    let n = 0;
    const stop = visibleInterval(() => n++, 1000);
    walk(3000);
    assert.equal(n, 3);
    setHidden(true);
    mock.timers.tick(10_000);
    assert.equal(n, 3);
    setHidden(false);
    assert.equal(n, 4);
    mock.timers.tick(1000);
    assert.equal(n, 5);
    stop();
    mock.timers.tick(5000);
    assert.equal(n, 5);
  });
  test("started hidden: nothing until visible", () => {
    doc.hidden = true;
    let n = 0;
    visibleInterval(() => n++, 500);
    mock.timers.tick(5000);
    assert.equal(n, 0);
    setHidden(false);
    assert.equal(n, 1);
  });
});
