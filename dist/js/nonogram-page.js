import { MAX_SIZE, solveNonogram } from "../lib/nonogram.js";
import { COPY_FAILED, copyText, withBusy } from "./ui.js";

const EXAMPLE = "1 1\n5\n3\n5\n1 1";

export function parseClueBlock(text, label) {
  const raw = String(text).replace(/\r\n/g, "\n").split("\n");
  let end = raw.length;
  while (end > 0 && raw[end - 1].trim() === "") end -= 1;
  let start = 0;
  while (start < end && raw[start].trim() === "") start += 1;
  const lines = [];
  for (let i = start; i < end; i++) {
    const line = raw[i].trim();
    const shown = i - start + 1;
    if (line === "" || line === "0") {
      lines.push([]);
      continue;
    }
    const parts = line.split(/\s+/);
    const runs = [];
    for (let p = 0; p < parts.length; p++) {
      if (!/^[1-9]\d*$/.test(parts[p])) {
        return {
          ok: false,
          error: `${label} line ${shown} has “${parts[p]}”, which is not a whole number of black cells. Use numbers separated by spaces, or 0 for an all-white line.`,
        };
      }
      runs.push(Number(parts[p]));
    }
    lines.push(runs);
  }
  return { ok: true, lines };
}

function readHash() {
  const hash = globalThis.location?.hash || "";
  if (!hash || hash === "#") return null;
  const params = new URLSearchParams(hash.slice(1));
  if (!params.has("r") && !params.has("c")) return null;
  return { rows: params.get("r") || "", cols: params.get("c") || "" };
}

function workerUrl() {
  return new URL("../lib/nonogram-worker.js", import.meta.url);
}

function solveAsync(rows, cols) {
  const url = workerUrl();
  if (url.protocol === "file:" || typeof Worker !== "function") {
    return Promise.resolve().then(() => solveNonogram(rows, cols));
  }
  return new Promise((resolve, reject) => {
    let worker;
    try {
      worker = new Worker(url, { type: "module" });
    } catch (error) {
      reject(error);
      return;
    }
    worker.onmessage = (event) => {
      worker.terminate();
      resolve(event.data && event.data.result);
    };
    worker.onerror = () => {
      worker.terminate();
      reject(new Error("solver worker failed"));
    };
    worker.postMessage({ id: 1, rows, cols });
  });
}

