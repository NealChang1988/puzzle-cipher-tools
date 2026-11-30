/**
 * 9×9 killer sudoku. Cages add a sum on top of ordinary sudoku rules.
 * Digits in one cage cannot repeat, and they must add to the cage sum.
 * This version does not solve a 16×16 killer.
 */

export const SIZE = 9;
export const CELLS = 81;

export const MULTI = "This puzzle has more than one solution.";
export const NONE = "This puzzle has no solution. Check the cages and the known digits.";
export const TIMEOUT = "Solving stopped after 2 seconds. Add a known digit or check the cages, then press Solve again.";
export const ONLY_NINE =
  "This version only solves a 9 by 9 killer. A 16 by 16 killer is not on this page. Use cells 0 to 80 and press Solve again.";
export const BAD_CAGES =
  "These cages do not cover every cell exactly once. Check for a missing cell or two cages on the same cell, then press Solve again.";

const DIGITS = 0x3fe;

export const OFFICIAL_CAGES = [
  { sum: 5, cells: [0] },
  { sum: 3, cells: [1] },
  { sum: 7, cells: [4] },
  { sum: 6, cells: [9] },
  { sum: 1, cells: [12] },
  { sum: 9, cells: [13] },
  { sum: 5, cells: [14] },
  { sum: 9, cells: [19] },
  { sum: 8, cells: [20] },
  { sum: 6, cells: [25] },
  { sum: 8, cells: [27] },
  { sum: 6, cells: [31] },
  { sum: 3, cells: [35] },
  { sum: 4, cells: [36] },
  { sum: 8, cells: [39] },
  { sum: 3, cells: [41] },
  { sum: 1, cells: [44] },
  { sum: 7, cells: [45] },
  { sum: 2, cells: [49] },
  { sum: 6, cells: [53] },
  { sum: 6, cells: [55] },
  { sum: 2, cells: [60] },
  { sum: 8, cells: [61] },
  { sum: 4, cells: [66] },
  { sum: 1, cells: [67] },
  { sum: 9, cells: [68] },
  { sum: 5, cells: [71] },
  { sum: 8, cells: [76] },
  { sum: 7, cells: [79] },
  { sum: 9, cells: [80] },
  { sum: 10, cells: [2, 3] },
  { sum: 17, cells: [5, 6] },
  { sum: 3, cells: [7, 8] },
  { sum: 9, cells: [10, 11] },
  { sum: 7, cells: [15, 16] },
  { sum: 8, cells: [17] },
  { sum: 4, cells: [18, 21] },
  { sum: 6, cells: [22, 23] },
  { sum: 12, cells: [24, 26] },
  { sum: 14, cells: [28, 29] },
  { sum: 8, cells: [30, 32] },
  { sum: 6, cells: [33, 34] },
  { sum: 8, cells: [37, 38] },
  { sum: 12, cells: [40, 42] },
  { sum: 9, cells: [43] },
  { sum: 4, cells: [46, 47] },
  { sum: 13, cells: [48, 50] },
  { sum: 13, cells: [51, 52] },
  { sum: 10, cells: [54, 56] },
  { sum: 8, cells: [57, 58] },
  { sum: 11, cells: [59, 62] },
  { sum: 10, cells: [63, 64] },
  { sum: 13, cells: [65, 69] },
  { sum: 3, cells: [70] },
  { sum: 7, cells: [72, 73] },
  { sum: 7, cells: [74, 75] },
  { sum: 7, cells: [77, 78] },
];

export const OFFICIAL_SOLUTION =
  "534678912672195348198342567859761423426853791713924856961537284287419635345286179";

export const OFFICIAL_GIVENS =
  "530070000600195000098000060800060003400803001700020006060000280000419005000080079";

export function sizeSupported(size) {
  return size === 9;
}

export function rowSumCages() {
  const cages = [];
  for (let r = 0; r < 9; r++) {
    const cells = [];
    for (let c = 0; c < 9; c++) cells.push(r * 9 + c);
    cages.push({ sum: 45, cells });
  }
  return cages;
}

export function overlapCages() {
  return [
    { sum: 5, cells: [0] },
    { sum: 3, cells: [0, 1] },
  ];
}

export function incompleteCages() {
  const cages = [];
  for (let i = 0; i < OFFICIAL_CAGES.length; i++) {
    const cells = [];
    for (let k = 0; k < OFFICIAL_CAGES[i].cells.length; k++) cells.push(OFFICIAL_CAGES[i].cells[k]);
    cages.push({ sum: OFFICIAL_CAGES[i].sum, cells });
  }
  cages[cages.length - 1].cells = [77];
  return cages;
}

