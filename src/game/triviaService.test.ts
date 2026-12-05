// 0.0.53 server-side trivia: deal never ships the answer (nor a raw id that hashes back to it), grade times the
// answer on the server clock, reveals the answer only after it, writes a signed-in walker's plate event and rolls
// clear itself, grades a token once, and guests play on an anonymous token.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { isSeen, plateId, sealPlate, seenSet } from "./rarity.ts";
import {
  DealIn,
  FORMAT_CHANCE,
  GradeIn,
  NEAR_EXTRA_MS,
  RTT_GRACE_MS,
  avoidList,
  deal,
  dealFor,
  effectiveMs,
  formatFor,
  grade,
  gradeOf,
  nonceRoll,
  openToken,
  publicCardId,
  publicFormatId,
  resetGradeRing,
  sealToken,
  type TriviaDeps,
} from "./triviaService.ts";
import type { Sql } from "../lib/db.ts";
import type { FormatQ, Poi, TriviaQ } from "./types";

const migration = (name: string) => readFileSync(new URL(`../../migrations/${name}`, import.meta.url), "utf8");

function sqlOf(db: PGlite): Sql {
  const sql = (async (strings: TemplateStringsArray, ...values: unknown[]) => {
    let text = strings[0]!;
    for (let i = 0; i < values.length; i++) text += `$${i + 1}${strings[i + 1]}`;
    return (await db.query(text, values)).rows;
  }) as unknown as Sql;
  sql.query = (async (text: string, params: unknown[] = []) => (await db.query(text, params)).rows) as Sql["query"];
  return sql;
}

const BANK: TriviaQ[] = [
  sealPlate({ q: "Which river runs through Austin?", choices: ["Colorado", "Brazos", "Pecos", "Trinity"], answer: "Colorado", fact: "Lady Bird Lake is a reservoir on the Colorado.", diff: 1 }),
  sealPlate({ q: "How many stories is the UT Tower?", choices: ["14", "21", "27", "33"], answer: "27", diff: 2 }),
  sealPlate({ q: "Barton Springs stays near what temperature?", choices: ["55°F", "70°F", "85°F", "It freezes"], answer: "70°F", diff: 3 }),
];
const LAMP: Poi = { id: "ut-tower", name: "UT Tower", lat: 30.28, lng: -97.74, kind: "campus", tier: "blue", lore: "" };
const SAVE = "11111111-2222-3333-4444-555555555555";

function depsAt(clock: { t: number }, sql?: Sql, picks: string[] = []): TriviaDeps {
  const all = new Map<string, TriviaQ>();
  for (const c of BANK) {
    all.set(c.id, c);
    all.set(publicCardId(c), c);
  }
  return {
    now: () => clock.t,
    secret: "test-secret",
    pick: (_city, _cat, _poi, _tier, avoid) => {
      const seen = seenSet(avoid);
      const c = BANK.find((x) => !isSeen(x, seen)) ?? BANK[0]!;
      picks.push(c.id);
      return c;
    },
    card: (id) => all.get(id) ?? null,
    namedPoi: (_city, id) => (id === LAMP.id ? LAMP : null),
    sql: sql ? async () => sql : undefined,
    rand: () => 0.42,
  };
}

const dealIn = (over: Partial<Parameters<typeof deal>[2]> = {}) =>
  DealIn.parse({ city: "austin", cat: "local", poiId: LAMP.id, windowMs: 25000, seen: [], saveId: SAVE, ...over });

async function db(extra: string[] = []) {
  const pg = new PGlite();
  await pg.exec(migration("0001_auth.sql"));
  await pg.exec(migration("0002_vault_clears.sql"));
  await pg.exec(migration("0003_plate_events.sql"));
  await pg.exec(migration("0004_plate_stats.sql"));
  await pg.exec(migration("0006_daily_runs.sql"));
  await pg.exec(migration("0007_daily_runs_per_city.sql"));
  await pg.exec(migration("0011_player_links.sql"));
  await pg.exec(migration("0015_paint_finds.sql"));
  await pg.exec(migration("0016_player_wallet.sql"));
  for (const name of extra) await pg.exec(migration(name));
  await pg.query(`insert into "user" (id, name, email, "emailVerified", "createdAt", "updatedAt") values ('ann', 'Ann Baker', 'ann@x.test', true, now(), now())`);
  return sqlOf(pg);
}

beforeEach(() => resetGradeRing());

test("a dealt card carries the prompt and shuffled choices — no answer, no fact, no raw id", () => {
  const clock = { t: 1_000_000 };
  const r = deal(depsAt(clock), { userId: null }, dealIn());
  assert.ok(r.ok);
  if (!r.ok) return;
  const card = BANK[0]!;
  assert.deepEqual([...r.card.choices].sort(), [...card.choices].sort());
  assert.equal(r.card.q, card.q);
  const wire = JSON.stringify(r);
  assert.doesNotMatch(wire, /"answer"|"fact"|correctIndex/);
  assert.ok(!wire.includes(card.fact!), "the fact waits for the grade");
  assert.ok(!wire.includes(card.id), "the raw id (fnv1a of prompt + answer) never leaves the server");
  // The public id can't be brute-forced back to the answer: hashing each choice with the prompt finds nothing.
  for (const c of r.card.choices) assert.notEqual(plateId(r.card.q, c), r.card.id);
  // And it doesn't depend on which choice is right.
  assert.equal(publicCardId({ q: card.q, choices: [...card.choices].reverse() }), r.card.id);
  const body = openToken("test-secret", r.token)!;
  assert.equal(body.c, r.card.id);
  assert.equal(body.s, "g");
  assert.ok(!JSON.stringify(body).includes(card.answer));
});

test("choices are shuffled on the server", () => {
  const clock = { t: 0 };
  const orders = new Set<string>();
  for (const seed of [0.01, 0.3, 0.6, 0.95]) {
    const d = { ...depsAt(clock), rand: () => seed };
    const r = deal(d, { userId: null }, dealIn());
    if (r.ok) orders.add(r.card.choices.join("|"));
  }
  assert.ok(orders.size > 1);
});

