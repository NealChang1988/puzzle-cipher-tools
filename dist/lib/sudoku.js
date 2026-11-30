/**
 * Standard 9×9 sudoku, plus a generator for 9×9 and 16×16.
 * The 9×9 solver stops after two solutions (enough to know
 * whether the puzzle is unique) and can stop on a caller-supplied
 * deadline. Generated 9×9 puzzles are checked with that same solver.
 */

import { mulberry32 } from "./maze.js";
import { hashSeed } from "./seed.js";

export const MULTI =
  "This puzzle has more than one solution.";
export const NONE =
  "This puzzle has no solution. Check for a typo.";
export const CONFLICT =
  "These two cells have the same number.";
export const NO_HINT =
  "No simple hint \u2014 use Solve.";
export const LOW_GIVENS =
  "Fewer than 17 numbers are filled in. The answer is likely not unique.";
export const TIMEOUT =
  "Solving stopped after 2 seconds. Add more numbers, then press Solve again.";

const DIGITS = 0x3fe;

export function givenCount(values) {
  let n = 0;
  for (const value of values) if (value) n++;
  return n;
}

export function parseGrid(raw) {
  const original = String(raw);
  let text = original
    .replace(/[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g, " ")
    .normalize("NFKC")
    .normalize("NFC");
  text = text.replace(/[\s|_\-]/g, "").replace(/\./g, "0");
  const digits = text.replace(/\D/g, "");
  if (digits.length !== 81) {
    const hint = /[a-z]/i.test(original)
      ? {
          href: "/anagram-solver/",
          label: "Anagram Solver",
        }
      : null;
    const base = `After removing extra symbols there are ${digits.length} cells. A sudoku needs 81. Check the copy, or fill the grid by hand.`;
    return {
      ok: false,
      count: digits.length,
      error: hint ? `${base} If these are scrambled letters, open the Anagram Solver.` : base,
      hint,
    };
  }
  return { ok: true, values: [...digits].map((ch) => Number(ch)) };
}

function units() {
  const list = [];
  for (let r = 0; r < 9; r++) list.push(Array.from({ length: 9 }, (_, c) => r * 9 + c));
  for (let c = 0; c < 9; c++) list.push(Array.from({ length: 9 }, (_, r) => r * 9 + c));
  for (let br = 0; br < 3; br++) {
    for (let bc = 0; bc < 3; bc++) {
      const cells = [];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) cells.push((br * 3 + r) * 9 + (bc * 3 + c));
      }
      list.push(cells);
    }
  }
  return list;
}

const UNITS = units();

export function findConflicts(values) {
  const pairs = [];
  const seen = new Set();
  for (const unit of UNITS) {
    const where = new Map();
    for (const index of unit) {
      const value = values[index] | 0;
      if (!value) continue;
      let bucket = where.get(value);
      if (!bucket) where.set(value, (bucket = []));
      bucket.push(index);
    }
    for (const indexes of where.values()) {
      if (indexes.length < 2) continue;
      for (let a = 0; a < indexes.length; a++) {
        for (let b = a + 1; b < indexes.length; b++) {
          const lo = Math.min(indexes[a], indexes[b]);
          const hi = Math.max(indexes[a], indexes[b]);
          const key = lo + "," + hi;
          if (seen.has(key)) continue;
          seen.add(key);
          pairs.push([lo, hi]);
        }
      }
    }
  }
  pairs.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return pairs;
}

function boxIndex(index) {
  const row = (index / 9) | 0;
  const col = index % 9;
  return ((row / 3) | 0) * 3 + ((col / 3) | 0);
}

