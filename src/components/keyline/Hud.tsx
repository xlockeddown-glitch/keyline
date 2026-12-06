import { lockClock } from "@/game/lockout";
import { SkyChip } from "./Sky";
import { useDoubleMinutes } from "@/game/doubleClient";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNow } from "@/game/clock";
import { Backpack, BookOpen, CircleHelp } from "lucide-react";
import { creditHint } from "@/game/goals";
import { CREDIT_CALM_MS, Calm } from "@/game/calm";
import { LevelHudBadge } from "./Levels";
import { livePois } from "@/game/nightMarket";
import { dealerOf } from "@/game/cars";
import { encoreToday, encoreText, hasEncore, hasOdometer, odometerText } from "@/game/carPerks";
import { sundayText, sundayToday } from "@/game/sundayDrive";
import { wardText, wardView } from "@/game/wardCircuit";
import { houseOf, lotOf } from "@/game/houses";
import { CITIES, KIND_LABEL, TIER_LABEL, interactRadius, isBoard, isCounter, isScoutShop } from "@/game/data";
import { TIERS } from "@/game/items";
import { formatDist } from "@/game/geo";
import { formatCool, isFareDesk, SPARK_DAY, ticketHint, VAULTS_PER_FARE } from "@/game/ticket";
import { blitzDue } from "@/game/dailyBlitz";
import { useGame } from "@/game/store";
import type { Tier } from "@/game/types";
import { ItemIcon } from "./ItemIcon";
import { TouchPad } from "./TouchPad";
import { AudioDock } from "./AudioDock";
import { DailyHudLine } from "./DailyRun";
import { MarketHudLine, useMarket } from "./NightMarket";
import { CometHudLine } from "./CometHud";
import { isComet } from "@/game/eventVault";
import { MARKET_TAG, onMarket } from "@/game/nightMarket";
import { StreakPlate } from "./StreakPlate";
import { MeetCard } from "./MeetCard";

type Props = {
  onVector: (x: number, y: number) => void;
  onInteract: () => void;
  onCab: () => void;
  onTimetable: () => void;
  onDesk: () => void;
  onMarket: () => void;
  onRoute: () => void;
};

function rangePips(dist: number, reachM: number) {
  if (dist <= reachM) return 4;
  if (dist <= reachM * 4) return 3;
  if (dist <= 400) return 2;
  return 1;
}

