#!/usr/bin/env node
/**
 * 0.1.227 idle-HUD timer rate against a built preview: a guest at 390x844 on the map, idle. Counts setInterval +
 * setTimeout callbacks (and rAF frames) for one window visible, then one window with the tab faked hidden
 * (document.hidden / visibilityState overridden, visibilitychange dispatched), and reads animationPlayState of a few
 * always-on loops in each state. Prints JSON. Never signs in, never buys.
 *   node scripts/qa-timer-rate.mjs http://127.0.0.1:8732 [windowSec=60]
 * PLAYWRIGHT_IMPORT / CHROME_PATH as in vault-shots.mjs; TIMER_CITY picks the city (default chicago).
 */
const { chromium } = await import(process.env.PLAYWRIGHT_IMPORT ?? "playwright");
const [base = "http://127.0.0.1:8732", win = "60"] = process.argv.slice(2);
const WIN_MS = Number(win) * 1000;
const CITY = process.env.TIMER_CITY ?? "chicago";

function counter() {
  const n = { timeout: 0, interval: 0, raf: 0, by: {} };
  window.__timerCount = n;
  const st = window.setTimeout, si = window.setInterval, raf = window.requestAnimationFrame;
  const wrap = (kind, f, ms) => (typeof f === "function" ? function (...a) { n[kind]++; const k = `${kind}:${ms ?? 0}`; n.by[k] = (n.by[k] ?? 0) + 1; return f.apply(this, a); } : f);
  window.setTimeout = function (f, ms, ...a) { return st.call(this, wrap("timeout", f, ms), ms, ...a); };
  window.setInterval = function (f, ms, ...a) { return si.call(this, wrap("interval", f, ms), ms, ...a); };
  window.requestAnimationFrame = function (f) { return raf.call(this, wrap("raf", f)); };
  let fake = null;
  for (const [k, v] of [["hidden", () => fake ?? false], ["visibilityState", () => (fake ? "hidden" : "visible")]]) {
    const real = Object.getOwnPropertyDescriptor(Document.prototype, k);
    Object.defineProperty(document, k, { configurable: true, get: () => (fake == null ? real.get.call(document) : v()) });
  }
  window.__fakeHidden = (h) => { fake = h; document.dispatchEvent(new Event("visibilitychange")); };
}

/** Every infinite CSS loop on the page (elements and ::before/::after): "class::pseudo anim" → play state. */
function playStates() {
  const out = {};
  for (const e of document.querySelectorAll("*")) {
    for (const ps of [null, "::before", "::after"]) {
      const cs = getComputedStyle(e, ps);
      if (cs.animationName === "none" || !cs.animationIterationCount.includes("infinite")) continue;
      const k = `${String(e.className.baseVal ?? e.className).split(" ")[0] || e.tagName}${ps ?? ""} ${cs.animationName}`;
      out[k] = cs.animationPlayState;
    }
  }
  return out;
}

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: "block" });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.addInitScript(counter);
await page.addInitScript((save) => localStorage.setItem("keyline-save-v1", JSON.stringify(save)), { version: 2, cityId: CITY, howtoDone: true, tutorial: 4 });
await page.goto(`${base}/`, { waitUntil: "domcontentloaded" });
await page.waitForSelector(".city-blade:not([disabled])", { timeout: 120000 });
await page.click(".city-blade");
await page.waitForTimeout(1200);
const guest = page.getByRole("button", { name: "Continue as guest" });
if (await guest.count()) await guest.click();
await page.waitForSelector('[data-testid="hud-status"]', { timeout: 120000 });
for (const name of ["Not now", "Close", "Got it"]) {
  const b = page.getByRole("button", { name, exact: true });
  if (await b.count()) await b.first().click().catch(() => {});
}
await page.waitForTimeout(8000); // settle: streets, pins, first market paint

const chip = () => page.evaluate(() => document.querySelector('[data-testid="market-next"], [data-testid="market-chip"], [data-testid="market-hud"]')?.textContent ?? null);
const snap = () => page.evaluate(() => ({ ...window.__timerCount, by: { ...window.__timerCount.by }, at: Date.now() }));
const rate = (a, b) => {
  const min = (b.at - a.at) / 60000;
  const by = Object.entries(b.by).map(([k, v]) => [k, +((v - (a.by[k] ?? 0)) / min).toFixed(1)]).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1]).slice(0, 12);
  return { by: Object.fromEntries(by), timersPerMin: +((b.timeout + b.interval - a.timeout - a.interval) / min).toFixed(1), timeoutPerMin: +((b.timeout - a.timeout) / min).toFixed(1), intervalPerMin: +((b.interval - a.interval) / min).toFixed(1), rafPerMin: +((b.raf - a.raf) / min).toFixed(1) };
};

const out = { base, windowSec: WIN_MS / 1000, version: await page.evaluate(() => document.documentElement.innerHTML.match(/v0\.1\.\d+/)?.[0] ?? null) };
const v0 = await snap();
await page.waitForTimeout(WIN_MS);
const v1 = await snap();
out.visible = rate(v0, v1);
out.visibleLoops = await page.evaluate(playStates);
out.chipVisible = await chip();

await page.evaluate(() => window.__fakeHidden(true));
const h0 = await snap();
await page.waitForTimeout(WIN_MS);
const h1 = await snap();
out.hidden = rate(h0, h1);
out.hiddenLoops = await page.evaluate(playStates);
out.htmlDataHidden = await page.evaluate(() => document.documentElement.hasAttribute("data-hidden"));
out.chipStaleHidden = await chip();

await page.evaluate(() => window.__fakeHidden(false));
await page.waitForTimeout(50);
out.chipAfterResume = await chip();
out.wallClockAfterResume = await page.evaluate(() => {
  const ms = 15 * 60_000, t = Date.now(), into = t % ms, open = into < 10 * 60_000;
  const left = open ? 10 * 60_000 - into : ms - into;
  const s = Math.ceil(left / 1000);
  return `${open ? "closes" : "opens"} in ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
});
out.errors = errors;
console.log(JSON.stringify(out, null, 2));
await browser.close();