export function mount(doc) {
  const rowsInput = doc.getElementById("row-clues");
  const colsInput = doc.getElementById("col-clues");
  const status = doc.getElementById("nonogram-status");
  const board = doc.getElementById("nonogram-board");
  const text = doc.getElementById("nonogram-text");
  const busy = ["btn-example", "btn-copy", "btn-share", "btn-clear"].map((id) => doc.getElementById(id));
  let generation = 0;
  let timer = null;
  let picture = "";

  function clearBoard() {
    board.textContent = "";
    text.textContent = "";
    text.setAttribute("hidden", "");
    picture = "";
  }

  function showGrid(grid) {
    board.textContent = "";
    const lines = grid.split("\n");
    const width = lines.length ? lines[0].length : 0;
    const wrap = doc.createElement("div");
    wrap.setAttribute("class", "nonogram");
    wrap.style.setProperty("--cols", String(width));
    for (let r = 0; r < lines.length; r++) {
      for (let c = 0; c < lines[r].length; c++) {
        const cell = doc.createElement("span");
        const filled = lines[r][c] === "#";
        cell.setAttribute("class", filled ? "nonogram-cell filled" : "nonogram-cell");
        cell.setAttribute("aria-label", filled ? "black" : "white");
        wrap.append(cell);
      }
    }
    board.append(wrap);
    text.textContent = grid;
    text.setAttribute("hidden", "");
    picture = grid;
  }

  function tooWide(lines, limit, name) {
    for (let i = 0; i < lines.length; i++) {
      let span = lines[i].length ? lines[i].length - 1 : 0;
      for (let n = 0; n < lines[i].length; n++) span += lines[i][n];
      if (span > limit) {
        return `${name} ${i + 1} asks for ${span} cells in a row, but the other side only has ${limit}. Check the numbers or add a line on the other side.`;
      }
    }
    return "";
  }

  async function render() {
    const gen = ++generation;
    clearTimeout(timer);
    const rowParsed = parseClueBlock(rowsInput.value, "Row clues");
    const colParsed = parseClueBlock(colsInput.value, "Column clues");
    if (!rowParsed.ok) {
      clearBoard();
      status.textContent = rowParsed.error;
      return;
    }
    if (!colParsed.ok) {
      clearBoard();
      status.textContent = colParsed.error;
      return;
    }
    const rows = rowParsed.lines;
    const cols = colParsed.lines;
    if (!rows.length && !cols.length) {
      clearBoard();
      status.textContent = "Type row and column clues. A line such as 1 1 or 5 is a run of black cells.";
      return;
    }
    if (!rows.length || !cols.length) {
      clearBoard();
      status.textContent = "Add both Row clues and Column clues. Each side needs one line per row or column.";
      return;
    }
    if (rows.length > MAX_SIZE || cols.length > MAX_SIZE) {
      clearBoard();
      status.textContent = `This version solves up to ${MAX_SIZE} by ${MAX_SIZE}. This one is ${cols.length} by ${rows.length}. Remove lines so both sides stay within ${MAX_SIZE}, then try again.`;
      return;
    }
    const rowProblem = tooWide(rows, cols.length, "Row");
    const colProblem = tooWide(cols, rows.length, "Column");
    if (rowProblem || colProblem) {
      clearBoard();
      status.textContent = rowProblem || colProblem;
      return;
    }
    status.textContent = "Solving\u2026";
    let result;
    try {
      result = await solveAsync(rows, cols);
    } catch {
      if (gen !== generation) return;
      clearBoard();
      status.textContent = "The solver stopped. Check the clues and try again.";
      return;
    }
    if (gen !== generation || !result) return;
    if (result.status === "unique" && result.grid) {
      showGrid(result.grid);
      status.textContent = "One solution. Black cells are filled and white cells are empty.";
      return;
    }
    clearBoard();
    if (result.status === "multiple") {
      status.textContent = "These clues have several solutions, so no single picture is shown. Add a clue or check the numbers so only one grid remains.";
      return;
    }
    status.textContent = "No solution fits these clues. Check the numbers and try again.";
  }

  function schedule() {
    status.textContent = "Solving\u2026";
    return new Promise((resolve) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        render().then(resolve, resolve);
      }, 30);
    });
  }

  rowsInput.addEventListener("input", () => schedule());
  colsInput.addEventListener("input", () => schedule());

  doc.getElementById("btn-example").addEventListener("click", () =>
    withBusy(busy, async () => {
      clearTimeout(timer);
      rowsInput.value = EXAMPLE;
      colsInput.value = EXAMPLE;
      await render();
    }),
  );

  doc.getElementById("btn-copy").addEventListener("click", () =>
    withBusy(busy, async () => {
      if (!picture) {
        status.textContent = "There is nothing to copy yet. Wait for one solution, or press Try example.";
        return;
      }
      const ok = await copyText(picture);
      status.textContent = ok ? "Copied." : COPY_FAILED;
    }),
  );

  doc.getElementById("btn-share").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-share"), async () => {
      const rowText = rowsInput.value;
      const colText = colsInput.value;
      if (!rowText.trim() && !colText.trim()) {
        status.textContent = "Type the clues first, then press Share link.";
        return;
      }
      const loc = globalThis.location;
      const url = `${loc.origin}${loc.pathname}#r=${encodeURIComponent(rowText)}&c=${encodeURIComponent(colText)}`;
      const ok = await copyText(url);
      status.textContent = ok
        ? "Copied a link. The clues are only in the # part, which is not uploaded."
        : COPY_FAILED;
    }),
  );

  doc.getElementById("btn-clear").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-clear"), async () => {
      clearTimeout(timer);
      generation += 1;
      rowsInput.value = "";
      colsInput.value = "";
      clearBoard();
      const loc = globalThis.location;
      if (loc && loc.hash && globalThis.history?.replaceState) {
        history.replaceState(null, "", loc.pathname + loc.search);
      }
      status.textContent = "Cleared.";
    }),
  );

  const hashed = readHash();
  if (hashed) {
    rowsInput.value = hashed.rows;
    colsInput.value = hashed.cols;
    return render();
  }
  status.textContent = "Type row and column clues. A line such as 1 1 or 5 is a run of black cells.";
  return Promise.resolve();
}

if (typeof document !== "undefined" && document.getElementById?.("row-clues")) {
  mount(document);
}
