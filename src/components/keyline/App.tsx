import { useEffect, useState, type ComponentType } from "react";
import { setCityBed } from "@/game/audio";
import { hiddenFlag } from "@/game/clock";
import { useGame } from "@/game/store";
import { precachePics } from "@/game/picClue";
import { LevelSync } from "./Levels";
import { PrintSync } from "./Prints";
import { TitleScreen } from "./TitleScreen";
import { CitySelect } from "./CitySelect";
import { GameMap } from "./GameMap";
import { LoopScreen } from "./LoopScreen";
import { FlightScreen } from "./FlightScreen";
import { DyeSync } from "./DyeSync";
import { WardrobeSync } from "./WardrobeSync";
import { WornScoutSync } from "./WornScoutSync";
import { WalletSync } from "./WalletSync";
import { SkinSync } from "./SkinSheet";

export function KeylineApp() {
  const screen = useGame((s) => s.screen);
  const looping = useGame((s) => s.loop !== null);
  const flying = useGame((s) => s.flight !== null);
  const cityId = useGame((s) => s.cityId);
  // 0.1.62: in play each city has its own music bed; the title screen and city picker keep the scout bed.
  const inPlay = screen !== "title" && screen !== "cities";
  useEffect(() => setCityBed(inPlay ? cityId : null), [inPlay, cityId]);
  useEffect(() => { void precachePics(); }, []);
  useEffect(hiddenFlag, []);
  const view = screen === "title" ? <TitleScreen /> : screen === "cities" ? <CitySelect /> : screen === "loop" && looping ? <LoopScreen /> : screen === "flight" && flying ? <FlightScreen /> : <GameMap />;
  return (
    <>
      <WardrobeSync />
      <WornScoutSync />
      <WalletSync />
      <SkinSync />
      <DyeSync />
      <LevelSync />
      <PrintSync />
      <DevSeed />
      {view}
    </>
  );
}

/** Local screenshot handle. The import sits behind the dev flag so a production build drops it. It never writes a wallet. */
function DevSeed() {
  const [Comp, setComp] = useState<ComponentType | null>(null);
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    void import("./StreakSeedBridge").then((m) => setComp(() => m.StreakSeedBridge));
  }, []);
  return Comp ? <Comp /> : null;
}