test("anti-repeat: the save's seen public ids (and old raw ids) keep a card from coming back", () => {
  const clock = { t: 0 };
  const picks: string[] = [];
  const d = depsAt(clock, undefined, picks);
  const seen: string[] = [];
  for (let i = 0; i < 3; i++) {
    const r = deal(d, { userId: null }, dealIn({ seen }));
    assert.ok(r.ok);
    if (r.ok) seen.push(r.card.id);
  }
  assert.equal(new Set(picks).size, 3, "three different cards");
  // Old saves hold raw ids: they map too, and the prompt rides along for near-duplicate matching.
  const avoid = avoidList(d, [BANK[0]!.id, publicCardId(BANK[1]!)]);
  assert.deepEqual(avoid, [BANK[0]!.id, BANK[1]!.id, BANK[0]!.q, BANK[1]!.q]);
});

test("unknown lamps are refused; street blanks deal from the client's description; the retired ladders deal nothing", () => {
  const clock = { t: 0 };
  assert.deepEqual(deal(depsAt(clock), { userId: null }, dealIn({ poiId: "nowhere" })), { ok: false, reason: "unknown-lamp" });
  const blank = deal(depsAt(clock), { userId: null }, dealIn({ poiId: "blank-1", blank: { name: "Lamp on 6th", kind: "landmark", tier: "white" } }));
  assert.ok(blank.ok);
  if (blank.ok) assert.equal(openToken("test-secret", blank.token)!.k, "white");
  for (const id of ["__run__", "__stack__", "__climb__"]) assert.deepEqual(deal(depsAt(clock), { userId: null }, dealIn({ poiId: id, step: 2 })), { ok: false, reason: "unknown-lamp" }, id);
  const spark = deal(depsAt(clock), { userId: null }, dealIn({ spark: true }));
  if (spark.ok) assert.equal(openToken("test-secret", spark.token)!.k, null, "sparks clear nothing on the rolls");
});

test("the server clock bounds the answer time: a client can't claim a perfect it didn't earn", () => {
  assert.equal(effectiveMs(2000, 2500), 2000);
  assert.equal(effectiveMs(500, 8000), 8000 - RTT_GRACE_MS);
  assert.equal(gradeOf(3000).grade, "perfect");
  assert.equal(gradeOf(3001).grade, "great");
  assert.equal(gradeOf(10001).grade, "good");
});

test("grading: right, wrong, timed out; the answer only comes back with the grade", async () => {
  const clock = { t: 5_000_000 };
  const d = depsAt(clock);
  const r = deal(d, { userId: null }, dealIn());
  assert.ok(r.ok);
  if (!r.ok) return;
  clock.t += 2600;
  const ok = await grade(d, { userId: null }, GradeIn.parse({ token: r.token, choice: "Colorado", clientMs: 2300 }));
  assert.ok(ok.ok && ok.correct && ok.grade === "perfect" && ok.mult === 1 && ok.answer === "Colorado" && ok.fact);
  assert.ok(ok.ok && !ok.credited, "guests are graded but nothing is written");

  const r2 = deal(d, { userId: null }, dealIn());
  if (!r2.ok) return;
  clock.t += 9000;
  const cheat = await grade(d, { userId: null }, { token: r2.token, choice: "Colorado", clientMs: 400 });
  assert.ok(cheat.ok && cheat.correct && cheat.grade === "great" && cheat.elapsedMs === 9000 - RTT_GRACE_MS);

  const r3 = deal(d, { userId: null }, dealIn());
  if (!r3.ok) return;
  clock.t += 4000;
  const wrong = await grade(d, { userId: null }, { token: r3.token, choice: "Brazos", clientMs: 3900 });
  assert.ok(wrong.ok && !wrong.correct && wrong.grade === null && wrong.mult === 0 && wrong.answer === "Colorado");

  const r4 = deal(d, { userId: null }, dealIn());
  if (!r4.ok) return;
  clock.t += 25000 + 3000;
  const late = await grade(d, { userId: null }, { token: r4.token, choice: "Colorado", clientMs: 1000 });
  assert.ok(late.ok && late.timedOut && !late.correct, "past the wick it's a miss whatever was chosen");
  const r5 = deal(d, { userId: null }, dealIn());
  if (!r5.ok) return;
  const out = await grade(d, { userId: null }, { token: r5.token, choice: null, clientMs: 25000 });
  assert.ok(out.ok && out.timedOut && !out.correct && out.answer === "Colorado");
});

test("tokens: tampering and someone else's token are refused; a token grades once", async () => {
  const clock = { t: 9_000_000 };
  const d = depsAt(clock);
  const r = deal(d, { userId: "ann" }, dealIn());
  if (!r.ok) return assert.fail("deal");
  const body = openToken("test-secret", r.token)!;
  const forged = sealToken("wrong-secret", { ...body, t: body.t - 1 });
  assert.deepEqual(await grade(d, { userId: "ann" }, { token: forged, choice: "Colorado", clientMs: 1 }), { ok: false, reason: "bad-token" });
  const [b64] = r.token.split(".");
  const swapped = `${Buffer.from(JSON.stringify({ ...body, t: 0 })).toString("base64url")}.${r.token.split(".")[1]}`;
  assert.notEqual(swapped.split(".")[0], b64);
  assert.deepEqual(await grade(d, { userId: "ann" }, { token: swapped, choice: "Colorado", clientMs: 1 }), { ok: false, reason: "bad-token" });
  assert.deepEqual(await grade(d, { userId: "ben" }, { token: r.token, choice: "Colorado", clientMs: 1 }), { ok: false, reason: "not-yours" });
  assert.deepEqual(await grade(d, { userId: null }, { token: r.token, choice: "Colorado", clientMs: 1 }), { ok: false, reason: "not-yours" });

  const g = deal(d, { userId: null }, dealIn());
  if (!g.ok) return;
  clock.t += 5000;
  const first = await grade(d, { userId: null }, { token: g.token, choice: "Brazos", clientMs: 4000 });
  const again = await grade(d, { userId: null }, { token: g.token, choice: "Colorado", clientMs: 4000 });
  assert.ok(first.ok && !first.correct);
  assert.ok(again.ok && again.replay && !again.correct, "learning the answer and re-sending doesn't flip the grade");
});

