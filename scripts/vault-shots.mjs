#!/usr/bin/env node
/**
 * Painted vault QA against the RUNNING dev game: a guest on a local save at 390x844 @3x, service workers blocked.
 * Never signs in and never presses Buy / Pay / Claim. Three looks, each in a fresh context seeded through the save:
 * stock brass, a metal skin (copper) and a vault paint (violet, whose sprites arrive from the keyline-packs host as
 * blob: URLs). Per look: a map shot, the nearest vault's card (key "e") and a shot of it, and DOM checks on the pins
 * and the card hero. Writes summary.json, prints PASS/FAIL per look, exits 1 on any FAIL.
 *   node scripts/vault-shots.mjs http://127.0.0.1:8523 shots/vaults
 * VAULT_CITY picks the city (default chicago, vaults near the start). PLAYWRIGHT_IMPORT overrides the module path and
 * CHROME_PATH the browser binary, for a box without Playwright's own browsers.
 */
import { mkdirSync, writeFileSync } from "node:fs";

const { chromium } = await import(process.env.PLAYWRIGHT_IMPORT ?? "playwright");
const [base = "http://127.0.0.1:8523", out = "shots/vaults"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const CITY = process.env.VAULT_CITY ?? "chicago";

const LOOKS = [
  { name: "stock", save: {}, src: (tier, src) => src.endsWith(`/sprites/vaults/${tier}.webp`) },
  {
    name: "copper",
    save: { wardrobe: { owned: ["copper"], paid: {}, coat: null, lantern: "copper", at: 1 } },
    src: (tier, src) => src.endsWith(`/sprites/vaults/copper/${tier}.webp`),
  },
  {
    name: "paint-violet",
    save: { paints: { coats: [], vaults: ["violet"], wornCoat: null, wornVault: "violet" } },
    src: (_tier, src) => src.startsWith("blob:"),
    blob: true,
  },
];

async function run(look) {
  const errors = [];
  const fails = [];
  const res = { look: look.name };
  let browser;
  try {
    browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, serviceWorkers: "block" });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(`pageerror ${e.message}`));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(`console ${m.text()}`);
    });
    await page.addInitScript((save) => localStorage.setItem("keyline-save-v1", JSON.stringify(save)), { version: 2, cityId: CITY, howtoDone: true, tutorial: 4, ...look.save });
    await page.goto(`${base}/`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector(".city-blade:not([disabled])", { timeout: 120000 });
    await page.click(".city-blade");
    const guest = page.getByRole("button", { name: "Continue as guest" });
    await page.waitForTimeout(1200);
    if (await guest.count()) await guest.click();
    await page.waitForSelector('[data-testid="hud-status"]', { timeout: 120000 });
    await page.waitForSelector(".painted-vault-pin .vault-sprite", { timeout: 60000 });
    for (const name of ["Not now", "Close", "Got it"]) {
      const b = page.getByRole("button", { name, exact: true });
      if (await b.count()) await b.first().click().catch(() => {});
    }
    if (look.blob) {
      // Every street vault pin's sprite, not just one: a slow paint can still be stock otherwise.
      const sel = ".vault-pin:not(.hearth-pin, .comet-pin, .vault-hero) .vault-sprite";
      res.blob = await page
        .waitForFunction((s) => {
          const imgs = [...document.querySelectorAll(s)];
          return imgs.length > 0 && imgs.every((i) => i.getAttribute("src").startsWith("blob:"));
        }, sel, { timeout: 45000 })
        .then(() => true, () => false);
      if (!res.blob) {
        const stock = await page.evaluate((s) =>
          [...document.querySelectorAll(s)].filter((i) => !i.getAttribute("src").startsWith("blob:")).map((i) => i.getAttribute("src")), sel);
        fails.push(`paint sprites not all blob: URLs after 45 s; still stock: ${stock.join(", ") || "(no pins)"}`);
      }
    }
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/${look.name}-map.png` });

    // Every street vault pin: the painted wrapper, one sprite, no SVG; its src is this look's family.
    res.pins = await page.evaluate(() =>
      [...document.querySelectorAll(".vault-pin")]
        .filter((el) => !el.matches(".hearth-pin, .comet-pin, .vault-hero"))
        .map((el) => ({
          painted: el.matches(".painted-vault-pin"),
          imgs: el.querySelectorAll("img.vault-sprite").length,
          svg: el.querySelectorAll("svg").length,
          tier: [...el.classList].find((c) => c.startsWith("tier-"))?.slice(5),
          src: el.querySelector("img.vault-sprite")?.getAttribute("src") ?? "",
        })),
    );
    if (!res.pins.length) fails.push("no street vault pins on the map");
    for (const p of res.pins) {
      if (!p.painted || p.imgs !== 1 || p.svg) fails.push(`pin not painted-only: ${JSON.stringify(p)}`);
      else if (!look.src(p.tier, p.src)) fails.push(`pin src ${p.src} (tier ${p.tier}) is not ${look.name}`);
    }

    // The nearest vault's card: "e" opens it in reach (or walks there); fall back to the nearest street vault.
    await page.locator(".leaflet-container").first().focus().catch(() => {});
    await page.keyboard.press("e");
    res.opened = await page
      .waitForSelector('[data-testid="vault-hero-painted"]', { timeout: 20000 })
      .then(() => "e", () => null);
    if (!res.opened) {
      const msg = await page.evaluate(async () => {
        const g = window.__keyline.getState();
        if (g.openVault) g.closeVault();
        const { CITIES } = await import("/src/game/data.ts");
        const { isFareDesk } = await import("/src/game/ticket.ts");
        const at = window.__keylineMap.pos();
        const v = CITIES[g.cityId].pois
          .filter((p) => !["shop", "counter", "board"].includes(p.kind) && !isFareDesk(p) && !p.id.startsWith("comet"))
          .sort((a, b) => Math.hypot(a.lat - at.lat, a.lng - at.lng) - Math.hypot(b.lat - at.lat, b.lng - at.lng))[0];
        return v ? window.__keyline.getState().tryOpen(v.id, performance.now()) : "no street vault";
      });
      res.opened = await page
        .waitForSelector('[data-testid="vault-hero-painted"]', { timeout: 15000 })
        .then(() => "nearest street vault (store tryOpen)", () => null);
      if (!res.opened) fails.push(`vault card never opened${msg ? `: ${msg}` : ""}`);
    }
    if (res.opened) {
      await page.waitForTimeout(800);
      await page.screenshot({ path: `${out}/${look.name}-card.png` });
      res.hero = await page.evaluate(() => {
        const h = document.querySelector('[data-testid="vault-hero-painted"]');
        const tier = [...(h.closest(".vault-hero")?.classList ?? [])].find((c) => c.startsWith("tier-"))?.slice(5);
        return { tier, src: h.getAttribute("src") ?? "", svg: h.closest(".vault-hero")?.querySelectorAll("svg").length ?? 0 };
      });
      if (res.hero.svg || !look.src(res.hero.tier, res.hero.src)) fails.push(`card hero ${JSON.stringify(res.hero)} is not ${look.name}`);
    }
  } catch (e) {
    fails.push(`crashed: ${e.message.split("\n")[0]}`);
  } finally {
    await browser?.close();
  }
  res.errors = errors;
  if (errors.length) fails.push(`${errors.length} console/page error(s)`);
  res.pass = fails.length === 0;
  res.fails = fails;
  return res;
}

const results = [];
for (const look of LOOKS) {
  const r = await run(look);
  results.push(r);
  console.log(`${r.pass ? "PASS" : "FAIL"} ${r.look}: ${r.pins?.length ?? 0} pins, card via ${r.opened ?? "-"}${r.pass ? "" : ` | ${r.fails.join("; ")}`}`);
}
writeFileSync(`${out}/summary.json`, JSON.stringify({ base, city: CITY, results }, null, 2));
process.exit(results.every((r) => r.pass) ? 0 : 1);
