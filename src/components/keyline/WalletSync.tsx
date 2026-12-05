import { useEffect } from "react";
import { useCurrentUser, useCurrentUserState } from "@/lib/auth/use-current-user";
import { fetchLook, syncWallet, type SyncWire } from "@/game/walletApi";
import { deviceId, setStreetPlayer, setWalletLive, walletLive } from "@/game/walletClient";
import { useGame, popMatch } from "@/game/store";
import { setDoubleUntil } from "@/game/doubleClient";
import { FARES_CAP } from "@/game/ticket";

function pressStock(pantry: Partial<Record<string, number>>) {
  let n = 0;
  for (const [id, v] of Object.entries(pantry)) {
    if (id.startsWith("paint-")) continue;
    const q = Math.floor(Number(v));
    if (q > 0) n += q;
  }
  return Math.min(24, n);
}

function snapOf() {
  const s = useGame.getState();
  const n = (v: number, cap: number) => Math.min(cap, Math.max(0, Math.floor(v) || 0));
  return {
    coins: s.points,
    keys: s.keys,
    cities: s.cities,
    crateDay: s.lastCrateDay,
    crateStreak: s.crateStreak,
    blitzDay: s.lastBlitzDay,
    blitzStep: s.blitzTake > 0 ? Math.min(6, s.blitzMatches.length) : 0,
    wheel: s.wheelClaimed,
    lucky: s.lucky,
    cloths: s.quests.cloths.slice(0, 18),
    distanceM: Math.min(150_000, Math.max(0, Math.floor(s.distanceM) || 0)),
    fares: n(s.fares, FARES_CAP),
    atlas: Object.keys(s.atlas).slice(0, 640),
    brass: n(s.brass, 48),
    ink: n(s.ink, 32),
    vellum: n(s.vellum, 32),
    schematic: n(s.schematics, 8),
    press: pressStock(s.pantry),
    patterns: n(s.quests.patterns, 4),
  };
}

/**
 * 0.0.78: a signed-in walker's coins, matches and city passes move to the server on sign-in.
 * Each device gets one merge: the higher of the server and this device, never a lower number.
 * One revise catches a reward that landed while that call was in flight. Guests never get here.
 */
export function WalletSync() {
  const user = useCurrentUser();
  const { isPending } = useCurrentUserState();
  const userId = !isPending && user ? user.id : null;

  // 0.1.82: a confirmed guest trades this device's retired stock for coin once (signed-in players are paid on the server).
  useEffect(() => {
    if (!isPending && !user) useGame.getState().convertGuestStock();
  }, [isPending, user]);

  useEffect(() => {
    if (!userId) {
      setStreetPlayer("");
      setWalletLive(false);
      useGame.setState({ serverStreak: null, streakLord: false, odometer: null, encore: null, sunday: null });
      useGame.setState({ holiday: null });
      useGame.setState({ ward: null });
      return;
    }
    let live = true;
    void (async () => {
      try {
        const id = deviceId();
        let r: SyncWire = await syncWallet({ data: { ...snapOf(), deviceId: id } });
        const notes = [...(r.giftNotes ?? [])];
        if (!live) return;
        // Second call only while this device's revise is still open. It reads the pocket as it
        // is now, including anything earned during the first round trip, and then closes the door.
        if (!r.revised) r = await syncWallet({ data: { ...snapOf(), deviceId: id } });
        if (!live) return;
        useGame.getState().adoptWallet(r);
        useGame.setState({ serverStreak: r.streakRun ?? 0, streakLord: r.streakLord === true, odometer: r.odometer ?? 0, encore: r.encore ?? null, sunday: r.sunday ?? null });
        // 0.1.182 Holiday Lights: the account's stamps, from its ledger rows.
        useGame.setState({ holiday: r.holiday ?? { stamped: {}, done: [] } });
        // 0.1.184 Ward Circuit: today's lights and finish, from its ledger rows.
        useGame.setState({ ward: r.ward ?? {} });
        // 0.1.82: the server pays this account's stock trade-in, so this device never pays it again locally.
        useGame.setState({ stockPaid: true });
        if (r.owned) useGame.getState().adoptOwned(r.owned);
        void useGame.getState().runLegacy();
        notes.push(...(r.giftNotes ?? []));
        if (notes.length) {
          const text = [...new Set(notes)].join(" ");
          // 0.0.95: the gift note uses the same emblem pop as streaks and the cache (2 red for Amanda's gift).
          const reds = /(\d+) red match/.exec(text);
          const corgi = /Corgi is back/.test(text);
          popMatch({ kind: "gift", big: corgi ? "Corgi restored!" : "A gift!", sub: text, tiers: reds ? Array.from({ length: Number(reds[1]) }, () => "red" as const) : [], coin: 0 });
        }
        // 0.1.44: the new-player double-coin hour, for the HUD note.
        setDoubleUntil(r.doubleUntil ?? 0);
        // 0.1.43: a gift lantern granted on this sync shows up in Journal · Places.
        void import("@/game/ownLampsClient").then((m) => m.refreshOwnedLamps());
        setStreetPlayer(r.playerId);
        setWalletLive(true);
        // 0.1.105: coat / vault paint follows the account (offers this device's mixes on first sync).
        void useGame.getState().syncDyes();
        // 0.1.106: and the worn print, cloth, car and market light.
        void useGame.getState().syncWorn();
        useGame.getState().bindStreet();
      } catch {
        if (live) {
          setStreetPlayer("");
          setWalletLive(false);
        }
      }
    })();
    return () => {
      live = false;
      setStreetPlayer("");
      setWalletLive(false);
    };
  }, [userId]);

  // 0.1.219: a tab left open (phones keep them for days) re-reads the account's paint and worn picks when it comes back.
  useEffect(() => {
    if (!userId) return;
    let at = Date.now();
    const onVisible = () => {
      if (document.visibilityState !== "visible" || !walletLive() || Date.now() - at < LOOK_REREAD_MS) return;
      at = Date.now();
      void fetchLook()
        .then((look) => {
          if (look && walletLive()) return useGame.getState().adoptLook(look);
        })
        .catch(() => {
          /* offline: keep what this device shows */
        });
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [userId]);

  return null;
}

const LOOK_REREAD_MS = 20_000;
