import { useEffect, useState, type CSSProperties } from "react";
import { stageIcon } from "./stageImage";
import type { GameConfig } from "../config/gameConfig";
import {
  bankMultiplier,
  createDive,
  DIVE_TICKS_PER_SECOND,
  diveTime,
  getDiveResult,
  moveDiveTarget,
  setDiveTarget,
  stepDive,
  tentacleActive,
  type DiveEventKind,
  type DiveResult,
} from "../minigames";
import { GameHud } from "./GameHud";
import { ScreenHeader } from "./ScreenHeader";
import { rewardForResult } from "../rewards";
import { FOOD } from "./terms";
import { Icon } from "./icons/Icon";
import { aItem } from "./ShopPanel";

interface Props {
  config: GameConfig;
  /** Current pet stage: the pet itself dives. */
  stage: number;
  /** The kind of pet, for its picture. */
  species: string;
  /** The round's session: it decides whether the round finds a rare treat (C-08). */
  sessionId: number;
  onCollect: (result: DiveResult) => void;
  onQuit: () => void;
}

const FLASH_SECONDS = 0.7;
/** Air left (seconds) at which the HUD and the pond warn. */
const LOW_AIR_SECONDS = 2.5;
const pct = (x: number) => `${x * 100}%`;

function flashText(kind: DiveEventKind, amount: number): string {
  switch (kind) {
    case "grab":
      return `+${amount}`;
    case "bank":
      return `Banked ${amount}!`;
    case "hit":
      return amount ? `Ouch! Lost ${amount}` : "Ouch!";
    case "gasp":
      return amount ? `Out of air! Lost ${amount}` : "Out of air!";
  }
}

