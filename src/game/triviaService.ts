import { orderItems, orderLabels, orderScore } from "./banks/order.ts";
import { isClassic } from "./classicKind.ts";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { autopilotStrike, perkFavs, regenHit } from "./carPerks.ts";
import { isCarId, type CarId } from "./cars.ts";
import { doubleUpHit, rummageHit, scoutOf, shellBackHit, strikeOption } from "./scoutPerks.ts";
import type { Sql } from "../lib/db.ts";
import { lockable, lockoutLeftForWalker, lockoutMs, noteLockout } from "./lockout.ts";
import { loadRecent, noteDealt } from "./triviaRecent.ts";
import { randomCat } from "./triviaMeta.ts";
import { paintsForEvent, shadowPaints } from "./shadowRoll.ts";
import type { PaintId } from "./ingredients.ts";
import type { CityId, FormatQ, Poi, PoiKind, ScoutId, Tier, TriviaCat, TriviaDiff, TriviaQ } from "./types";
import { NEAR_EXTRA_MS, nearScore } from "./nearScore.ts";
import type { DealInput, DealResult, GradeInput, GradeResult, Grade, ServerAward, ServerWallet } from "./triviaSchema";
import { SCOUTS } from "./data.ts";
import { hearthLast, hearthNext, hearthSteps, hearthTierAt, hearthVersion, type HearthVersion } from "./hearthMulti.ts";
import { clampCloth, clampLoot, clampStreak, LUCKY_MATCH_CHANCE, PERFECT_BLUE_CHANCE } from "./wallet.ts";
import { cleanOrder, type OrderOutcome } from "./orderPay.ts";
import { awardGrade, carsOf, noteBlitzCard, ownedOf, spendDealt } from "./walletApply.ts";
import { isComet } from "./eventVault.ts";
import { canonicalId } from "./playerLinks.ts";
export { DealIn, GradeIn, SEEN_MAX } from "./triviaSchema.ts";
export type { DealInput, DealResult, GradeInput, GradeResult, Grade, PublicCard } from "./triviaSchema";
export { NEAR_EXTRA_MS, nearScore } from "./nearScore.ts";

/**
 * 0.0.53 server-side trivia — SERVER-ONLY (node:crypto, the bank). The browser asks for one card at a time
 * (deal) and sends back the chosen text (grade); the correct answer, its index and the fact never leave the
 * server until the card is graded.
 *
 * - **Deal**: the server picks the card from its own bank (same picker as before: anti-repeat memory from the
 *   save's seen ids, tier/rarity ladder, place topics and door quizzes),
 *   shuffles the four choices and returns them with a *public* card id and a signed pending-card token.
 * - **Public id**: `c` + sha256(prompt + sorted choices). The old id is fnv1a(prompt + answer), which a client
 *   holding the four choices could brute-force back to the answer, so the raw id stays on the server. Sorting
 *   the choices means the public id says nothing about which one is right; it is stable across deploys (no
 *   secret), so the save's anti-repeat memory survives restarts.
 * - **Token**: base64url JSON + HMAC-SHA256 (stateless, no migration). It carries the public id, who it was
 *   dealt to (signed-in user or anonymous guest), the server deal time, the answer window, the city, the tier a
 *   right answer clears on the rolls, and a random nonce. Nothing in it reveals the answer.
 * - **Grade**: the server checks the token, looks the card up, compares the chosen text, times the answer on its
 *   own clock (a client can't claim a sub-3 s "perfect" the server didn't see — see `effectiveMs`), grades it
 *   (perfect/great/good and the base coin multiplier) and, for a signed-in walker, writes the result itself:
 *   the plate event (standings/retune stats) and, on a right answer, the +1 clear on the rolls. The client no
 *   longer reports clears or plate events. A token grades once (DB row per nonce for signed-in walkers, an
 *   in-memory ring for guests); a replay gets the first result back and credits nothing.
 */

export const TOKEN_VERSION = 1;
/** Network allowance subtracted from the server-timed answer. A client may claim faster than the server saw by at
 *  most this much, so "perfect" (≤ 3.0 s) needs the server to see the answer within 4.2 s of the deal. */
export const RTT_GRACE_MS = 1200;
/** Past the wick plus this, the card is graded as timed out whatever was chosen. */
export const LATE_GRACE_MS = 2500;
export const PERFECT_MS = 3000;
export const GREAT_MS = 10000;
/** Answer window bounds (25 s wick + scholar 3 s + press pass 5 s + perks; sparks are 20 s). */
export const WINDOW_MIN_MS = 15000;
export const WINDOW_MAX_MS = 40000;

/** 0.1.168: deal ids `where-<from>-<to>` are the Loop's Where am I? card. */
export const WHERE_PREFIX = "where-";

export type Viewer = { userId: string | null };

type TokenBody = {
  v: number;
  /** Public card id. */
  c: string;
  /** Subject: "u:<user id>" or "g" (anonymous guest). */
  s: string;
  /** Server deal time (ms). */
  t: number;
  /** Answer window (ms). */
  w: number;
  city: CityId;
  /** Rarity and difficulty of the dealt card, for the plate event. */
  r: Tier;
  d: TriviaDiff;
  /** Tier a right answer clears on the rolls (null for sparks). */
  k: Tier | null;
  /** 1 when this card can drop paint (a lamp, or the last card of a Run/Stack). */
  pr?: 0 | 1;
  sv: string;
  n: string;
  /** 0.1.158: the card's format, set by the server ("tf" True/False, "near" Closest Number). Absent: four choices. */
  f?: "tf" | "near" | "order" | "pic";
  /**
   * Pay context sealed at deal (0.0.78). The grade recomputes coins from this plus its own clock and rolls.
   * Absent on a token dealt before the wallet moved server-side: that grade pays with the defaults.
   */
  x?: {
    sk: number;
    lt: number;
    lk: 0 | 1;
    cl: string | null;
    cd: string;
    ct: string[];
    la: number;
    ln: number;
    pv: string;
    pt: Tier;
    pi: string;
    cat: string;
    /** 0.1.116: 1 when the player picked Random (cat is the field the server rolled). */
    rn?: 1;
    /** 0.1.117 Double/Triple Hearth: version, this step, steps in all, fields used before this step. */
    hv?: number;
    hs?: number;
    hn?: number;
    hu?: string[];
    /** 0.0.96: worn coat at deal time. */
    sc?: string;
    /** 0.1.45: the seated car, only when the server found its car:<id> row. */
    cr?: string;
    /** 0.1.45: 1 when the server found the worn coat among the account's scouts (its favorite category counts). */
    fs?: 1;
    /** 0.1.179: 1 when the server struck a wrong option on this card (the Fox's strike or Autopilot). */
    st?: 1;
  };
};

