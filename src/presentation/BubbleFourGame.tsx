import { useEffect, useRef, useState, type CSSProperties } from "react";
import { stageImage } from "./stageImage";
import type { GameConfig } from "../config/gameConfig";
import {
  COLUMNS,
  ROWS,
  createBubbleFour,
  getBubbleFourResult,
  landingRow,
  petMove,
  playerMove,
  seedForSession,
  type BubbleFourResult,
  PLAYER,
} from "../minigames";
import { ScreenHeader } from "./ScreenHeader";
import { rewardForResult } from "../rewards";

interface Props {
  config: GameConfig;
  /** Current pet stage: the pet is the opponent. */
  stage: number;
  /** The kind of pet, for its picture. */
  species: string;
  /** The session this game belongs to: it seeds the pet's choices, so the game core can replay the game. */
  sessionId: number;
  /** The pet's Wits level, the same one the game core uses (getPetWits). */
  wits: number;
  onCollect: (result: BubbleFourResult) => void;
  onQuit: () => void;
}

const PET_THINK_MS = 650;
const reducedMotion = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const OUTCOME_TEXT = { win: "You won!", loss: "Your pet won!", draw: "A draw!" } as const;

/** Bubble Four: four in a row against the pet. All rules live in src/minigames; this only draws and sends input. */
export function BubbleFourGame({ config, stage, species, sessionId, wits, onCollect, onQuit }: Props) {
  const [game, setGame] = useState(() => createBubbleFour(seedForSession(sessionId), wits));
  const [cursor, setCursor] = useState(Math.floor(COLUMNS / 2));
  const cursorRef = useRef(cursor);
  cursorRef.current = cursor;
  const playersTurn = !game.outcome && game.turn === "player";

  // The pet "thinks" for a moment before its move (no wait under reduced motion).
  useEffect(() => {
    if (game.outcome || game.turn !== "pet") return;
    const t = window.setTimeout(() => setGame((g) => petMove(g)), reducedMotion() ? 0 : PET_THINK_MS);
    return () => window.clearTimeout(t);
  }, [game]);

  // Keyboard: arrows or A/D choose a column; Enter, Space or the down arrow drops; 1 to 7 drop straight away.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === "arrowleft" || key === "a") setCursor((c) => Math.max(0, c - 1));
      else if (key === "arrowright" || key === "d") setCursor((c) => Math.min(COLUMNS - 1, c + 1));
      else if (key === "enter" || key === " " || key === "arrowdown" || key === "s") {
        e.preventDefault();
        const col = cursorRef.current;
        setGame((g) => playerMove(g, col));
      } else if (/^[1-7]$/.test(key)) {
        const col = Number(key) - 1;
        setCursor(col);
        setGame((g) => playerMove(g, col));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const result = getBubbleFourResult(game);
  const outcome = result ? rewardForResult(result, config, { sessionId, wits }) : null;
  const winning = new Set(game.winningCells);
  const lastMove = game.moves.length > 0 ? game.moves[game.moves.length - 1]! : -1;
  // The newest bubble is the top filled cell of the last column played (it gets the drop animation).
  const lastRow = lastMove >= 0 ? (landingRow(game.cells, lastMove) < 0 ? ROWS : landingRow(game.cells, lastMove)) - 1 : -1;
  const newest = lastMove >= 0 ? lastMove * ROWS + lastRow : -1;

  const status = game.outcome
    ? OUTCOME_TEXT[game.outcome]
    : playersTurn
      ? "Your turn: drop a light bubble."
      : "Your pet is thinking…";

  return (
    <section className="mv-screen-body" aria-labelledby="mv-play-title">
      <ScreenHeader
        id="mv-play-title"
        icon="research"
        title="Bubble Four"
        aside={
          !result ? (
            <button type="button" className="mv-close" onClick={onQuit}>
              Quit
            </button>
          ) : undefined
        }
      />
      <div className="mv-card">
        <div className="d-flex align-items-center gap-2 mb-2">
          <img src={stageImage(species, stage)} alt="" aria-hidden="true" className="mv-b4-pet" />
          <div className="flex-grow-1">
            <div className="fw-semibold">Against your pet</div>
            <div className="small">
              Wits {wits}. Four in a row wins: across, down or diagonal.
            </div>
          </div>
        </div>

        <p className="small fw-semibold mb-2" role="status" aria-live="polite">
          {status}
        </p>

        <div className="mv-b4" role="group" aria-label="Board">
          {Array.from({ length: COLUMNS }, (_, col) => {
            const full = landingRow(game.cells, col) < 0;
            return (
              <button
                key={col}
                type="button"
                className={`mv-b4-col${cursor === col && playersTurn ? " mv-b4-cursor" : ""}`}
                aria-label={`Drop in column ${col + 1}${full ? " (full)" : ""}`}
                disabled={!playersTurn || full}
                onClick={() => {
                  setCursor(col);
                  setGame((g) => playerMove(g, col));
                }}
              >
                {Array.from({ length: ROWS }, (_, i) => {
                  const row = ROWS - 1 - i; // top row first
                  const index = col * ROWS + row;
                  const piece = game.cells[index];
                  return (
                    <span key={row} className="mv-b4-hole">
                      {piece ? (
                        <span
                          className={[
                            "mv-b4-piece",
                            piece === PLAYER ? "mv-b4-player" : "mv-b4-petpiece",
                            winning.has(index) ? "mv-b4-win" : "",
                            index === newest ? "mv-b4-drop" : "",
                          ].join(" ")}
                          style={{ "--fall": ROWS - row } as CSSProperties}
                        />
                      ) : null}
                    </span>
                  );
                })}
              </button>
            );
          })}
        </div>

        {!result && (
          <p className="mv-play-tip">Tap a column, or use the arrow keys and Enter (or 1 to 7).</p>
        )}

        {result && outcome?.ok && (
          <div className="mt-3 text-center">
            <p className="small mb-2">
              {game.outcome === "win" && "You outwitted your pet. "}
              {game.outcome === "loss" && "Your pet got four in a row. "}
              {game.outcome === "draw" && "The board is full. "}
              Reward: {outcome.research} Research.
            </p>
            <button type="button" className="mv-buy" onClick={() => onCollect(result)}>
              Collect {outcome.research} Research
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