function minSum(length) {
  let sum = 0;
  for (let n = 1; n <= length; n++) sum += n;
  return sum;
}

function maxSum(length) {
  let sum = 0;
  for (let n = 0; n < length; n++) sum += 9 - n;
  return sum;
}

export function cagesOk(cages) {
  if (!cages || !cages.length) return false;
  const seen = new Uint8Array(CELLS);
  for (let i = 0; i < cages.length; i++) {
    const cage = cages[i];
    const cells = cage.cells;
    if (!cells || !cells.length || cells.length > 9) return false;
    const sum = cage.sum;
    if (sum !== (sum | 0) || sum < minSum(cells.length) || sum > maxSum(cells.length)) return false;
    for (let k = 0; k < cells.length; k++) {
      const cell = cells[k];
      if (cell !== (cell | 0) || cell < 0 || cell >= CELLS || seen[cell]) return false;
      seen[cell] = 1;
    }
  }
  for (let i = 0; i < CELLS; i++) if (!seen[i]) return false;
  return true;
}

export function cagesByName(which) {
  if (which === "official") return OFFICIAL_CAGES;
  if (which === "row_sum") return rowSumCages();
  if (which === "overlap") return overlapCages();
  if (which === "incomplete") return incompleteCages();
  return null;
}

function boxIndex(index) {
  const row = (index / 9) | 0;
  const col = index % 9;
  return ((row / 3) | 0) * 3 + ((col / 3) | 0);
}

function canFinish(need, left, used) {
  if (left === 0) return need === 0;
  let low = 0;
  let got = 0;
  for (let digit = 1; digit <= 9 && got < left; digit++) {
    if (used & (1 << digit)) continue;
    low += digit;
    got++;
  }
  if (got < left) return false;
  let high = 0;
  got = 0;
  for (let digit = 9; digit >= 1 && got < left; digit--) {
    if (used & (1 << digit)) continue;
    high += digit;
    got++;
  }
  return need >= low && need <= high;
}

function emptyGivens() {
  const values = [];
  for (let i = 0; i < CELLS; i++) values.push(0);
  return values;
}

export function parseGivens(raw) {
  if (raw == null || String(raw).trim() === "") return { ok: true, values: emptyGivens() };
  const text = String(raw)
    .replace(/[\u00A0\u3000]/g, " ")
    .normalize("NFKC")
    .replace(/[\s|_\-]/g, "")
    .replace(/\./g, "0");
  const digits = text.replace(/\D/g, "");
  if (digits.length !== CELLS) {
    return {
      ok: false,
      error: `Known digits need 81 numbers. There are ${digits.length}. Use 0 for an empty cell, or leave that box blank, then press Solve again.`,
    };
  }
  const values = [];
  for (let i = 0; i < CELLS; i++) values.push(Number(digits.charAt(i)));
  return { ok: true, values };
}

export function formatCages(cages) {
  const lines = [];
  for (let i = 0; i < cages.length; i++) {
    const cage = cages[i];
    let cells = String(cage.cells[0]);
    for (let k = 1; k < cage.cells.length; k++) cells += " " + cage.cells[k];
    lines.push(cage.sum + ": " + cells);
  }
  let text = "";
  for (let i = 0; i < lines.length; i++) {
    if (i) text += "\n";
    text += lines[i];
  }
  return text;
}

export function parseCages(raw) {
  const source = String(raw || "").replace(/[\u00A0\u3000]/g, " ").trim();
  if (!source) return { ok: false, error: "Enter at least one cage, or press Try example." };
  const lines = source.split(/\n/);
  const cages = [];
  let tooBig = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.charAt(0) === "#") continue;
    const colon = line.indexOf(":");
    if (colon < 0) {
      return { ok: false, error: "Each cage needs a sum, a colon, and cell numbers. Example: 10: 2 3. Fix the line and press Solve again." };
    }
    const sum = Number(line.slice(0, colon).trim());
    const parts = line.slice(colon + 1).trim().split(/[\s,]+/);
    const cells = [];
    for (let k = 0; k < parts.length; k++) {
      if (!parts[k]) continue;
      const rc = /^r(\d+)c(\d+)$/i.exec(parts[k]);
      let cell;
      if (rc) cell = (Number(rc[1]) - 1) * 9 + (Number(rc[2]) - 1);
      else cell = Number(parts[k]);
      if (cell !== (cell | 0)) {
        return { ok: false, error: "A cell is not a number. Use 0 to 80, or r1c1, then press Solve again." };
      }
      if (cell < 0 || cell >= CELLS) tooBig = true;
      cells.push(cell);
    }
    cages.push({ sum, cells });
  }
  if (!cages.length) return { ok: false, error: "Enter at least one cage, or press Try example." };
  if (tooBig) return { ok: false, error: ONLY_NINE };
  if (!cagesOk(cages)) return { ok: false, error: BAD_CAGES };
  return { ok: true, cages };
}