export type TriviaDeps = {
  now: () => number;
  /** HMAC key for pending-card tokens. */
  secret: string;
  /** Server picker (trivia.ts pickTrivia). */
  pick: (city: CityId, cat: TriviaCat, poi: Poi, tier: Tier, avoid: readonly string[], want?: TriviaDiff) => TriviaQ;
  /** Card by public id or raw id. */
  card: (id: string) => TriviaQ | null;
  /** 0.1.158: a True/False or Closest Number card by public or raw id (a separate index from `card`). */
  fmt?: (id: string) => FormatQ | null;
  /** 0.1.158: a format card for this lamp, or null (nothing fits or everything was seen): deal four choices then. */
  pickFormat?: (kind: "tf" | "near" | "order" | "pic", cat: TriviaCat, tier: Tier, avoid: readonly string[], roll: number, opts?: { pic?: string }) => FormatQ | null;
  /** 0.1.207 DEV only: force a picture-clue deal of this opaque stamp id. */
  forcePic?: string;
  /** 0.1.168: a Where am I? card for the Loop (whereAmI.ts), or null: the deal falls back to `pick`. */
  pickWhere?: (city: CityId, avoid: readonly string[], rand?: () => number) => TriviaQ | null;
  /** A named lamp of this city, or null. */
  namedPoi: (city: CityId, poiId: string) => Poi | null;
  /** Signed-in writes; absent (or throwing) leaves the grade intact and credits nothing. */
  sql?: () => Promise<Sql>;
  rand?: () => number;
  /** Paint rolls only. Deal shuffle keeps using `rand`, so a test can force a can without reshuffling. */
  roll?: () => number;
  nonce?: () => string;
};

const b64u = (buf: Buffer) => buf.toString("base64url");

/** Public card id: says which card, never which choice is right (choices are sorted before hashing). */
export function publicCardId(card: { q: string; choices: readonly string[] }): string {
  const h = createHash("sha256").update(`kl53\0${card.q}\0${[...card.choices].sort().join("\0")}`).digest();
  return `c${b64u(h).slice(0, 14)}`;
}

/** 0.1.158: a format card's public id. `f` + sha256(kind + prompt): never the answer or the value. */
export function publicFormatId(card: { kind: "tf" | "near" | "order" | "pic"; q: string; items?: { label: string }[]; pic?: string }): string {
  const identity = card.kind === "order" ? `\0${JSON.stringify(card.items?.map((x) => x.label).sort())}` : card.kind === "pic" ? `\0${card.pic ?? ""}` : "";
  const h = createHash("sha256").update(`klf158\0${card.kind}\0${card.q}${identity}`).digest();
  return `f${b64u(h).slice(0, 14)}`;
}

/** 0.1.158: about 1 in 5 eligible street lamps deal a new format. */
export const FORMAT_CHANCE = 0.2;
const TF_TIERS: readonly Tier[] = ["white", "blue", "green"];
const NEAR_TIERS: readonly Tier[] = ["amber", "red", "violet"];

/** A roll in [0, 1) from the deal nonce and a label (the server's, so a client can't choose its format). */
export function nonceRoll(label: string, nonce: string): number {
  return createHash("sha256").update(`${label}\0${nonce}`).digest().readUInt32BE(0) / 4294967296;
}

/**
 * 0.1.158: which format this deal is, if any. Only a deal that opts in (`formats`), only a street lamp (no spark,
 * Hearth, Blitz, Flight or Comet vault), TF at white/blue/green lamps, Closest Number at amber/red/violet math lamps.
 */
const PIC_TIERS: readonly Tier[] = ["white", "blue", "green", "amber"];

export function formatFor(input: DealInput, poi: Poi, cat: TriviaCat, nonce: string): "tf" | "near" | "order" | "pic" | null {
  const want = input.formats;
  if (!want?.length || input.spark) return null;
  if (poi.id.startsWith("placed-") || poi.id.startsWith("blitz-") || poi.id.startsWith("flight-") || isComet(poi.id)) return null;
  if (nonceRoll("kl-format", nonce) >= FORMAT_CHANCE) return null;
  // 0.1.207: prefer a picture clue in the 20% format slot when geography is eligible (white/blue/green name-it, amber derived).
  const picEligible = want.includes("pic") && cat === "geography" && PIC_TIERS.includes(poi.tier);
  if (picEligible) return "pic";
  // Keep the existing 20% slot. Where TF/near also fits, give order one quarter of it.
  const orderEligible = want.includes("order") && ["history", "geography", "science", "math"].includes(cat) && ["green", "amber", "red"].includes(poi.tier);
  const existing = (want.includes("tf") && TF_TIERS.includes(poi.tier)) || (want.includes("near") && cat === "math" && NEAR_TIERS.includes(poi.tier));
  if (orderEligible && (!existing || nonceRoll("kl-order", nonce) < 0.25)) return "order";
  if (want.includes("tf") && TF_TIERS.includes(poi.tier)) return "tf";
  if (want.includes("near") && cat === "math" && NEAR_TIERS.includes(poi.tier)) return "near";
  return null;
}

function coord(n: number | undefined, lim: number) {
  if (typeof n !== "number" || !Number.isFinite(n)) return 0;
  return Math.min(lim, Math.max(-lim, n));
}

function sign(secret: string, body: string) {
  return b64u(createHmac("sha256", secret).update(`kl-trivia\0${body}`).digest());
}

export function sealToken(secret: string, t: TokenBody): string {
  const body = b64u(Buffer.from(JSON.stringify(t), "utf8"));
  return `${body}.${sign(secret, body)}`;
}

