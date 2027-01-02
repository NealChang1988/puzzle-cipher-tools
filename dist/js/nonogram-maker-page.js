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

export function paintNonogramCanvas(canvas, ctx, rows, answer) {
  const clues = cluesFromGrid(rows);
  const w = rows[0].length;
  const h = rows.length;
  const rowDepth = Math.max(1, ...clues.rowClues.map((line) => line.length || 1));
  const colDepth = Math.max(1, ...clues.colClues.map((line) => line.length || 1));
  const cell = 28;
  const left = 16 + rowDepth * 16;
  const top = 16 + colDepth * 16;
  canvas.width = left + w * cell + 16;
  canvas.height = top + h * cell + 16;
  canvas.dataset.clueLeft = String(left);
  canvas.dataset.clueTop = String(top);
  canvas.dataset.answerCells = answer ? "1" : "0";
  ctx.fillStyle = "#fffaf1";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#1c1915";
  ctx.font = "14px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let c = 0; c < w; c++) {
    const line = clues.colClues[c].length ? clues.colClues[c] : [0];
    for (let i = 0; i < line.length; i++) {
      const y = top - (line.length - i) * 16 + 8;
      ctx.fillText(String(line[i]), left + c * cell + cell / 2, y);
    }
  }
  ctx.textAlign = "right";
  for (let r = 0; r < h; r++) {
    const line = clues.rowClues[r].length ? clues.rowClues[r] : [0];
    const text = line.join(" ");
    ctx.fillText(text, left - 6, top + r * cell + cell / 2);
  }
  ctx.textAlign = "left";
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const x = left + c * cell;
      const y = top + r * cell;
      if (answer && rows[r].charAt(c) === "#") {
        ctx.fillStyle = "#1c1915";
        ctx.fillRect(x, y, cell, cell);
      }
      ctx.strokeStyle = "#1c1915";
      ctx.strokeRect(x, y, cell, cell);
    }
  }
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
    if (status.scrollIntoView) status.scrollIntoView({ block: "nearest" });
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
    if (uniq.status === "none" && uniqueEl.scrollIntoView) uniqueEl.scrollIntoView({ block: "nearest" });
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
    const ctx = canvas.getContext && canvas.getContext("2d");
    if (!ctx) return;
    paintNonogramCanvas(canvas, ctx, rows, answer);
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
