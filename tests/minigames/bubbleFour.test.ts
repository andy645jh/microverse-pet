import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG } from "../../src/config/gameConfig";
import { applyCommand, createInitialState } from "../../src/game-core";
import {
  choosePetMove,
  COLUMNS,
  createBubbleFour,
  emptyBoard,
  findFour,
  getBubbleFourResult,
  landingRow,
  petMove,
  playerMove,
  replayBubbleFour,
  ROWS,
  seedForSession,
  winningColumn,
  PET,
  PLAYER,
  type Board,
  type BubbleFourState,
  type Piece,
} from "../../src/minigames";
import { bubbleFourResearch, rewardForResult } from "../../src/rewards";

const config = DEFAULT_CONFIG;
const at = (col: number, row: number) => col * ROWS + row;

/** A board from a picture: one string per row, TOP row first; "x" the player, "o" the pet, "." empty. */
function board(...rows: string[]): Board {
  const cells = emptyBoard().slice();
  rows.forEach((line, i) => {
    const row = rows.length - 1 - i;
    [...line].forEach((ch, col) => {
      cells[at(col, row)] = ch === "x" ? PLAYER : ch === "o" ? PET : 0;
    });
  });
  return cells;
}
const stateWith = (cells: Board, turn: "player" | "pet" = "player", wits = 0): BubbleFourState => ({
  ...createBubbleFour(1, wits),
  cells,
  turn,
});
const swapSides = (b: Board): Board => b.map((p) => (p === PLAYER ? PET : p === PET ? PLAYER : 0) as Piece);

/** A player bot that plays like the pet at `botWits` (the board is swapped so it sees itself as the pet). */
function playGame(seed: number, wits: number, botWits: number, botSeed: number): BubbleFourState {
  let s = createBubbleFour(seed, wits);
  let bs = botSeed;
  while (!s.outcome) {
    const [col, next] = choosePetMove(swapSides(s.cells), botWits, bs);
    bs = next;
    s = petMove(playerMove(s, col));
  }
  return s;
}

describe("board and moves", () => {
  it("starts empty with the player to move", () => {
    const s = createBubbleFour(7, 0);
    expect(s.cells).toHaveLength(COLUMNS * ROWS);
    expect(s.cells.every((c) => c === 0)).toBe(true);
    expect(s).toMatchObject({ turn: "player", outcome: null, moves: [] });
  });
  it("bubbles stack from the bottom; a full or missing column takes none", () => {
    let cells = emptyBoard();
    expect(landingRow(cells, 2)).toBe(0);
    cells = board("..x....", "..o....", "..x....", "..o....", "..x....", "..o....");
    expect(landingRow(cells, 2)).toBe(-1);
    expect(landingRow(cells, -1)).toBe(-1);
    expect(landingRow(cells, COLUMNS)).toBe(-1);
    expect(landingRow(cells, 1.5)).toBe(-1);
  });
  it("a player move lands, is recorded and hands the turn to the pet", () => {
    const s = playerMove(createBubbleFour(1, 0), 3);
    expect(s.cells[at(3, 0)]).toBe(PLAYER);
    expect(s.moves).toEqual([3]);
    expect(s.turn).toBe("pet");
  });
  it("out-of-turn or illegal moves change nothing (same object)", () => {
    const s = createBubbleFour(1, 0);
    expect(petMove(s)).toBe(s);
    expect(playerMove(s, 9)).toBe(s);
    const afterPlayer = playerMove(s, 0);
    expect(playerMove(afterPlayer, 1)).toBe(afterPlayer);
    const full = stateWith(board("x......", "o......", "x......", "o......", "x......", "o......"));
    expect(playerMove(full, 0)).toBe(full);
  });
});

