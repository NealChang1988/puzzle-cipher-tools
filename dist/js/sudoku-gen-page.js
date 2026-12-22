import { sudokuDocument } from "../lib/pdf.js";
import {
  GENERATE_FAILED,
  cellSymbol,
  compactGrid,
  compactSymbols,
  generateSudokus,
} from "../lib/sudoku.js";
import { COPY_FAILED, copyText, downloadBlob, withBusy } from "./ui.js";

const OFFICIAL = "530070000600195000098000060800060003400803001700020006060000280000419005000080079";
const OFFICIAL_ANSWER = "534678912672195348198342567859761423426853791713924856961537284287419635345286179";

function digitsToValues(text) {
  const values = [];
  for (let i = 0; i < text.length; i++) values.push(Number(text.charAt(i)) || 0);
  return values;
}

function readHash() {
  const hash = globalThis.location?.hash || "";
  if (!hash || hash === "#") return null;
  const params = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  if (!params.has("example") && !params.has("seed") && !params.has("size")) return null;
  const difficulty = params.get("difficulty");
  return {
    example: params.get("example") === "1",
    size: params.get("size") === "16" ? 16 : 9,
    difficulty: difficulty === "medium" || difficulty === "hard" ? difficulty : "easy",
    count: params.get("count") || "1",
    seed: params.get("seed") || "",
  };
}