export function solve(values, { limit = 2, deadline = Infinity, now = Date.now } = {}) {
  if (now() > deadline) return { solutions: [], timedOut: true };
  const cells = values.map((value) => value | 0);
  const rows = Array(9).fill(0);
  const cols = Array(9).fill(0);
  const boxes = Array(9).fill(0);
  for (let i = 0; i < 81; i++) {
    const digit = cells[i];
    if (!digit) continue;
    const bit = 1 << digit;
    const row = (i / 9) | 0;
    const col = i % 9;
    const box = boxIndex(i);
    if (rows[row] & bit || cols[col] & bit || boxes[box] & bit) {
      return { solutions: [], timedOut: false, conflict: true };
    }
    rows[row] |= bit;
    cols[col] |= bit;
    boxes[box] |= bit;
  }
  const solutions = [];
  let timedOut = false;
  let nodes = 0;
  function dfs() {
    if (solutions.length >= limit || timedOut) return;
    if ((nodes++ & 63) === 0 && now() > deadline) {
      timedOut = true;
      return;
    }
    let best = -1;
    let bestMask = 0;
    let bestCount = 10;
    for (let i = 0; i < 81; i++) {
      if (cells[i]) continue;
      const row = (i / 9) | 0;
      const col = i % 9;
      const mask = (~(rows[row] | cols[col] | boxes[boxIndex(i)])) & DIGITS;
      let count = 0;
      for (let bits = mask; bits; bits &= bits - 1) count++;
      if (count === 0) return;
      if (count < bestCount) {
        best = i;
        bestMask = mask;
        bestCount = count;
        if (count === 1) break;
      }
    }
    if (best < 0) {
      solutions.push(cells.slice());
      return;
    }
    const row = (best / 9) | 0;
    const col = best % 9;
    const box = boxIndex(best);
    for (let digit = 1; digit <= 9; digit++) {
      const bit = 1 << digit;
      if (!(bestMask & bit)) continue;
      cells[best] = digit;
      rows[row] |= bit;
      cols[col] |= bit;
      boxes[box] |= bit;
      dfs();
      rows[row] ^= bit;
      cols[col] ^= bit;
      boxes[box] ^= bit;
      cells[best] = 0;
      if (solutions.length >= limit || timedOut) return;
    }
  }
  dfs();
  return { solutions, timedOut };
}

function candidatesAt(values, index) {
  if (values[index]) return [];
  const row = (index / 9) | 0;
  const col = index % 9;
  const used = new Set();
  for (let c = 0; c < 9; c++) used.add(values[row * 9 + c]);
  for (let r = 0; r < 9; r++) used.add(values[r * 9 + col]);
  const br = (row / 3) | 0;
  const bc = (col / 3) | 0;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) used.add(values[(br * 3 + r) * 9 + (bc * 3 + c)]);
  }
  used.delete(0);
  const list = [];
  for (let digit = 1; digit <= 9; digit++) if (!used.has(digit)) list.push(digit);
  return list;
}

export function hint(values) {
  for (let i = 0; i < 81; i++) {
    if (values[i]) continue;
    const cand = candidatesAt(values, i);
    if (cand.length === 1) {
      return { index: i, digit: cand[0], kind: "naked" };
    }
  }
  for (const unit of UNITS) {
    const kind = unitKind(unit);
    for (let digit = 1; digit <= 9; digit++) {
      if (unit.some((index) => values[index] === digit)) continue;
      const places = unit.filter((index) => !values[index] && candidatesAt(values, index).includes(digit));
      if (places.length === 1) {
        return { index: places[0], digit, kind: "hidden", unit: kind };
      }
    }
  }
  return null;
}

function unitKind(unit) {
  const rows = new Set(unit.map((index) => (index / 9) | 0));
  if (rows.size === 1) return "row";
  const cols = new Set(unit.map((index) => index % 9));
  if (cols.size === 1) return "column";
  return "box";
}

export function explain(hintResult) {
  if (!hintResult) return NO_HINT;
  const digit = hintResult.digit;
  if (hintResult.kind === "naked") {
    return `This cell can only be ${digit}, because 1\u20139 except ${digit} already appear in its row, column or box.`;
  }
  return `This cell must be ${digit}, because it is the only cell in its ${hintResult.unit} that can be ${digit}.`;
}

