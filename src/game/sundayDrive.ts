/**
 * 0.1.181 Sunday Drive (CARD-183), retuned 0.1.224: a daily mileage meter for every signed-in player. Every whole
 * 1,000 m walked, or every whole 5,000 m driven (seated), pays 25 coin; 8 pays a Chicago day (200 coin), walking
 * and driving share the 8. Pure rules here; the server write is walletApply.sundayPing and the table is
 * migrations/0019_sunday_drive.sql.
 *
 *  - One meter in weighted units (0.1.224, no migration: the `meters` column now holds units). An accepted leg adds
 *    meters x SUNDAY_UNIT_WALK on foot, meters x SUNDAY_UNIT_DRIVE seated (sundayUnits), and a pay is every
 *    SUNDAY_PAY_UNITS units. One ping is at most SUNDAY_PING_MAX_M x 5 = 100,000 units, and a whole day of legs at
 *    the ceilings stays far under the integer column's 2^31.
 *  - The client only ever says "I moved X m in mode M". It never sends a meter total or a pay count.
 *  - Time is the server's: `elapsedMs` is the server's own clock since this account's previous ping.
 *  - A leg above its speed ceiling is rejected whole (0 m), never clamped. Nothing else is voided by a bad leg.
 *  - The mode is a claim. Claiming "drive" while walking only earns the slower drive rate. A "walk" claim is judged
 *    against the ON-FOOT ceiling (dailyTopSpeed), so a leg faster than any walker can be is rejected whole.
 *    Splitting a fast leg into many small pings cannot beat about (1 + SUNDAY_JITTER_FRAC) * SUNDAY_SLACK ~ 1.22x
 *    that ceiling (0.1.225): the receipt-jitter allowance is proportional to the gap (sundayJitterMs), so it
 *    telescopes over the server's own clock, and a gap above SUNDAY_MAX_WINDOW_MS earns nothing, so time cannot be
 *    banked. This does not prove anyone walked: a device with no GPS proof can always send honest-paced "walk"
 *    pings, so the daily cap (8 pays, 200 coin) is the real bound.
 *  - The first ping of a Chicago day (like an account's first ever ping) is judged over the fixed SUNDAY_OPEN_MS
 *    window, never over the time since yesterday's last ping (0.1.225).
 *  - Units belong to the Chicago day of the server's receipt time. A ping is never split across midnight, and the
 *    day's leftover units are dropped when the day turns.
 *  - Back-and-forth on one street pays like any other meters, on purpose. No distinct-street rule.
 */
import { cabSpeed } from "./data.ts";
import { DAILY_JITTER_MS, dailyTopSpeed } from "./dailyRun.ts";
import { carPace } from "./cars.ts";
import { chicagoDay } from "./questPeriods.ts";
import { TURBO_PACE } from "./streakMile.ts";

export type SundayMode = "walk" | "drive";
/** What the HUD needs: pays made today and the Chicago day they are for. Always the server's ledger count. */
export type SundayDay = { paid: number; day: string };

/** Units one walked metre adds (0.1.224). */
export const SUNDAY_UNIT_WALK = 5;
/** Units one driven metre adds (0.1.224). */
export const SUNDAY_UNIT_DRIVE = 1;
/** Units per pay: 1,000 walked m or 5,000 driven m. */
export const SUNDAY_PAY_UNITS = 5000;
/** Coin per pay. */
export const SUNDAY_COIN = 25;
/** Pays per Chicago day. */
export const SUNDAY_DAY_CAP = 8;
/** GPS jitter: a leg shorter than this adds nothing. */
export const SUNDAY_MIN_LEG_M = 10;
/** GPS jitter: an on-foot leg slower than this (m/s, by the server's clock) adds nothing. */
export const SUNDAY_MIN_FOOT_MPS = 0.5;
/** Clock skew only, the same 2% the walk board allows. */
export const SUNDAY_SLACK = 1.02;
/** An account's first ping has no previous clock: it is judged over this short fixed window (the walk board's opening window). */
export const SUNDAY_OPEN_MS = 8_000;
/** Pings closer than this do not move the clock and add nothing. */
export const SUNDAY_MIN_GAP_MS = 1_000;
/** 0.1.225: a leg whose gap since the previous ping is longer than this earns nothing (the clock still moves, so the
 *  next ping starts a fresh leg). Waiting cannot bank time for one big ping. */
export const SUNDAY_MAX_WINDOW_MS = 30_000;
/** 0.1.225: the receipt-jitter allowance is this fraction of the gap, never more than DAILY_JITTER_MS (0.21 since
 *  0.1.226, so the top coat's 8 s flush received a full 1.5 s early still passes). */
export const SUNDAY_JITTER_FRAC = 0.21;
/**
 * 0.1.225: the receipt-jitter allowance for a leg of `elapsedMs`: min(DAILY_JITTER_MS, 21% of the gap). At the
 * client's 8 s flush it is the full 1.5 s (as before 0.1.225); at 1 s pings it is 0.21 s, so many small pings cannot
 * each add a flat 1.5 s.
 */
export function sundayJitterMs(elapsedMs: number): number {
  return Math.min(DAILY_JITTER_MS, elapsedMs * SUNDAY_JITTER_FRAC);
}
/** The most one ping may ask for. Above the schema's limit the request is refused before it reaches the rules. */
export const SUNDAY_PING_MAX_M = 20_000;

