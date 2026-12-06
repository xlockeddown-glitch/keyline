import { useCallback } from "react";
import { useGame } from "@/game/store";
import { cometAt, cometId, cometLeft, cometLine } from "@/game/eventVault";
import { clockShift } from "@/game/gameClock";
import { useNow } from "@/game/clock";

/**
 * 0.1.159 HUD line for the Comet vault: "Comet vault on Elm St · 14 min left" while it is open, "next comet in 1 h 10"
 * otherwise, and "cleared · next comet in …" once this walker has opened it. 0.1.227: on the shared clock, re-read when a
 * shown minute can change (every second only in a final minute).
 */
export function CometHudLine() {
  const cityId = useGame((s) => s.cityId);
  const vaults = useGame((s) => s.vaults);
  const edges = useCallback(
    (real: number) => {
      const shift = clockShift();
      const c = cometAt(cityId, real + shift);
      if (!c.open) return [c.startsAt - shift];
      const cool = vaults[cometId(cityId, c.w)]?.coolUntil ?? 0;
      return [c.endsAt - shift, cometAt(cityId, c.endsAt).startsAt - shift, ...(cool ? [cool] : [])];
    },
    [cityId, vaults],
  );
  const now = useNow(edges, 60_000) + clockShift();
  const line = cometLine(cityId, now);
  const v = line.poi ? vaults[line.poi.id] : undefined;
  const dark = Boolean(line.open && v && v.state === "cooling" && v.coolUntil > Date.now());
  let text = line.text;
  if (dark && v?.lockout) text = `${line.text} · locked out`;
  else if (dark) text = `Comet vault cleared · next comet in ${cometLeft(cometAt(cityId, cometAt(cityId, now).endsAt).startsAt - now)}`;
  return (
    <span className={`market-chip comet-chip pointer-events-auto mt-1${line.open && !dark ? "" : " is-dark"}`} data-testid="comet-hud" title="Comet vault: a green key, ×1.5 coin and a blue key, once per comet">
      ☄ {text}
    </span>
  );
}