export function formatGrid(values) {
  const lines = [];
  for (let r = 0; r < 9; r++) {
    lines.push(values.slice(r * 9, r * 9 + 9).join(" "));
  }
  return lines.join("\n");
}

export function compactGrid(values) {
  return values.join("");
}

export function lowGivens(values) {
  return givenCount(values) < 17;
}

/** 16×16 uses 1–9, then A–G. */
export const SYMBOLS_16 = "123456789ABCDEFG";

/** About how many numbers are filled in. Easy is higher than hard. */
export const GIVEN_ABOUT = {
  9: { easy: 46, medium: 34, hard: 26 },
  16: { easy: 180, medium: 150, hard: 128 },
};

export const GENERATE_FAILED =
  "This set did not finish. Try again, use another seed, print fewer puzzles, or pick an easier difficulty.";

export function cellSymbol(size, value) {
  if (!value) return "";
  if (size === 16) return SYMBOLS_16.charAt(value - 1);
  return String(value);
}

export function compactSymbols(values, size) {
  let out = "";
  for (let i = 0; i < values.length; i++) out += values[i] ? cellSymbol(size, values[i]) : "0";
  return out;
}

export function uniqueSolution(input) {
  const values = nineValues(input);
  if (!values) return null;
  const result = solve(values, { limit: 2 });
  if (result.timedOut || result.conflict || result.solutions.length !== 1) return null;
  return compactGrid(result.solutions[0]);
}

export function solutionCount(input, limit = 2) {
  const values = nineValues(input);
  if (!values) return 0;
  const result = solve(values, { limit });
  return result.solutions.length;
}

export function givensRespected(puzzle, solution) {
  const given = nineValues(puzzle);
  const answer = nineValues(solution);
  if (!given || !answer || given.length !== answer.length) return false;
  for (let i = 0; i < given.length; i++) {
    if (given[i] && given[i] !== answer[i]) return false;
  }
  return true;
}

export function followsBoxRules(values, size) {
  const box = size === 16 ? 4 : 3;
  const n = size * size;
  if (!values || values.length !== n) return false;
  const units = unitIndexes(size, box);
  for (let u = 0; u < units.length; u++) {
    const seen = new Array(size + 1).fill(false);
    const cells = units[u];
    for (let i = 0; i < cells.length; i++) {
      const value = values[cells[i]] | 0;
      if (!value) continue;
      if (value < 1 || value > size || seen[value]) return false;
      seen[value] = true;
    }
  }
  return true;
}

function nineValues(input) {
  if (typeof input === "string") {
    const parsed = parseGrid(input);
    return parsed.ok ? parsed.values : null;
  }
  if (!input || input.length !== 81) return null;
  const values = [];
  for (let i = 0; i < 81; i++) values.push(input[i] | 0);
  return values;
}

function range(length) {
  const list = [];
  for (let i = 0; i < length; i++) list.push(i);
  return list;
}

function shuffle(list, rand) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
  }
  return list;
}

function mixSeed(seed, index) {
  return (Math.imul(seed >>> 0, 0x9e3779b1) + Math.imul(index + 1, 0x85ebca6b)) >>> 0;
}

function filledGrid(size, rand) {
  const box = size === 16 ? 4 : 3;
  const bands = size / box;
  const base = [];
  for (let r = 0; r < size; r++) {
    const row = [];
    for (let c = 0; c < size; c++) {
      row.push((c + (r % box) * box + Math.floor(r / box)) % size);
    }
    base.push(row);
  }
  const symbols = shuffle(range(size), rand);
  const bandOrder = shuffle(range(bands), rand);
  const rowOrder = [];
  for (let b = 0; b < bands; b++) {
    const rows = shuffle(range(box), rand);
    for (let i = 0; i < rows.length; i++) rowOrder.push(bandOrder[b] * box + rows[i]);
  }
  const stackOrder = shuffle(range(bands), rand);
  const colOrder = [];
  for (let s = 0; s < bands; s++) {
    const cols = shuffle(range(box), rand);
    for (let i = 0; i < cols.length; i++) colOrder.push(stackOrder[s] * box + cols[i]);
  }
  const cells = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) cells.push(symbols[base[rowOrder[r]][colOrder[c]]] + 1);
  }
  return cells;
}

