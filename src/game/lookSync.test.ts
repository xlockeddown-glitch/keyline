// 0.1.219 two devices see the same cosmetic: a print-shop coat takes the coat paint off on the account too (dyeOn
// null), and an open tab coming back into view re-reads the account's paint + worn picks (dyesOf / wornOf) and adopts them.
import { lampGiftClock, welcomeClock } from "./lampGift.ts";
welcomeClock.cutoff = "2999-01-01T00:00:00Z";
lampGiftClock.cutoff = "2999-01-01T00:00:00Z";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import type { Sql } from "../lib/db.ts";
import { freshUnlocks } from "./cityPass.ts";
import { ALL_PRINTS } from "./cityPrints.ts";
import type { LocalSnap } from "./wallet.ts";
import { applyClientOp, dyesOf, syncPlayer, wornOf } from "./walletApply.ts";
import { canonicalWallet } from "./walletSql.ts";
import { thanksClock } from "./thanksGift.ts";
import { EMPTY_PAINT, dyeOffFor, mergedBench, planDyeSync, type PaintBench, type ServerBench } from "./paint.ts";
import { WORN_DEFAULT, planWornSync, type AccountWorn, type WornPicks } from "./wornSync.ts";
thanksClock.cutoff = "2999-01-01T00:00:00Z";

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
async function db() {
  const pg = new PGlite();
  for (const m of ["0001_auth.sql", "0002_vault_clears.sql", "0003_plate_events.sql", "0004_plate_stats.sql", "0006_daily_runs.sql", "0007_daily_runs_per_city.sql", "0011_player_links.sql", "0014_walk_distance.sql", "0015_paint_finds.sql", "0016_player_wallet.sql"]) await pg.exec(mig(m));
  return sqlOf(pg);
}
const snap: LocalSnap = { coins: 0, keys: {}, cities: { ...freshUnlocks(), start: "austin", unlocked: ["austin"], freePick: false } };
const tick = () => new Promise((r) => setTimeout(r, 5));
const print = ALL_PRINTS[0]!;

async function finds(sql: Sql, user: string, paint: string, n: number) {
  for (let i = 0; i < n; i++) await sql`insert into paint_finds (event_id, user_id, paint, clears, first) values (${`t:${user}:${paint}:${i}`}, ${user}, ${paint}, ${i + 1}, ${i === 0})`;
}
async function earnPrint(sql: Sql, user: string) {
  const { id } = await canonicalWallet(sql, user);
  await sql`insert into plate_events (id, user_id, save_id, plate_id, shown_at, answered_at, latency_ms, correct, rarity, city)
    select 'pe' || g, ${id}, 's', 'p' || g, now(), now(), 1000, true, 'white', ${print.city} from generate_series(1, ${print.goal.correct}) g`;
  await sql`insert into walk_distance (user_id, city, meters) values (${id}, ${print.city}, ${print.goal.meters})`;
}
async function give(sql: Sql, user: string, coins: number, cloths: string[] = []) {
  const { id } = await canonicalWallet(sql, user);
  await sql`update player_wallets set coins = ${coins}, meta = meta || ${JSON.stringify({ cloths })}::jsonb where user_id = ${id}`;
}

/** The store's syncDyes against a bench the account holds (from syncPlayer on sign-in, or fetchLook's dyesOf later). */
async function dyeSync(sql: Sql, user: string, local: PaintBench, server: ServerBench): Promise<PaintBench> {
  const plan = planDyeSync(local, server);
  const taken: PaintBench = { ...server, coats: [...server.coats], vaults: [...server.vaults] };
  for (const b of plan.backfill) if ((await applyClientOp(sql, user, { kind: "dye", job: b.job, color: b.color })).ok) (b.job === "coat" ? taken.coats : taken.vaults).push(b.color);
  if (plan.backfill.length || server.rows === 0)
    for (const job of ["coat", "vault"] as const) {
      const want = plan.wear[job];
      if (want === null || (job === "coat" ? taken.coats : taken.vaults).includes(want)) await applyClientOp(sql, user, { kind: "dyeOn", job, color: want });
      await tick();
    }
  return mergedBench(local, taken, plan.wear);
}

/** The store's syncWorn: backfill what the account never set, then the account's picks. */
async function wornSync(sql: Sql, user: string, device: WornPicks, account: AccountWorn): Promise<WornPicks> {
  const plan = planWornSync(device, account);
  for (const b of plan.backfill) {
    await applyClientOp(sql, user, { kind: "wear", slot: b.slot, id: b.id });
    await tick();
  }
  return { ...device, ...plan.adopt } as WornPicks;
}

