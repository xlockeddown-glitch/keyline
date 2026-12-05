import { useEffect, useRef } from "react";
import { useCurrentUser, useCurrentUserState } from "@/lib/auth/use-current-user";
import { applyWardrobeSync, mergeWardrobe, sameWardrobe, type Wardrobe } from "@/game/cosmetics";
import { fetchWardrobe, syncWardrobe } from "@/game/wardrobeApi";
import { useGame } from "@/game/store";
import { visibleLantern } from "@/game/paint";

/** The worn skin as one root attribute (wardrobe.css --skin-* vars for the lantern art); vaults read vaultSpriteSrc. */
function applyLantern(id: string | null) {
  if (typeof document === "undefined") return;
  if (id) document.documentElement.dataset.lantern = id;
  else delete document.documentElement.dataset.lantern;
}

/**
 * 0.0.45 print shop wardrobe: the lantern-skin root attribute for everyone, and for a signed-in walker a
 * server copy — pulled and merged on sign-in, pushed (debounced) after every purchase, instalment or equip.
 * Guests keep the wardrobe in the local save only.
 */
export function WardrobeSync() {
  const user = useCurrentUser();
  const { isPending } = useCurrentUserState();
  const userId = !isPending && user ? user.id : null;
  const synced = useRef<Wardrobe | null>(null);

  useEffect(() => {
    const apply = () => {
      const s = useGame.getState();
      applyLantern(visibleLantern(s.paints.wornVault, s.wardrobe.lantern));
    };
    apply();
    return useGame.subscribe((s, p) => {
      if (s.wardrobe.lantern !== p.wardrobe.lantern || s.paints.wornVault !== p.paints.wornVault) apply();
    });
  }, []);

  useEffect(() => {
    if (!userId) {
      synced.current = null;
      return;
    }
    let live = true;
    let timer: number | null = null;
    const push = async () => {
      const local = useGame.getState().wardrobe;
      try {
        const server = await syncWardrobe({ data: local });
        if (!live) return;
        // Anything bought or worn while the request was in flight merges back in rather than being overwritten.
        const merged = mergeWardrobe(server, useGame.getState().wardrobe);
        synced.current = merged;
        useGame.getState().adoptWardrobe(merged);
        // A post the server refused (extra owned ids, a higher instalment) must not be sent again.
        if (!sameWardrobe(applyWardrobeSync(server, merged), server)) schedule();
      } catch {
        /* offline or signed out mid-flight: the local save still has it; the next change retries */
      }
    };
    const schedule = () => {
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        timer = null;
        void push();
      }, 700);
    };
    void (async () => {
      try {
        const server = await fetchWardrobe();
        if (!live) return;
        synced.current = server;
        const merged = mergeWardrobe(server, useGame.getState().wardrobe);
        useGame.getState().adoptWardrobe(merged);
        if (!sameWardrobe(merged, server)) void push();
      } catch {
        /* no session server-side yet — stay local */
      }
    })();
    // 0.1.219: a tab back in view picks up a coat put on from another device (at most every 20 s).
    let pulledAt = Date.now();
    const onVisible = () => {
      if (document.visibilityState !== "visible" || Date.now() - pulledAt < 20_000) return;
      pulledAt = Date.now();
      void fetchWardrobe()
        .then((server) => {
          if (!live) return;
          synced.current = server;
          const merged = mergeWardrobe(server, useGame.getState().wardrobe);
          useGame.getState().adoptWardrobe(merged);
          if (!sameWardrobe(merged, server)) void push();
        })
        .catch(() => {
          /* offline: the local save still has it */
        });
    };
    document.addEventListener("visibilitychange", onVisible);
    const unsub = useGame.subscribe((s, p) => {
      if (s.wardrobe === p.wardrobe) return;
      if (synced.current && sameWardrobe(s.wardrobe, synced.current)) return;
      schedule();
    });
    return () => {
      live = false;
      document.removeEventListener("visibilitychange", onVisible);
      unsub();
      if (timer) window.clearTimeout(timer);
    };
  }, [userId]);

  return null;
}