function unitIndexes(size, box) {
  const list = [];
  for (let r = 0; r < size; r++) {
    const row = [];
    for (let c = 0; c < size; c++) row.push(r * size + c);
    list.push(row);
  }
  for (let c = 0; c < size; c++) {
    const col = [];
    for (let r = 0; r < size; r++) col.push(r * size + c);
    list.push(col);
  }
  const bands = size / box;
  for (let br = 0; br < bands; br++) {
    for (let bc = 0; bc < bands; bc++) {
      const cells = [];
      for (let r = 0; r < box; r++) {
        for (let c = 0; c < box; c++) cells.push((br * box + r) * size + (bc * box + c));
      }
      list.push(cells);
    }
  }
  return list;
}

function boxOf(row, col, box, size) {
  const bands = size / box;
  return ((row / box) | 0) * bands + ((col / box) | 0);
}

function forcedDigit(grid, index, size) {
  const box = size === 16 ? 4 : 3;
  const row = (index / size) | 0;
  const col = index % size;
  const used = [];
  for (let d = 0; d <= size; d++) used.push(false);
  for (let c = 0; c < size; c++) used[grid[row * size + c] | 0] = true;
  for (let r = 0; r < size; r++) used[grid[r * size + col] | 0] = true;
  const br = (row / box) | 0;
  const bc = (col / box) | 0;
  for (let r = 0; r < box; r++) {
    for (let c = 0; c < box; c++) used[grid[(br * box + r) * size + (bc * box + c)] | 0] = true;
  }
  let found = 0;
  let count = 0;
  for (let digit = 1; digit <= size; digit++) {
    if (used[digit]) continue;
    found = digit;
    count++;
    if (count > 1) return 0;
  }
  return count === 1 ? found : 0;
}

export function solve16(values, { limit = 2, deadline = Infinity, now = Date.now } = {}) {
  return solveSized(values, 16, { limit, deadline, now });
}

function solveSized(values, size, { limit = 2, deadline = Infinity, now = Date.now } = {}) {
  if (now() > deadline) return { solutions: [], timedOut: true, conflict: false };
  const box = size === 16 ? 4 : 3;
  const n = size * size;
  const full = size === 16 ? 0x1fffe : 0x3fe;
  const grid = [];
  for (let i = 0; i < n; i++) grid.push(values[i] | 0);
  const rows = [];
  const cols = [];
  const boxes = [];
  for (let i = 0; i < size; i++) {
    rows.push(0);
    cols.push(0);
    boxes.push(0);
  }
  for (let i = 0; i < n; i++) {
    const digit = grid[i];
    if (!digit) continue;
    const bit = 1 << digit;
    const row = (i / size) | 0;
    const col = i % size;
    const b = boxOf(row, col, box, size);
    if (rows[row] & bit || cols[col] & bit || boxes[b] & bit) {
      return { solutions: [], timedOut: false, conflict: true };
    }
    rows[row] |= bit;
    cols[col] |= bit;
    boxes[b] |= bit;
  }
  const solutions = [];
  let timedOut = false;
  let nodes = 0;
  function dfs() {
    if (solutions.length >= limit || timedOut) return;
    if ((nodes++ & 127) === 0 && now() > deadline) {
      timedOut = true;
      return;
    }
    let best = -1;
    let bestMask = 0;
    let bestCount = size + 1;
    for (let i = 0; i < n; i++) {
      if (grid[i]) continue;
      const row = (i / size) | 0;
      const col = i % size;
      const mask = (~(rows[row] | cols[col] | boxes[boxOf(row, col, box, size)])) & full;
      let count = 0;
      let bits = mask;
      while (bits) {
        count++;
        bits &= bits - 1;
      }
      if (count === 0) return;
      if (count < bestCount) {
        best = i;
        bestMask = mask;
        bestCount = count;
        if (count === 1) break;
      }
    }
    if (best < 0) {
      const copy = [];
      for (let i = 0; i < n; i++) copy.push(grid[i]);
      solutions.push(copy);
      return;
    }
    const row = (best / size) | 0;
    const col = best % size;
    const b = boxOf(row, col, box, size);
    for (let digit = 1; digit <= size; digit++) {
      const bit = 1 << digit;
      if (!(bestMask & bit)) continue;
      grid[best] = digit;
      rows[row] |= bit;
      cols[col] |= bit;
      boxes[b] |= bit;
      dfs();
      rows[row] ^= bit;
      cols[col] ^= bit;
      boxes[b] ^= bit;
      grid[best] = 0;
      if (solutions.length >= limit || timedOut) return;
    }
  }
  dfs();
  return { solutions, timedOut, conflict: false };
}

