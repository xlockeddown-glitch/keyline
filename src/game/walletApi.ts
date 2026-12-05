import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { authMiddleware } from "@/lib/auth/middleware";
import { viewerMiddleware } from "@/lib/auth/viewer-middleware";
import { CITY_LIST, KIOSK, KIOSK_RETIRED } from "./data";
import { PAINT_COLORS } from "./ingredients";
import type { ClientOp } from "./walletApply";
import type { LegacyGrant, QuestStatus } from "./questServer";
import { QUEST_PERIOD_KEY } from "./questPeriods";
import { COSMETIC_IDS, type Wardrobe } from "./cosmetics";
import type { CityUnlocks } from "./cityPass";
import type { CityId, Tier } from "./types";
import { SUNDAY_PING_MAX_M } from "./sundayDrive";
import { holidayClock, type HolidayState } from "./holidayLights";
import type { WardState } from "./wardCircuit";
import { DEV_CLOCK_COOKIE } from "./gameClock";

/**
 * 0.0.78 signed-in wallet. Guests never call these. Every handler takes the session user
 * and resolves the player_links primary inside the apply layer. The client sends an op,
 * never a new balance.
 */
const TIERS = ["white", "blue", "green", "amber", "red", "violet"] as const;
const CITIES = CITY_LIST.map((c) => c.id) as [CityId, ...CityId[]];
const KIOSKS = [...Object.keys(KIOSK), ...Object.keys(KIOSK_RETIRED)] as [string, ...string[]];
const COSMETICS = COSMETIC_IDS as [string, ...string[]];
const City = z.enum(CITIES);
const Tier = z.enum(TIERS);
const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const Count = z.number().finite().min(0).max(1_000_000_000);

const Snap = z.object({
  coins: Count,
  keys: z
    .object({
      white: Count.optional(),
      blue: Count.optional(),
      green: Count.optional(),
      amber: Count.optional(),
      red: Count.optional(),
      violet: Count.optional(),
    })
    .optional(),
  cities: z.unknown(),
  crateDay: z.string().max(10).optional(),
  crateStreak: Count.optional(),
  blitzDay: z.string().max(10).optional(),
  blitzStep: Count.optional(),
  wheel: z
    .object({
      white: Count.optional(),
      blue: Count.optional(),
      green: Count.optional(),
      amber: Count.optional(),
      red: Count.optional(),
      violet: Count.optional(),
    })
    .optional(),
  lucky: z.boolean().optional(),
  cloths: z.array(z.string().max(40)).max(24).optional(),
  distanceM: Count.optional(),
  fares: Count.optional(),
  atlas: z.array(z.string().max(80)).max(640).optional(),
  brass: Count.optional(),
  ink: Count.optional(),
  vellum: Count.optional(),
  schematic: Count.optional(),
  press: Count.optional(),
  patterns: Count.optional(),
  deviceId: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/),
});