/** The ledger key of the day's k-th pay (k = 1..SUNDAY_DAY_CAP). One row each, so a replay or a race cannot pay twice. */
export const sundayKey = (day: string, k: number) => `sd:${day}:${k}`;

/**
 * The fastest a leg may be, in m/s.
 *  - On foot: dailyTopSpeed() = WALK_PACE * MAX_PACE, the Lantern Run's ceiling, which covers every coat's pace.
 *  - Seated: cabSpeed(arterial = true) * max(1, the best pace among the cars this account owns on the server)
 *    * TURBO_PACE. The server cannot see which car is being driven or which road it is on, so it takes the fastest
 *    road, the fastest car the account really owns (the city cab is 1.00) and the streak turbo.
 */
export function sundayCeiling(mode: SundayMode, ownedCars: readonly string[] = []): number {
  if (mode === "walk") return dailyTopSpeed();
  return cabSpeed(true) * Math.max(1, ...ownedCars.map((c) => carPace(c))) * TURBO_PACE;
}

/**
 * Meters one ping adds: all of them or none.
 *  0 when the leg is under SUNDAY_MIN_LEG_M, when an on-foot leg is slower than SUNDAY_MIN_FOOT_MPS, when no time
 *  has passed, when more than SUNDAY_MAX_WINDOW_MS has passed (0.1.225), or when it asks for more than
 *  (elapsed + sundayJitterMs(elapsed)) * ceiling * SUNDAY_SLACK (a teleport).
 */
export function sundayLeg(mode: SundayMode, meters: number, elapsedMs: number, ceilingMps: number): number {
  const asked = Math.floor(Number(meters));
  if (!Number.isFinite(asked) || asked < SUNDAY_MIN_LEG_M) return 0;
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0 || elapsedMs > SUNDAY_MAX_WINDOW_MS) return 0;
  if (!Number.isFinite(ceilingMps) || ceilingMps <= 0) return 0;
  if (mode !== "drive" && asked / (elapsedMs / 1000) < SUNDAY_MIN_FOOT_MPS) return 0;
  const cap = ((elapsedMs + sundayJitterMs(elapsedMs)) / 1000) * ceilingMps * SUNDAY_SLACK;
  return asked <= cap ? asked : 0;
}

/** The meter units an accepted leg (sundayLeg's result) adds in `mode`: 5 a walked metre, 1 a driven one. */
export function sundayUnits(mode: SundayMode, acceptedMeters: number): number {
  const m = Math.floor(Number(acceptedMeters));
  if (!Number.isFinite(m) || m <= 0) return 0;
  return m * (mode === "drive" ? SUNDAY_UNIT_DRIVE : SUNDAY_UNIT_WALK);
}

/** Which pays (k) a move from `before` to `after` units crosses, in order. Whole pays only, never past the cap. */
export function sundayCrossed(before: number, after: number): number[] {
  const from = Math.max(0, Math.floor(before / SUNDAY_PAY_UNITS));
  const to = Math.min(SUNDAY_DAY_CAP, Math.floor(after / SUNDAY_PAY_UNITS));
  const out: number[] = [];
  for (let k = from + 1; k <= to; k++) out.push(k);
  return out;
}

export type SundayMeter = { day: string; units: number; lastAt: number };
export type SundayPingIn = { mode: SundayMode; meters: number };

/**
 * One ping against the meter, at server time `now`. The whole rule in one pure step (the server write does the same
 * thing in SQL): the clock always moves to `now` once SUNDAY_MIN_GAP_MS has passed, the meter resets when `now` is a
 * new Chicago day, an accepted leg lands whole on that day as sundayUnits, and `pays` lists the pays it crossed.
 * The leg is judged over now - lastAt on the same Chicago day, and over SUNDAY_OPEN_MS for a first ping or the first
 * ping of a new day (0.1.225). `added` is the accepted metres (before weighting).
 */
export function sundayStep(prev: SundayMeter | null, ping: SundayPingIn, now: number, ceilingMps: number): { meter: SundayMeter; added: number; pays: number[] } {
  const day = chicagoDay(now);
  if (prev && now - prev.lastAt < SUNDAY_MIN_GAP_MS) return { meter: prev, added: 0, pays: [] };
  const before = prev && prev.day === day ? prev.units : 0;
  const added = sundayLeg(ping.mode, ping.meters, prev && prev.day === day ? now - prev.lastAt : SUNDAY_OPEN_MS, ceilingMps);
  const after = before + sundayUnits(ping.mode, added);
  return { meter: { day, units: after, lastAt: now }, added, pays: sundayCrossed(before, after) };
}

/** The Chicago day a ping received at `now` belongs to (the one clock the server and the HUD guard share). */
export const sundayDayAt = (now: number) => chicagoDay(now);

/** "Sunday Drive 3/8" (pays, not km: a pay is 1 km walked or 5 km driven) for the HUD, from the server's count. */
export function sundayText(paid: number): string {
  const n = Math.min(SUNDAY_DAY_CAP, Math.max(0, Math.floor(paid) || 0));
  return `Sunday Drive ${n}/${SUNDAY_DAY_CAP}`;
}

/** The server's count as it stands at `nowMs`: 0 once its Chicago day has passed (the next reply brings the new day's). */
export function sundayToday(s: SundayDay | null | undefined, nowMs: number): number {
  return s && s.day === chicagoDay(nowMs) ? s.paid : 0;
}

/** The toast a pay shows. */
export const sundayLine = (coin: number) => `Sunday Drive +${coin} coin`;