describe("winning and drawing", () => {
  const cases: [string, string[], number][] = [
    ["across", [".......", ".......", ".......", ".......", "ooo....", "xxx...."], 3],
    ["down", [".......", ".......", ".......", "x......", "xo.....", "xo.o..."], 0],
    ["rising diagonal", [".......", ".......", "..xo...", ".xxo...", "xooo...", "oxxo..."], 3],
    ["falling diagonal", [".......", ".......", "...ox..", "...oxx.", "...ooox", "...oxxo"], 3],
  ];
  for (const [name, rows, col] of cases) {
    it(`the player wins with four ${name}`, () => {
      const s = playerMove(stateWith(board(...rows)), col);
      expect(s.outcome).toBe("win");
      expect(s.winningCells.length).toBeGreaterThanOrEqual(4);
      expect(s.winningCells.every((i) => s.cells[i] === PLAYER)).toBe(true);
    });
  }
  it("the pet completing four is a loss for the player", () => {
    const s = petMove(stateWith(board(".......", ".......", ".......", ".......", "xx.....", "ooo.xx."), "pet"));
    expect(s.outcome).toBe("loss");
    expect(s.winningCells.every((i) => s.cells[i] === PET)).toBe(true);
  });
  it("a full board with no four is a draw", () => {
    // Found by search: 21 bubbles each and no four in any direction.
    const full = board("xxooxxo", "xxooxxo", "xxooxxo", "ooxxoox", "xxoooxo", "ooxxoox");
    expect(findFour(full)).toBeNull();
    const lastMissing = full.slice();
    lastMissing[at(0, ROWS - 1)] = 0; // the top of column 0 is the player's bubble in the pattern
    const s = playerMove(stateWith(lastMissing), 0);
    expect(s.outcome).toBe("draw");
    expect(s.winningCells).toEqual([]);
  });
  it("nothing moves once the game is over", () => {
    const won = playerMove(stateWith(board(".......", ".......", ".......", ".......", "ooo....", "xxx....")), 3);
    expect(playerMove(won, 4)).toBe(won);
    expect(petMove({ ...won, turn: "pet" })).toEqual({ ...won, turn: "pet" });
  });
});

describe("the pet's play", () => {
  const SEEDS = Array.from({ length: 30 }, (_, i) => i * 7919 + 3);
  it("takes a win it can see at every Wits level", () => {
    const cells = board(".......", ".......", ".......", ".......", "xx.....", "ooo.xx.");
    for (let wits = 0; wits <= 5; wits++) {
      for (const seed of SEEDS.slice(0, 5)) expect(choosePetMove(cells, wits, seed)[0]).toBe(3);
    }
  });
  it("from Wits 2 always blocks your four", () => {
    const cells = board(".......", ".......", ".......", ".......", ".......", "xxx..o.");
    expect(winningColumn(cells, PLAYER)).toBe(3);
    for (let wits = 2; wits <= 5; wits++) {
      for (const seed of SEEDS) expect(choosePetMove(cells, wits, seed)[0]).toBe(3);
    }
  });
  it("at Wits 0 it often misses a block (deliberately imperfect)", () => {
    const cells = board(".......", ".......", ".......", ".......", ".......", "xxx..o.");
    const blocks = SEEDS.filter((seed) => choosePetMove(cells, 0, seed)[0] === 3).length;
    expect(blocks).toBeLessThan(SEEDS.length / 2);
  });
  it("from Wits 2 it does not hand you a win by playing under your winning spot", () => {
    // Dropping in column 3 would let the player win on top of it (row 1).
    const cells = board(".......", ".......", ".......", ".......", "xxx.o..", "oox.xo.");
    for (let wits = 2; wits <= 5; wits++) {
      for (const seed of SEEDS) expect(choosePetMove(cells, wits, seed)[0]).not.toBe(3);
    }
  });
  it("is deterministic for a seed", () => {
    const cells = board(".......", ".......", ".......", ".......", "..x....", "..xo...");
    for (let wits = 0; wits <= 5; wits++) expect(choosePetMove(cells, wits, 42)).toEqual(choosePetMove(cells, wits, 42));
  });
  it("gets clearly harder to beat as Wits rises", () => {
    const winsAgainst = (wits: number) =>
      SEEDS.filter((seed, i) => playGame(seed, wits, 3, i * 31 + 7).outcome === "win").length;
    const w0 = winsAgainst(0);
    const w2 = winsAgainst(2);
    const w3 = winsAgainst(3);
    const w5 = winsAgainst(5);
    // A strong bot (plays like Wits 3) beats a Wits 0 pet almost always and a Wits 5 pet rarely.
    expect(w0).toBeGreaterThanOrEqual(27);
    expect(w2).toBeGreaterThan(w3);
    expect(w3).toBeGreaterThan(w5);
    expect(w5).toBeLessThanOrEqual(6);
  });
});