export function digitsOf(values) {
  let out = "";
  for (let i = 0; i < values.length; i++) out += String(values[i] | 0);
  return out;
}

export function solveKiller(cages, givens, { limit = 2, deadline = Infinity, now = Date.now } = {}) {
  if (!cagesOk(cages)) return { status: "invalid", solutions: [], timedOut: false };
  const parsed = Array.isArray(givens) ? givens : parseGivens(givens);
  const source = Array.isArray(givens) ? givens : parsed.values;
  if (!Array.isArray(givens) && !parsed.ok) return { status: "invalid", solutions: [], timedOut: false, error: parsed.error };
  if (now() > deadline) return { status: "timeout", solutions: [], timedOut: true };

  const cells = new Uint8Array(CELLS);
  const rows = new Uint16Array(9);
  const cols = new Uint16Array(9);
  const boxes = new Uint16Array(9);
  const cageOf = new Int16Array(CELLS);
  const cageSum = new Uint8Array(cages.length);
  const cageLeft = new Uint8Array(cages.length);
  const cageBits = new Uint16Array(cages.length);
  for (let i = 0; i < cages.length; i++) {
    cageLeft[i] = cages[i].cells.length;
    for (let k = 0; k < cages[i].cells.length; k++) cageOf[cages[i].cells[k]] = i;
  }

  function place(index, digit) {
    const bit = 1 << digit;
    const row = (index / 9) | 0;
    const col = index % 9;
    const box = boxIndex(index);
    const cage = cageOf[index];
    if (rows[row] & bit || cols[col] & bit || boxes[box] & bit || cageBits[cage] & bit) return false;
    const next = cageSum[cage] + digit;
    const left = cageLeft[cage] - 1;
    if (next > cages[cage].sum) return false;
    if (left === 0 && next !== cages[cage].sum) return false;
    if (left > 0 && !canFinish(cages[cage].sum - next, left, cageBits[cage] | bit)) return false;
    cells[index] = digit;
    rows[row] |= bit;
    cols[col] |= bit;
    boxes[box] |= bit;
    cageBits[cage] |= bit;
    cageSum[cage] = next;
    cageLeft[cage] = left;
    return true;
  }

  for (let i = 0; i < CELLS; i++) {
    const digit = source[i] | 0;
    if (!digit) continue;
    if (digit < 1 || digit > 9 || !place(i, digit)) return { status: "none", solutions: [], timedOut: false };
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
    for (let i = 0; i < CELLS; i++) {
      if (cells[i]) continue;
      const row = (i / 9) | 0;
      const col = i % 9;
      const cage = cageOf[i];
      const mask = (~(rows[row] | cols[col] | boxes[boxIndex(i)] | cageBits[cage])) & DIGITS;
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
      const snapshot = [];
      for (let i = 0; i < CELLS; i++) snapshot.push(cells[i]);
      solutions.push(snapshot);
      return;
    }
    const row = (best / 9) | 0;
    const col = best % 9;
    const box = boxIndex(best);
    const cage = cageOf[best];
    for (let digit = 1; digit <= 9; digit++) {
      const bit = 1 << digit;
      if (!(bestMask & bit)) continue;
      const prevSum = cageSum[cage];
      const prevLeft = cageLeft[cage];
      if (!place(best, digit)) continue;
      dfs();
      rows[row] ^= bit;
      cols[col] ^= bit;
      boxes[box] ^= bit;
      cageBits[cage] ^= bit;
      cageSum[cage] = prevSum;
      cageLeft[cage] = prevLeft;
      cells[best] = 0;
      if (solutions.length >= limit || timedOut) return;
    }
  }
  dfs();
  if (timedOut && solutions.length < limit) return { status: "timeout", solutions, timedOut: true };
  if (solutions.length === 1) return { status: "unique", solutions, timedOut: false };
  if (solutions.length > 1) return { status: "multiple", solutions, timedOut: false };
  return { status: "none", solutions, timedOut: false };
}

export function solveNamed(which, givens) {
  const cages = cagesByName(which);
  return solveKiller(cages, givens);
}