test("signed-in: the server writes the plate event and the rolls clear itself, once per token", async () => {
  const sql = await db();
  const clock = { t: Date.UTC(2026, 9, 3, 12) };
  const d = depsAt(clock, sql);
  const r = deal(d, { userId: "ann" }, dealIn());
  if (!r.ok) return assert.fail("deal");
  clock.t += 2000;
  const ok = await grade(d, { userId: "ann" }, { token: r.token, choice: "Colorado", clientMs: 1900 });
  assert.ok(ok.ok && ok.correct && ok.credited && ok.clearTier === "blue");
  const clears = await sql<{ tier: string; correct: number; display_name: string }>`select tier, correct, display_name from vault_clears where user_id = 'ann'`;
  assert.deepEqual(clears.map((c) => [c.tier, Number(c.correct)]), [["blue", 1]]);
  const ev = await sql<{ plate_id: string; correct: boolean; latency_ms: number; save_id: string }>`select plate_id, correct, latency_ms, save_id from plate_events`;
  assert.equal(ev.length, 1);
  assert.equal(ev[0]!.plate_id, BANK[0]!.id, "stats stay keyed by the raw id the retune uses");
  assert.equal(ev[0]!.save_id, SAVE);
  // Replay (even after the in-memory ring is gone — another instance): first result stands, no second clear.
  resetGradeRing();
  const again = await grade(d, { userId: "ann" }, { token: r.token, choice: "Colorado", clientMs: 1900 });
  assert.ok(again.ok && again.replay && !again.credited);
  const after = await sql<{ correct: number }>`select correct from vault_clears where user_id = 'ann'`;
  assert.equal(Number(after[0]!.correct), 1);
  // A wrong answer is recorded (standings accuracy) but clears nothing.
  const w = deal(d, { userId: "ann" }, dealIn({ seen: [r.card.id] }));
  if (!w.ok) return;
  clock.t += 4000;
  const miss = await grade(d, { userId: "ann" }, { token: w.token, choice: "nope", clientMs: 3900 });
  assert.ok(miss.ok && !miss.correct && miss.credited && miss.clearTier === null);
  const n = await sql<{ n: number }>`select count(*)::int as n from plate_events where user_id = 'ann'`;
  assert.equal(Number(n[0]!.n), 2);
  const stats = await sql<{ shown: number }>`select sum(shown)::int as shown from plate_stats`;
  assert.equal(Number(stats[0]!.shown), 2);
});

test("a guest token graded by a signed-in walker grades but credits nothing", async () => {
  const sql = await db();
  const clock = { t: Date.UTC(2026, 9, 3, 13) };
  const d = depsAt(clock, sql);
  const r = deal(d, { userId: null }, dealIn());
  if (!r.ok) return;
  clock.t += 2000;
  const g = await grade(d, { userId: "ann" }, { token: r.token, choice: "Colorado", clientMs: 1900 });
  assert.ok(g.ok && g.correct && !g.credited);
  const clears = await sql`select * from vault_clears`;
  assert.equal(clears.length, 0);
});

test("0.1.107 lock-out: a wrong keyed answer writes a ledger row and the server refuses that vault until it runs out", async () => {
  const { LOCKOUT_SHORT_MS, lockoutKey, lockoutMs, lockClock, lockable } = await import("./lockout.ts");
  assert.equal(lockoutMs("white"), 3 * 60_000);
  assert.equal(lockoutMs("green"), 3 * 60_000);
  assert.equal(lockoutMs("amber"), 5 * 60_000);
  assert.equal(lockoutMs("violet"), 5 * 60_000);
  assert.equal(lockClock(252_000), "4:12");
  assert.equal(lockable("__run__"), false);
  assert.equal(lockable("blitz-x"), false);
  const sql = await db();
  const clock = { t: Date.UTC(2026, 10, 2, 12) };
  const d = depsAt(clock, sql);
  const r = await dealFor(d, { userId: "ann" }, dealIn());
  if (!r.ok) return assert.fail("deal");
  clock.t += 3000;
  const miss = await grade(d, { userId: "ann" }, { token: r.token, choice: "nope", clientMs: 2900 });
  assert.ok(miss.ok && !miss.correct);
  if (!miss.ok) return;
  assert.equal(miss.lockoutMs, LOCKOUT_SHORT_MS, "blue (II) locks 3 minutes");
  const row = await sql<{ detail: string }>`select detail from wallet_ledger where user_id = 'ann' and op_key = ${lockoutKey(LAMP.id)}`;
  assert.equal(Number(row[0]!.detail), clock.t + LOCKOUT_SHORT_MS);
  // A reload (fresh client, no local state) still can't deal there.
  clock.t += 60_000;
  const blocked = await dealFor(d, { userId: "ann" }, dealIn());
  assert.deepEqual(blocked, { ok: false, reason: "locked-out", leftMs: LOCKOUT_SHORT_MS - 60_000 });
  clock.t += LOCKOUT_SHORT_MS;
  const again = await dealFor(d, { userId: "ann" }, dealIn());
  assert.ok(again.ok, "opens again once the lock-out runs out");
  // A right answer locks nothing; a guest gets the time but no row.
  if (!again.ok) return;
  const hit = await grade(d, { userId: "ann" }, { token: again.token, choice: "Colorado", clientMs: 1000 });
  assert.ok(hit.ok && hit.lockoutMs === undefined);
  const g = deal(d, { userId: null }, dealIn());
  if (!g.ok) return;
  const gm = await grade(d, { userId: null }, { token: g.token, choice: "nope", clientMs: 1000 });
  assert.ok(gm.ok && gm.lockoutMs === LOCKOUT_SHORT_MS);
});

