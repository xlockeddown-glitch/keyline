/**
 * 0.1.227 one visible-tab clock for the HUD countdowns, plus a visible-only interval for everything else.
 *
 * A countdown shown as "m:ss" only needs a 1 s beat in its final minute; before that it steps in `step`-sized buckets
 * (5 s by default, 60 s for a "14 min" line) lined up on the final-minute boundary, so it can never skip it. One
 * shared timer serves every subscriber, wakes only for the next bucket edge, and notifies only the subscribers whose
 * bucket moved. A hidden tab runs no timer at all; coming back re-reads the wall clock at once.
 */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

export const FINAL_MS = 60_000;
export const STEP_MS = 5_000;
const MAX_DELAY = 2_147_483_647;

export type Deadlines = readonly number[] | null | undefined;
export type DeadlinesAt = (now: number) => Deadlines;

const hidden = () => typeof document !== "undefined" && document.hidden;

/** Which display bucket a deadline is in: whole seconds in the final minute, `step` buckets before it, 0 once passed. `step` Infinity = only the deadline itself counts. */
export function bucket(deadline: number, now: number, step = STEP_MS): number {
  const left = deadline - now;
  if (left <= 0) return 0;
  if (!Number.isFinite(step)) return 1;
  if (left <= FINAL_MS) return Math.ceil(left / 1000);
  return 60 + Math.ceil((left - FINAL_MS) / step);
}

/** Ms until the soonest bucket edge of any future deadline (≤ 1000 in a final minute, ≤ step before it, never past the final-minute edge); null = no timer needed. */
export function nextDelay(deadlines: Deadlines, now: number, step = STEP_MS): number | null {
  let best: number | null = null;
  for (const d of deadlines ?? []) {
    const left = d - now;
    if (left <= 0) continue;
    let wait: number;
    if (!Number.isFinite(step)) wait = left;
    else if (left <= FINAL_MS) wait = left - (Math.ceil(left / 1000) - 1) * 1000;
    else {
      const r = left - FINAL_MS;
      wait = r - (Math.ceil(r / step) - 1) * step;
    }
    if (best == null || wait < best) best = wait;
  }
  return best;
}

function keyOf(deadlines: Deadlines, now: number, step: number): string {
  return (deadlines ?? []).map((d) => `${d}:${bucket(d, now, step)}`).join(",");
}

type Sub = { at: DeadlinesAt; step: number; key: string; onChange: (now: number) => void };

/** The shared timer (one per app; tests make their own). */
export function createClock() {
  const subs = new Set<Sub>();
  let timer: ReturnType<typeof setTimeout> | null = null;
  let listening = false;
  const arm = () => {
    if (timer != null) clearTimeout(timer);
    timer = null;
    if (!subs.size || hidden()) return;
    const t = Date.now();
    let delay: number | null = null;
    for (const s of subs) {
      const d = nextDelay(s.at(t), t, s.step);
      if (d != null && (delay == null || d < delay)) delay = d;
    }
    if (delay != null) timer = setTimeout(tick, Math.min(delay, MAX_DELAY));
  };
  const check = (s: Sub, t: number) => {
    const k = keyOf(s.at(t), t, s.step);
    if (k === s.key) return;
    s.key = k;
    s.onChange(t);
  };
  function tick() {
    timer = null;
    const t = Date.now();
    for (const s of [...subs]) check(s, t);
    arm();
  }
  const onVis = () => (hidden() ? arm() : tick());
  return {
    /** Call `onChange(now)` whenever a deadline's bucket moves. `since` = the time the caller last showed. */
    watch(at: DeadlinesAt, step: number, onChange: (now: number) => void, since = Date.now()): () => void {
      const s: Sub = { at, step, onChange, key: keyOf(at(since), since, step) };
      subs.add(s);
      if (!listening && typeof document !== "undefined") {
        document.addEventListener("visibilitychange", onVis);
        listening = true;
      }
      if (!hidden()) check(s, Date.now());
      arm();
      return () => {
        subs.delete(s);
        if (!subs.size && listening) {
          document.removeEventListener("visibilitychange", onVis);
          listening = false;
        }
        arm();
      };
    },
    /** Tests: is a timer armed? */
    armed: () => timer != null,
  };
}

const shared = createClock();

/** Wall-clock now, re-rendered only when a deadline's display bucket moves. `at` must be stable (useCallback); null = never ticks. */
export function useNow(at: DeadlinesAt | null, step = STEP_MS): number {
  const [box] = useState(() => ({ now: Date.now() }));
  const subscribe = useCallback(
    (cb: () => void) =>
      at
        ? shared.watch(at, step, (t) => {
            box.now = t;
            cb();
          }, box.now)
        : () => {},
    [at, step, box],
  );
  return useSyncExternalStore(subscribe, () => box.now, () => box.now);
}

/** setInterval that only runs while the tab is visible; on coming back it runs `fn` once at once, then every `ms`. Returns the stop. */
export function visibleInterval(fn: () => void, ms: number): () => void {
  let id: ReturnType<typeof setInterval> | null = null;
  const start = () => {
    if (id == null && !hidden()) id = setInterval(fn, ms);
  };
  const stop = () => {
    if (id != null) clearInterval(id);
    id = null;
  };
  const onVis = () => {
    if (hidden()) stop();
    else if (id == null) {
      fn();
      start();
    }
  };
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVis);
  start();
  return () => {
    stop();
    if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVis);
  };
}

/** visibleInterval for a component; `fn` may change every render. */
export function useVisibleInterval(fn: () => void, ms: number, enabled = true): void {
  const ref = useRef(fn);
  useEffect(() => {
    ref.current = fn;
  });
  useEffect(() => (enabled ? visibleInterval(() => ref.current(), ms) : undefined), [ms, enabled]);
}

/** `html[data-hidden]` while the tab is hidden: styles.css pauses every CSS animation under it. */
export function hiddenFlag(): () => void {
  const sync = () => document.documentElement.toggleAttribute("data-hidden", document.hidden);
  sync();
  document.addEventListener("visibilitychange", sync);
  return () => document.removeEventListener("visibilitychange", sync);
}