/** Treasure Dive (D-03). All rules live in src/minigames/dive.ts; this only draws and sends input. */
export function DiveGame({ config, stage, species, sessionId, onCollect, onQuit }: Props) {
  const cfg = config.minigames.dive;
  const [game, setGame] = useState(() => createDive(Math.floor(Math.random() * 4294967296), cfg));
  const rows = cfg.depths + 1;

  // Game loop: feed real elapsed time (capped) into the simulation until the round ends.
  useEffect(() => {
    if (game.finished) return;
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setGame((g) => stepDive(g, dt, cfg));
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [game.finished, cfg]);

  // Keyboard: arrows or WASD move where the pet is heading, one cell per press.
  useEffect(() => {
    const steps: Record<string, [number, number]> = {
      arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0], arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1],
    };
    const onKey = (e: KeyboardEvent) => {
      const step = steps[e.key.toLowerCase()];
      if (!step) return;
      e.preventDefault();
      setGame((g) => moveDiveTarget(g, step[0], step[1], cfg));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cfg]);

  const result = getDiveResult(game);
  // Wits only matters to Bubble Four; the session decides Treasure Dive's rare treat.
  const outcome = result ? rewardForResult(result, config, { sessionId, wits: 0 }) : null;
  const time = diveTime(game);
  const air = game.air / DIVE_TICKS_PER_SECOND;
  const underwater = game.row > 0;
  const lowAir = underwater && air <= LOW_AIR_SECONDS && !game.finished;
  const bag = game.carried.reduce((a, b) => a + b, 0);
  const left = cfg.durationSeconds - time;
  const ev = game.lastEvent;
  // A short flash for the latest event; none once the round is over (time stops, so it would never fade).
  const flash = !game.finished && ev && (game.tick - ev.at) / DIVE_TICKS_PER_SECOND < FLASH_SECONDS ? ev : null;
  const centre = (col: number, row: number): CSSProperties => ({ left: pct((col + 0.5) / cfg.columns), top: pct((row + 0.5) / rows) });

  const tip = !result
    ? lowAir
      ? "Air is running out! Swim up."
      : game.carried.length && left < 8
        ? "Time is nearly up: surface to keep your crystals."
        : game.tentacles.some((t) => t.row === game.row && !tentacleActive(t, game.tick)) && underwater
          ? "A tentacle! Change rows to dodge it."
          : "Tap where to swim, or use the arrow keys. Bring crystals up to bank them; more at once pays a bonus."
    : null;

  return (
    <section className="mv-screen-body mv-play-body" aria-labelledby="mv-play-title">
      <ScreenHeader
        id="mv-play-title"
        icon="crystal"
        title="Treasure Dive"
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
          timeLeft={left}
          duration={cfg.durationSeconds}
          chips={[
            { label: "Lives", value: game.lives },
            { label: "Air", value: Math.ceil(air), alert: lowAir },
            { label: "Bag", value: bag },
            { label: "Banked", value: game.banked },
          ]}
        />

        <div className={`mv-dive${lowAir ? " mv-dive-low-air" : ""}`} style={{ gridTemplateColumns: `repeat(${cfg.columns}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)` }}>
          <span className="mv-dive-surface" aria-hidden="true" style={{ height: pct(1 / rows) }} />
          {Array.from({ length: rows * cfg.columns }, (_, i) => {
            const col = i % cfg.columns, row = Math.floor(i / cfg.columns);
            return (
              <button
                key={i}
                type="button"
                className="mv-dive-cell"
                aria-label={row === 0 ? `Swim to the surface, column ${col + 1}` : `Swim to column ${col + 1}, depth ${row}`}
                onPointerDown={(e) => {
                  // A tap steers; it should not leave a focus ring on the cell (keyboard focus still shows one).
                  e.preventDefault();
                  setGame((g) => setDiveTarget(g, { col, row }, cfg));
                }}
                onClick={(e) => e.detail === 0 && setGame((g) => setDiveTarget(g, { col, row }, cfg))}
              />
            );
          })}

          {game.crystalsOut.map((c) => (
            <span key={`${c.row}-${c.col}`} className="mv-crystal" style={centre(c.col, c.row)} aria-hidden="true">
              <span>{c.value}</span>
            </span>
          ))}

          {game.tentacles.map((t) => (
            <span
              key={t.id}
              aria-hidden="true"
              className={`mv-tentacle ${t.fromLeft ? "mv-tentacle-left" : "mv-tentacle-right"}${tentacleActive(t, game.tick) ? " mv-tentacle-out" : ""}`}
              style={{ top: pct((t.row + 0.22) / rows), height: pct(0.56 / rows), width: pct(t.reach / cfg.columns) }}
            />
          ))}

          <span className="mv-diver" style={{ ...centre(game.col, game.row), height: pct(0.95 / rows) }}>
            <img alt="Your pet" src={stageIcon(species, stage)} className={game.tick < game.safeUntil ? "mv-diver-hurt" : undefined} />
            {game.carried.length > 0 && (
              <span className="mv-diver-bag">
                {bag}
                {game.carried.length > 1 && <small> ×{bankMultiplier(game.carried.length, cfg)}</small>}
              </span>
            )}
          </span>

          {flash && (
            <span key={`${flash.kind}-${flash.at}`} className={`mv-flash mv-flash-dive-${flash.kind}`} style={{ left: pct((flash.col + 0.5) / cfg.columns), top: pct(Math.max(0, flash.row - 0.2) / rows) }}>
              {flashText(flash.kind, flash.amount)}
            </span>
          )}

          {result && outcome?.ok && (
            <div className="mv-game-over" role="status">
              <p className="mv-game-over-title">{result.endedBy === "time" ? "Time is up!" : "Out of lives!"}</p>
              <p className="small mb-2">
                Banked {result.banked} {result.banked === 1 ? "point" : "points"} from {result.crystals} {result.crystals === 1 ? "crystal" : "crystals"} in {result.trips}{" "}
                {result.trips === 1 ? "trip" : "trips"}.
              </p>
              {outcome.items?.length ? (
                <p className="mv-found" aria-live="polite">
                  <Icon name="star" size={16} /> Found {outcome.items.map(aItem).join(" and ")}!
                </p>
              ) : null}
              <button type="button" className="mv-buy" onClick={() => onCollect(result)}>
                Collect {outcome.biomass} {FOOD}
              </button>
            </div>
          )}
        </div>

        {tip && <p className="mv-play-tip">{tip}</p>}
      </div>
    </section>
  );
}
