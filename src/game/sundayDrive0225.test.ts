// 0.1.225 Sunday Drive timing hardening: a gap over SUNDAY_MAX_WINDOW_MS (30 s) earns nothing, the receipt-jitter
// allowance is proportional to the gap (sundayJitterMs: 20%, at most DAILY_JITTER_MS), and the first ping of a new
// Chicago day is judged over SUNDAY_OPEN_MS (prev_at is cleared on the day turn). Same PGLite harness and pinned
// clock as sundayDrive0181.test.ts. Nothing here touches the network.
import { lampGiftClock, welcomeClock } from "./lampGift.ts";
welcomeClock.cutoff = "2999-01-01T00:00:00Z";
lampGiftClock.cutoff = "2000-01-01T00:00:00Z";
import { test, mock, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import type { Sql } from "../lib/db.ts";
import { freshUnlocks } from "./cityPass.ts";
import { type LocalSnap } from "./wallet.ts";
import { sundayPing, syncPlayer } from "./walletApply.ts";
import { canonicalWallet } from "./walletSql.ts";
import { thanksClock } from "./thanksGift.ts";
import { WALK_PACE } from "./data.ts";
import { DAILY_JITTER_MS, dailyTopSpeed } from "./dailyRun.ts";
import {
  SUNDAY_JITTER_FRAC, SUNDAY_MAX_WINDOW_MS, SUNDAY_MIN_GAP_MS, SUNDAY_OPEN_MS, SUNDAY_PAY_UNITS, SUNDAY_SLACK,
  sundayCeiling, sundayJitterMs, sundayLeg, sundayStep, type SundayMeter,
} from "./sundayDrive.ts";
thanksClock.cutoff = "2000-01-01T00:00:00Z";

function sqlOf(db: PGlite): Sql {
  const sql = (async (strings: TemplateStringsArray, ...values: unknown[]) => {
    let text = strings[0]!;
    for (let i = 0; i < values.length; i++) text += `$${i + 1}${strings[i + 1]}`;
    return (await db.query(text, values)).rows;
  }) as unknown as Sql;
  sql.query = (async (text: string, params: unknown[] = []) => (await db.query(text, params)).rows) as Sql["query"];
  return sql;
}
const mig = (name: string) => readFileSync(new URL(`../../migrations/${name}`, import.meta.url), "utf8");
const opened: PGlite[] = [];
afterEach(async () => {
  for (const pg of opened.splice(0)) await pg.close();
});
async function db() {
  const pg = new PGlite();
  opened.push(pg);
  await pg.exec(`create table if not exists player_links (alias_id text primary key, primary_id text not null, how text not null, linked_at timestamptz not null default now())`);
  for (const m of ["0016_player_wallet.sql", "0003_plate_events.sql", "0014_walk_distance.sql", "0019_sunday_drive.sql"]) await pg.exec(mig(m));
  return sqlOf(pg);
}
const snap: LocalSnap = { coins: 0, keys: {}, cities: { ...freshUnlocks(), start: "austin", unlocked: ["austin"], freePick: false } };
const coinsOf = async (sql: Sql, user: string) => (await canonicalWallet(sql, user)).wallet.coins;
const sdRows = async (sql: Sql, user: string) =>
  (await sql<{ op_key: string }>`select op_key from wallet_ledger where user_id = ${(await canonicalWallet(sql, user)).id} and op_key like ${"sd:%"} order by op_key`).map((r) => r.op_key);
const rowOf = async (sql: Sql, user: string) =>
  (await sql<{ day: string; meters: number; prev_at: Date | string | null }>`select day, meters, prev_at from sunday_drive where user_id = ${user}`)[0] ?? null;
const meterOf = async (sql: Sql, user: string) => {
  const r = await rowOf(sql, user);
  return r ? { day: r.day, meters: r.meters } : null;
};
const ms = (v: Date | string | null) => (v == null ? null : v instanceof Date ? v.getTime() : Date.parse(String(v)));

// 2025-11-25/26 is Central Standard Time (UTC-6): midnight CT on the 26th is 06:00Z.
const ct = (day: number, h: number, m = 0, s = 0) => Date.UTC(2025, 10, day, h + 6, m, s);
const NOON = ct(25, 12);
const DAY = "2025-11-25";
const NEXT = "2025-11-26";
beforeEach(() => mock.timers.enable({ apis: ["Date"], now: NOON }));
afterEach(() => mock.timers.reset());

const FOOT = dailyTopSpeed();
const DRIVE = sundayCeiling("drive");
/** The most a leg of `e` ms may ask for (same formula as sundayLeg). */
const capOf = (e: number, ceiling = FOOT) => ((e + sundayJitterMs(e)) / 1000) * ceiling * SUNDAY_SLACK;

test("rules: the window, the proportional jitter allowance and its values", () => {
  assert.equal(SUNDAY_MAX_WINDOW_MS, 30_000);
  assert.equal(SUNDAY_JITTER_FRAC, 0.2);
  assert.equal(DAILY_JITTER_MS, 1500, "the upper bound is still the walk board's jitter");
  assert.equal(sundayJitterMs(1000), 200);
  assert.equal(sundayJitterMs(8000), 1500, "the client's 8 s flush keeps the old 1.5 s");
  assert.equal(sundayJitterMs(30_000), 1500);
  assert.equal(sundayJitterMs(7500), 1500);
  assert.equal(sundayJitterMs(5000), 1000);
  // The window: 30,001 ms earns nothing even for a tiny, slow-enough, legal leg; exactly 30,000 ms is still a leg.
  assert.equal(sundayLeg("walk", 20, SUNDAY_MAX_WINDOW_MS + 1, FOOT), 0);
  assert.equal(sundayLeg("walk", 20, SUNDAY_MAX_WINDOW_MS, FOOT), 20);
  assert.equal(sundayLeg("drive", 20, SUNDAY_MAX_WINDOW_MS + 1, DRIVE), 0);
  assert.equal(sundayLeg("drive", 20, SUNDAY_MAX_WINDOW_MS, DRIVE), 20);
  assert.equal(sundayLeg("walk", 200, 3_600_000, FOOT), 0, "an hour's gap is not an hour of credit");
});

test("honest walkers still pass at the 8 s flush; the top coat's boundary under 1.5 s receipt jitter", () => {
  // A full 8 s window is judged exactly as before 0.1.225: (8 + 1.5) s of allowance.
  assert.equal(capOf(8000), ((8000 + DAILY_JITTER_MS) / 1000) * FOOT * SUNDAY_SLACK);
  // An ordinary walker (WALK_PACE, the plain coat) over a client 8 s window received 1.5 s early (elapsed 6.5 s):
  // passes with lots of room, and so does the window received 1.5 s late.
  const plain = Math.floor(WALK_PACE * 8);
  assert.equal(sundayLeg("walk", plain, 6500, FOOT), plain);
  assert.equal(sundayLeg("walk", plain, 9500, FOOT), plain);
  // The fastest coat walking flat out at exactly the on-foot ceiling for a client 8 s window:
  const top = Math.floor(FOOT * 8);
  assert.equal(sundayLeg("walk", top, 8000, FOOT), top, "on time");
  assert.equal(sundayLeg("walk", top, 9500, FOOT), top, "received late");
  assert.equal(sundayLeg("walk", top, 6600, FOOT), top, "received 1.4 s early");
  // KNOWN EDGE of the decided 20% fraction: received a full 1.5 s early (6.5 s) the allowance is min(1.5, 1.3) s,
  // so the cap is 7.8 s * 1.02 = 7.956 s of top pace, just under the 8 s walked; the old flat rule (8.16 s) passed
  // it. Only the top coat at exactly the ceiling, compressed by more than ~1.46 s, is affected, and only that leg.
  assert.equal(sundayLeg("walk", top, 6500, FOOT), 0);
  assert.ok(capOf(6536) >= top && capOf(6530) < top, "the boundary sits at ~6.53 s");
});

test("splitting a leg into ~1 s pings cannot beat ~1.22x the on-foot ceiling", () => {
  const gap = 1005;
  // 2x the ceiling every 1.005 s: rejected every time (the old flat 1.5 s allowed ~2.55x here).
  const fast = Math.floor(2 * FOOT * (gap / 1000));
  assert.ok(fast <= ((gap + DAILY_JITTER_MS) / 1000) * FOOT * SUNDAY_SLACK, "the old rule would have taken it");
  assert.equal(sundayLeg("walk", fast, gap, FOOT), 0);
  // 1.15x is under the bound and is accepted: documents the bound, (1 + 0.2) * 1.02 = 1.224x.
  const ok = Math.floor(1.15 * FOOT * (gap / 1000));
  assert.equal(sundayLeg("walk", ok, gap, FOOT), ok);
  assert.ok(Math.abs((1 + SUNDAY_JITTER_FRAC) * SUNDAY_SLACK - 1.224) < 1e-9);
  // 60 simulated pings through the pure step: every 2x leg is rejected; the 1.15x run's total stays under 1.25x.
  for (const [mult, expectAll] of [[2, false], [1.15, true]] as const) {
    let m: SundayMeter | null = null;
    let t = NOON;
    let accepted = 0;
    let total = 0;
    m = sundayStep(m, { mode: "walk", meters: 5 }, t, FOOT).meter; // start the clock (5 m is jitter: adds 0)
    for (let i = 0; i < 60; i++) {
      t += gap;
      total += gap / 1000;
      const asked = Math.floor(mult * FOOT * (gap / 1000));
      const s = sundayStep(m, { mode: "walk", meters: asked }, t, FOOT);
      assert.equal(s.added > 0, expectAll, `${mult}x ping ${i + 1}`);
      accepted += s.added;
      m = s.meter;
      assert.ok(accepted <= 1.25 * FOOT * total, `${mult}x cumulative after ${i + 1}`);
    }
  }
  // Whatever the gaps (1 s up to the window), asking the most each gap allows never beats 1.25x over the run.
  for (const gapMs of [SUNDAY_MIN_GAP_MS, 1005, 1500, 2000, 3333, 5000, 7499, 8000, 12_000, 30_000]) {
    let m: SundayMeter | null = sundayStep(null, { mode: "walk", meters: 5 }, NOON, FOOT).meter;
    let accepted = 0;
    for (let i = 1; i <= 60; i++) {
      const s = sundayStep(m, { mode: "walk", meters: Math.floor(capOf(gapMs)) }, NOON + i * gapMs, FOOT);
      assert.ok(s.added > 0, `${gapMs} ms`);
      accepted += s.added;
      m = s.meter;
    }
    assert.ok(accepted <= 1.25 * FOOT * ((60 * gapMs) / 1000), `${gapMs} ms gaps`);
  }
});

test("pure step: the first ping of a new day is judged over SUNDAY_OPEN_MS; the min-gap guard still uses lastAt", () => {
  const prev: SundayMeter = { day: DAY, units: 4000, lastAt: ct(25, 23, 59, 40) };
  // 30 s across midnight: 3,000 m fits a same-day 30 s leg but not the 8 s opening window, so it earns nothing.
  assert.ok(3000 <= capOf(30_000) && 3000 > capOf(SUNDAY_OPEN_MS));
  const cross = sundayStep(prev, { mode: "walk", meters: 3000 }, ct(26, 0, 0, 10), FOOT);
  assert.deepEqual(cross, { meter: { day: NEXT, units: 0, lastAt: ct(26, 0, 0, 10) }, added: 0, pays: [] });
  // The same leg on the same day is fine.
  assert.equal(sundayStep({ ...prev, lastAt: ct(25, 23, 59, 0) }, { mode: "walk", meters: 3000 }, ct(25, 23, 59, 30), FOOT).added, 3000);
  // A ping inside SUNDAY_MIN_GAP_MS of the last, even across midnight, moves nothing.
  const near: SundayMeter = { day: DAY, units: 4000, lastAt: ct(25, 23, 59, 59) + 500 };
  assert.deepEqual(sundayStep(near, { mode: "walk", meters: 50 }, ct(26, 0, 0, 0), FOOT), { meter: near, added: 0, pays: [] });
});

test("server: a car-speed \"walk\" ping every second for a minute earns nothing", async () => {
  const sql = await db();
  await syncPlayer(sql, "zed", snap, "zed-phone");
  const base = await coinsOf(sql, "zed");
  await sundayPing(sql, "zed", { mode: "walk", meters: 5 }, NOON); // starts the clock, adds 0
  const car = 250; // m/s: a car on an arterial, about 2x the on-foot ceiling
  assert.ok(car > capOf(1005) && car <= ((1005 + DAILY_JITTER_MS) / 1000) * FOOT * SUNDAY_SLACK, "the old flat allowance took it");
  for (let i = 1; i <= 60; i++) {
    const r = await sundayPing(sql, "zed", { mode: "walk", meters: Math.floor(car * 1.005) }, NOON + i * 1005);
    assert.equal(r.award, undefined, `ping ${i}`);
  }
  assert.deepEqual(await meterOf(sql, "zed"), { day: DAY, meters: 0 });
  assert.deepEqual(await sdRows(sql, "zed"), []);
  assert.equal(await coinsOf(sql, "zed"), base);
});

test("server: drive 8 km, wait 61 s, one 8,000 m \"walk\" ping: no credit", async () => {
  const sql = await db();
  await syncPlayer(sql, "vic", snap, "vic-phone");
  const base = await coinsOf(sql, "vic");
  await sundayPing(sql, "vic", { mode: "drive", meters: 5 }, NOON);
  const d = await sundayPing(sql, "vic", { mode: "drive", meters: 8000 }, NOON + 25_000);
  assert.equal(d.award?.coins, 25, "8 km driven is one pay");
  assert.deepEqual(await meterOf(sql, "vic"), { day: DAY, meters: 8000 });
  // Before 0.1.225 a 61 s gap allowed (61 + 1.5) s of top walking pace: 8,000 m fit, worth 40,000 units (8 pays).
  assert.ok(8000 <= ((61_000 + DAILY_JITTER_MS) / 1000) * FOOT * SUNDAY_SLACK);
  const w = await sundayPing(sql, "vic", { mode: "walk", meters: 8000 }, NOON + 86_000);
  assert.equal(w.ok, true);
  assert.equal(w.award, undefined);
  assert.deepEqual(w.sunday, { paid: 1, day: DAY });
  assert.deepEqual(await meterOf(sql, "vic"), { day: DAY, meters: 8000 }, "meter unchanged");
  assert.deepEqual(await sdRows(sql, "vic"), [`sd:${DAY}:1`]);
  assert.equal(await coinsOf(sql, "vic"), base + 25);
  // The clock moved: an honest leg 8 s later counts again (a long gap only starts a fresh leg).
  const ok = await sundayPing(sql, "vic", { mode: "walk", meters: 500 }, NOON + 94_000);
  assert.deepEqual(await meterOf(sql, "vic"), { day: DAY, meters: 10_500 });
  assert.equal(ok.award?.coins, 25);
});

test("server: the first ping of the next Chicago day is judged over SUNDAY_OPEN_MS (prev_at cleared)", async () => {
  const sql = await db();
  await syncPlayer(sql, "ola", snap, "ola-phone");
  await syncPlayer(sql, "pia", snap, "pia-phone");
  // The big walk after a long wait, now on the next day: no credit.
  await sundayPing(sql, "ola", { mode: "drive", meters: 5 }, ct(25, 23, 58, 0));
  const big = await sundayPing(sql, "ola", { mode: "walk", meters: 8000 }, ct(26, 0, 0, 30));
  assert.equal(big.award, undefined);
  assert.deepEqual(big.sunday, { paid: 0, day: NEXT });
  assert.deepEqual(await meterOf(sql, "ola"), { day: NEXT, meters: 0 });
  assert.deepEqual(await sdRows(sql, "ola"), []);
  // Isolating the rollover rule: 30 s across midnight with 3,000 m fits a same-day 30 s leg (before 0.1.225 prev_at
  // was kept across the day turn and this was accepted: 15,000 units, 3 pays), but not the 8 s opening window.
  assert.ok(3000 <= capOf(30_000) && 3000 > capOf(SUNDAY_OPEN_MS));
  await sundayPing(sql, "pia", { mode: "walk", meters: 5 }, ct(25, 23, 59, 40));
  const r = await sundayPing(sql, "pia", { mode: "walk", meters: 3000 }, ct(26, 0, 0, 10));
  assert.equal(r.award, undefined);
  assert.deepEqual(await meterOf(sql, "pia"), { day: NEXT, meters: 0 });
  assert.deepEqual(await sdRows(sql, "pia"), []);
});

test("server: midnight reset drops leftover units, clears prev_at; the next ping is judged over its own gap", async () => {
  const sql = await db();
  await syncPlayer(sql, "rae", snap, "rae-phone");
  const base = await coinsOf(sql, "rae");
  await sundayPing(sql, "rae", { mode: "walk", meters: 500 }, ct(25, 23, 59, 40));
  await sundayPing(sql, "rae", { mode: "walk", meters: 300 }, ct(25, 23, 59, 48));
  assert.deepEqual(await meterOf(sql, "rae"), { day: DAY, meters: 4000 });
  assert.equal(ms((await rowOf(sql, "rae"))!.prev_at), ct(25, 23, 59, 40), "same day: prev_at is the last ping");
  // First ping of the 26th: 200 m lands on the new day alone (the 4,000 leftover is gone, no pay).
  const roll = await sundayPing(sql, "rae", { mode: "walk", meters: 200 }, ct(26, 0, 0, 5));
  assert.equal(roll.award, undefined);
  const row = (await rowOf(sql, "rae"))!;
  assert.deepEqual({ day: row.day, meters: row.meters }, { day: NEXT, meters: 1000 });
  assert.equal(row.prev_at, null, "prev_at is null after the rollover ping");
  // 8 s later: judged over those 8 s (prev_at is the rollover ping). One metre past the 8 s cap is refused...
  const cap8 = Math.floor(capOf(8000));
  assert.equal(capOf(8000), ((8000 + DAILY_JITTER_MS) / 1000) * FOOT * SUNDAY_SLACK);
  await sundayPing(sql, "rae", { mode: "walk", meters: cap8 + 1 }, ct(26, 0, 0, 13));
  assert.equal(ms((await rowOf(sql, "rae"))!.prev_at), ct(26, 0, 0, 5));
  assert.deepEqual(await meterOf(sql, "rae"), { day: NEXT, meters: 1000 });
  // ...and exactly the cap 8 s after that is taken.
  await sundayPing(sql, "rae", { mode: "walk", meters: cap8 }, ct(26, 0, 0, 21));
  assert.deepEqual(await meterOf(sql, "rae"), { day: NEXT, meters: 1000 + cap8 * 5 });
  assert.deepEqual(await sdRows(sql, "rae"), [`sd:${NEXT}:1`]);
  assert.equal(await coinsOf(sql, "rae"), base + 25);
});

test("server: honest walking (8 s pings at walking pace, 1 km) pays 25 coin once, with receipt jitter", async () => {
  const sql = await db();
  await syncPlayer(sql, "uma", snap, "uma-phone");
  const base = await coinsOf(sql, "uma");
  const step = Math.floor(WALK_PACE * 8);
  const n = Math.ceil(1000 / step);
  let t = NOON;
  let coin = 0;
  for (let i = 0; i < n; i++) {
    // Client every 8 s; received alternately 1.5 s early and on time (elapsed 6.5 s / 9.5 s / 8 s ...).
    t += i === 0 ? 0 : i % 2 ? 6500 : 9500;
    const r = await sundayPing(sql, "uma", { mode: "walk", meters: step }, t);
    coin += r.award?.coins ?? 0;
  }
  assert.deepEqual(await meterOf(sql, "uma"), { day: DAY, meters: n * step * 5 }, "every leg was accepted");
  assert.ok(n * step >= 1000 && (n * step * 5) / SUNDAY_PAY_UNITS < 2);
  assert.equal(coin, 25);
  assert.deepEqual(await sdRows(sql, "uma"), [`sd:${DAY}:1`]);
  assert.equal(await coinsOf(sql, "uma"), base + 25);
});

test("server: two concurrent pings crossing the same pay boundary pay 25 coin once, one sd row", async () => {
  // PGLite is one connection, so statements serialize, but the two calls' awaits interleave: both clock upserts
  // land, both meter adds land, and both see the 1st pay due with 0 paid. The `sd:<day>:1` ledger key (insert
  // ... on conflict do nothing) is what keeps it to one pay; that invariant is asserted whatever the interleaving.
  const sql = await db();
  await syncPlayer(sql, "two", snap, "two-phone");
  const base = await coinsOf(sql, "two");
  await sundayPing(sql, "two", { mode: "walk", meters: 900 }, NOON); // 4,500 units
  const [a, b] = await Promise.all([
    sundayPing(sql, "two", { mode: "walk", meters: 500 }, NOON + 8000),
    sundayPing(sql, "two", { mode: "walk", meters: 500 }, NOON + 16_000),
  ]);
  assert.equal((a.award?.coins ?? 0) + (b.award?.coins ?? 0), 25);
  assert.deepEqual(await sdRows(sql, "two"), [`sd:${DAY}:1`]);
  assert.equal(await coinsOf(sql, "two"), base + 25);
  const m = (await meterOf(sql, "two"))!.meters;
  assert.ok(m >= 7000 && m < 2 * SUNDAY_PAY_UNITS, `meter ${m}: at most one pay due`);
});

test("server: a pre-0.1.224 row (old 1x units, matching sd rows) cannot mint an unearned pay", async () => {
  const sql = await db();
  await syncPlayer(sql, "old", snap, "old-phone");
  // Three pays earned today, then the row rewritten as a pre-0.1.224 build left it: 3,000 m in 1x units.
  let t = NOON;
  for (let i = 0; i < 6; i++) await sundayPing(sql, "old", { mode: "walk", meters: 500 }, (t = NOON + i * 8000));
  assert.deepEqual(await sdRows(sql, "old"), [1, 2, 3].map((k) => `sd:${DAY}:${k}`));
  await sql`update sunday_drive set meters = 3000 where user_id = ${"old"}`;
  const base = await coinsOf(sql, "old");
  // 3,000 units is 0 pays due with 3 paid: nothing. Pay 4 only once the meter really reaches 20,000 units.
  for (let i = 1; i <= 6; i++) {
    const r = await sundayPing(sql, "old", { mode: "walk", meters: 500 }, (t += 8000));
    assert.equal(r.award, undefined, `ping ${i}: ${3000 + i * 2500} units`);
  }
  const fourth = await sundayPing(sql, "old", { mode: "walk", meters: 500 }, (t += 8000));
  assert.deepEqual(await meterOf(sql, "old"), { day: DAY, meters: 20_500 });
  assert.equal(fourth.award?.coins, 25);
  assert.deepEqual(await sdRows(sql, "old"), [1, 2, 3, 4].map((k) => `sd:${DAY}:${k}`));
  assert.equal(await coinsOf(sql, "old"), base + 25);
});