test("0.1.220 lock-out follows the walker across linked sign-ins (player_links), not just the session id", async () => {
  const { LOCKOUT_SHORT_MS, lockoutKey } = await import("./lockout.ts");
  const link = (sql: Sql, alias: string, primary: string) => sql`insert into player_links (alias_id, primary_id, how) values (${alias}, ${primary}, 'code')`;
  const missAt = async (d: TriviaDeps, clock: { t: number }, userId: string) => {
    const r = await dealFor(d, { userId }, dealIn());
    if (!r.ok) return assert.fail(`deal for ${userId}`);
    clock.t += 3000;
    const g = await grade(d, { userId }, { token: r.token, choice: "nope", clientMs: 2900 });
    assert.ok(g.ok && !g.correct && g.lockoutMs === LOCKOUT_SHORT_MS);
  };

  // Miss on the primary: the linked alias is refused there too, an unrelated walker and another vault are not.
  {
    const sql = await db();
    await link(sql, "ann-alias", "ann");
    const clock = { t: Date.UTC(2026, 11, 4, 12) };
    const other: Poi = { ...LAMP, id: "other-vault", name: "Other Vault" };
    const d: TriviaDeps = { ...depsAt(clock, sql), namedPoi: (_city, id) => (id === LAMP.id ? LAMP : id === other.id ? other : null) };
    await missAt(d, clock, "ann");
    clock.t += 60_000;
    assert.deepEqual(await dealFor(d, { userId: "ann-alias" }, dealIn()), { ok: false, reason: "locked-out", leftMs: LOCKOUT_SHORT_MS - 60_000 });
    assert.ok((await dealFor(d, { userId: "bob" }, dealIn())).ok, "an unrelated walker is not locked");
    assert.ok((await dealFor(d, { userId: "ann-alias" }, dealIn({ poiId: other.id }))).ok, "another vault is not locked");
    // The lock runs out for the alias too, and a right answer from the alias then grades clean.
    clock.t += LOCKOUT_SHORT_MS;
    const open = await dealFor(d, { userId: "ann-alias" }, dealIn());
    if (!open.ok) return assert.fail("alias deals once the lock-out runs out");
    clock.t += 1000;
    const hit = await grade(d, { userId: "ann-alias" }, { token: open.token, choice: "Colorado", clientMs: 900 });
    assert.ok(hit.ok && hit.correct && hit.lockoutMs === undefined);
    assert.ok((await dealFor(d, { userId: "ann" }, dealIn())).ok, "primary is open again too");
  }

  // Miss on the alias: the row is written under the primary id, and the primary is refused.
  {
    const sql = await db();
    await link(sql, "ann-alias", "ann");
    const clock = { t: Date.UTC(2026, 11, 4, 12) };
    const d = depsAt(clock, sql);
    await missAt(d, clock, "ann-alias");
    const rows = await sql<{ user_id: string }>`select user_id from wallet_ledger where op_key = ${lockoutKey(LAMP.id)}`;
    assert.deepEqual(rows.map((r) => r.user_id), ["ann"], "written under the canonical id");
    assert.deepEqual(await dealFor(d, { userId: "ann" }, dealIn()), { ok: false, reason: "locked-out", leftMs: LOCKOUT_SHORT_MS });
  }

  // Bypass attempt: miss on A, then link A to B after the miss (a legacy row under the alias id). B is still refused.
  {
    const sql = await db();
    const clock = { t: Date.UTC(2026, 11, 4, 12) };
    const d = depsAt(clock, sql);
    await missAt(d, clock, "ann-alias");
    await link(sql, "ann-alias", "ann");
    clock.t += 30_000;
    assert.deepEqual(await dealFor(d, { userId: "ann" }, dealIn()), { ok: false, reason: "locked-out", leftMs: LOCKOUT_SHORT_MS - 30_000 });
    assert.ok((await dealFor(d, { userId: "bob" }, dealIn())).ok, "an unrelated walker is not locked");
  }
});