export function openToken(secret: string, token: string): TokenBody | null {
  const dot = token.indexOf(".");
  if (dot < 1) return null;
  const body = token.slice(0, dot);
  const mac = Buffer.from(token.slice(dot + 1));
  const want = Buffer.from(sign(secret, body));
  if (mac.length !== want.length || !timingSafeEqual(mac, want)) return null;
  try {
    const t = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as TokenBody;
    if (t.v !== TOKEN_VERSION || typeof t.c !== "string" || typeof t.t !== "number" || typeof t.n !== "string") return null;
    return t;
  } catch {
    return null;
  }
}

export function shuffle<T>(xs: readonly T[], rand: () => number = Math.random): T[] {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** Deterministic RNG from the deal secret + nonce (the client can decode the token, so the shuffle is not stored in it). */
export function seededRand(secret: string, nonce: string, label: string): () => number {
  let n = 0;
  let pool = Buffer.alloc(0);
  let off = 0;
  return () => {
    if (off + 4 > pool.length) {
      pool = createHmac("sha256", secret).update(`${label}\0${nonce}\0${n++}`).digest();
      off = 0;
    }
    const v = pool.readUInt32BE(off);
    off += 4;
    return v / 4294967296;
  };
}

/** 0.1.207: the shuffled picture-clue choices the client saw, recomputed at grade from secret + nonce. */
export function picShuffled(choices: readonly string[], secret: string, nonce: string): string[] {
  return shuffle(choices, seededRand(secret, nonce, "pic-shuffle"));
}

/** Answer time the grade uses: the client's stopwatch, but never more than RTT_GRACE_MS faster than the server saw. */
export function effectiveMs(clientMs: number, serverMs: number): number {
  return Math.max(0, Math.round(Math.max(clientMs, serverMs - RTT_GRACE_MS)));
}

export function gradeOf(ms: number): { grade: Grade; mult: number } {
  if (ms <= PERFECT_MS) return { grade: "perfect", mult: 1 };
  if (ms <= GREAT_MS) return { grade: "great", mult: 0.7 };
  return { grade: "good", mult: 0.4 };
}

export function clampWindow(ms: number) {
  return Math.min(WINDOW_MAX_MS, Math.max(WINDOW_MIN_MS, Math.round(ms)));
}

/** The save's seen ids (public or raw, oldest first) as the picker's history: ids, then their prompts. */
export function avoidList(deps: Pick<TriviaDeps, "card" | "fmt">, seen: readonly string[]): string[] {
  const ids: string[] = [];
  const qs: string[] = [];
  for (const id of seen) {
    const c = deps.card(id) ?? deps.fmt?.(id);
    if (!c) {
      ids.push(id);
      continue;
    }
    ids.push(c.id);
    if ("pic" in c && typeof (c as { pic?: string }).pic === "string") ids.push((c as { pic: string }).pic);
    if (c.kind !== "order" && c.kind !== "pic") qs.push(c.q);
  }
  return [...ids, ...qs];
}

/**
 * 0.0.58: the deal the API serves. A signed-in walker's anti-repeat memory is kept on the server (triviaRecent.ts):
 * the newest few hundred cards dealt to them, on any device, merged ahead of the save's own seen list; the dealt
 * card is noted at once, so a walk-away, a lost answer or a second tab can't bring it straight back. Guests have
 * only the save's list (sent by the client). A database hiccup falls back to the client's list, never fails the deal.
 */
/** 0.1.45: what the server could confirm about the pay context (a client can claim any coat or car). */
export type Proven = { car?: CarId; scout?: ScoutId };

export async function provePerks(sql: Sql, userId: string, input: DealInput): Promise<Proven> {
  const out: Proven = {};
  try {
    const want = input.pay?.car;
    if (isCarId(want) && (await carsOf(sql, userId)).includes(want)) out.car = want;
    const sc = scoutOf(input.pay?.scout);
    // The Raccoon is everyone's starting coat (never a ledger row); every other coat needs its server row.
    if (sc && (sc === "raccoon" || (await ownedOf(sql, userId)).scouts.includes(sc))) out.scout = sc;
  } catch (e) {
    console.warn("[trivia] perk proof failed", e instanceof Error ? e.message : e);
  }
  return out;
}


async function hearthLookup(sql: Sql, city: string, id: string): Promise<{ poi: Poi; cats: string[]; v: HearthVersion } | null> {
  const { placedIn } = await import("./walletApply.ts");
  const { rowId, hearthPoi } = await import("./hearthVaults.ts");
  const p = (await placedIn(sql, city)).find((x) => rowId(x) === id);
  return p ? { poi: hearthPoi({ id, city: p.city, lat: p.lat, lng: p.lng, name: p.name, cats: p.cats, by: "", v: p.v }), cats: p.cats, v: hearthVersion(p.v) } : null;
}

/** 0.1.117: one step of a Double/Triple Hearth run, decided by the server (never by the client). */
export type HearthDeal = { v: HearthVersion; step: number; used: string[] };

/** Was the question behind this nonce answered right? Signed in: the server's plate event; a guest: this instance's ring. */
async function answeredRight(sql: Sql | null, signedIn: boolean, nonce: string): Promise<boolean> {
  if (signedIn) {
    if (!sql) return false;
    const rows = await sql<{ correct: unknown }>`select correct from plate_events where id = ${`t:${nonce}`} limit 1`;
    return rows[0]?.correct === true || rows[0]?.correct === "t";
  }
  return ring.get(nonce)?.correct === true;
}

/**
 * 0.1.117: the step a Hearth deal is for. No `hearthPrev`: the first question. With one: the server opens its own
 * earlier token and checks the vault, version, step and used fields (hearthNext), that the answer was right, and
 * (signed in) that this is the only next deal off that question (`hnext:<nonce>` on the player).
 */
async function hearthStep(deps: TriviaDeps, viewer: Viewer, sql: Sql | null, input: DealInput, v: HearthVersion, cats: readonly string[]): Promise<HearthDeal | null> {
  if (!input.hearthPrev) return { v, step: 0, used: [] };
  const prev = openToken(deps.secret, input.hearthPrev);
  const subject = viewer.userId ? `u:${viewer.userId}` : "g";
  if (!prev?.x || prev.s !== subject || prev.city !== input.city) return null;
  const next = hearthNext({ pi: prev.x.pi, hv: prev.x.hv ?? 1, hs: prev.x.hs ?? 0, cat: prev.x.cat, hu: Array.isArray(prev.x.hu) ? prev.x.hu : [] }, input.poiId, v, input.cat, cats);
  if ("refused" in next) return null;
  if (!(await answeredRight(sql, viewer.userId != null, prev.n))) return null;
  if (viewer.userId && sql) {
    const claimed = await sql<{ op_key: string }>`
      insert into wallet_ledger (user_id, op_key, detail) values (${viewer.userId}, ${`hnext:${prev.n}`}, ${JSON.stringify({ pi: input.poiId, s: next.step })})
      on conflict (user_id, op_key) do nothing returning op_key
    `;
    if (!claimed.length) return null;
  }
  return { v, step: next.step, used: next.used };
}

/** 0.1.159: the ledger key that marks one walker's clear of one Comet vault window. */
export const eventKey = (poiId: string) => `ev:${poiId}`;

async function eventDone(sql: Sql, userId: string, poiId: string): Promise<boolean> {
  const rows = await sql<{ op_key: string }>`select op_key from wallet_ledger where user_id = ${userId} and op_key = ${eventKey(poiId)} limit 1`;
  return rows.length > 0;
}

export async function dealFor(deps: TriviaDeps, viewer: Viewer, input: DealInput): Promise<DealResult> {
  // 0.1.117: a Hearth's step comes from the server's own chain, never from the client's `step`.
  if (input.poiId.startsWith("placed-")) input = { ...input, step: undefined };
  else if (input.hearthPrev) input = { ...input, hearthPrev: undefined };
  // 0.1.168: the Loop's Where am I? card is always a white Geography spark, whatever the client sent.
  if (input.poiId.startsWith(WHERE_PREFIX)) {
    input = { ...input, cat: "geography", spark: true, step: undefined, hearthPrev: undefined, formats: undefined, blank: { name: "Where am I?", kind: "landmark", tier: "white" } };
  }
  // 0.1.159: a Comet vault's tier, spot and window come from the server clock and the baked streets only:
  // the client's blank is dropped (as for placed vaults), and it never sparks (it opens with a green key).
  const comet = isComet(input.poiId);
  if (comet) {
    input = { ...input, blank: undefined, step: undefined };
    if (input.spark) return { ok: false, reason: "no-match" };
    if (!deps.namedPoi(input.city, input.poiId)) return { ok: false, reason: "unknown-lamp" };
  }
  let recent: string[] = [];
  let sql: Sql | null = null;
  let proven: Proven = {};
  if (viewer.userId && deps.sql) {
    try {
      sql = await deps.sql();
      // 0.1.45: prove the car and coat on their own, so a missing recent list can't cost the perks.
      proven = await provePerks(sql, viewer.userId, input);
      recent = await loadRecent(sql, viewer.userId);
    } catch (e) {
      sql = null;
      console.warn("[trivia] recent list unavailable", e instanceof Error ? e.message : e);
    }
  }
  // 0.1.159: once per window per walker (signed in: the `ev:<id>` row survives reloads and other devices).
  if (comet && viewer.userId && deps.sql) {
    try {
      const cometSql = sql ?? (await deps.sql());
      // Once per pocket, not per sign-in. A linked alias shares the canonical wallet, so it shares this claim.
      if (await eventDone(cometSql, await canonicalId(cometSql, viewer.userId), input.poiId)) return { ok: false, reason: "comet-done" };
    } catch (e) {
      console.warn("[trivia] comet ledger read failed", e instanceof Error ? e.message : e);
    }
  }
  // 0.1.107: a vault locked out after a wrong answer deals nothing until the ledger's unlock time.
  // 0.1.220: read across every linked sign-in, so another sign-in of the same walker can't skip the lock.
  if (deps.sql && viewer.userId && lockable(input.poiId)) {
    try {
      const leftMs = await lockoutLeftForWalker(sql ?? (await deps.sql()), viewer.userId, input.poiId, deps.now());
      if (leftMs > 0) return { ok: false, reason: "locked-out", leftMs };
    } catch (e) {
      console.warn("[trivia] lockout read failed", e instanceof Error ? e.message : e);
    }
  }
  // 0.1.110: a placed Hearth vault is looked up on the server (never trusted from the client): red tier, and only
  // the owner's 4 fields deal.
  let dealDeps = deps;
  let hearth: HearthDeal | undefined;
  if (input.poiId.startsWith("placed-")) {
    if (!deps.sql) return { ok: false, reason: "unknown-lamp" };
    const hsql = sql ?? (await deps.sql());
    const hp = await hearthLookup(hsql, input.city, input.poiId);
    if (!hp) return { ok: false, reason: "unknown-lamp" };
    const { hearthCatOk } = await import("./hearthVaults.ts");
    if (!hearthCatOk(hp.cats, input.cat)) return { ok: false, reason: "unknown-lamp" }; // not one of the owner's 4 fields (or Math's stand-in)
    // 0.1.117: Double/Triple: which step, which fields are used, and that step's tier (green → amber → red).
    const h = await hearthStep(deps, viewer, hsql, input, hp.v, hp.cats);
    if (!h) return { ok: false, reason: "unknown-lamp" };
    hearth = h;
    const stepPoi: Poi = { ...hp.poi, tier: hearthTierAt(h.v, h.step) };
    dealDeps = { ...deps, namedPoi: (c, id) => (id === stepPoi.id ? stepPoi : deps.namedPoi(c, id)) };
  }
  if (import.meta.env?.DEV) {
    try {
      const { getCookie } = await import("@tanstack/react-start/server");
      const raw = getCookie("kl-dev-pic") ?? "";
      const pic = raw === "1" || raw === "true" ? "p01" : /^p\d{2}$/.test(raw) ? raw : "";
      if (pic) dealDeps = { ...dealDeps, forcePic: pic };
    } catch {
      // no cookie API in a unit test
    }
  }
  const r = deal(dealDeps, viewer, { ...input, blank: input.poiId.startsWith("placed-") || comet ? undefined : input.blank }, recent, proven, hearth);
  if (!r.ok) return r;
  // A migrated pocket pays its match here, once per token. Guests and a wallet not yet synced still pay on the device.
  // 0.1.117: a Hearth run spends its one key (the first question's tier) on the first deal only.
  const spendTier = !input.spark && (hearth ? hearth.step : 0) === 0 && !input.poiId.startsWith("blitz-");
  let wallet: ServerWallet | undefined;
  if (r.ok && sql && viewer.userId && spendTier) {
    try {
      const body = openToken(deps.secret, r.token);
      if (body?.k) {
        const spent = await spendDealt(sql, viewer.userId, body.n, body.k);
        if (!spent.skipped && !spent.ok) return { ok: false, reason: "no-match" };
        if (!spent.skipped && spent.ok) wallet = spent.view;
      }
    } catch (e) {
      console.warn("[trivia] key spend failed", e instanceof Error ? e.message : e);
    }
  }
  if (sql && viewer.userId) {
    try {
      // 0.1.173: a four-choice card may now name its kind ("where", "classic"); only format cards live in the format index.
      const isFormat = r.card.kind === "tf" || r.card.kind === "near" || r.card.kind === "order" || r.card.kind === "pic";
      const raw = (isFormat ? deps.fmt?.(r.card.id)?.id : deps.card(r.card.id)?.id) ?? r.card.id;
      await noteDealt(sql, viewer.userId, raw, new Date(deps.now()));
    } catch (e) {
      console.warn("[trivia] recent note failed", e instanceof Error ? e.message : e);
    }
  }
  return wallet ? { ...r, wallet } : r;
}

/** Pick, seal and shuffle one card. `recent` is the server's memory for this walker (oldest first), merged before the save's list. */
export function deal(deps: TriviaDeps, viewer: Viewer, input: DealInput, recent: readonly string[] = [], proven: Proven = {}, hearth?: HearthDeal): DealResult {
  let poi: Poi | null = deps.namedPoi(input.city, input.poiId);
  if (!poi && input.blank) {
    poi = { id: input.poiId, name: input.blank.name, kind: input.blank.kind as PoiKind, tier: input.blank.tier, lat: 0, lng: 0, lore: "" };
  }
  if (!poi) return { ok: false, reason: "unknown-lamp" };
  let clearTier: Tier | null = poi.tier;
  if (input.spark) clearTier = null;
  const paintRoll = clearTier != null && (!hearth || hearthLast(hearth.v, hearth.step));
  // 0.1.116 Random: the server rolls the field; the client never names it.
  const cat = input.cat === "random" ? randomCat((deps.rand ?? Math.random)(), `${poi.id}#random#${b64u(randomBytes(6))}`) : input.cat;
  const nonce = deps.nonce?.() ?? b64u(randomBytes(12));
  const avoid = avoidList(deps, [...recent, ...input.seen]);
  // 0.1.158: a street lamp that opted in may deal True/False or Closest Number (rolled from the nonce).
  let kind = deps.pickFormat ? formatFor(input, poi, cat, nonce) : null;
  if (deps.forcePic && input.formats?.includes("pic") && !input.spark && !poi.id.startsWith("placed-") && !poi.id.startsWith("blitz-") && !poi.id.startsWith("flight-") && !isComet(poi.id)) kind = "pic";
  const fq = kind ? deps.pickFormat!(kind, cat, poi.tier, avoid, nonceRoll("kl-format-pick", nonce), kind === "pic" && deps.forcePic ? { pic: deps.forcePic } : undefined) : null;
  // 0.1.168: the Loop's Where am I? deals from the city's places, not the bank.
  const where = !fq && input.poiId.startsWith(WHERE_PREFIX) ? (deps.pickWhere?.(input.city, avoid, deps.rand) ?? null) : null;
  const plate: TriviaQ | FormatQ = fq ?? where ?? deps.pick(input.city, cat, poi, poi.tier, avoid);
  if (!fq && !where && !isClassic(plate)) return { ok: false, reason: "unknown-lamp" };
  const pub = fq ? publicFormatId(fq) : publicCardId(plate as TriviaQ);
  // Closest Number gets 8 s more for typing.
  const windowMs = clampWindow(input.windowMs + (fq?.kind === "near" ? NEAR_EXTRA_MS : 0));
  // A coat's strike, loot and other paid perks apply only when provePerks found that coat on this account.
  // The request can name any coat. Raccoon is the one coat provePerks accepts with no ledger row.
  const claimedScout = scoutOf(input.pay?.scout);
  const scout = proven.scout && proven.scout === claimedScout ? proven.scout : null;
  const named = deps.namedPoi(input.city, input.poiId);
  const pay = input.pay;
  let pv = "";
  if (pay?.prevToken) {
    const prev = openToken(deps.secret, pay.prevToken);
    const subject = viewer.userId ? `u:${viewer.userId}` : "g";
    if (prev && prev.s === subject) pv = prev.n;
  }
  // 0.0.96 Fox: the server strikes one wrong option on red/violet lamps (never the answer).
  // 0.1.51 Model 3 Autopilot: 1 in 10 lamp questions (rolled from the nonce) lose one wrong option, never on top of the Fox's.
  // 0.1.158: never on a True/False or Closest Number card.
  // 0.1.179: decided before the token is sealed, so the token can say a strike happened (`st`): a miss on a struck
  // card is not an Encore fail.
  // 0.1.207: a picture clue is a four-choice card, so Fox and Autopilot may strike a wrong option (unlike TF/near/order).
  const picFq = fq?.kind === "pic" ? fq : null;
  const strikeChoices = picFq ? picFq.choices : !fq ? (plate as TriviaQ).choices : null;
  const strikeAnswer = picFq ? picFq.answer : !fq ? (plate as TriviaQ).answer : null;
  const strikeRarity = picFq ? poi.tier : !fq ? (plate as TriviaQ).rarity : null;
  const struck =
    !strikeChoices || !strikeAnswer || strikeRarity == null || input.spark
      ? null
      : (strikeOption(scout, strikeRarity, strikeChoices, strikeAnswer, (deps.rand ?? Math.random)(), picFq ? undefined : (plate as TriviaQ).kind) ??
        autopilotStrike(proven.car ?? null, nonce, strikeChoices, strikeAnswer, picFq ? undefined : (plate as TriviaQ).kind));
  const token = sealToken(deps.secret, {
    v: TOKEN_VERSION,
    c: pub,
    s: viewer.userId ? `u:${viewer.userId}` : "g",
    t: deps.now(),
    w: windowMs,
    city: input.city,
    r: picFq ? poi.tier : plate.rarity,
    d: plate.diff ?? 2,
    k: clearTier,
    pr: paintRoll ? 1 : 0,
    sv: input.saveId,
    n: nonce,
    ...(fq ? { f: fq.kind } : {}),
    x: {
      sk: clampStreak(pay?.streak ?? 0),
      lt: clampLoot(pay?.loot ?? 1),
      lk: pay?.lucky ? 1 : 0,
      cl: clampCloth(pay?.cloth, input.city),
      cd: (pay?.charmDay ?? "").slice(0, 10),
      ct: (pay?.charmTopics ?? []).slice(0, 3),
      la: named ? named.lat : coord(pay?.lat, 90),
      ln: named ? named.lng : coord(pay?.lng, 180),
      pv,
      pt: poi.tier,
      pi: poi.id,
      cat,
      ...(input.cat === "random" ? { rn: 1 as const } : {}),
      ...(hearth && hearthSteps(hearth.v) > 1 ? { hv: hearth.v, hs: hearth.step, hn: hearthSteps(hearth.v), hu: hearth.used } : {}),
      ...(scout ? { sc: scout } : {}),
      ...(proven.car ? { cr: proven.car } : {}),
      ...(scout && proven.scout === scout ? { fs: 1 as const } : {}),
      ...(struck ? { st: 1 as const } : {}),
    },
  });
  if (fq) {
    const card =
      fq.kind === "tf"
        ? { id: pub, q: fq.q, choices: ["True", "False"], diff: 1 as const, rarity: fq.rarity, kind: "tf" as const }
        : fq.kind === "order"
          ? { id: pub, q: fq.q, choices: [], diff: fq.diff, rarity: fq.rarity, kind: "order" as const, items: shuffle(orderItems(fq, deps.secret, nonce), deps.rand) }
          : fq.kind === "pic"
            ? { id: pub, q: fq.q, choices: picShuffled(fq.choices, deps.secret, nonce), diff: fq.diff, rarity: poi.tier, kind: "pic" as const, pic: fq.pic, ...(struck ? { struck } : {}) }
            : { id: pub, q: fq.q, choices: [], diff: fq.diff, rarity: fq.rarity, kind: "near" as const, ...(fq.unit ? { unit: fq.unit } : {}) };
    return { ok: true, token, windowMs, card };
  }
  const four = plate as TriviaQ;
  return {
    ok: true,
    token,
    windowMs,
    card: { ...(four.kind ? { kind: four.kind } : {}), id: pub, q: four.q, choices: shuffle(four.choices, deps.rand), diff: four.diff ?? 2, rarity: four.rarity, ...(struck ? { struck } : {}) },
  };
}

/** Guests (and a DB hiccup) fall back to this per-instance ring so a token can't simply be graded twice. */
const RING_MAX = 5000;
/** 0.1.173: an order card keeps its graded outcome here, never the submitted tokens. */
type RingEntry = { correct: boolean; elapsedMs: number; timedOut: boolean; near?: { guess: number }; order?: OrderOutcome };
const ring = new Map<string, RingEntry>();
function ringPut(nonce: string, v: RingEntry) {
  ring.set(nonce, v);
  if (ring.size > RING_MAX) ring.delete(ring.keys().next().value!);
}
/** Test hook. */
export function resetGradeRing() {
  ring.clear();
}

async function publicName(sql: Sql, userId: string): Promise<string> {
  const { standingName } = await import("./standingName.ts");
  const rows = await sql<{ name: string | null }>`select name from "user" where id = ${userId} limit 1`;
  return standingName(rows[0]?.name);
}

export async function grade(deps: TriviaDeps, viewer: Viewer, input: GradeInput): Promise<GradeResult> {
  const t = openToken(deps.secret, input.token);
  if (!t) return { ok: false, reason: "bad-token" };
  if (t.s !== "g" && t.s !== `u:${viewer.userId ?? ""}`) return { ok: false, reason: "not-yours" };
  // 0.1.158: a format token looks its card up in the format index only (never the four-choice bank).
  const fc = t.f ? (deps.fmt?.(t.c) ?? null) : null;
  const four = t.f ? null : deps.card(t.c);
  if (t.f && (!fc || fc.kind !== t.f)) return { ok: false, reason: "unknown-card" };
  const card: { id: string; answer: string; fact?: string } | null = fc
    ? fc.kind === "tf"
      ? { id: fc.id, answer: fc.answer, fact: fc.fact }
      : fc.kind === "order"
        ? { id: fc.id, answer: orderLabels(fc).join(" → "), fact: fc.fact }
        : fc.kind === "pic"
          ? { id: fc.id, answer: fc.answer, fact: fc.fact }
          : { id: fc.id, answer: fc.value.toLocaleString("en-US") }
    : four;
  if (!card) return { ok: false, reason: "unknown-card" };
  const now = deps.now();
  const serverMs = Math.max(0, now - t.t);
  const late = serverMs > t.w + LATE_GRACE_MS;
  // Closest Number reads only `guess` (a missing one is a timeout); picture clues read only `pick`; every other card reads only `choice`.
  const nearCard = fc?.kind === "near" ? fc : null;
  const orderCard = fc?.kind === "order" ? fc : null;
  const picCard = fc?.kind === "pic" ? fc : null;
  const prior = ring.get(t.n);
  // 0.1.173: only a short list of short strings is read; anything else is [] (a miss). Absent: the wick ran out.
  const submitted = orderCard && input.order != null ? cleanOrder(input.order) : null;
  let ordered: OrderOutcome | null = orderCard ? (prior?.order ?? orderScore(orderCard, deps.secret, t.n, submitted)) : null;
  const guess = nearCard ? (prior?.near?.guess ?? input.guess) : undefined;
  const picPick = picCard && typeof input.pick === "number" && input.pick >= 0 && input.pick <= 3 ? input.pick : null;
  const picText = picCard && picPick != null ? picShuffled(picCard.choices, deps.secret, t.n)[picPick] : undefined;
  const timedOut = orderCard && prior ? prior.timedOut : (nearCard ? guess == null || !Number.isFinite(guess) : orderCard ? submitted == null : picCard ? picText == null : input.choice == null) || late;
  const elapsedMs = orderCard && prior ? prior.elapsedMs : timedOut ? Math.max(serverMs, Math.round(input.clientMs)) : effectiveMs(input.clientMs, serverMs);
  const near = nearCard && guess != null && Number.isFinite(guess) ? nearScore(guess, nearCard.value) : null;
  let correct =
    !timedOut &&
    elapsedMs <= t.w + LATE_GRACE_MS &&
    (nearCard ? near!.correct : orderCard ? ordered !== "miss" : picCard ? picText === picCard.answer : input.guess == null && input.choice === card.answer);
  let replay = false;
  let credited = false;
  let paints: PaintId[] | undefined;
  const paintRoll = t.k != null && t.pr !== 0;
  const eventId = `t:${t.n}`;

  if (prior) {
    replay = true;
    correct = prior.correct;
  }
  // Set when the database (not this instance's ring) says the token was already graded.
  let dbReplay = false;
  // Signed-in, dealt to this walker: the server records the card (and the clear) itself, once per token.
  const signedIn = viewer.userId != null && t.s === `u:${viewer.userId}`;
  if (signedIn && !replay && deps.sql) {
    try {
      const sql = await deps.sql();
      const id = eventId;
      const inserted = await sql<{ id: string }>`
        insert into plate_events (
          id, user_id, save_id, plate_id, shown_at, answered_at, latency_ms, correct, rarity, city, difficulty
        )
        values (
          ${id}, ${viewer.userId}, ${t.sv}, ${card.id}, ${new Date(t.t).toISOString()}::timestamptz,
          ${new Date(now).toISOString()}::timestamptz, ${Math.min(3_600_000, elapsedMs)}, ${correct},
          ${t.r}, ${t.city}, ${t.d}
        )
        on conflict (id) do nothing
        returning id
      `;
      if (!inserted.length) {
        replay = true;
        dbReplay = true;
        const first = await sql<{ correct: boolean }>`select correct from plate_events where id = ${id} limit 1`;
        correct = Boolean(first[0]?.correct);
      } else {
        credited = true;
        const blitzPi = t.x?.pi ?? "";
        if (correct && blitzPi.startsWith("blitz-")) {
          const step = Number(/^blitz-(\d+)$/.exec(blitzPi)?.[1]);
          try {
            await noteBlitzCard(sql, viewer.userId!, t.n, step);
          } catch (e) {
            console.warn("[trivia] blitz card note failed", e instanceof Error ? e.message : e);
          }
        }
        await sql`
          insert into plate_stats (plate_id, rarity, difficulty, shown, correct, latency_sum, updated_at)
          values (${card.id}, ${t.r}, ${t.d}, 1, ${correct ? 1 : 0}, ${Math.min(3_600_000, elapsedMs)}, now())
          on conflict (plate_id) do update set
            rarity = excluded.rarity,
            difficulty = excluded.difficulty,
            shown = plate_stats.shown + 1,
            correct = plate_stats.correct + excluded.correct,
            latency_sum = plate_stats.latency_sum + excluded.latency_sum,
            updated_at = now()
        `;
        if (correct && t.k) {
          const name = await publicName(sql, viewer.userId!);
          await sql`
            insert into vault_clears (user_id, display_name, tier, correct, updated_at)
            values (${viewer.userId}, ${name}, ${t.k}, 1, now())
            on conflict (user_id, tier)
            do update set correct = vault_clears.correct + 1, display_name = excluded.display_name, updated_at = now()
          `;
          if (paintRoll) {
            try {
              paints = await shadowPaints(sql, viewer.userId!, t.k!, eventId, deps.roll ?? Math.random);
            } catch (e) {
              console.warn("[trivia] paint roll failed", e instanceof Error ? e.message : e);
            }
          }
        }
      }
    } catch (e) {
      console.warn("[trivia] grade record failed", e instanceof Error ? e.message : e);
    }
  }
  // A replayed token returns the cans the first grade already rolled, and does not roll again.
  if (paints === undefined && replay && signedIn && paintRoll && correct && deps.sql) {
    try {
      paints = await paintsForEvent(await deps.sql(), eventId);
    } catch (e) {
      console.warn("[trivia] paint replay failed", e instanceof Error ? e.message : e);
    }
  }
  // 0.1.173: the outcome follows the recorded grade. A first grade that missed (late, wrong) is a miss whatever the
  // tokens say; a recorded clear replayed on another instance is never upgraded to "exact" by the resent tokens
  // (the wallet row below settles which it was).
  if (orderCard) ordered = !correct ? "miss" : dbReplay && !prior ? "swap" : ordered === "miss" ? "swap" : ordered;
  const entry: RingEntry | null = prior ? null : { correct, elapsedMs, timedOut, ...(near && guess != null ? { near: { guess } } : {}), ...(ordered ? { order: ordered } : {}) };
  if (entry) ringPut(t.n, entry);
  // 0.1.107: a wrong answer with a key at a street or placed vault locks it (3 min I-III, 5 min IV-VI).
  const lockPoi = t.x?.pi ?? "";
  const lockTier = (t.x?.pt ?? t.k ?? null) as Tier | null;
  const lockMs = !correct && t.k != null && lockTier && lockable(lockPoi) ? lockoutMs(lockTier) : 0;
  if (lockMs && signedIn && !replay && deps.sql) {
    try {
      // 0.1.220: written under the canonical (primary) id, shared by every linked sign-in.
      const lockSql = await deps.sql();
      await noteLockout(lockSql, await canonicalId(lockSql, viewer.userId!), lockPoi, now + lockMs);
    } catch (e) {
      console.warn("[trivia] lockout write failed", e instanceof Error ? e.message : e);
    }
  }
  // Closest Number pays on accuracy (the sliding scale), never on speed.
  const g = !correct ? null : nearCard ? (near?.grade ? { grade: near.grade, mult: near.mult } : null) : gradeOf(elapsedMs);
  // Blitz pays through its own ladder (bankBlitz), not the street spark formula.
  const blitz = t.x?.pi?.startsWith("blitz-") === true;
  let wallet: ServerWallet | undefined;
  let award: ServerAward | undefined;
  let can: { car: string; color: string } | undefined;
  let encore: { used: number; day: string } | undefined;
  let odometer: number | undefined;
  // 0.1.159: a right Comet answer claims this window's `ev:<id>` row. If another token already claimed it (two cards
  // dealt before either was graded), this one pays as an ordinary green vault: the comet bonus is paid once.
  let cometSpent = false;
  const cometPi = t.x?.pi ?? "";
  if (signedIn && credited && correct && isComet(cometPi) && deps.sql) {
    try {
      const sql = await deps.sql();
      const pocket = await canonicalId(sql, viewer.userId!);
      const got = await sql<{ op_key: string }>`
        insert into wallet_ledger (user_id, op_key, detail) values (${pocket}, ${eventKey(cometPi)}, ${JSON.stringify({ n: t.n, at: t.t })})
        on conflict (user_id, op_key) do nothing returning op_key
      `;
      cometSpent = got.length === 0;
    } catch (e) {
      console.warn("[trivia] comet ledger write failed", e instanceof Error ? e.message : e);
      cometSpent = true;
    }
  }
  if (signedIn && (credited || replay) && deps.sql && !blitz) {
    try {
      const sql = await deps.sql();
      const x = t.x;
      const rand = deps.rand ?? Math.random;
      // `fs` is set only when the coat was on the account at deal time. A token that merely names a coat pays none of its perks.
      const worn = x?.fs === 1 ? scoutOf(x.sc) : null;
      const awarded = await awardGrade(sql, viewer.userId!, t.n, {
        correct,
        elapsedMs,
        mult: g?.mult ?? 0,
        orderHalf: orderCard != null && ordered === "swap",
        city: t.city,
        diff: t.d,
        clearTier: t.k,
        poiTier: x?.pt ?? t.r,
        poiId: x?.pi ?? "",
        lat: x?.la ?? 0,
        lng: x?.ln ?? 0,
        prevNonce: x?.pv ?? "",
        ...(x?.hn && x.hn > 1 ? { hearth: { v: hearthVersion(x.hv), step: Math.max(0, Math.min(2, x.hs ?? 0)) } } : {}),
        streak: x?.sk ?? 0,
        loot: typeof x?.lt === "number" ? clampLoot(x.lt) : 1,
        lucky: x?.lk === 1,
        cloth: clampCloth(x?.cl, t.city),
        charmDay: x?.cd ?? "",
        charmTopics: Array.isArray(x?.ct) ? (x.ct as TriviaCat[]) : [],
        topic: (x?.cat ?? null) as TriviaCat | null,
        dealtAt: t.t,
        ...(cometSpent ? { cometSpent: true } : {}),
        luckyHit: x?.lk === 1 && rand() < LUCKY_MATCH_CHANCE,
        perfectBlue: g?.grade === "perfect" && rand() < PERFECT_BLUE_CHANCE,
        scout: worn,
        rummage: rummageHit(worn, rand()),
        doubleUp: doubleUpHit(worn, rand()),
        // 0.1.45: Roadster Regen (1 in 5, from the nonce) only when no stronger coat refund (Turtle 1 in 3) is worn.
        shellBack: shellBackHit(worn, rand()) || (!SCOUTS[worn ?? "raccoon"]?.perk.shellBack && regenHit(isCarId(x?.cr) ? x.cr : null, t.n)),
        random: x?.rn === 1,
        favs: perkFavs(worn, x?.fs === 1, isCarId(x?.cr) ? x.cr : null),
        car: isCarId(x?.cr) ? x.cr : null,
        // 0.1.179 Encore: the server's own facts about this grade (its clock and its sealed token), never the request's.
        // A choice that arrived past the window (by either clock) is a timeout too, not a wrong answer.
        timedOut: timedOut || elapsedMs > t.w + LATE_GRACE_MS,
        struck: x?.st === 1,
        // 0.1.185 Stray lamp: the server's clock at this grade (deps.now), for the window check. Never the request's.
        now,
        canRoll: [rand(), rand()],
      });
      if (awarded.authoritative) {
        wallet = awarded.view;
        award = awarded.award;
        can = awarded.can;
        odometer = awarded.odometer;
        encore = awarded.encore;
      }
      // 0.1.173: a replayed order grade reports what the first grade paid: the stored row says exact or swap.
      if (orderCard && correct && awarded.replay && awarded.detail) {
        ordered = /"oh":1/.test(awarded.detail) ? "swap" : "exact";
        if (entry) entry.order = ordered;
      }
    } catch (e) {
      console.warn("[trivia] wallet award failed", e instanceof Error ? e.message : e);
    }
  }
  return {
    ok: true,
    correct,
    timedOut,
    answer: card.answer,
    fact: card.fact,
    elapsedMs,
    grade: g?.grade ?? null,
    mult: g?.mult ?? 0,
    clearTier: correct ? t.k : null,
    credited,
    replay,
    ...(lockMs ? { lockoutMs: lockMs } : {}),
    ...(paints !== undefined ? { paints } : {}),
    ...(wallet ? { wallet, ...(award ? { award } : {}) } : {}),
    ...(can ? { can } : {}),
    ...(odometer ? { odometer } : {}),
    ...(encore ? { encore } : {}),
    // 0.1.173: `result` is the one half-coin signal. `coins` is the server wallet's award (stored value on a replay);
    // 0 when the server paid nothing here (a guest pays locally from `result`, see store settleAnswer).
    ...(orderCard ? { order: { result: ordered ?? "miss", labels: orderLabels(orderCard), coins: award?.coins ?? 0 } } : {}),
    ...(nearCard && guess != null && Number.isFinite(guess) ? { near: { value: nearCard.value, guess, offPct: near?.offPct ?? Infinity } } : {}),
  };
}
