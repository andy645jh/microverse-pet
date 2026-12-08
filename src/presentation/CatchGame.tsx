import { useEffect, useState } from "react";
import type { GameConfig } from "../config/gameConfig";
import { createCatch, getCatchResult, itemProgress, moveCatchLane, setCatchLane, stepCatch, type CatchResult } from "../minigames";
import { rewardForResult } from "../rewards";
import { FOOD } from "./terms";
import { GameHud } from "./GameHud";
import { ScreenHeader } from "./ScreenHeader";
import { stageImage } from "./stageImage";

interface Props {
  config: GameConfig;
  /** Current pet stage: the pet itself is the one catching the food. */
  stage: number;
  /** The kind of pet, for its picture. */
  species: string;
  onCollect: (result: CatchResult) => void;
  onQuit: () => void;
}

const PET_HEIGHT_PX = 90;

/** Catch: slide the pet under falling food. All rules live in src/minigames; this only draws and sends input. */
export function CatchGame({ config, stage, species, onCollect, onQuit }: Props) {
  const cfg = config.minigames.catch;
  const [game, setGame] = useState(() => createCatch(Math.floor(Math.random() * 4294967296), cfg));

  // Game loop: feed real elapsed time (capped) into the simulation until the round ends.
  useEffect(() => {
    if (game.finished) return;
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setGame((g) => stepCatch(g, dt, cfg));
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [game.finished, cfg]);

  // Keyboard: arrows or A/D.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") setGame((g) => moveCatchLane(g, -1, cfg));
      if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") setGame((g) => moveCatchLane(g, 1, cfg));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cfg]);

  const result = getCatchResult(game);
  const outcome = result ? rewardForResult(result, config) : null;
  const laneCenter = (lane: number) => `${((lane + 0.5) / cfg.lanes) * 100}%`;

  return (
    <section className="mv-screen-body mv-play-body" aria-labelledby="mv-play-title">
      <ScreenHeader
        id="mv-play-title"
        icon="basket"
        title="Catch"
        aside={
          !result ? (
            <button type="button" className="mv-close" onClick={onQuit}>
              Quit
            </button>
          ) : undefined
        }
      />
      <div className="mv-card">
        <GameHud
          timeLeft={cfg.durationSeconds - game.time}
          duration={cfg.durationSeconds}
          chips={[
            { label: "Lives", value: game.lives },
            { label: "Caught", value: game.caught },
            { label: "Streak", value: game.streak },
          ]}
        />

        <div className="mv-catch">
          {Array.from({ length: cfg.lanes }, (_, lane) => (
            <button
              key={lane}
              type="button"
              className="mv-lane"
              aria-label={`Move to lane ${lane + 1}`}
              onPointerDown={() => setGame((g) => setCatchLane(g, lane, cfg))}
            />
          ))}
          {game.items.map((item) => (
            <span
              key={item.id}
              className="mv-food"
              style={{ left: laneCenter(item.lane), top: `calc(${itemProgress(item, game.time)} * (100% - ${PET_HEIGHT_PX}px))` }}
            />
          ))}
          <img className="mv-catcher" alt="Your pet" src={stageImage(species, stage)} style={{ left: laneCenter(game.lane), height: PET_HEIGHT_PX }} />

          {result && outcome?.ok && (
            <div className="mv-game-over" role="status">
              <p className="mv-game-over-title">{result.endedBy === "time" ? "Time is up!" : "Out of lives!"}</p>
              <p className="small mb-2">
                Caught {result.caught}, best streak {result.bestStreak}.
              </p>
              <button type="button" className="mv-buy" onClick={() => onCollect(result)}>
                Collect {outcome.biomass} {FOOD}
              </button>
            </div>
          )}
        </div>

        {!result && (
          <p className="mv-play-tip">Tap a lane or use the arrow keys.</p>
        )}

      </div>
    </section>
  );
}
