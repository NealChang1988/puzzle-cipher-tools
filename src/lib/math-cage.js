/**
 * Math cage puzzles: Latin square 1..N with arithmetic cages.
 * Minus and divide use two cells: larger minus/divided by smaller.
 */

export const DEFAULT_SIZE = 4;
export const DEFAULT_CAGES = [
  { cells: [0, 4], op: "+", target: 3 },
  { cells: [1, 2], op: "x", target: 6 },
  { cells: [3, 7, 11], op: "x", target: 24 },
  { cells: [5, 9], op: "+", target: 5 },
  { cells: [6], op: "=", target: 4 },
  { cells: [8, 12], op: "+", target: 7 },
  { cells: [10, 14, 15], op: "x", target: 2 },
  { cells: [13], op: "=", target: 3 },
];
export const DEFAULT_SOLUTION = [1, 2, 3, 4, 2, 1, 4, 3, 3, 4, 1, 2, 4, 3, 2, 1];

export function cellIndex(row, col, size) {
  return row * size + col;
}

function neighbors(index, size) {
  const r = (index / size) | 0;
  const c = index % size;
  const out = [];
  if (r > 0) out.push(index - size);
  if (r + 1 < size) out.push(index + size);
  if (c > 0) out.push(index - 1);
  if (c + 1 < size) out.push(index + 1);
  return out;
}

export function isContiguous(cells, size) {
  if (!cells.length) return false;
  const set = new Set(cells);
  const seen = new Set();
  const stack = [cells[0]];
  seen.add(cells[0]);
  while (stack.length) {
    const cur = stack.pop();
    const next = neighbors(cur, size);
    for (let i = 0; i < next.length; i++) {
      if (set.has(next[i]) && !seen.has(next[i])) {
        seen.add(next[i]);
        stack.push(next[i]);
      }
    }
  }
  return seen.size === set.size;
}

export function partitionError(cages, size) {
  const total = size * size;
  const seen = new Array(total).fill(0);
  for (let i = 0; i < cages.length; i++) {
    const cage = cages[i];
    if (!cage.cells.length) return "A cage has no cells.";
    if (!isContiguous(cage.cells, size)) return "Each cage must be a contiguous group of cells that share a side.";
    if ((cage.op === "-" || cage.op === "/") && cage.cells.length !== 2) {
      return "Minus and divide cages must use exactly two cells.";
    }
    if (cage.op === "=" && cage.cells.length !== 1) return "A fixed value belongs in a single cell.";
    for (let k = 0; k < cage.cells.length; k++) {
      const idx = cage.cells[k];
      if (idx < 0 || idx >= total) return "A cage points outside the grid.";
      seen[idx] += 1;
    }
  }
  const missing = [];
  for (let i = 0; i < total; i++) {
    if (seen[i] === 0) missing.push(i);
    if (seen[i] > 1) return "Two cages share a cell. Each cell belongs to one cage.";
  }
  if (missing.length) return "Some cells are not in a cage. Cover every cell before solving.";
  return "";
}

function cageOk(values, cage) {
  const nums = cage.cells.map((idx) => values[idx]);
  if (nums.some((n) => !n)) return true;
  if (cage.op === "=") return nums[0] === cage.target;
  if (cage.op === "+") return nums.reduce((a, b) => a + b, 0) === cage.target;
  if (cage.op === "x") return nums.reduce((a, b) => a * b, 1) === cage.target;
  if (cage.op === "-") return Math.abs(nums[0] - nums[1]) === cage.target;
  if (cage.op === "/") {
    const hi = Math.max(nums[0], nums[1]);
    const lo = Math.min(nums[0], nums[1]);
    return lo !== 0 && hi / lo === cage.target;
  }
  return false;
}

function latinOk(values, size, index, value) {
  const r = (index / size) | 0;
  const c = index % size;
  for (let i = 0; i < size; i++) {
    if (i !== c && values[r * size + i] === value) return false;
    if (i !== r && values[i * size + c] === value) return false;
  }
  return true;
}

export function formatGrid(values, size) {
  const lines = [];
  for (let r = 0; r < size; r++) {
    const row = [];
    for (let c = 0; c < size; c++) row.push(String(values[r * size + c] || "."));
    lines.push(row.join(" "));
  }
  return lines.join("\n");
}

export function solveMathCage(cages, size, limit = 2) {
  const err = partitionError(cages, size);
  if (err) return { status: "invalid", error: err, solutions: [] };
  const total = size * size;
  const values = new Array(total).fill(0);
  const solutions = [];
  function rec(index) {
    if (solutions.length >= limit) return;
    if (index === total) {
      for (let i = 0; i < cages.length; i++) {
        if (!cageOk(values, cages[i])) return;
      }
      solutions.push(values.slice());
      return;
    }
    for (let n = 1; n <= size; n++) {
      if (!latinOk(values, size, index, n)) continue;
      values[index] = n;
      let ok = true;
      for (let i = 0; i < cages.length; i++) {
        const cage = cages[i];
        if (cage.cells.includes(index) && cage.cells.every((cell) => values[cell])) {
          if (!cageOk(values, cage)) {
            ok = false;
            break;
          }
        }
      }
      if (ok) rec(index + 1);
      values[index] = 0;
      if (solutions.length >= limit) return;
    }
  }
  rec(0);
  if (!solutions.length) return { status: "none", error: "No solution", solutions: [] };
  if (solutions.length === 1) {
    return { status: "unique", solutions, text: formatGrid(solutions[0], size), error: "" };
  }
  return {
    status: "multiple",
    solutions,
    text: `Multiple solutions\n\n${formatGrid(solutions[0], size)}\n\n${formatGrid(solutions[1], size)}`,
    error: "",
  };
}

export function cageLabel(cage) {
  if (cage.op === "=") return String(cage.target);
  const op = cage.op === "x" ? "×" : cage.op === "/" ? "÷" : cage.op;
  return `${cage.target}${op}`;
}