function uniqueness(grid, size, deadline, now) {
  if (size === 9) return solve(grid, { limit: 2, deadline, now });
  return solveSized(grid, size, { limit: 2, deadline, now });
}

function pause() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

async function digPuzzle(size, target, seed, deadline, now) {
  const rand = mulberry32(seed >>> 0);
  const solution = filledGrid(size, rand);
  if (!followsBoxRules(solution, size)) return { ok: false };
  const n = size * size;
  const puzzle = [];
  for (let i = 0; i < n; i++) puzzle.push(solution[i]);
  const order = shuffle(range(n), rand);
  let givens = n;
  let steps = 0;
  for (let k = 0; k < order.length && givens > target; k++) {
    if (now() > deadline) return { ok: false };
    const index = order[k];
    const saved = puzzle[index];
    puzzle[index] = 0;
    const forced = forcedDigit(puzzle, index, size);
    if (forced === saved) {
      givens--;
    } else {
      const result = uniqueness(puzzle, size, deadline, now);
      if (result.timedOut) {
        puzzle[index] = saved;
        return { ok: false };
      }
      if (result.solutions.length === 1) givens--;
      else puzzle[index] = saved;
    }
    steps++;
    if (steps % 12 === 0) await pause();
  }
  const check = uniqueness(puzzle, size, deadline, now);
  if (check.timedOut || check.solutions.length !== 1) return { ok: false };
  for (let i = 0; i < n; i++) {
    if (puzzle[i] && puzzle[i] !== check.solutions[0][i]) return { ok: false };
  }
  return { ok: true, puzzle, solution: check.solutions[0], givens };
}

export async function generateSudokus({
  size = 9,
  difficulty = "easy",
  count = 1,
  seed = 1,
  deadline,
  now = Date.now,
} = {}) {
  const side = size === 16 ? 16 : 9;
  const level = difficulty === "hard" || difficulty === "medium" ? difficulty : "easy";
  const target = GIVEN_ABOUT[side][level];
  const n = Math.min(10, Math.max(1, count | 0));
  const root = hashSeed(seed);
  const end = deadline == null ? now() + 20000 : deadline;
  const puzzles = [];
  for (let i = 0; i < n; i++) {
    const made = await digPuzzle(side, target, mixSeed(root, i), end, now);
    if (!made.ok) return { ok: false, error: GENERATE_FAILED, puzzles };
    puzzles.push({
      size: side,
      puzzle: made.puzzle,
      solution: made.solution,
      givens: made.givens,
    });
  }
  return { ok: true, size: side, difficulty: level, count: n, seed: root, puzzles };
}