const Op = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("unlock"), cityId: City }),
  z.object({ kind: z.literal("start"), cityId: City }),
  z.object({ kind: z.literal("goal"), cityId: City }),
  z.object({ kind: z.literal("bank"), dir: z.enum(["up", "down"]), tier: Tier }),
  z.object({ kind: z.literal("scout"), id: z.string().min(1).max(40) }),
  z.object({ kind: z.literal("light"), id: z.string().min(1).max(20) }),
  z.object({ kind: z.literal("patron"), bulb: z.enum(["brass", "copper", "night"]) }),
  z.object({ kind: z.literal("hpolish"), id: z.string().regex(/^placed-[a-z0-9]+$/).max(40) }),
  z.object({ kind: z.literal("pull") }),
  z.object({ kind: z.literal("car"), id: z.string().min(1).max(20) }),
  z.object({ kind: z.literal("paint"), car: z.string().min(1).max(20), color: z.string().min(1).max(20) }),
  z.object({ kind: z.literal("house"), city: City, tier: z.string().min(1).max(20) }),
  z.object({ kind: z.literal("home"), city: City }),
  z.object({ kind: z.literal("shop"), city: City }),
  z.object({ kind: z.literal("shopCollect"), city: City }),
  z.object({ kind: z.literal("skin"), id: z.string().min(1).max(20) }),
  z.object({ kind: z.literal("skinOn"), id: z.string().min(1).max(20) }),
  z.object({ kind: z.literal("dye"), job: z.enum(["coat", "vault"]), color: z.enum(PAINT_COLORS) }),
  z.object({ kind: z.literal("wear"), slot: z.enum(["print", "cloth", "car", "light"]), id: z.string().min(1).max(40).nullable() }),
  z.object({ kind: z.literal("dyeOn"), job: z.enum(["coat", "vault"]), color: z.enum(PAINT_COLORS).nullable() }),
  z.object({ kind: z.literal("own"), poi: z.string().min(1).max(80), free: z.boolean().optional() }),
  z.object({
    kind: z.literal("plant"),
    city: z.string().min(1).max(40),
    lat: z.number().finite(),
    lng: z.number().finite(),
    name: z.number().int().min(0).max(99),
    cats: z.array(z.string().min(1).max(20)).length(4),
    /** 0.1.117: Single (1), Double (2) or Triple (3); absent is Single. */
    v: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  }),
  z.object({ kind: z.literal("hurry"), min: z.number().int().min(1).max(5) }),
  // 0.1.70: the Loop's arrive op was missing here (0.1.58), so signed-in Arrive/Loop never reached the server.
  z.object({ kind: z.literal("loop"), ride: z.boolean() }),
  z.object({ kind: z.literal("fly") }),
  z.object({ kind: z.literal("kiosk"), id: z.enum(KIOSKS), poi: z.string().min(1).max(80).optional() }),
  z.object({ kind: z.literal("print"), id: z.enum(COSMETICS) }),
  z.object({ kind: z.literal("refund"), token: z.string().min(10).max(2000) }),
  z.object({
    kind: z.literal("street"),
    id: z.string().min(1).max(80),
    tier: Tier,
    city: City,
    lat: z.number().finite().min(-90).max(90),
    lng: z.number().finite().min(-180).max(180),
    via: z.literal("magnet").optional(),
  }),
  z.object({ kind: z.literal("drive"), city: City }),
  // 0.1.181 Sunday Drive: a claim of meters moved in one mode, nothing else. Unknown keys (a count, a total) are stripped.
  // 0.1.183 Radio hop: `city` only labels where the metres were driven. No total and no "unlocked" flag exists on the wire.
  z.object({ kind: z.literal("sunday"), city: City.optional(), mode: z.enum(["walk", "drive"]), meters: z.number().int().positive().max(SUNDAY_PING_MAX_M) }),
  // 0.1.182 Holiday Lights: "I am at this route lamp, here". No count, no ornament number, no time. Unknown keys are stripped.
  z.object({ kind: z.literal("lights"), city: City, lamp: z.string().min(1).max(80), lat: z.number().finite().min(-90).max(90), lng: z.number().finite().min(-180).max(180) }),
  // 0.1.184 Ward Circuit: "I am at this circuit lamp, here". No count, no lit list, no done flag, no time. Unknown keys are stripped.
  z.object({ kind: z.literal("ward"), city: City, lamp: z.string().min(1).max(80), lat: z.number().finite().min(-90).max(90), lng: z.number().finite().min(-180).max(180) }),
  z.object({ kind: z.literal("quest"), period: z.string().regex(QUEST_PERIOD_KEY), id: z.string().min(1).max(20) }),
  z.object({
    kind: z.literal("legacy"),
    claimed: z.array(z.string().max(20)).max(8),
    circuits: z.array(z.string().max(20)).max(20),
    unfinished: z.boolean(),
    charms: z.array(z.string().max(20)).max(8),
  }),
  z.object({ kind: z.literal("cloth"), id: z.string().min(1).max(40) }),
  z.object({ kind: z.literal("daily"), day: Day, city: City }),
  z.object({ kind: z.literal("friend"), id: z.string().min(3).max(80) }),
  z.object({ kind: z.literal("survey"), id: z.string().min(1).max(80) }),
  z.object({ kind: z.literal("crate") }),
  z.object({ kind: z.literal("contract"), nonces: z.array(z.string().regex(/^[A-Za-z0-9_-]{8,80}$/)).min(1).max(8) }),
  z.object({ kind: z.literal("blitz"), step: z.number().int().min(0).max(5), nonces: z.array(z.string().regex(/^[A-Za-z0-9_-]{8,80}$/)).min(1).max(8) }),
  z.object({ kind: z.literal("wheel"), tier: Tier, city: City }),
  z.object({ kind: z.literal("board"), from: City, to: City }),
  z.object({ kind: z.literal("cache"), city: City }),
  z.object({ kind: z.literal("dgoal"), i: z.number().int().min(0).max(3) }),
  z.object({
    kind: z.literal("ride"),
    watch: z.boolean().optional(),
    play: z.boolean().optional(),
    deal: z.enum(["lamplighter", "where-am-i", "match-sorter", "route-puzzle"]).optional(),
    round: z
      .object({
        n: z.number().int().min(0).max(12),
        taps: z.array(z.number().int().min(0).max(180_000)).max(80).optional(),
        picks: z.array(z.string().max(80)).max(8).optional(),
        boxes: z.array(z.string().max(12)).max(40).optional(),
        orders: z.array(z.array(z.string().max(80)).max(8)).max(4).optional(),
      })
      .optional(),
  }),
]);