/** fetchLook's body: the account's paint and worn picks as one read. */
async function look(sql: Sql, user: string) {
  return { dyes: await dyesOf(sql, user), worn: await wornOf(sql, user) };
}

test("dyeOffFor: a print-shop coat or lantern takes off only a paint that was on", () => {
  const bench: PaintBench = { coats: ["amber"], vaults: ["violet"], wornCoat: "amber", wornVault: "violet" };
  assert.deepEqual(dyeOffFor("coat", bench), { job: "coat", color: null });
  assert.deepEqual(dyeOffFor("lantern", bench), { job: "vault", color: null });
  assert.equal(dyeOffFor("coat", { ...bench, wornCoat: null }), null, "no paint on: nothing to send");
  assert.equal(dyeOffFor("lantern", { ...bench, wornVault: null }), null);
  assert.equal(dyeOffFor("coat", EMPTY_PAINT), null);
});

test("store: wearCosmetic and payCosmetic send the dyeOn null; WalletSync / WardrobeSync re-read on visible", () => {
  const store = readFileSync(new URL("./store.ts", import.meta.url), "utf8");
  for (const fn of ["wearCosmetic", "payCosmetic"]) {
    const at = store.search(new RegExp(`\\n  ${fn}: \\([a-z, ]*\\) => \\{`));
    assert.ok(at > 0, fn);
    const body = store.slice(at, store.indexOf("\n  },", at));
    assert.match(body, /dyeOffFor\(/, `${fn} works out the paint it takes off`);
    assert.match(body, /pushOp\(\{ kind: "dyeOn", \.\.\.off \}\)/, `${fn} tells the account`);
  }
  assert.match(store, /adoptLook: async \(look\) => \{[\s\S]*?await get\(\)\.syncDyes\(\);\s*await get\(\)\.syncWorn\(\);/);
  const wallet = readFileSync(new URL("../components/keyline/WalletSync.tsx", import.meta.url), "utf8");
  assert.match(wallet, /visibilitychange/);
  assert.match(wallet, /fetchLook\(\)/);
  assert.match(wallet, /adoptLook\(look\)/);
  assert.match(wallet, /LOOK_REREAD_MS = 20_000/);
  const wardrobe = readFileSync(new URL("../components/keyline/WardrobeSync.tsx", import.meta.url), "utf8");
  assert.match(wardrobe, /addEventListener\("visibilitychange", onVisible\)/);
  assert.match(wardrobe, /visibilityState !== "visible"[\s\S]*fetchWardrobe\(\)[\s\S]*mergeWardrobe\(server, useGame\.getState\(\)\.wardrobe\)[\s\S]*adoptWardrobe\(merged\)/);
  const api = readFileSync(new URL("./walletApi.ts", import.meta.url), "utf8");
  assert.match(api, /export const fetchLook = createServerFn\(\{ method: "POST" \}\)\s*\.middleware\(\[authMiddleware\]\)/);
  assert.match(api, /dyes: await dyesOf\(sql, context\.userId\), worn: await wornOf\(sql, context\.userId\)/);
});

test("two devices: a print-shop coat over the paint takes it off on the other device too", async () => {
  const sql = await db();
  await syncPlayer(sql, "tc", snap, "tcphoneA");
  await finds(sql, "tc", "amber", 6);
  // Device A mixes and wears an amber coat.
  assert.equal((await applyClientOp(sql, "tc", { kind: "dye", job: "coat", color: "amber" })).ok, true);
  const a: PaintBench = { coats: ["amber"], vaults: [], wornCoat: "amber", wornVault: null };
  // Device B signs in and takes the amber coat.
  const bSync = await syncPlayer(sql, "tc", snap, "tcdeskB");
  const b = await dyeSync(sql, "tc", EMPTY_PAINT, bSync.owned!.dyes as ServerBench);
  assert.equal(b.wornCoat, "amber");
  // Device A puts on a print-shop coat: the paint comes off there and (0.1.219) on the account.
  await tick();
  const off = dyeOffFor("coat", a);
  assert.ok(off);
  assert.equal((await applyClientOp(sql, "tc", { kind: "dyeOn", ...off })).ok, true);
  // Device B (stale bench, still amber) re-reads: the account wins.
  const b2 = await dyeSync(sql, "tc", b, (await look(sql, "tc")).dyes);
  assert.equal(b2.wornCoat, null, "B no longer paints over the print-shop coat");
  assert.deepEqual(b2.coats, ["amber"], "the mix stays on the bench");
  // And A itself, on reload, isn't put back in amber.
  const a2 = await dyeSync(sql, "tc", { ...a, wornCoat: null }, (await syncPlayer(sql, "tc", snap, "tcphoneA")).owned!.dyes as ServerBench);
  assert.equal(a2.wornCoat, null);
});

test("two devices: print, cloth, car and light picked on A are adopted by B; a later change on A reaches B's re-read", async () => {
  const sql = await db();
  await syncPlayer(sql, "tw", snap, "twphoneA");
  await earnPrint(sql, "tw");
  await give(sql, "tw", 1_000_000, ["road-dust"]);
  await finds(sql, "tw", "amber", 6);
  const car = (await import("./cars.ts")).CARS[0]!.id;
  assert.equal((await applyClientOp(sql, "tw", { kind: "car", id: car })).ok, true);
  assert.equal((await applyClientOp(sql, "tw", { kind: "light", id: "jade" })).ok, true);
  await tick();
  // Device A wears all four.
  for (const [slot, id] of [["print", print.id], ["cloth", "road-dust"], ["car", car], ["light", "jade"]] as const) {
    assert.equal((await applyClientOp(sql, "tw", { kind: "wear", slot, id })).ok, true, slot);
    await tick();
  }
  // Device B signs in fresh and adopts every pick.
  const bSync = await syncPlayer(sql, "tw", snap, "twdeskB");
  const plan = planWornSync(WORN_DEFAULT, bSync.owned!.worn as AccountWorn);
  assert.deepEqual(plan.backfill, []);
  assert.deepEqual(plan.adopt, { print: print.id, cloth: "road-dust", car, light: "jade" });
  const b = await wornSync(sql, "tw", WORN_DEFAULT, bSync.owned!.worn as AccountWorn);
  let bPaint = await dyeSync(sql, "tw", EMPTY_PAINT, bSync.owned!.dyes as ServerBench);
  assert.equal(bPaint.wornCoat, null);
  // B's tab stays open. A changes picks and mixes a coat paint afterwards.
  await applyClientOp(sql, "tw", { kind: "wear", slot: "car", id: "cab" });
  await tick();
  await applyClientOp(sql, "tw", { kind: "wear", slot: "light", id: "amber" });
  await tick();
  await applyClientOp(sql, "tw", { kind: "wear", slot: "print", id: null });
  await tick();
  assert.equal((await applyClientOp(sql, "tw", { kind: "dye", job: "coat", color: "amber" })).ok, true);
  // B comes back into view: fetchLook's read, run through the same sync, adopts the newer picks.
  const fresh = await look(sql, "tw");
  const b2 = await wornSync(sql, "tw", b, fresh.worn);
  assert.deepEqual(b2, { print: null, cloth: "road-dust", car: "cab", light: "amber" });
  bPaint = await dyeSync(sql, "tw", bPaint, fresh.dyes);
  assert.equal(bPaint.wornCoat, "amber");
  // A re-read with nothing new changes nothing (safe to run again).
  const again = await look(sql, "tw");
  assert.deepEqual(planWornSync(b2, again.worn), { backfill: [], adopt: {} });
  assert.deepEqual(await dyeSync(sql, "tw", bPaint, again.dyes), bPaint);
});

test("first sync still backfills a device's picks when the account has none", async () => {
  const sql = await db();
  const s = await syncPlayer(sql, "fb", snap, "fbphone1");
  await earnPrint(sql, "fb");
  await give(sql, "fb", 0, ["road-dust"]);
  await finds(sql, "fb", "amber", 6);
  await finds(sql, "fb", "violet", 12);
  const server = s.owned!.dyes as ServerBench;
  assert.equal(server.rows, 0);
  const phone: PaintBench = { coats: ["amber"], vaults: ["violet"], wornCoat: "amber", wornVault: "violet" };
  assert.deepEqual(await dyeSync(sql, "fb", phone, server), phone);
  const acct = await dyesOf(sql, "fb");
  assert.deepEqual([acct.coats, acct.vaults, acct.wornCoat, acct.wornVault], [["amber"], ["violet"], "amber", "violet"]);
  const picks: WornPicks = { print: print.id, cloth: "road-dust", car: "cab", light: "amber" };
  assert.deepEqual(await wornSync(sql, "fb", picks, s.owned!.worn as AccountWorn), picks, "nothing on the phone is lost");
  assert.deepEqual(await wornOf(sql, "fb"), { print: print.id, cloth: "road-dust", car: "cab" }, "amber is the default: not offered");
  // A second device then sees the phone's look.
  const desk = await look(sql, "fb");
  assert.deepEqual(await dyeSync(sql, "fb", EMPTY_PAINT, desk.dyes), phone);
  assert.deepEqual(await wornSync(sql, "fb", WORN_DEFAULT, desk.worn), picks);
});
