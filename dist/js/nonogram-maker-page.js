import { DEFAULT_HEART, cluesFromGrid, emptyGrid, formatClues, formatPuzzleText, paintCell, uniquenessOf } from "../lib/nonogram-maker.js";
import { nonogramAnswerPdf, nonogramPuzzlePdf } from "../lib/print-pdf.js";
import { canvasPng, copyResult, downloadPdf, intValue, setDisabled } from "./ext-ui.js";

export function mount(doc) {
  const widthEl = doc.getElementById("maker-width");
  const heightEl = doc.getElementById("maker-height");
  const grid = doc.getElementById("maker-grid");
  const cluesEl = doc.getElementById("maker-clues");
  const uniqueEl = doc.getElementById("maker-unique");
  const status = doc.getElementById("maker-status");
  let rows = DEFAULT_HEART.slice();
  let erase = false;
  let history = [];
  let last = "";

  function size() {
    const width = intValue(widthEl, 5, 15);
    const height = intValue(heightEl, 5, 15);
    return { width, height };
  }

  function paint() {
    const { width, height } = size();
    if (width == null || height == null) {
      status.textContent = "Use a width and height from 5 to 15.";
      setDisabled(doc, ["btn-copy", "btn-pdf", "btn-png", "btn-print"], true);
      return;
    }
    if (rows.length !== height || (rows[0] && rows[0].length !== width)) rows = emptyGrid(width, height);
    grid.textContent = "";
    grid.style.setProperty("--cols", String(width));
    for (let r = 0; r < height; r++) {
      for (let c = 0; c < width; c++) {
        const btn = doc.createElement("button");
        btn.type = "button";
        btn.className = "maker-cell" + (rows[r].charAt(c) === "#" ? " filled" : "");
        btn.setAttribute("aria-label", `Row ${r + 1} column ${c + 1}`);
        btn.addEventListener("click", () => {
          history.push(rows.slice());
          rows = paintCell(rows, r, c, !erase);
          paint();
        });
        grid.append(btn);
      }
    }
    const clues = cluesFromGrid(rows);
    cluesEl.textContent = `Row clues ${formatClues(clues.rowClues)}. Column clues ${formatClues(clues.colClues)}.`;
    const uniq = uniquenessOf(rows);
    uniqueEl.textContent = uniq.status === "unique" ? "Unique solution." : uniq.status === "multiple" ? "Multiple solutions." : "No solution";
    last = formatPuzzleText(rows);
    setDisabled(doc, ["btn-copy", "btn-pdf", "btn-png", "btn-print"], false);
  }

  widthEl.addEventListener("input", paint);
  heightEl.addEventListener("input", paint);
  doc.getElementById("btn-erase")?.addEventListener("click", () => {
    erase = !erase;
    status.textContent = erase ? "Erase is on." : "Paint is on.";
  });
  doc.getElementById("btn-undo")?.addEventListener("click", () => {
    if (!history.length) return;
    rows = history.pop();
    paint();
  });
  doc.getElementById("btn-example")?.addEventListener("click", () => {
    widthEl.value = "5";
    heightEl.value = "5";
    rows = DEFAULT_HEART.slice();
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
    const { width, height } = size();
    rows = emptyGrid(width || 5, height || 5);
    history = [];
    paint();
  });
  paint();
}

if (typeof document !== "undefined" && document.getElementById("maker-grid")) mount(document);