describe("results and replay", () => {
  const finished = playGame(11, 0, 2, 5);
  it("has no result while the game runs", () => {
    expect(getBubbleFourResult(createBubbleFour(1, 0))).toBeNull();
  });
  it("reports only the player's moves", () => {
    const r = getBubbleFourResult(finished)!;
    expect(r.game).toBe("bubbleFour");
    expect(r.moves).toEqual(finished.moves.filter((_, i) => i % 2 === 0));
  });
  it("replaying the player's moves with the same seed and Wits gives the same game", () => {
    const again = replayBubbleFour(getBubbleFourResult(finished)!.moves, 11, 0);
    expect(again?.outcome).toBe(finished.outcome);
    expect(again?.cells).toEqual(finished.cells);
  });
  it("rejects move lists that are not a real, finished game", () => {
    const moves = getBubbleFourResult(finished)!.moves;
    expect(replayBubbleFour(moves.slice(0, -1), 11, 0)).toBeNull(); // stops before the end
    expect(replayBubbleFour([...moves, 0], 11, 0)).toBeNull(); // a move after the end
    expect(replayBubbleFour([3, 9], 11, 0)).toBeNull(); // no such column
    expect(replayBubbleFour([3, "3" as never], 11, 0)).toBeNull();
    expect(replayBubbleFour(Array(30).fill(0), 11, 0)).toBeNull(); // too many
    expect(replayBubbleFour("nope" as never, 11, 0)).toBeNull();
  });
  it("gives every session its own seed", () => {
    expect(seedForSession(1)).toBe(seedForSession(1));
    expect(seedForSession(1)).not.toBe(seedForSession(2));
  });
});

describe("Bubble Four rewards (provisional: win 6 +50% per Wits, draw 3, loss 1)", () => {
  it("pays Research by outcome; a win against a wiser pet pays more", () => {
    expect(bubbleFourResearch("win", 0, config)).toBe(6);
    expect(bubbleFourResearch("win", 1, config)).toBe(9);
    expect(bubbleFourResearch("win", 5, config)).toBe(21);
    expect(bubbleFourResearch("draw", 3, config)).toBe(3);
    expect(bubbleFourResearch("loss", 3, config)).toBe(1);
  });
  it("is never paid without knowing the session (the outcome must be replayed)", () => {
    expect(rewardForResult({ game: "bubbleFour", moves: [3] }, config)).toEqual({ ok: false });
  });
  it("runs through a session: costs Energy, pays Research for the replayed outcome, once", () => {
    const s0 = createInitialState(config);
    const started = applyCommand(s0, { type: "START_MINIGAME", game: "bubbleFour" }, config);
    expect(started.ok).toBe(true);
    expect(started.state.resources.energy).toBe(s0.resources.energy - config.minigames.bubbleFour.energyCost);
    const sessionId = started.state.minigame.active!.sessionId;
    // The screen plays the game with the session's seed and the pet's Wits (0 until the skills step).
    const game = playGame(seedForSession(sessionId), 0, 3, 99);
    const result = getBubbleFourResult(game)!;
    const paid = applyCommand(started.state, { type: "SUBMIT_MINIGAME_RESULT", sessionId, result }, config);
    expect(paid.ok).toBe(true);
    expect(paid.state.resources.research).toBe(s0.resources.research + bubbleFourResearch(game.outcome!, 0, config));
    expect(paid.state.resources.biomass).toBe(s0.resources.biomass);
    expect(paid.ok && paid.events).toContainEqual(
      expect.objectContaining({ type: "MINIGAME_COMPLETED", game: "bubbleFour", research: bubbleFourResearch(game.outcome!, 0, config) }),
    );
    expect(applyCommand(paid.state, { type: "SUBMIT_MINIGAME_RESULT", sessionId, result }, config).ok).toBe(false);
  });
  it("rejects an unfinished game without paying, and keeps the session open", () => {
    const started = applyCommand(createInitialState(config), { type: "START_MINIGAME", game: "bubbleFour" }, config);
    const sessionId = started.state.minigame.active!.sessionId;
    const r = applyCommand(started.state, { type: "SUBMIT_MINIGAME_RESULT", sessionId, result: { game: "bubbleFour", moves: [3, 3] } }, config);
    expect(r.ok).toBe(false);
    expect(r.state).toBe(started.state);
  });
});
