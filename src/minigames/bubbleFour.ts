import { nextRandom } from "./rng";

/**
 * Bubble Four: four in a row on a 7 x 6 board, the player against the pet. The player always moves first.
 * Pure and deterministic: the pet's choices come from a seed, so a list of the player's moves always
 * replays to the same game. The game core uses that to decide the outcome itself (see replayBubbleFour).
 *
 * The pet plays deliberately imperfectly (the game is solved, and the first player can force a win);
 * its strength is its Wits level, 0 to MAX_WITS.
 */

export const COLUMNS = 7;
export const ROWS = 6;
export const MAX_WITS = 5;

/** 0 empty, 1 the player, 2 the pet. */
export type Piece = 0 | 1 | 2;
export const PLAYER: Piece = 1;
export const PET: Piece = 2;

/** Cells by index col * ROWS + row, with row 0 at the bottom. */
export type Board = readonly Piece[];

export type BubbleFourOutcome = "win" | "loss" | "draw";

export interface BubbleFourState {
  readonly cells: Board;
  /** Every move so far (columns), the player's first. */
  readonly moves: readonly number[];
  readonly turn: "player" | "pet";
  /** From the player's side; null while the game is running. */
  readonly outcome: BubbleFourOutcome | null;
  /** The four cells that won, empty otherwise. */
  readonly winningCells: readonly number[];
  readonly wits: number;
  readonly seed: number;
}

/** What a finished game reports: only the player's moves. The game core replays them to find the outcome. */
export interface BubbleFourResult {
  readonly game: "bubbleFour";
  readonly moves: readonly number[];
}

const CENTRE_WEIGHT = [1, 2, 3, 4, 3, 2, 1] as const;
const at = (col: number, row: number) => col * ROWS + row;

/** A seed for a session's game, so the game core and the screen agree on the pet's choices. */
export function seedForSession(sessionId: number): number {
  return (Math.imul(sessionId >>> 0, 2654435761) ^ 0x5bd1e995) >>> 0;
}

export function emptyBoard(): Board {
  return new Array<Piece>(COLUMNS * ROWS).fill(0);
}

/** Row a bubble dropped in `col` would land on, or -1 when the column is full or does not exist. */
export function landingRow(cells: Board, col: number): number {
  if (!Number.isInteger(col) || col < 0 || col >= COLUMNS) return -1;
  for (let row = 0; row < ROWS; row++) if (cells[at(col, row)] === 0) return row;
  return -1;
}

export const legalColumns = (cells: Board): number[] =>
  Array.from({ length: COLUMNS }, (_, c) => c).filter((c) => landingRow(cells, c) >= 0);

const DIRECTIONS = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
] as const;

/** The four (or more) cells in a line through (col, row) owned by its piece, or null. */
function lineThrough(cells: Board, col: number, row: number): number[] | null {
  const piece = cells[at(col, row)];
  if (!piece) return null;
  for (const [dc, dr] of DIRECTIONS) {
    const line = [at(col, row)];
    for (const sign of [1, -1]) {
      let c = col + dc * sign;
      let r = row + dr * sign;
      while (c >= 0 && c < COLUMNS && r >= 0 && r < ROWS && cells[at(c, r)] === piece) {
        line.push(at(c, r));
        c += dc * sign;
        r += dr * sign;
      }
    }
    if (line.length >= 4) return line.sort((a, b) => a - b);
  }
  return null;
}

/** Any four in a row on the whole board, or null. */
export function findFour(cells: Board): number[] | null {
  for (let col = 0; col < COLUMNS; col++) {
    for (let row = 0; row < ROWS; row++) {
      const line = lineThrough(cells, col, row);
      if (line) return line;
    }
  }
  return null;
}

function place(cells: Board, col: number, piece: Piece): { cells: Board; row: number } | null {
  const row = landingRow(cells, col);
  if (row < 0) return null;
  const next = cells.slice();
  next[at(col, row)] = piece;
  return { cells: next, row };
}

export function createBubbleFour(seed: number, wits: number): BubbleFourState {
  return {
    cells: emptyBoard(),
    moves: [],
    turn: "player",
    outcome: null,
    winningCells: [],
    wits: Math.min(MAX_WITS, Math.max(0, Math.floor(wits))),
    seed: seed >>> 0,
  };
}