test("0.1.159 Comet vault: server clock + baked spot only, once per window, a replay pays once", async () => {
  const { COMET_SKEW_MS, cometById, cometEnd, cometId, cometOfWindow, cometStart, cometWindow } = await import("./eventVault.ts");
  const { syncPlayer } = await import("./walletApply.ts");
  const { freshUnlocks } = await import("./cityPass.ts");
  const { lampGiftClock, welcomeClock } = await import("./lampGift.ts");
  welcomeClock.cutoff = "2999-01-01T00:00:00Z";
  lampGiftClock.cutoff = "2000-01-01T00:00:00Z";
  const sql = await db(["0013_trivia_recent.sql", "0014_walk_distance.sql"]);
  const city = "austin" as const;
  const w = cometWindow(city, Date.UTC(2026, 10, 11)) + 1;
  const id = cometId(city, w);
  const spot = cometOfWindow(city, w)!;
  const clock = { t: cometStart(city, w) + 4 * 60_000 };
  const base = depsAt(clock, sql);
  const d: TriviaDeps = { ...base, namedPoi: (c, pid) => base.namedPoi(c, pid) ?? cometById(c, pid, clock.t, COMET_SKEW_MS) };
  const comet = (over: Partial<Parameters<typeof deal>[2]> = {}) => dealIn({ poiId: id, ...over });

  // Guests and signed-in walkers both deal inside the window, as tier III (green) at the baked spot.
  const g = await dealFor(d, { userId: null }, comet());
  assert.ok(g.ok, "guest deal inside the window");
  if (!g.ok) return;
  const gb = openToken("test-secret", g.token)!;
  assert.equal(gb.k, "green");
  assert.equal(gb.x?.pt, "green");
  assert.equal(gb.x?.la, spot.lat, "the sealed spot is the server's, not the client's");

  // A forged blank (white tier, any name) is ignored: still green.
  const forged = await dealFor(d, { userId: null }, comet({ blank: { name: "Cheap", kind: "landmark", tier: "white" }, pay: { streak: 0, loot: 1, lucky: false, cloth: null, charmDay: "", charmTopics: [], lat: 1, lng: 1 } }));
  assert.ok(forged.ok);
  if (!forged.ok) return;
  assert.equal(openToken("test-secret", forged.token)!.k, "green");
  assert.equal(openToken("test-secret", forged.token)!.x?.la, spot.lat);
  // No sparks at a comet.
  assert.deepEqual(await dealFor(d, { userId: null }, comet({ spark: true })), { ok: false, reason: "no-match" });

  // Outside the window (past the minute of skew), even with a blank, it is refused.
  const saved = clock.t;
  clock.t = cometEnd(city, w) + COMET_SKEW_MS + 1;
  assert.deepEqual(await dealFor(d, { userId: null }, comet({ blank: { name: "x", kind: "landmark", tier: "green" } })), { ok: false, reason: "unknown-lamp" });
  clock.t = cometStart(city, w) - 1;
  assert.deepEqual(await dealFor(d, { userId: null }, comet()), { ok: false, reason: "unknown-lamp" });
  assert.deepEqual(await dealFor(d, { userId: null }, dealIn({ poiId: cometId(city, w + 1) })), { ok: false, reason: "unknown-lamp" }, "a future window");
  clock.t = saved;

  // Signed in with a green key on the server: deal, answer right, the ev: row lands and the comet pays.
  await syncPlayer(sql, "ann", { coins: 0, keys: { green: 3 }, cities: { ...freshUnlocks(), start: "austin", unlocked: ["austin"] } }, "annphone1");
  const a = await dealFor(d, { userId: "ann" }, comet());
  assert.ok(a.ok, "signed-in deal inside the window");
  if (!a.ok) return;
  assert.equal(a.wallet?.keys.green, 2, "the green key is spent through spendDealt");
  // A second card dealt before the first is graded (two tabs).
  const twin = await dealFor(d, { userId: "ann" }, comet());
  assert.ok(twin.ok);
  if (!twin.ok) return;
  clock.t += 2000;
  const right = await grade(d, { userId: "ann" }, { token: a.token, choice: "Colorado", clientMs: 1900 });
  assert.ok(right.ok && right.correct && right.credited);
  if (!right.ok) return;
  assert.ok(right.award?.boosts.some((b) => b.startsWith("Comet ×1.5")), "comet bonus on the award");
  assert.ok((right.award?.keys.blue ?? 0) >= 1, "the guaranteed blue key");
  const ev = await sql<{ op_key: string }>`select op_key from wallet_ledger where user_id = 'ann' and op_key = ${"ev:" + id}`;
  assert.equal(ev.length, 1);
  const gradeRow = await sql<{ detail: string }>`select detail from wallet_ledger where user_id = 'ann' and op_key like 'grade:%'`;
  assert.ok(gradeRow.some((r) => String(r.detail).includes('"ev":1')), "the grade row carries ev:1");
  // A replayed token changes nothing.
  const coins = right.wallet!.coins;
  const replay = await grade(d, { userId: "ann" }, { token: a.token, choice: "Colorado", clientMs: 1900 });
  assert.ok(replay.ok && replay.replay);
  if (!replay.ok) return;
  assert.equal(replay.wallet?.coins, coins, "a replay pays nothing more");
  assert.equal((await sql`select op_key from wallet_ledger where op_key like 'ev:%'`).length, 1);
  // The twin card, answered right after the clear, pays as a plain green vault (the bonus is paid once).
  const twinCard = BANK.find((c) => publicCardId(c) === twin.card.id)!;
  const twinG = await grade(d, { userId: "ann" }, { token: twin.token, choice: twinCard.answer, clientMs: 1000 });
  assert.ok(twinG.ok && twinG.correct);
  if (!twinG.ok) return;
  assert.ok(!twinG.award?.boosts.some((b) => b.startsWith("Comet")), "no second comet bonus");
  assert.equal(twinG.award?.keys.blue ?? 0, 0, "no second blue key");
  // A fresh deal (a reload, another device) after the clear is refused for the rest of the window.
  assert.deepEqual(await dealFor(d, { userId: "ann" }, comet()), { ok: false, reason: "comet-done" });
  // A second sign-in linked to the same pocket shares that claim. The bonus was already paid into it.
  await sql`insert into player_links (alias_id, primary_id, how) values ('ann-alias', 'ann', 'code')`;
  assert.deepEqual(await dealFor(d, { userId: "ann-alias" }, comet()), { ok: false, reason: "comet-done" }, "a linked sign-in does not take the comet again");
  // The next window is a new comet.
  clock.t = cometStart(city, w + 1) + 60_000;
  const next = await dealFor(d, { userId: "ann" }, dealIn({ poiId: cometId(city, w + 1) }));
  assert.ok(next.ok, "next comet deals");
});

const TF: Extract<FormatQ, { kind: "tf" }> = {
  kind: "tf",
  q: "At sea level, pure water boils at about 100 °C.",
  answer: "True",
  fact: "At standard pressure it does.",
  cat: "science",
  diff: 1,
  id: "tf-sci-boil",
  rarity: "white",
};
const NEAR: Extract<FormatQ, { kind: "near" }> = {
  kind: "near",
  q: "About how much is 387 × 42?",
  value: 16254,
  diff: 2,
  id: "gna0-16254",
  rarity: "amber",
};
const AMBER_LAMP: Poi = { id: "math-lamp", name: "Math lamp", lat: 30.28, lng: -97.74, kind: "campus", tier: "amber", lore: "" };
const WHITE_LAMP: Poi = { ...LAMP, id: "white-lamp", tier: "white", name: "White lamp" };

function nonceThat(wantHit: boolean): string {
  for (let i = 0; i < 20_000; i++) {
    const n = `n${i}`;
    if ((nonceRoll("kl-format", n) < FORMAT_CHANCE) === wantHit) return n;
  }
  throw new Error("no nonce");
}

function fmtDeps(clock: { t: number }, sql?: Sql, poi: Poi = WHITE_LAMP): TriviaDeps {
  const d = depsAt(clock, sql);
  const bank = new Map<string, FormatQ>();
  for (const c of [TF, NEAR]) {
    bank.set(c.id, c);
    bank.set(publicFormatId(c), c);
  }
  return {
    ...d,
    namedPoi: (_city, id) => (id === poi.id ? poi : d.namedPoi(_city, id)),
    fmt: (id) => bank.get(id) ?? null,
    pickFormat: (kind, _cat, _tier) => (kind === "tf" ? TF : NEAR),
  };
}

