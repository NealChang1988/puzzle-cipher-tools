/**
 * Nonogram solver. A clue is a list of black-run lengths.
 * An empty list means the line is all white.
 * Black cells are "#", white cells are ".".
 * status is "unique", "multiple" (stop after two), or "none".
 */

export const MAX_SIZE = 20;

function runsFit(runs, length) {
  if (!runs.length) return length >= 0;
  let span = runs.length - 1;
  for (let i = 0; i < runs.length; i++) span += runs[i];
  return span <= length;
}

function placements(runs, length) {
  const out = [];
  if (!runsFit(runs, length)) return out;
  const buf = new Array(length);
  function rec(runIndex, pos) {
    if (runIndex === runs.length) {
      for (let i = pos; i < length; i++) buf[i] = ".";
      let row = "";
      for (let i = 0; i < length; i++) row += buf[i];
      out.push(row);
      return;
    }
    let rest = 0;
    for (let i = runIndex; i < runs.length; i++) rest += runs[i];
    rest += runs.length - runIndex - 1;
    const maxPos = length - rest;
    for (let start = pos; start <= maxPos; start++) {
      for (let i = pos; i < start; i++) buf[i] = ".";
      const run = runs[runIndex];
      for (let i = 0; i < run; i++) buf[start + i] = "#";
      const after = start + run;
      if (runIndex + 1 < runs.length) {
        buf[after] = ".";
        rec(runIndex + 1, after + 1);
      } else {
        rec(runIndex + 1, after);
      }
    }
  }
  rec(0, 0);
  return out;
}

function prefixPossible(cells, runs, total, isFinal) {
  let runIndex = 0;
  let i = 0;
  const filled = cells.length;
  while (i < filled) {
    if (cells[i] === ".") {
      i += 1;
      continue;
    }
    if (runIndex >= runs.length) return false;
    const start = i;
    while (i < filled && cells[i] === "#") i += 1;
    const len = i - start;
    const open = i === filled && !isFinal;
    if (open) {
      if (len > runs[runIndex]) return false;
      let minRest = runs[runIndex] - len;
      if (runIndex + 1 < runs.length) {
        minRest += 1;
        for (let k = runIndex + 1; k < runs.length; k++) minRest += runs[k];
        const later = runs.length - runIndex - 1;
        if (later > 1) minRest += later - 1;
      }
      return total - filled >= minRest;
    }
    if (len !== runs[runIndex]) return false;
    runIndex += 1;
  }
  if (isFinal) return runIndex === runs.length;
  let minRest = 0;
  if (runIndex < runs.length) {
    for (let k = runIndex; k < runs.length; k++) minRest += runs[k];
    if (runs.length - runIndex > 1) minRest += runs.length - runIndex - 1;
  }
  return total - filled >= minRest;
}

function none() {
  return { status: "none", count: 0, grid: null };
}

export function solveNonogram(rows, cols) {
  const height = rows.length;
  const width = cols.length;
  if (!height || !width) return none();
  const rowOpts = [];
  for (let r = 0; r < height; r++) {
    const opts = placements(rows[r], width);
    if (!opts.length) return none();
    rowOpts.push(opts);
  }
  for (let c = 0; c < width; c++) {
    if (!runsFit(cols[c], height)) return none();
  }

  const grid = new Array(height);
  const solutions = [];

  function columnsAllow(rowIndex, line) {
    const final = rowIndex + 1 === height;
    for (let c = 0; c < width; c++) {
      let cells = "";
      for (let r = 0; r < rowIndex; r++) cells += grid[r][c];
      cells += line[c];
      if (!prefixPossible(cells, cols[c], height, final)) return false;
    }
    return true;
  }

  function search(rowIndex) {
    if (solutions.length >= 2) return;
    if (rowIndex === height) {
      let picture = "";
      for (let r = 0; r < height; r++) {
        if (r) picture += "\n";
        picture += grid[r];
      }
      solutions.push(picture);
      return;
    }
    const opts = rowOpts[rowIndex];
    for (let i = 0; i < opts.length; i++) {
      if (!columnsAllow(rowIndex, opts[i])) continue;
      grid[rowIndex] = opts[i];
      search(rowIndex + 1);
      if (solutions.length >= 2) return;
    }
  }

  search(0);
  if (!solutions.length) return none();
  if (solutions.length === 1) return { status: "unique", count: 1, grid: solutions[0] };
  return { status: "multiple", count: 2, grid: null };
}
