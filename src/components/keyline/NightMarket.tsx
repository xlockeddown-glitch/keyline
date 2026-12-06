import { useCallback, useEffect, useState } from "react";
import { STEP_MS, useNow } from "@/game/clock";
import { CITIES } from "@/game/data";
import { useGame } from "@/game/store";
import { MARKET_TAG, clock, marketAt, marketLeft, nextMarket, type NightMarket } from "@/game/nightMarket";
import type { CityId } from "@/game/types";
import { MARKET_COIN_CAP, MARKET_LIGHTS, bestLight, nextLight } from "@/game/marketLights";
import { PATRON_BULBS, patronLive } from "@/game/patron";

/** The next moment the market opens or closes in this city. */
function marketEdges(cityId: CityId, at: number): number[] {
  const m = marketAt(cityId, at);
  const next = m ? null : nextMarket(cityId, at);
  return m ? [m.endsAt] : next ? [next.startsAt] : [];
}

/**
 * The market open in this city right now, on the shared clock (0.1.227): an "m:ss" reader (`step` 5 s) re-renders every
 * 5 s, then every second in the last minute; a reader that only needs the open/close flip passes `step` Infinity.
 */
export function useMarket(cityId: CityId, step = STEP_MS): { market: NightMarket | null; now: number } {
  const edges = useCallback((t: number) => marketEdges(cityId, t), [cityId]);
  const now = useNow(edges, step);
  return { market: marketAt(cityId, now), now };
}

/** HUD line: street, time left, ×2. Tap to walk to the nearest stretch of it. */
export function MarketHudLine({ onWalk }: { onWalk: () => void }) {
  const cityId = useGame((s) => s.cityId);
  const light = useGame((s) => s.lightsOwned);
  const { market, now } = useMarket(cityId);
  const [open, setOpen] = useState(true);
  const hour = market?.hour;
  // 0.1.00: the full line shows for a few seconds per market, then folds to a 🏮 ×N chip; tap to unfold.
  useEffect(() => {
    setOpen(true);
    const t = window.setTimeout(() => setOpen(false), 5000);
    return () => window.clearTimeout(t);
  }, [hour]);
  if (!market) {
    // 0.1.2: dark 5 minutes between markets: count down to the next one and hint where.
    const nx = nextMarket(cityId, now);
    if (!nx) return null;
    return (
      <span className="market-chip is-dark pointer-events-auto mt-1" data-testid="market-next">
        🏮 next market in {clock(nx.startsAt - now)} · near {nx.zone.plaza ?? nx.street.name}
      </span>
    );
  }
  const x = bestLight(light).mult.toFixed(1).replace(/\.0$/, "");
  if (!open) {
    return (
      <button type="button" className="market-chip pointer-events-auto mt-1" onClick={() => setOpen(true)} aria-label={`Night market ×${x}. Show details.`} data-testid="market-chip">
        🏮 ×{x} · {clock(market.endsAt - now)}
      </button>
    );
  }
  return (
    <span className="market-stack pointer-events-auto mt-1">
      <button type="button" className="market-hud" onClick={onWalk} aria-label={`Night market on ${market.street.name}, ${marketLeft(market, now)}. Walk there.`} data-testid="market-hud">
        <span className="market-dot" aria-hidden />
        <span className="kicker mr-1.5">Night market</span>
        <span className="text-fg">{market.zone.plaza ?? market.street.name}</span>
        <span className="tabular-nums text-fg-subtle"> · {marketLeft(market, now)} · ×{x}</span>
      </button>
      <PatronRow now={now} />
    </span>
  );
}

/** 0.1.138: a bulb on your own market lights. Coin only. The × on the line does not move. */
function PatronRow({ now }: { now: number }) {
  const patron = useGame((s) => s.patron);
  const coins = useGame((s) => s.points);
  const live = patronLive(patron, now);
  return (
    <span className="patron-row" data-testid="patron-row" data-patron={live ? patron?.bulb : undefined}>
      {PATRON_BULBS.map((b) => {
        const on = live && patron?.bulb === b.id;
        return (
          <button
            key={b.id}
            type="button"
            className={`btn btn-quiet patron-btn${on ? " is-on" : ""}`}
            aria-pressed={on}
            disabled={on}
            onClick={() => useGame.getState().buyPatron(b.id)}
          >
            <i className="patron-swatch" style={{ background: b.swatch }} aria-hidden />
            {on ? `${b.label} up` : `${b.label} · ${b.price.toLocaleString("en-US")}`}
            {!on && coins < b.price ? <span className="sr-only"> Need more coins.</span> : null}
          </button>
        );
      })}
    </span>
  );
}

/** 0.1.00: Journal · market lights: buy the next colour with coin, pick which colour the string lights show. */
export function MarketLightsPanel() {
  const owned = useGame((s) => s.lightsOwned);
  const shown = useGame((s) => s.marketLight);
  const coins = useGame((s) => s.points);
  const next = nextLight(owned);
  return (
    <div data-testid="market-lights">
      <p className="kicker">Market lights</p>
      <p className="mt-1 text-xs text-fg-muted">Brighter lights draw a bigger crowd: night-market coin pays more. Keys stay ×2. Owl stacks; combined cap ×{MARKET_COIN_CAP}.</p>
      <ul className="mt-1">
        {MARKET_LIGHTS.map((l) => {
          const have = owned.includes(l.id);
          return (
            <li key={l.id} className="light-row">
              <span className="light-dot" style={{ background: l.color, color: l.id === "rainbow" ? "#ffe066" : l.color }} aria-hidden />
              <span className="flex-1 text-sm">
                {l.label} <span className="text-fg-subtle">· coin ×{l.mult.toFixed(1)}</span>
              </span>
              {have ? (
                <button type="button" className="lvl-btn" disabled={shown === l.id} onClick={() => useGame.getState().showLight(l.id)}>
                  {shown === l.id ? "Shown" : "Show"}
                </button>
              ) : next?.id === l.id ? (
                <button type="button" className="lvl-btn" disabled={coins < l.price} onClick={() => useGame.getState().buyLight(l.id)}>
                  {l.price.toLocaleString("en-US")} coin
                </button>
              ) : (
                <span className="text-xs text-fg-subtle">{l.price.toLocaleString("en-US")}</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Journal · Places: what the market is, where, until when, which lamps stand on it, and the next hour's street. */
export function MarketJournalRow() {
  const cityId = useGame((s) => s.cityId);
  const atlas = useGame((s) => s.atlas);
  const { market, now } = useMarket(cityId);
  if (!market) return null;
  const city = CITIES[cityId];
  const lamps = market.street.lamps.map((id) => city.pois.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => Boolean(p));
  const named = lamps.map((p) => (atlas[p.id] ? p.name : "an undiscovered vault"));
  const next = nextMarket(cityId, now);
  const until = new Date(market.endsAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return (
    <li className="hq-row market-row" data-testid="market-journal">
      <span className="market-lantern" aria-hidden />
      <div className="hq-row-copy">
        <p className="kicker">
          {MARKET_TAG} · until {until} · {marketLeft(market, now)}
        </p>
        <p className="hq-row-title">{market.street.name}</p>
        <p className="hq-row-sub">
          Vaults, trivia cards and keys in the market zone pay double while it's open (10 minutes, then 5 dark before it opens somewhere new)
          {named.length ? ` — ${named.join(", ")}.` : "."} Every walker in {city.name} shares the same market.
          {next ? ` Next: ${next.street.name}.` : ""}
        </p>
      </div>
    </li>
  );
}