function applyMove(state: BubbleFourState, col: number, piece: Piece): BubbleFourState {
  const placed = place(state.cells, col, piece);
  if (!placed) return state;
  const line = lineThrough(placed.cells, col, placed.row);
  const moves = [...state.moves, col];
  if (line) {
    return { ...state, cells: placed.cells, moves, outcome: piece === PLAYER ? "win" : "loss", winningCells: line };
  }
  if (legalColumns(placed.cells).length === 0) return { ...state, cells: placed.cells, moves, outcome: "draw" };
  return { ...state, cells: placed.cells, moves, turn: piece === PLAYER ? "pet" : "player" };
}

/** The player drops a bubble. No change when it is not the player's turn, the game is over or the column is full. */
export function playerMove(state: BubbleFourState, col: number): BubbleFourState {
  if (state.outcome || state.turn !== "player") return state;
  return applyMove(state, col, PLAYER);
}

/** The pet takes its turn. No change when it is not the pet's turn or the game is over. */
export function petMove(state: BubbleFourState): BubbleFourState {
  if (state.outcome || state.turn !== "pet") return state;
  const [col, seed] = choosePetMove(state.cells, state.wits, state.seed);
  return applyMove({ ...state, seed }, col, PET);
}

// ---- The pet's play ----

/** A column where `piece` would complete four right now, or -1. Lowest column first. */
export function winningColumn(cells: Board, piece: Piece): number {
  for (const col of legalColumns(cells)) {
    const placed = place(cells, col, piece)!;
    if (lineThrough(placed.cells, col, placed.row)) return col;
  }
  return -1;
}

/** Columns that do not let the player win straight away on the next move. */
function safeColumns(cells: Board, columns: readonly number[]): number[] {
  return columns.filter((col) => winningColumn(place(cells, col, PET)!.cells, PLAYER) < 0);
}

function weightedPick(columns: readonly number[], seed: number): [number, number] {
  const [r, next] = nextRandom(seed);
  const total = columns.reduce((sum, c) => sum + (CENTRE_WEIGHT[c] ?? 1), 0);
  let target = r * total;
  for (const c of columns) {
    target -= CENTRE_WEIGHT[c] ?? 1;
    if (target < 0) return [c, next];
  }
  return [columns[columns.length - 1]!, next];
}

/** Score of a board for the pet: open lines of two and three, and pieces in the centre column. */
function evaluate(cells: Board): number {
  let score = 0;
  for (let row = 0; row < ROWS; row++) {
    const p = cells[at(3, row)];
    if (p === PET) score += 3;
    else if (p === PLAYER) score -= 3;
  }
  for (let col = 0; col < COLUMNS; col++) {
    for (let row = 0; row < ROWS; row++) {
      for (const [dc, dr] of DIRECTIONS) {
        const endC = col + dc * 3;
        const endR = row + dr * 3;
        if (endC < 0 || endC >= COLUMNS || endR < 0 || endR >= ROWS) continue;
        let pet = 0;
        let player = 0;
        for (let k = 0; k < 4; k++) {
          const p = cells[at(col + dc * k, row + dr * k)];
          if (p === PET) pet++;
          else if (p === PLAYER) player++;
        }
        if (pet && player) continue;
        if (pet === 3) score += 5;
        else if (pet === 2) score += 2;
        if (player === 3) score -= 5;
        else if (player === 2) score -= 2;
      }
    }
  }
  return score;
}

const WIN_SCORE = 1_000_000;
// Search the centre first: better pruning.
const SEARCH_ORDER = [3, 2, 4, 1, 5, 0, 6] as const;