export type WalletWire = {
  ok: boolean;
  replay: boolean;
  reason?: string;
  view: { coins: number; keys: Record<Tier, number>; cities: CityUnlocks };
  award?: { coins: number; keys: Partial<Record<Tier, number>>; boosts: string[] };
  authoritative: boolean;
  wardrobe?: Wardrobe;
  ingredient?: { id: string; n: number };
  line?: string;
  wheelWin?: number;
  wheelRoll?: number;
  cache?: { got: Tier[]; coin: number; already?: boolean };
  hurry?: { arriveAt: number; cost: number };
  /** 0.1.9: paint can found (cache) or the can a paint op spent. */
  can?: { car: string; color: string };
  home?: { match: Tier | null; n?: number; coin?: number; day: string };
  quest?: { id: string; period: string; lucky?: string };
  legacy?: LegacyGrant[];
  /** 0.1.138: the patron bulb this cycle, when the op bought or replayed one. */
  patron?: { bulb: "brass" | "copper" | "night"; cycle: number; until: number };
  /** 0.1.181 Sunday Drive: today's paid km (the server's `sd:` ledger rows) and the Chicago day they are for. */
  sunday?: { paid: number; day: string };
  /** 0.1.183 Radio hop: present only on the one reply whose ping unlocked a city's hop for its local day. */
  radio?: { city: string; day: string; fresh: true };
  /** 0.1.182 Holiday Lights: stamped route lamps per city and paid cities, from the account's ledger rows. */
  holiday?: HolidayState;
  /** 0.1.184 Ward Circuit: today's lit lamps, window start and paid flag per city, from the account's ledger rows. */
  ward?: WardState;
};

/**
 * 0.1.182: the server clock the Holiday Lights window is judged on. A production build always returns the real
 * clock (the cookie is never read); the dev server honours the QA shift cookie exactly like triviaBank.ts.
 */
async function holidayNow(): Promise<number> {
  if (!import.meta.env?.DEV) return Date.now();
  try {
    const { getCookie } = await import("@tanstack/react-start/server");
    return holidayClock(Date.now(), true, getCookie(DEV_CLOCK_COOKIE));
  } catch {
    return Date.now();
  }
}

export type SyncWire = {
  /** 0.1.44: a new player's double-coin hour ends here (ms); absent when none. */
  doubleUntil?: number;
  /** 0.1.133: answer streak the server counted, and whether Streak Lord is unlocked. */
  streakRun?: number;
  streakLord?: boolean;
  /** 0.1.178: Duesenberg Odometer, the server's lifetime count of vaults opened in that car (ledger grade rows). */
  odometer?: number;
  /** 0.1.179: VW Microbus Encore pays used today (ledger grade rows flagged "en":1) and the Chicago day they are for. */
  encore?: { used: number; day: string };
  /** 0.1.181: Sunday Drive km paid today (ledger rows `sd:<day>:<k>`) and the Chicago day they are for. */
  sunday?: { paid: number; day: string };
  /** 0.1.182: Holiday Lights stamps and paid cities (ledger rows `lights:` / `lights-done:`). */
  holiday?: HolidayState;
  /** 0.1.184: Ward Circuit lights and finish today (ledger rows `ward:` / `ward-done:`). */
  ward?: WardState;
  coins: number;
  keys: Record<Tier, number>;
  cities: CityUnlocks;
  /** 0.0.97: the server's overflow credits. */
  credit?: Partial<Record<Tier, number>>;
  migrated: boolean;
  revised: boolean;
  playerId: string;
  /** 0.0.95: notes for one-time gifts the server paid on this sync. */
  giftNotes?: string[];
  /** 0.0.95: what the account owns on the server (scouts, charms, cloths); merged into the save on sign-in. */
  owned?: { scouts: string[]; charms: string[]; cloths: string[]; lights?: string[]; cars?: string[]; cans?: string[]; paint?: Record<string, string>; houses?: Record<string, { tier: string; items?: string[] }>; homeClaims?: string[]; skins?: string[]; skin?: string | null; dyes?: { coats: string[]; vaults: string[]; wornCoat: string | null; wornVault: string | null; rows: number }; worn?: Partial<Record<"print" | "cloth" | "car" | "light", string | null>>; patron?: { bulb: "brass" | "copper" | "night"; cycle: number; until: number } | null };
};