export function Hud({ onVector, onInteract, onCab, onTimetable, onDesk, onMarket: onMarketWalk, onRoute }: Props) {
  const keys = useGame((s) => s.keys);
  const liveCredit = useGame((s) => s.credit);
  // 0.0.99: the pip shows a credit change once, after the server's pocket has landed (no 1/3 ↔ none flicker).
  const [credit, setCredit] = useState(liveCredit);
  const calm = useRef<Calm<typeof liveCredit> | null>(null);
  if (!calm.current) calm.current = new Calm(liveCredit, CREDIT_CALM_MS, setCredit);
  useEffect(() => calm.current!.push(liveCredit), [liveCredit]);
  useEffect(() => () => calm.current?.stop(), []);
  const points = useGame((s) => s.points);
  const hud = useGame((s) => s.hud);
  const dealerNear = useGame((s) => s.dealerNear);
  const setDealerOpen = useGame((s) => s.setDealerOpen);
  const houseNear = useGame((s) => s.houseNear);
  const setHouseOpen = useGame((s) => s.setHouseOpen);
  const myHouse = useGame((s) => s.houses[s.cityId]);
  const carOn = useGame((s) => s.carOn);
  const cityId = useGame((s) => s.cityId);
  const toggleHq = useGame((s) => s.toggleHq);
  const lastBlitzDay = useGame((s) => s.lastBlitzDay);
  const toggleInv = useGame((s) => s.toggleInv);
  const toggleGuide = useGame((s) => s.toggleGuide);
  const streak = useGame((s) => s.streak);
  const serverStreak = useGame((s) => s.serverStreak);
  const odometer = useGame((s) => s.odometer);
  const encore = useGame((s) => s.encore);
  const sunday = useGame((s) => s.sunday);
  const ward = useGame((s) => s.ward);
  const streakLord = useGame((s) => s.streakLord);
  const vaults = useGame((s) => s.vaults);
  const busy = useGame((s) => Boolean(s.openVault || s.hqOpen || s.invOpen));
  const city = CITIES[cityId];
  const wardNow = ward ? wardView(ward, cityId, Date.now()) : null;
  const blanks = useGame((s) => s.blanks);
  const nearest = livePois(city, blanks).find((p) => p.id === hud.nearestId);
  const reachM = interactRadius();
  const service = Boolean(nearest && (isScoutShop(nearest) || isCounter(nearest) || isBoard(nearest)));
  const recasting = Boolean(nearest && !service && (vaults[nearest.id]?.coolUntil ?? 0) > Date.now());
  // 0.1.227: the vault you stand at re-reads the clock while it rests (its lockout "m:ss" steps like the market chip).
  const coolUntil = nearest && !service ? (vaults[nearest.id]?.coolUntil ?? 0) : 0;
  useNow(useCallback(() => (coolUntil ? [coolUntil] : null), [coolUntil]));
  const inReach = Boolean(nearest && hud.nearestDist <= reachM);
  const atShop = Boolean(nearest && isScoutShop(nearest) && inReach && !hud.seated);
  const atCounter = Boolean(nearest && isCounter(nearest) && inReach && !hud.seated);
  const atBoard = Boolean(nearest && isBoard(nearest) && inReach && !hud.seated);
  const needTier: Tier | null = nearest && !recasting && !service ? nearest.tier : null;
  const haveKey = Boolean(needTier && keys[needTier] > 0);
  const sparkDay = useGame((s) => s.sparkDay);
  const sparkN = useGame((s) => s.sparkN);
  const sparkLamps = useGame((s) => s.sparkLamps);
  const today = new Date().toISOString().slice(0, 10);
  const blitzReady = blitzDue(lastBlitzDay, today);
  const sparksLeft = (sparkDay === today ? SPARK_DAY - sparkN : SPARK_DAY);
  const sparkedHere = Boolean(nearest && sparkDay === today && sparkLamps.includes(nearest.id));
  const canSpark = Boolean(
    // 0.1.159: a Comet vault opens with a key, never a spark.
    inReach && needTier && !haveKey && !recasting && !service && sparksLeft > 0 && !sparkedHere && !isComet(nearest?.id ?? ""),
  );
  const armed = Boolean(atShop || atCounter || atBoard || (inReach && haveKey && !recasting) || canSpark);
  const fares = useGame((s) => s.fares);
  const cityVaults = useGame((s) => s.cityVaults);
  const belt = TIERS.filter((t) => t === "white" || t === "blue" || t === "green" || keys[t] > 0 || needTier === t);
  const pips = nearest ? rangePips(hud.nearestDist, reachM) : 0;
  const { market } = useMarket(cityId, Infinity);
  const marketHere = Boolean(
    nearest &&
      !service &&
      onMarket(market, { kind: "lamp", poiId: nearest.id, lat: nearest.lat, lng: nearest.lng }),
  );

  const atDesk = Boolean(nearest && isFareDesk(nearest) && inReach && !hud.seated);
  const canPunch = atDesk && fares > 0;
  // 0.0.56: the station desk also opens the timetable without a ticket when there's a city to unlock (free pick or a pass).
  const freePick = useGame((s) => s.cities.freePick);
  const passes = useGame((s) => s.cities.passes);
  const canUnlock = atDesk && (freePick || passes > 0);
  const canDesk = canPunch || canUnlock;

  const cabSeat = hud.seated && !hud.ownCar; // 0.1.14: your own car answers lamps; the cab still parks first
  let cue = cabSeat ? "Park at the curb. The door is on foot." : hud.seated ? "Tap a vault to drive to its curb." : "Click the map to walk.";
  if (nearest) {
    if (cabSeat || (hud.seated && service)) cue = `${formatDist(hud.nearestDist)} · curb, then walk`;
    else if (canPunch) cue = `Travel · T · ${nearest.name}`;
    else if (canUnlock) cue = `Train station · T · unlock a city (${freePick ? "free pick" : `${passes} pass${passes === 1 ? "" : "es"}`})`;
    else if (atDesk && !fares) cue = `Train station. ${ticketHint(cityVaults)}.`;
    else if (atShop) cue = `${nearest.name} · coats for hire · E`;
    else if (atCounter) cue = `${nearest.name} · crate, keys, forge · E`;
    else if (atBoard) cue = `${nearest.name} · contracts and the blitz · E`;
    else if (nearest && isScoutShop(nearest)) cue = `${formatDist(hud.nearestDist)} · brass awning, coats`;
    else if (nearest && isCounter(nearest)) cue = `${formatDist(hud.nearestDist)} · street counter`;
    else if (nearest && isBoard(nearest)) cue = `${formatDist(hud.nearestDist)} · notice board`;
    else if (recasting) {
      const left = (vaults[nearest.id]?.coolUntil ?? 0) - Date.now();
      cue = vaults[nearest.id]?.lockout ? `Locked out · ${lockClock(left)} · try another vault` : left > 45 * 60_000 ? `Dark for ${formatCool(left)}` : "Resting. Come back soon to try it again.";
    } else if (inReach && !haveKey) {
      cue = canSpark
        ? `Strike a spark · E — earn a ${TIER_LABEL[nearest.tier]} key`
        : sparkedHere
          ? `Need a ${TIER_LABEL[nearest.tier]} key. This vault already sparked.`
          : isComet(nearest.id)
            ? `Need a ${TIER_LABEL[nearest.tier]} key. A comet takes a key, not a spark.`
            : sparksLeft < 1
              ? `Need a ${TIER_LABEL[nearest.tier]} key. Sparks are spent today.`
              : `Need a ${TIER_LABEL[nearest.tier]} key`;
    }
    else if (armed) cue = "At the vault · E or tap";
    else cue = hud.routeStops > 0 ? `${formatDist(hud.nearestDist)} · tap to go there instead` : `${formatDist(hud.nearestDist)} · click to walk`;
  }

  const wide = useWide();
  return (
    <div className="pointer-events-none absolute inset-0 z-[500] flex flex-col justify-between p-3 sm:p-4">
      {/* Phones (<640px): the button row sits on top and the status plate stacks under it at full width
          (side by side, the button row left the plate ~30 px). 640–1023px (phone landscape, tablets): side by side,
          the buttons drop their labels. lg and up (desktop): unchanged. */}
      <div className="hud-top flex flex-col-reverse items-stretch gap-2 pl-12 sm:flex-row sm:items-start sm:justify-between">
        <div className="hud-plate hud-status pointer-events-none min-w-0" data-testid="hud-status">
          <div className="flex items-start gap-3">
            {fares > 0 || hud.routeStops > 0 ? (
              <div className="hud-compass" title={fares > 0 ? `Toward ${hud.deskName}` : "Toward your stop"} aria-hidden>
                <i style={{ transform: `rotate(${hud.aimDeg}deg)` }} />
              </div>
            ) : null}
            <div className="min-w-0">
          <LevelHudBadge />
          <p className="kicker">
            {city.name}
            {fares === 0 ? ` · ticket ${cityVaults}/${VAULTS_PER_FARE}` : ""}
          </p>
          <p className="font-display flex items-center gap-2 text-3xl leading-none tabular-nums">
            <ItemIcon item="coin" size={28} />
            {points.toLocaleString()}
            {(serverStreak != null ? serverStreak : streak) > 1 ? (
              <span className="align-middle text-sm font-sans text-fg-muted">×{serverStreak != null ? serverStreak : streak}</span>
            ) : null}
          </p>
          <StreakPlate run={serverStreak != null ? serverStreak : streak} auth={serverStreak != null} lord={streakLord} />
            </div>
          </div>
          <DoubleNote />
          {hud.routeStops >= 1 || hud.waypoint ? (
            <div className="route-row mt-1">
              <button type="button" className="fare-hint pointer-events-auto" onClick={onRoute}>
                <span className="kicker mr-1.5">Route</span>
                {hud.routeHold ? `Next stop · ${hud.routeStops - 1} left` : hud.routeStops === 1 ? "1 stop" : `${hud.routeStops} stops`}
              </button>
              <button
                type="button"
                className="route-cancel pointer-events-auto"
                data-testid="route-cancel"
                aria-label="Stop walking (cancel route)"
                onClick={() => useGame.getState().cancelRoute()}
              >
                <span aria-hidden>■</span> Stop
              </button>
            </div>
          ) : null}
          {fares > 0 && !canPunch ? (
            <button type="button" className="fare-hint pointer-events-auto mt-1" onClick={onDesk}>
              <span className="kicker mr-1.5">Travel</span>
              Walk to {hud.deskName}
              <span className="tabular-nums text-fg-subtle"> · {formatDist(hud.deskDist)}</span>
            </button>
          ) : fares > 0 ? (
            <p className="mt-1 truncate text-xs text-fg-muted">
              <span className="kicker mr-1.5">Travel</span>
              {hud.deskName} · T to travel
            </p>
          ) : null}
          <DailyHudLine />
          {/* 0.1.98: phones keep the market line in the plate; sm and up it sits under the kit row. */}
          {wide ? null : <MarketHudLine onWalk={onMarketWalk} />}
          {wide ? null : <CometHudLine />}
          <SkyChip />
        </div>

        <div className="hud-right flex shrink-0 flex-col items-end gap-1 self-end sm:self-auto">
        <div className="hud-kits flex shrink-0 items-center gap-2">
          <AudioDock />
          <button
            type="button"
            className="hud-plate is-kit pointer-events-auto"
            onClick={() => toggleGuide(true)}
            aria-label="How to play"
            title="Help · how to play"
          >
            <CircleHelp className="size-4 text-fg-muted" strokeWidth={1.75} />
            <span className="hidden lg:block">
              <span className="kicker">Help</span>
              <span className="block text-xs text-fg-muted">?</span>
            </span>
          </button>
          <button
            type="button"
            className="hud-plate is-kit pointer-events-auto"
            onClick={() => toggleInv(true)}
            aria-label="Open satchel"
            title="Satchel · I"
          >
            <Backpack className="size-4 text-fg-muted" strokeWidth={1.75} />
            <span className="hidden lg:block">
              <span className="kicker">Satchel</span>
              <span className="block text-xs text-fg-muted">I</span>
            </span>
          </button>
          <button
            type="button"
            className="hud-plate is-kit pointer-events-auto relative"
            onClick={() => toggleHq(true)}
            aria-label={blitzReady ? "Open Journal, Daily Blitz waiting" : "Open Journal"}
            title={blitzReady ? "Journal · Tab · Daily Blitz waiting" : "Journal · Tab"}
          >
            <BookOpen className="size-4 text-fg-muted" strokeWidth={1.75} />
            <span className="kicker hidden lg:inline">Journal</span>
            {blitzReady ? <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-accent" aria-hidden /> : null}
          </button>
        </div>
        {wide ? (
          <div className="hud-market flex flex-col items-end">
            <MarketHudLine onWalk={onMarketWalk} />
            <CometHudLine />
          </div>
        ) : null}
        </div>
      </div>

      {/* 0.1.186 Meet you there: a plain text card above the dock at a street lamp in reach (never over the vault button). */}
      {busy ? null : <MeetCard cityId={cityId} lampId={nearest?.id ?? null} inReach={inReach} />}
      {busy || !houseNear || hud.seated ? null : (
        // 0.1.12: on foot at the house lot → the house sheet.
        <button type="button" className="dealer-btn pointer-events-auto" data-testid="house-btn" onClick={() => setHouseOpen(true)}>
          {myHouse ? <><span className="kicker">Your door</span> {houseOf(myHouse.tier)?.name}</> : <><span className="kicker">House</span> {lotOf(cityId).name}</>}
        </button>
      )}
      {busy || !dealerNear || hud.seated ? null : (
        // 0.1.8: on foot at the car lot → the showroom.
        <button type="button" className="dealer-btn pointer-events-auto" data-testid="dealer-btn" onClick={() => setDealerOpen(true)}>
          <span className="kicker">Car lot</span> {dealerOf(cityId).name} · Showroom
        </button>
      )}
      {busy ? null : (
        <div className="hud-dock">
          <div className="hud-tools">
            {/* 0.1.181: the plain text chips share one line and wrap (never overflow) on a phone. */}
            <div className="odo-row">
            {/* 0.1.178 Duesenberg Odometer: plain HUD text on its own line over the key belt and car chip (never on
                the sprite, and not in their row, which is full on a phone); the count is the server's. */}
            {hud.seated && hasOdometer(carOn) && odometer != null ? (
              <span className="odo-chip tabular-nums" data-testid="hud-odometer">
                {odometerText(odometer)}
              </span>
            ) : null}
            {/* 0.1.179 VW Microbus Encore: the same plain text line (never on the sprite); today's count is the server's. */}
            {hud.seated && hasEncore(carOn) && encore != null ? (
              <span className="odo-chip tabular-nums" data-testid="hud-encore">
                {encoreText(encoreToday(encore, Date.now()))}
              </span>
            ) : null}
            {/* 0.1.181 Sunday Drive: the same plain text line, on foot and seated, signed in only (null for guests);
                the pay count is the server's ledger count. */}
            {sunday != null ? (
              <span className="odo-chip tabular-nums" data-testid="hud-sunday">
                {sundayText(sundayToday(sunday, Date.now()))}
              </span>
            ) : null}
            {/* 0.1.184 Ward Circuit: the same plain text line, signed in only (null for guests) and only in a city with
                a circuit today; the count, the window and "done" are the server's ledger rows. */}
            {wardNow ? (
              <span className="odo-chip tabular-nums" data-testid="hud-ward">
                {wardText(wardNow)}
              </span>
            ) : null}
            </div>
            <div className="hud-tool-row">
            <button
              type="button"
              className="key-belt pointer-events-auto"
              onClick={() => toggleInv(true)}
              aria-label="Keys, open satchel"
            >
              {belt.map((t) => (
                <span key={t} className={`key-slot ${needTier === t ? "is-mark" : ""}`} title={creditHint(credit, t) ?? undefined}>
                  <ItemIcon item={t} size={22} />
                  <span className="tabular-nums">{keys[t]}</span>
                  {credit[t] ? <span className="credit-pip" data-testid={`credit-${t}`}>{credit[t]}/3</span> : null}
                </span>
              ))}
              <span
                className={`key-slot ${canPunch || fares > 0 ? "is-mark" : ""}`}
                title={fares > 0 ? `Walk to ${hud.deskName}` : "Train tickets"}
                onClick={(e) => {
                  e.stopPropagation();
                  onDesk();
                }}
              >
                <i className="fare-stub" />
                <span className="tabular-nums">{fares}</span>
              </span>
            </button>
            <button
              type="button"
              className={`cab-chip pointer-events-auto ${hud.seated ? "is-on" : ""}`}
              onClick={onCab}
              aria-label={hud.seated ? (carOn ? "Park car" : "Park cab") : carOn ? "Drive your car" : "Hail cab"}
            >
              <span className="kicker">{hud.seated ? "Park" : carOn ? "Car" : "Cab"}</span>
            </button>
            </div>
            <TouchPad onVector={onVector} />
          </div>

          {/* 0.1.230: phones (<640px) stack the map credit just above the lamp card and E (styles.css .map-credit),
              off the card; elsewhere these wrappers are display: contents and Leaflet's own credit stays. */}
          <div className="hud-lamp">
          <p className="map-credit leaflet-control-attribution pointer-events-auto" data-testid="map-credit">
            <a href="https://leafletjs.com" title="A JavaScript library for interactive maps" target="_blank" rel="noopener">
              <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="12" height="8" viewBox="0 0 12 8" className="leaflet-attribution-flag">
                <path fill="#4C7BE1" d="M0 0h12v4H0z" />
                <path fill="#FFD500" d="M0 4h12v3H0z" />
                <path fill="#E0BC00" d="M0 7h12v1H0z" />
              </svg>{" "}
              Leaflet
            </a>{" "}
            <span aria-hidden="true">|</span>{" "}
            <span className="map-credit-osm">
              &copy;{" "}
              <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">
                OpenStreetMap contributors
              </a>
            </span>
          </p>
          <div className="hud-lamp-row">
          <button
            type="button"
            className={`sight pointer-events-auto ${armed ? "is-armed" : ""} ${inReach && !haveKey && !recasting && !service ? "is-need" : ""}`}
            onClick={onInteract}
            disabled={!nearest}
            data-testid="hud-sight"
          >
            {nearest ? (
              <>
                <div className="sight-head flex min-w-0 items-center justify-between gap-3">
                  <span className="range-pips order-last" aria-hidden>
                    {Array.from({ length: 4 }, (_, i) => (
                      <i key={i} className={i < pips ? "on" : ""} />
                    ))}
                  </span>
                  <p className="kicker min-w-0">
                    {isScoutShop(nearest)
                        ? "Outfitter"
                        : isCounter(nearest)
                          ? "Counter"
                          : isBoard(nearest)
                            ? "Notice"
                            : isFareDesk(nearest)
                        ? `Train station · ${KIND_LABEL[nearest.kind]}`
                        : `${TIER_LABEL[nearest.tier]} · ${KIND_LABEL[nearest.kind]}`}
                    {marketHere ? <span className="market-x" data-testid="market-lamp"> · {MARKET_TAG}</span> : null}
                  </p>
                </div>
                <p className="sight-name font-display mt-1 truncate text-xl leading-tight">{nearest.name}</p>
                <p className="sight-cue mt-1 text-xs text-fg-muted">{cue}</p>
              </>
            ) : (
              <p className="text-sm text-fg-muted">{cue}</p>
            )}
          </button>

          <button
            type="button"
            className={`act-btn pointer-events-auto ${canDesk ? "is-armed" : armed ? "is-armed" : ""}`}
            onClick={canDesk ? onTimetable : onInteract}
            aria-label={canPunch ? "Travel" : canUnlock ? "Open timetable" : atShop ? "Open outfitter" : atCounter ? "Open counter" : atBoard ? "Open notice" : armed ? "Open vault" : "Interact"}
          >
            {canDesk ? "T" : "E"}
          </button>
          </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** 0.1.44: a new player's first hour pays double coin. */
function DoubleNote() {
  const min = useDoubleMinutes();
  if (!min) return null;
  return (
    <p className="double-note mt-1 text-xs font-semibold" data-testid="double-note">
      Double rewards: {min} min left
    </p>
  );
}

/** 0.1.98: sm and up (640 px+), where the market line sits under the kit row; one mount, so its testids stay unique. */
function useWide() {
  const q = "(min-width: 640px)";
  const [wide, setWide] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setWide(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return wide;
}