export function mount(doc) {
  const status = doc.getElementById("gen-status");
  const puzzlesEl = doc.getElementById("puzzles");
  const answersEl = doc.getElementById("answers");
  const difficulty = doc.getElementById("difficulty");
  const countInput = doc.getElementById("puzzle-count");
  const seedInput = doc.getElementById("seed");
  let size = 9;
  let current = [];
  let exampleMode = false;

  function setSize(next) {
    size = next === 16 ? 16 : 9;
    doc.getElementById("size-9").setAttribute("aria-pressed", size === 9 ? "true" : "false");
    doc.getElementById("size-16").setAttribute("aria-pressed", size === 16 ? "true" : "false");
  }

  function count() {
    const value = Number(countInput.value);
    if (!Number.isFinite(value)) return 1;
    return Math.min(10, Math.max(1, Math.round(value)));
  }

  function board(values, side) {
    const wrap = doc.createElement("div");
    wrap.setAttribute("class", "gen-board-wrap");
    const grid = doc.createElement("div");
    grid.setAttribute("class", side === 16 ? "gen-board size-16" : "gen-board");
    grid.style.setProperty("--n", String(side));
    const box = side === 16 ? 4 : 3;
    for (let i = 0; i < values.length; i++) {
      const cell = doc.createElement("span");
      const row = (i / side) | 0;
      const col = i % side;
      if (col % box === box - 1) cell.classList.add("box-r");
      if (row % box === box - 1) cell.classList.add("box-b");
      cell.textContent = cellSymbol(side, values[i]);
      grid.append(cell);
    }
    wrap.append(grid);
    return wrap;
  }

  function showSet(items, note) {
    current = items;
    exampleMode = false;
    puzzlesEl.textContent = "";
    answersEl.textContent = "";
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const sheet = doc.createElement("div");
      sheet.setAttribute("class", "gen-sheet");
      sheet.setAttribute("data-puzzle", compactSymbols(item.puzzle, item.size));
      sheet.setAttribute("data-answer", compactSymbols(item.solution, item.size));
      const title = doc.createElement("h3");
      title.textContent = items.length > 1 ? `Puzzle ${i + 1}` : "Puzzle";
      const meta = doc.createElement("p");
      meta.setAttribute("class", "hint");
      meta.textContent = `${item.givens} numbers given.`;
      sheet.append(title, meta, board(item.puzzle, item.size));
      if (item.size === 9) {
        const link = doc.createElement("a");
        const href = `/sudoku-solver/#g=${compactGrid(item.puzzle)}`;
        link.href = href;
        link.setAttribute("href", href);
        link.textContent = "Open in Sudoku Solver";
        sheet.append(link);
      } else {
        const note16 = doc.createElement("p");
        note16.setAttribute("class", "hint");
        note16.textContent = "Solved on this page. A 16 by 16 uses 1\u20139 then A\u2013G and is not sent to the 9 by 9 solver.";
        sheet.append(note16);
      }
      puzzlesEl.append(sheet);

      const answer = doc.createElement("div");
      answer.setAttribute("class", "gen-sheet");
      const answerTitle = doc.createElement("h3");
      answerTitle.textContent = items.length > 1 ? `Answer ${i + 1}` : "Answer";
      answer.append(answerTitle, board(item.solution, item.size));
      answersEl.append(answer);
    }
    answersEl.classList.add("answer-only");
    answersEl.classList.add("print-answer");
    doc.getElementById("btn-answers").querySelector(".btn-label").textContent = "Show answers";
    status.textContent = note;
  }

  function showExample() {
    const puzzle = digitsToValues(OFFICIAL);
    const solution = digitsToValues(OFFICIAL_ANSWER);
    let givens = 0;
    for (let i = 0; i < puzzle.length; i++) if (puzzle[i]) givens++;
    showSet([{ size: 9, puzzle, solution, givens }], "Example 9 by 9 loaded. It has one answer.");
    exampleMode = true;
    setSize(9);
  }

  doc.getElementById("size-9").addEventListener("click", () => setSize(9));
  doc.getElementById("size-16").addEventListener("click", () => setSize(16));

  doc.getElementById("btn-example").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-example"), async () => {
      showExample();
    }),
  );

  doc.getElementById("btn-generate").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-generate"), async () => {
      if (!seedInput.value.trim()) seedInput.value = String(Date.now() % 1000000);
      status.textContent = "Making the puzzles\u2026";
      const made = await generateSudokus({
        size,
        difficulty: difficulty.value,
        count: count(),
        seed: seedInput.value.trim() || 1,
      });
      if (!made.ok) {
        puzzlesEl.textContent = "";
        answersEl.textContent = "";
        current = [];
        status.textContent = made.error || GENERATE_FAILED;
        return;
      }
      countInput.value = String(made.count);
      const label = made.difficulty;
      showSet(
        made.puzzles,
        `Made ${made.count} ${label} ${made.size} by ${made.size} ${made.count === 1 ? "puzzle" : "puzzles"}, seed ${made.seed}. Each one has one answer.`,
      );
    }),
  );

  doc.getElementById("btn-answers").addEventListener("click", () => {
    if (!current.length) {
      status.textContent = "Make a puzzle first, or press Try example.";
      return;
    }
    const hidden = answersEl.classList.toggle("answer-only");
    doc.getElementById("btn-answers").querySelector(".btn-label").textContent = hidden ? "Show answers" : "Hide answers";
    status.textContent = hidden
      ? "Answers are hidden on this screen. Print still puts them on a separate page."
      : "Answers are shown below, separate from the puzzles.";
  });

  doc.getElementById("btn-print").addEventListener("click", () => {
    if (!current.length) {
      status.textContent = "Make a puzzle first, or press Try example.";
      return;
    }
    status.textContent = "The printout has no ads. Answers are on a separate page.";
    globalThis.print?.();
  });

  doc.getElementById("btn-pdf").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-pdf"), async () => {
      if (!current.length) {
        status.textContent = "Make a puzzle first, or press Try example.";
        return;
      }
      const pdf = sudokuDocument(current);
      downloadBlob(doc, "sudoku.pdf", new Blob([pdf], { type: "application/pdf" }));
      status.textContent = "Downloaded sudoku.pdf. The answers are on a later page. There are no ads.";
    }),
  );

  doc.getElementById("btn-share").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-share"), async () => {
      const loc = globalThis.location;
      const params = exampleMode
        ? "example=1"
        : `size=${size}&difficulty=${encodeURIComponent(difficulty.value)}&count=${count()}&seed=${encodeURIComponent(seedInput.value || "")}`;
      const url = `${loc.origin}${loc.pathname}#${params}`;
      const ok = await copyText(url);
      status.textContent = ok
        ? "Copied a link. The puzzle stays in the # part, which is not uploaded."
        : COPY_FAILED;
    }),
  );

  doc.getElementById("btn-clear").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-clear"), async () => {
      current = [];
      exampleMode = false;
      puzzlesEl.textContent = "";
      answersEl.textContent = "";
      setSize(9);
      difficulty.value = "easy";
      countInput.value = "1";
      seedInput.value = "";
      const loc = globalThis.location;
      if (loc && loc.hash && globalThis.history?.replaceState) {
        history.replaceState(null, "", loc.pathname + loc.search);
      }
      status.textContent = "Cleared.";
    }),
  );

  if (doc.getElementById("size-16")?.getAttribute("aria-pressed") === "true") setSize(16);

  const hashed = readHash();
  if (hashed?.example) {
    showExample();
  } else if (hashed && (hashed.seed || hashed.size === 16)) {
    setSize(hashed.size);
    difficulty.value = hashed.difficulty;
    countInput.value = hashed.count;
    seedInput.value = hashed.seed;
    if (hashed.seed) doc.getElementById("btn-generate").click();
  }
}

if (typeof document !== "undefined" && document.getElementById?.("puzzles") && document.getElementById?.("size-9")) {
  mount(document);
}
