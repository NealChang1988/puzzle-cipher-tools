import { DEFAULT_HEART, cluesFromGrid, emptyGrid, formatClues, formatPuzzleText, uniquenessOf } from "../lib/nonogram-maker.js";
import { nonogramAnswerPdf, nonogramPuzzlePdf } from "../lib/print-pdf.js";
import { canvasPng, copyResult, downloadPdf, intValue, pageCleared, setDisabled } from "./ext-ui.js";

const EXPORTS = ["btn-copy", "btn-pdf", "btn-png", "btn-print", "btn-answer-pdf", "btn-answer-png", "btn-share"];

function storeFromRows(rows) {
  const store = {};
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].length; c++) {
      if (rows[r].charAt(c) === "#") store[`${r},${c}`] = true;
    }
  }
  return store;
}

function rowsFromStore(store, width, height) {
  const rows = emptyGrid(width, height);
  for (let r = 0; r < height; r++) {
    let line = "";
    for (let c = 0; c < width; c++) line += store[`${r},${c}`] ? "#" : ".";
    rows[r] = line;
  }
  return rows;
}

function paintedCount(store, width, height) {
  let n = 0;
  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) if (store[`${r},${c}`]) n += 1;
  }
  return n;
}

export function mount(doc) {
  const widthEl = doc.getElementById("maker-width");
  const heightEl = doc.getElementById("maker-height");
  const grid = doc.getElementById("maker-grid");
  const cluesEl = doc.getElementById("maker-clues");
  const uniqueEl = doc.getElementById("maker-unique");
  const status = doc.getElementById("maker-status");
  let store = storeFromRows(DEFAULT_HEART);
  let erase = false;
  let history = [];
  let last = "";
  let rows = DEFAULT_HEART.slice();

  function size() {
    return { width: intValue(widthEl, 5, 15), height: intValue(heightEl, 5, 15) };
  }

  function failSize() {
    status.textContent = "Use a width and height from 5 to 15.";
    cluesEl.textContent = "";
    uniqueEl.textContent = "";
    last = "";
    grid.textContent = "";
    setDisabled(doc, EXPORTS, true);
  }

  function paint() {
    const { width, height } = size();
    if (width == null || height == null) return failSize();
    if (status.textContent === "Use a width and height from 5 to 15.") status.textContent = "";
    rows = rowsFromStore(store, width, height);
    grid.textContent = "";
    grid.style.setProperty("--cols", String(width));
    for (let r = 0; r < height; r++) {
      for (let c = 0; c < width; c++) {
        const btn = doc.createElement("button");
        btn.type = "button";
        btn.setAttribute("class", "maker-cell" + (rows[r].charAt(c) === "#" ? " filled" : ""));
        btn.setAttribute("aria-label", `Row ${r + 1} column ${c + 1}`);
        btn.addEventListener("click", () => {
          history.push({ ...store });
          const key = `${r},${c}`;
          if (erase) delete store[key];
          else store[key] = true;
          paint();
        });
        grid.append(btn);
      }
    }
    const clues = cluesFromGrid(rows);
    cluesEl.textContent = `Row clues ${formatClues(clues.rowClues)}. Column clues ${formatClues(clues.colClues)}.`;
    const empty = paintedCount(store, width, height) === 0;
    if (empty) {
      cluesEl.textContent = "";
      uniqueEl.textContent = "";
      last = "";
      setDisabled(doc, EXPORTS, true);
      return;
    }
    const uniq = uniquenessOf(rows);
    uniqueEl.textContent = uniq.status === "unique" ? "Unique solution." : uniq.status === "multiple" ? "Multiple solutions." : "No solution";
    last = formatPuzzleText(rows);
    setDisabled(doc, EXPORTS, false);
  }

  widthEl.addEventListener("input", paint);
  heightEl.addEventListener("input", paint);
  doc.getElementById("btn-erase")?.addEventListener("click", () => {
    erase = !erase;
    status.textContent = erase ? "Erase is on." : "Paint is on.";
  });
  doc.getElementById("btn-undo")?.addEventListener("click", () => {
    if (!history.length) return;
    store = history.pop();
    paint();
  });
  doc.getElementById("btn-example")?.addEventListener("click", () => {
    widthEl.value = "5";
    heightEl.value = "5";
    store = storeFromRows(DEFAULT_HEART);
    paint();
  });
  doc.getElementById("btn-copy")?.addEventListener("click", () => copyResult(doc, last, status));
  doc.getElementById("btn-pdf")?.addEventListener("click", () => {
    const clues = cluesFromGrid(rows);
    downloadPdf(doc, "nonogram-puzzle.pdf", nonogramPuzzlePdf(clues.rowClues, clues.colClues));
    status.textContent = "Downloaded a puzzle PDF with no answer.";
  });
  doc.getElementById("btn-answer-pdf")?.addEventListener("click", () => {
    downloadPdf(doc, "nonogram-answer.pdf", nonogramAnswerPdf(rows));
  });
  function png(answer) {
    const canvas = doc.createElement("canvas");
    canvas.width = 320;
    canvas.height = 320;
    const ctx = canvas.getContext && canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#fffaf1";
    ctx.fillRect(0, 0, 320, 320);
    const w = rows[0].length;
    const h = rows.length;
    const cell = 240 / Math.max(w, h);
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        ctx.strokeStyle = "#1c1915";
        ctx.strokeRect(20 + c * cell, 20 + r * cell, cell, cell);
        if (answer && rows[r].charAt(c) === "#") {
          ctx.fillStyle = "#1c1915";
          ctx.fillRect(20 + c * cell, 20 + r * cell, cell, cell);
        }
      }
    }
    canvasPng(doc, canvas, answer ? "nonogram-answer.png" : "nonogram-puzzle.png");
  }
  doc.getElementById("btn-png")?.addEventListener("click", () => png(false));
  doc.getElementById("btn-answer-png")?.addEventListener("click", () => png(true));
  doc.getElementById("btn-print")?.addEventListener("click", () => {
    if (typeof globalThis.print === "function") globalThis.print();
    status.textContent = "Print the puzzle only. The answer is not on this sheet.";
  });
  doc.getElementById("btn-clear")?.addEventListener("click", () => {
    store = {};
    history = [];
    widthEl.value = widthEl.value || "5";
    heightEl.value = heightEl.value || "5";
    paint();
    status.textContent = "Cleared the drawing.";
  });
  if (pageCleared(doc)) {
    widthEl.value = "5";
    heightEl.value = "5";
    store = {};
  }
  paint();
}

if (typeof document !== "undefined" && document.getElementById("maker-grid")) mount(document);
