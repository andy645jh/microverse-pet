import { useEffect, useState } from "react";
import { stageImage } from "./stageImage";
import type { GameConfig } from "../config/gameConfig";
import {
  bubbleHeight,
  bubbleX,
  createJuggle,
  getJuggleResult,
  moveJuggleSpot,
  setJuggleSpot,
  spotX,
  stepJuggle,
  type JuggleEventKind,
  type JuggleResult,
} from "../minigames";
import { GameHud } from "./GameHud";
import { ScreenHeader } from "./ScreenHeader";
import { rewardForResult } from "../rewards";
import { FOOD } from "./terms";

interface Props {
  config: GameConfig;
  /** Current pet stage: the pet itself bats the food back up. */
  stage: number;
  /** The kind of pet, for its picture. */
  species: string;
  onCollect: (result: JuggleResult) => void;
  onQuit: () => void;
}

const PET_HEIGHT_PX = 80;
const BUBBLE_PX = 34;
const FLASH_SECONDS = 0.5;
const FLASH_TEXT: Record<JuggleEventKind, string> = { bat: "Bop!", drop: "Dropped!", shoo: "Shoo!", steal: "Stolen!" };
const pct = (x: number) => `${x * 100}%`;

/** Juggle: keep food bubbles in the air and shoo the thief. All rules live in src/minigames; this only draws and sends input. */
export function JuggleGame({ config, stage, species, onCollect, onQuit }: Props) {
  const cfg = config.minigames.juggle;
  const [game, setGame] = useState(() => createJuggle(Math.floor(Math.random() * 4294967296), cfg));

  // Game loop: feed real elapsed time (capped) into the simulation until the round ends.
  useEffect(() => {
    if (game.finished) return;
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setGame((g) => stepJuggle(g, dt, cfg));
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [game.finished, cfg]);

  // Keyboard: arrows or A/D.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") setGame((g) => moveJuggleSpot(g, -1, cfg));
      if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") setGame((g) => moveJuggleSpot(g, 1, cfg));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cfg]);

  const result = getJuggleResult(game);
  const outcome = result ? rewardForResult(result, config) : null;
  const thief = game.thief;
  const thiefProgress = thief ? Math.min(1, (game.time - thief.appearedAt) / (thief.strikesAt - thief.appearedAt)) : 0;
  // A short flash for the latest event; none once the round is over (time stops, so it would never fade).
  const flash = !game.finished && game.lastEvent && game.time - game.lastEvent.at < FLASH_SECONDS ? game.lastEvent : null;

  return (
    <section className="mv-screen-body mv-play-body" aria-labelledby="mv-play-title">
      <ScreenHeader
        id="mv-play-title"
        icon="food"
        title="Juggle"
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
            { label: "Bops", value: game.bats },
            { label: "Shooed", value: game.shooed },
          ]}
        />

        <div className="mv-juggle">
          {Array.from({ length: cfg.spots }, (_, spot) => (
            <button
              key={spot}
              type="button"
              className={`mv-lane${thief?.spot === spot ? " mv-lane-thief" : ""}`}
              aria-label={`Move to spot ${spot + 1}`}
              onPointerDown={() => setGame((g) => setJuggleSpot(g, spot, cfg))}
            />
          ))}

          {thief && (
            <span
              className="mv-jelly"
              aria-hidden="true"
              style={{ left: pct(spotX(thief.spot, cfg.spots)), top: `calc(4% + ${thiefProgress} * 26%)` }}
            />
          )}

          {game.bubbles.map((b) => (
            <span
              key={b.id}
              className="mv-food"
              style={{
                left: pct(bubbleX(b, game.time, cfg.spots)),
                bottom: `calc(${PET_HEIGHT_PX * 0.75}px + ${bubbleHeight(b, game.time)} * (88% - ${PET_HEIGHT_PX + BUBBLE_PX}px))`,
              }}
            />
          ))}

          {flash && (
            <span
              key={`${flash.kind}-${flash.at}`}
              className={`mv-flash mv-flash-${flash.kind}`}
              style={{ left: pct(spotX(flash.spot, cfg.spots)), bottom: flash.kind === "bat" || flash.kind === "drop" ? PET_HEIGHT_PX + 8 : undefined }}
            >
              {FLASH_TEXT[flash.kind]}
            </span>
          )}

          <img className="mv-catcher" alt="Your pet" src={stageImage(species, stage)} style={{ left: pct(spotX(game.spot, cfg.spots)), height: PET_HEIGHT_PX }} />

          {result && outcome?.ok && (
            <div className="mv-game-over" role="status">
              <p className="mv-game-over-title">{result.endedBy === "time" ? "Time is up!" : "Out of lives!"}</p>
              <p className="small mb-2">
                Bopped {result.bats}, shooed {result.shooed} {result.shooed === 1 ? "thief" : "thieves"}
                {result.stolen > 0 && `, ${result.stolen} stolen`}.
              </p>
              <button type="button" className="mv-buy" onClick={() => onCollect(result)}>
                Collect {outcome.biomass} {FOOD}
              </button>
            </div>
          )}
        </div>

        {!result && (
          <p className="mv-play-tip">
            {thief ? "A thief! Stand under it to shoo it away." : "Tap a spot or use the arrow keys. Stand under each bubble as it comes down."}
          </p>
        )}

      </div>
    </section>
  );
}