const fmtIn = (over: Partial<Parameters<typeof deal>[2]> = {}) =>
  DealIn.parse({ city: "austin", cat: "science", poiId: WHITE_LAMP.id, windowMs: 25000, seen: [], saveId: SAVE, formats: ["tf", "near"], ...over });

test("0.1.158: a format card is dealt only when the deal opts in, and the public card carries no answer, value or fact", () => {
  const clock = { t: 1_000_000 };
  const hit = nonceThat(true);
  const miss = nonceThat(false);
  const d = { ...fmtDeps(clock), nonce: () => hit };
  const r = deal(d, { userId: null }, fmtIn());
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.card.kind, "tf");
  assert.deepEqual(r.card.choices, ["True", "False"]);
  const wire = JSON.stringify(r);
  assert.doesNotMatch(wire, /"answer"|At standard pressure|"value"/);
  assert.ok(!wire.includes(TF.fact!));
  assert.ok(!wire.includes(TF.id));
  assert.equal(r.card.id, publicFormatId(TF));
  assert.match(r.card.id, /^f/);
  const body = openToken("test-secret", r.token)!;
  assert.equal(body.f, "tf");
  assert.ok(!JSON.stringify(body).includes("True"));

  const noOpt = deal({ ...fmtDeps(clock), nonce: () => hit }, { userId: null }, dealIn({ poiId: WHITE_LAMP.id }));
  assert.ok(noOpt.ok && !("kind" in (noOpt.ok ? noOpt.card : {}) && noOpt.ok && noOpt.card.kind));
  if (noOpt.ok) assert.equal(noOpt.card.kind, undefined);

  const rolledOut = deal({ ...fmtDeps(clock), nonce: () => miss }, { userId: null }, fmtIn());
  assert.ok(rolledOut.ok);
  if (rolledOut.ok) assert.equal(rolledOut.card.kind, undefined);

  const nearDeps = { ...fmtDeps(clock, undefined, AMBER_LAMP), nonce: () => hit };
  const near = deal(nearDeps, { userId: null }, fmtIn({ cat: "math", poiId: AMBER_LAMP.id }));
  assert.ok(near.ok);
  if (!near.ok) return;
  assert.equal(near.card.kind, "near");
  assert.deepEqual(near.card.choices, []);
  assert.equal(near.windowMs, 25000 + NEAR_EXTRA_MS);
  const nearWire = JSON.stringify(near);
  assert.doesNotMatch(nearWire, /16254|"value"/);
  assert.equal(openToken("test-secret", near.token)!.f, "near");
});

test("0.1.158: formatFor only allows TF at white/blue/green and Closest Number at amber/red/violet math lamps", () => {
  const hit = nonceThat(true);
  const miss = nonceThat(false);
  const base = fmtIn();
  assert.equal(formatFor(base, WHITE_LAMP, "science", hit), "tf");
  assert.equal(formatFor(base, WHITE_LAMP, "science", miss), null);
  assert.equal(formatFor(dealIn(), WHITE_LAMP, "science", hit), null, "no opt-in, no format");
  assert.equal(formatFor({ ...base, spark: true }, WHITE_LAMP, "science", hit), null);
  assert.equal(formatFor(base, { ...WHITE_LAMP, id: "placed-1" }, "science", hit), null);
  assert.equal(formatFor(base, { ...WHITE_LAMP, id: "blitz-1" }, "science", hit), null);
  assert.equal(formatFor(base, { ...WHITE_LAMP, id: "comet-austin-1" }, "science", hit), null, "a Comet vault is not a street lamp");
  assert.equal(formatFor(fmtIn({ cat: "math", poiId: AMBER_LAMP.id }), AMBER_LAMP, "math", hit), "near");
  assert.equal(formatFor(fmtIn({ cat: "science", poiId: AMBER_LAMP.id }), AMBER_LAMP, "science", hit), null, "non-math amber is not Closest Number");
  assert.equal(formatFor(base, AMBER_LAMP, "math", hit), "near");
});

test("0.1.158: Closest Number grades on the sliding scale, never on speed; a four-choice guess is wrong", async () => {
  const clock = { t: 2_000_000 };
  const hits: string[] = [];
  for (let i = 0; hits.length < 8 && i < 40_000; i++) {
    const n = `n${i}`;
    if (nonceRoll("kl-format", n) < FORMAT_CHANCE) hits.push(n);
  }
  const dealNear = (nonce: string) => {
    resetGradeRing();
    const d = { ...fmtDeps(clock, undefined, AMBER_LAMP), nonce: () => nonce };
    const dealt = deal(d, { userId: null }, fmtIn({ cat: "math", poiId: AMBER_LAMP.id }));
    assert.ok(dealt.ok);
    return { d, dealt };
  };

  const a = dealNear(hits[0]!);
  if (!a.dealt.ok) return;
  clock.t += 4000;
  const exact = await grade(a.d, { userId: null }, GradeIn.parse({ token: a.dealt.token, choice: null, clientMs: 3900, guess: 16254 }));
  assert.ok(exact.ok && exact.correct && exact.grade === "perfect" && exact.mult === 1);
  if (exact.ok) assert.deepEqual(exact.near, { value: 16254, guess: 16254, offPct: 0 });

  const b = dealNear(hits[1]!);
  if (!b.dealt.ok) return;
  // 5% of 16254 is 812.7; 16254 * 0.95 = 15441.3
  const five = await grade(b.d, { userId: null }, { token: b.dealt.token, choice: "ignored", clientMs: 500, guess: 16254 * 0.95 });
  assert.ok(five.ok && five.correct && five.grade === "great");
  if (five.ok) assert.ok(Math.abs(five.mult - 0.8) < 1e-9, String(five.mult));

  const c = dealNear(hits[2]!);
  if (!c.dealt.ok) return;
  const mid = await grade(c.d, { userId: null }, { token: c.dealt.token, choice: null, clientMs: 1000, guess: 16254 * 0.875 });
  assert.ok(mid.ok && mid.correct && mid.grade === "good");
  if (mid.ok) assert.ok(Math.abs(mid.mult - 0.5) < 1e-9, String(mid.mult));

  const d4 = dealNear(hits[3]!);
  if (!d4.dealt.ok) return;
  const far = await grade(d4.d, { userId: null }, { token: d4.dealt.token, choice: null, clientMs: 1000, guess: 1 });
  assert.ok(far.ok && !far.correct && far.grade === null && far.mult === 0);
  if (far.ok) assert.ok(far.near && far.near.guess === 1);

  const d5 = dealNear(hits[4]!);
  if (!d5.dealt.ok) return;
  const timed = await grade(d5.d, { userId: null }, { token: d5.dealt.token, choice: null, clientMs: 1000 });
  assert.ok(timed.ok && timed.timedOut && !timed.correct);

  // A guess on a four-choice token is wrong, even if the choice text is right.
  const four = deal(depsAt(clock), { userId: null }, dealIn());
  if (!four.ok) return;
  const cheat = await grade(depsAt(clock), { userId: null }, { token: four.token, choice: "Colorado", clientMs: 1000, guess: 1 });
  assert.ok(cheat.ok && !cheat.correct, "a guess on a four-choice token grades wrong");
});