export const syncWallet = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((u: unknown) => Snap.parse(u))
  .handler(async ({ context, data }): Promise<SyncWire> => {
    const { getSql } = await import("@/lib/db");
    const { syncPlayer } = await import("./walletApply");
    const { deviceId, ...snap } = data;
    const r = await syncPlayer(await getSql(), context.userId, { ...snap, keys: snap.keys ?? null }, deviceId);
    return {
      coins: r.view.coins,
      keys: r.view.keys,
      cities: r.view.cities,
      credit: r.view.credit,
      migrated: r.wallet.migrated,
      revised: r.deviceClosed,
      playerId: r.playerId,
      ...(r.giftNotes?.length ? { giftNotes: r.giftNotes } : {}),
      ...(r.owned ? { owned: r.owned } : {}),
      ...(r.doubleUntil ? { doubleUntil: r.doubleUntil } : {}),
      streakRun: r.view.streakRun ?? r.streakRun ?? 0,
      streakLord: r.view.streakLord === true || r.streakLord === true,
      odometer: r.odometer ?? 0,
      ...(r.encore ? { encore: r.encore } : {}),
      ...(r.sunday ? { sunday: r.sunday } : {}),
      ...(r.holiday ? { holiday: r.holiday } : {}),
      ...(r.ward ? { ward: r.ward } : {}),
    };
  });

export const applyWallet = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((u: unknown) => Op.parse(u))
  .handler(async ({ context, data }): Promise<WalletWire> => {
    const { getSql } = await import("@/lib/db");
    const { applyClientOp } = await import("./walletApply");
    const r = await applyClientOp(await getSql(), context.userId, data as ClientOp, data.kind === "lights" ? { now: await holidayNow() } : {});
    return {
      ok: r.ok,
      replay: r.replay,
      reason: r.reason,
      view: r.view,
      award: r.award,
      authoritative: r.authoritative,
      wardrobe: r.wardrobe,
      ingredient: r.ingredient,
      line: r.line,
      wheelWin: r.wheelWin,
      wheelRoll: r.wheelRoll,
      cache: r.cache,
      hurry: r.hurry,
      can: r.can,
      home: r.home,
      quest: r.quest,
      legacy: r.legacy,
      patron: r.patron,
      ...(r.sunday ? { sunday: r.sunday } : {}),
      ...(r.radio ? { radio: r.radio } : {}),
      ...(r.holiday ? { holiday: r.holiday } : {}),
      ...(r.ward ? { ward: r.ward } : {}),
    };
  });

/** 0.1.219: the account's coat / vault paint and worn picks, re-read when an open tab comes back into view. Null on failure. */
export const fetchLook = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    try {
      const { getSql } = await import("@/lib/db");
      const { dyesOf, wornOf } = await import("./walletApply");
      const sql = await getSql();
      return { dyes: await dyesOf(sql, context.userId), worn: await wornOf(sql, context.userId) };
    } catch {
      return null;
    }
  });

/** 0.0.99: the signed-in player's last 20 rewards, from the wallet ledger. */
export const fetchRecentRewards = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const { getSql } = await import("@/lib/db");
    const { recentFromLedger } = await import("./recentRewards");
    const { canonicalWallet } = await import("./walletSql");
    const { CITIES } = await import("./data");
    const sql = await getSql();
    const { id } = await canonicalWallet(sql, context.userId);
    const names = new Map<string, string>();
    for (const c of Object.values(CITIES)) for (const p of c.pois) names.set(p.id, p.name);
    return recentFromLedger(sql, id, (pid) => names.get(pid));
  });

/** 0.1.22: this week's and this month's quests, counted by the server from its own ledger rows. */
export const fetchQuests = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<QuestStatus> => {
    const { getSql } = await import("@/lib/db");
    const { questStatus } = await import("./questServer");
    return questStatus(await getSql(), context.userId);
  });

/** 0.1.42: every owned lamp (owner's display name), for the lamp card; `mine` for the signed-in owner. Guests may read. */
export const fetchOwnedLamps = createServerFn({ method: "POST" })
  .middleware([viewerMiddleware])
  .handler(async ({ context }) => {
    const { getSql } = await import("@/lib/db");
    const { ownedLamps, lampGiftsOpen } = await import("./walletApply");
    try {
      const sql = await getSql();
      // 0.1.43: the signed-in player's unclaimed gift lanterns ride along.
      return { lamps: await ownedLamps(sql, context.userId), gifts: context.userId ? await lampGiftsOpen(sql, context.userId) : [] };
    } catch {
      return { lamps: [], gifts: [] as string[] };
    }
  });

/** 0.1.109: the Hearth vaults placed in a city, and the signed-in player's own state (locked / ready / placed). */
export const fetchPlaced = createServerFn({ method: "POST" })
  .middleware([viewerMiddleware])
  .validator((d: unknown) => z.object({ city: z.string().min(1).max(40) }).parse(d))
  .handler(async ({ data, context }) => {
    const { getSql } = await import("@/lib/db");
    const { placedViews, plantStatus } = await import("./walletApply");
    try {
      const sql = await getSql();
      const placed = await placedViews(sql, data.city, context.userId ?? null);
      const me = context.userId ? await plantStatus(sql, context.userId) : { unlocked: false, mine: null };
      return { placed, me };
    } catch {
      return { placed: [], me: { unlocked: false, mine: null } };
    }
  });
