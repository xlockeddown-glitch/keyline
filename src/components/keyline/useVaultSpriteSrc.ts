import { useEffect, useSyncExternalStore } from "react";
import { vaultSpriteSrc } from "@/game/pins";
import { isVaultPaint, loadVaultPaint, subscribeVaultPaints } from "@/game/vaultPaints";
import type { Tier } from "@/game/types";

/**
 * 0.1.222: the painted vault for a tier and worn skin (pins.ts vaultSpriteSrc). A vault paint starts on the stock
 * painting, asks for its own sprite and re-renders when it arrives.
 */
export function useVaultSpriteSrc(tier: Tier, skin: string | null | undefined): string {
  const read = () => vaultSpriteSrc(tier, skin);
  const src = useSyncExternalStore(subscribeVaultPaints, read, read);
  useEffect(() => {
    if (isVaultPaint(skin)) void loadVaultPaint(skin, [tier]);
  }, [tier, skin]);
  return src;
}