test("0.1.158: a wrong Closest Number answer locks the vault and a replay keeps the first result", async () => {
  const sql = await db();
  const clock = { t: Date.UTC(2026, 10, 11, 12) };
  const hit = nonceThat(true);
  const d = { ...fmtDeps(clock, sql, AMBER_LAMP), nonce: () => hit };
  const r = deal(d, { userId: "ann" }, fmtIn({ cat: "math", poiId: AMBER_LAMP.id }));
  assert.ok(r.ok);
  if (!r.ok) return;
  clock.t += 3000;
  const miss = await grade(d, { userId: "ann" }, { token: r.token, choice: null, clientMs: 2900, guess: 1 });
  assert.ok(miss.ok && !miss.correct && miss.lockoutMs && miss.lockoutMs > 0);
  const again = await grade(d, { userId: "ann" }, { token: r.token, choice: null, clientMs: 2900, guess: 16254 });
  assert.ok(again.ok && again.replay && !again.correct, "learning the value and re-sending doesn't flip the grade");
});

test("an unowned coat does not strike a card or refund a spent key", async () => {
  const { syncPlayer } = await import("./walletApply.ts");
  const { freshUnlocks } = await import("./cityPass.ts");
  const { lampGiftClock, welcomeClock } = await import("./lampGift.ts");
  const { thanksClock } = await import("./thanksGift.ts");
  welcomeClock.cutoff = "2999-01-01T00:00:00Z";
  lampGiftClock.cutoff = "2000-01-01T00:00:00Z";
  thanksClock.cutoff = "2000-01-01T00:00:00Z";
  const sql = await db(["0013_trivia_recent.sql"]);
  const clock = { t: 5_000_000 };
  const red: TriviaQ = {
    q: "Which river runs through Austin at dusk?",
    choices: ["Colorado", "Brazos", "Pecos", "Trinity"],
    answer: "Colorado",
    diff: 3,
    id: "red-dusk",
    rarity: "red",
  };
  const lamp: Poi = { ...LAMP, id: "red-lamp", tier: "red" };
  const d = depsAt(clock, sql);
  d.rand = () => 0;
  d.pick = () => red;
  d.card = (id) => (id === red.id || id === publicCardId(red) ? red : null);
  d.namedPoi = (_c, id) => (id === lamp.id ? lamp : null);
  const pay = { streak: 0, loot: 1.1, lucky: false, cloth: null, charmDay: "", charmTopics: [] as ("history" | "science")[], lat: lamp.lat, lng: lamp.lng, scout: "fox" as const };
  const bare = deal(d, { userId: "ann" }, dealIn({ poiId: lamp.id, pay }), [], {});
  assert.ok(bare.ok);
  if (!bare.ok) return;
  assert.equal(bare.card.struck, undefined, "the Fox's strike needs the coat");
  assert.equal(openToken("test-secret", bare.token)?.x?.sc, undefined, "an unowned coat is not sealed");
  const owned = deal(d, { userId: "ann" }, dealIn({ poiId: lamp.id, pay }), [], { scout: "fox" });
  assert.ok(owned.ok && typeof owned.card.struck === "string", "a proven Fox still strikes one wrong option");

  await syncPlayer(sql, "ann", { coins: 0, keys: { red: 1 }, cities: { ...freshUnlocks(), start: "austin", unlocked: ["austin"] } }, "annphone1");
  const dealt = await dealFor(d, { userId: "ann" }, dealIn({ poiId: lamp.id, pay: { ...pay, scout: "turtle" as const } }));
  assert.ok(dealt.ok && dealt.wallet, "dealt, and the red key left the server pocket");
  if (!dealt.ok || !dealt.wallet) return;
  assert.equal(dealt.wallet.keys.red, 0, "the red key is spent on the deal");
  clock.t += 2000;
  const miss = await grade(d, { userId: "ann" }, { token: dealt.token, choice: "nope", clientMs: 1500 });
  assert.ok(miss.ok && !miss.correct);
  if (!miss.ok) return;
  assert.equal(miss.wallet?.keys.red ?? 0, 0, "Plate's key refund needs the coat");
  assert.equal(miss.award?.coins ?? 0, 0, "loot 1.1 without the Fox or Penguin adds no coin");
});

test("0.1.158: Fox and Autopilot never strike a True/False card", () => {
  const clock = { t: 3_000_000 };
  const hit = nonceThat(true);
  // Fox on a TF card must not strike even if the client claims the coat and a car with Autopilot.
  const r = deal({ ...fmtDeps(clock), nonce: () => hit, rand: () => 0 }, { userId: null }, fmtIn({ pay: { streak: 0, loot: 1, lucky: false, cloth: null, charmDay: "", charmTopics: [], lat: 0, lng: 0, scout: "fox", car: "model3" } }));
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.card.kind, "tf");
  assert.equal(r.card.struck, undefined);
  assert.deepEqual(r.card.choices, ["True", "False"]);
});