/** Negamax with alpha-beta, from the side of `piece`. */
function negamax(cells: Board, depth: number, alpha: number, beta: number, piece: Piece): number {
  const columns = SEARCH_ORDER.filter((c) => landingRow(cells, c) >= 0);
  if (columns.length === 0) return 0;
  const other: Piece = piece === PET ? PLAYER : PET;
  for (const col of columns) {
    const placed = place(cells, col, piece)!;
    if (lineThrough(placed.cells, col, placed.row)) return WIN_SCORE + depth; // sooner wins score higher
  }
  if (depth === 0) return piece === PET ? evaluate(cells) : -evaluate(cells);
  let best = -Infinity;
  for (const col of columns) {
    const score = -negamax(place(cells, col, piece)!.cells, depth - 1, -beta, -alpha, other);
    if (score > best) best = score;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best;
}

/** The best columns for the pet at a search depth (all ties), scored by looking `depth` moves ahead. */
function bestColumns(cells: Board, columns: readonly number[], depth: number): number[] {
  let best = -Infinity;
  let picks: number[] = [];
  for (const col of columns) {
    const score = -negamax(place(cells, col, PET)!.cells, depth - 1, -Infinity, Infinity, PLAYER);
    if (score > best) {
      best = score;
      picks = [col];
    } else if (score === best) picks.push(col);
  }
  return picks;
}

/**
 * How the pet plays at each Wits level. Tuned against bots so each level is a real step up (see the
 * strength test): block = chance it blocks your four; safe = avoids handing you a win; depth = moves it
 * looks ahead (0: none); slip = chance it plays a plain safe move instead of its best one.
 * 2026-12-05 (owner: "too easy"): every level now blocks, plays safe and looks ahead; before, Wits 0 and 1
 * played almost at random. Looking more than 5 moves ahead made it no stronger (the board score is the
 * limit), so Wits 5 stays at 5.
 */
const WITS_PLAY: readonly { block: number; safe: boolean; depth: number; slip: number }[] = [
  { block: 1, safe: true, depth: 2, slip: 0.3 },
  { block: 1, safe: true, depth: 2, slip: 0 },
  { block: 1, safe: true, depth: 3, slip: 0 },
  { block: 1, safe: true, depth: 4, slip: 0.1 },
  { block: 1, safe: true, depth: 4, slip: 0 },
  { block: 1, safe: true, depth: 5, slip: 0 },
];

/**
 * The pet's column for a board, by Wits level. Every level takes a win it can see, blocks your four and
 * avoids handing you a win. Wits 0 and 1 look 2 moves ahead (Wits 0 slips 30% of the time), 2 looks 3,
 * 3 and 4 look 4 (Wits 3 slips 10%), and 5 looks 5.
 */
export function choosePetMove(cells: Board, wits: number, seed: number): [number, number] {
  const play = WITS_PLAY[Math.min(MAX_WITS, Math.max(0, Math.floor(wits)))]!;
  const columns = legalColumns(cells);
  const win = winningColumn(cells, PET);
  if (win >= 0) return [win, seed];

  let s = seed;
  const roll = (): number => {
    const [r, next] = nextRandom(s);
    s = next;
    return r;
  };
  const block = winningColumn(cells, PLAYER);
  if (block >= 0 && play.block > 0 && (play.block >= 1 || roll() < play.block)) return [block, s];

  const safe = play.safe ? safeColumns(cells, columns) : [];
  const choices = safe.length > 0 ? safe : columns;
  if (play.depth === 0 || (play.slip > 0 && roll() < play.slip)) return weightedPick(choices, s);
  return weightedPick(bestColumns(cells, choices, play.depth), s);
}

// ---- Results ----

/** The player's moves (every other move, starting with the first). */
export const playerMoves = (state: BubbleFourState): number[] => state.moves.filter((_, i) => i % 2 === 0);

/** The result to submit, or null while the game is still running. */
export function getBubbleFourResult(state: BubbleFourState): BubbleFourResult | null {
  return state.outcome ? { game: "bubbleFour", moves: playerMoves(state) } : null;
}

/**
 * Replays the player's moves against the pet (same seed and Wits) and returns the finished game, or null
 * when the list is not a real, complete game: a full or missing column, a move after the game ended, or
 * moves running out before it ends.
 */
export function replayBubbleFour(moves: readonly unknown[], seed: number, wits: number): BubbleFourState | null {
  if (!Array.isArray(moves) || moves.length > Math.ceil((COLUMNS * ROWS) / 2)) return null;
  let s = createBubbleFour(seed, wits);
  for (const move of moves) {
    if (s.outcome || typeof move !== "number") return null;
    const next = playerMove(s, move);
    if (next === s) return null; // illegal column
    s = petMove(next);
  }
  return s.outcome ? s : null;
}