test("0.1.173: a signed-in order swap pays half once; a replay on another instance keeps the stored result and coins", async () => {
  const { ORDER_CARDS, orderItems, orderLabels } = await import("./banks/order.ts");
  const { syncPlayer } = await import("./walletApply.ts");
  const { canonicalWallet } = await import("./walletSql.ts");
  const { freshUnlocks } = await import("./cityPass.ts");
  const { lampGiftClock, welcomeClock } = await import("./lampGift.ts");
  welcomeClock.cutoff = "2999-01-01T00:00:00Z";
  lampGiftClock.cutoff = "2000-01-01T00:00:00Z";
  const sql = await db(["0013_trivia_recent.sql", "0014_walk_distance.sql"]);
  await syncPlayer(sql, "ann", { coins: 1001, keys: { amber: 3 }, cities: { ...freshUnlocks(), start: "austin", unlocked: ["austin"] } }, "annphone1");
  const card = ORDER_CARDS.find((c) => c.rarity === "amber")!;
  const clock = { t: 5_000_000 };
  const base = fmtDeps(clock, sql, AMBER_LAMP);
  const inp = fmtIn({ poiId: AMBER_LAMP.id, cat: "history", formats: ["tf", "near", "order"] });
  const right = (nonce: string) => {
    const items = orderItems(card, base.secret, nonce);
    return orderLabels(card).map((l) => items.find((x) => x.label === l)!.token);
  };
  const play = async (nonce: string, swap: boolean) => {
    const d: TriviaDeps = { ...base, nonce: () => nonce, pickFormat: () => card, fmt: (id) => (id === card.id || id === publicFormatId(card) ? card : null) };
    const dealt = deal(d, { userId: "ann" }, inp);
    assert.ok(dealt.ok);
    if (!dealt.ok) throw new Error("deal");
    assert.equal(dealt.card.kind, "order");
    const order = right(nonce);
    if (swap) [order[1], order[2]] = [order[2]!, order[1]!];
    clock.t += 2000;
    const before = (await canonicalWallet(sql, "ann")).wallet.coins;
    const g = await grade(d, { userId: "ann" }, { token: dealt.token, choice: null, clientMs: 1900, order });
    assert.ok(g.ok && g.correct && g.credited);
    if (!g.ok) throw new Error("grade");
    return { d, token: dealt.token, g, before, exact: right(nonce) };
  };
  const hits: string[] = [];
  for (let i = 0; hits.length < 2; i++) if (nonceRoll("kl-format", `o${i}`) < FORMAT_CHANCE) hits.push(`o${i}`);

  const swap = await play(hits[0]!, true);
  assert.equal(swap.g.order?.result, "swap");
  assert.ok(swap.g.award && swap.g.wallet && swap.g.award.coins > 0, "the server wallet paid");
  assert.equal(swap.g.order!.coins, swap.g.award!.coins, "the reveal carries the server award");
  assert.equal(swap.g.wallet!.coins - swap.before, swap.g.award!.coins, "wallet delta equals the halved award exactly");
  assert.equal(swap.g.mult, gradeOf(swap.g.elapsedMs).mult, "mult stays as graded: order.result is the only half-coin signal");
  const row = await sql<{ detail: string }>`select detail from wallet_ledger where op_key = ${"grade:" + hits[0]}`;
  assert.match(String(row[0]!.detail), /"oh":1/, "the outcome is stored with the paid coins");

  // Another instance (empty ring) gets the same token again, now with the exact order: nothing changes.
  resetGradeRing();
  clock.t += 60_000;
  const again = await grade(swap.d, { userId: "ann" }, { token: swap.token, choice: null, clientMs: 1900, order: swap.exact });
  assert.ok(again.ok && again.replay && again.correct && !again.credited);
  if (!again.ok) return;
  assert.deepEqual(again.order, swap.g.order, "the first result and coins, never upgraded to exact");
  assert.equal(again.wallet?.coins, swap.g.wallet!.coins, "a replay pays nothing more");
  // And the same instance afterwards (ring now holds the outcome).
  const third = await grade(swap.d, { userId: "ann" }, { token: swap.token, choice: null, clientMs: 1900, order: [] });
  assert.ok(third.ok && third.replay);
  if (third.ok) assert.deepEqual(third.order, swap.g.order);

  // An exact order replayed elsewhere with a swapped (or junk) list stays exact and keeps its full coins.
  const exact = await play(hits[1]!, false);
  assert.equal(exact.g.order?.result, "exact");
  assert.equal(exact.g.wallet!.coins - exact.before, exact.g.award!.coins);
  const exactRow = await sql<{ detail: string }>`select detail from wallet_ledger where op_key = ${"grade:" + hits[1]}`;
  assert.doesNotMatch(String(exactRow[0]!.detail), /"oh":1/);
  resetGradeRing();
  const swapped = [...exact.exact];
  [swapped[0], swapped[1]] = [swapped[1]!, swapped[0]!];
  for (const order of [swapped, ["junk"]]) {
    resetGradeRing();
    const r = await grade(exact.d, { userId: "ann" }, { token: exact.token, choice: null, clientMs: 1900, order });
    assert.ok(r.ok && r.replay);
    if (r.ok) assert.deepEqual(r.order, exact.g.order);
  }

  // A signed-in walker whose wallet write fails gets 0, never a made-up guest figure.
  const lost = hits[1]! + "x";
  let n = lost;
  for (let i = 0; nonceRoll("kl-format", n) >= FORMAT_CHANCE; i++) n = `${lost}${i}`;
  const noWallet: TriviaDeps = { ...base, sql: undefined, nonce: () => n, pickFormat: () => card, fmt: () => card };
  const dealt = deal(noWallet, { userId: "ann" }, inp);
  assert.ok(dealt.ok);
  if (!dealt.ok) return;
  const g = await grade(noWallet, { userId: "ann" }, { token: dealt.token, choice: null, clientMs: 1900, order: right(n) });
  assert.ok(g.ok && g.correct && !g.award);
  if (g.ok) assert.deepEqual(g.order, { result: "exact", labels: orderLabels(card), coins: 0 });
});
