import {
  AUTOFILL_DEFAULT,
  DEFAULT_SIDE,
  MAX_SIDE,
  MAX_WORDS,
  clueLabel,
  crosswordDocument,
  FILL_WORDS,
  parseEntries,
  placeCrossword,
} from "../lib/crossword-maker.js";
import { COPY_FAILED, copyText, downloadBlob, withBusy } from "./ui.js";

function readHash() {
  const hash = globalThis.location?.hash || "";
  if (!hash || hash === "#") return null;
  const params = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  if (!params.has("example") && !params.has("w")) return null;
  let words = params.get("w") || "";
  try {
    words = decodeURIComponent(words);
  } catch {
    /* keep the raw text */
  }
  return {
    example: params.get("example") === "1",
    words,
    size: params.get("s") || "",
    autofill: params.get("a") === "1",
  };
}

export function mount(doc) {
  const input = doc.getElementById("crossword-words");
  const sizeBox = doc.getElementById("crossword-size");
  const autoBox = doc.getElementById("crossword-autofill");
  const puzzle = doc.getElementById("crossword-puzzle");
  const answers = doc.getElementById("crossword-answers");
  const status = doc.getElementById("crossword-status");
  const left = doc.getElementById("crossword-left");
  autoBox.checked = AUTOFILL_DEFAULT;
  let current = null;

  function side() {
    const value = Number(sizeBox.value);
    if (!Number.isFinite(value)) return DEFAULT_SIDE;
    return Math.max(5, Math.min(MAX_SIDE, value));
  }

  function drawBoard(parent, grid, numbers, showLetters) {
    parent.textContent = "";
    if (!grid || !grid.length) {
      const empty = doc.createElement("p");
      empty.textContent = "Your crossword will show up here.";
      parent.append(empty);
      return;
    }
    const wrap = doc.createElement("div");
    wrap.setAttribute("class", "xw-wrap");
    const board = doc.createElement("div");
    board.setAttribute("class", "xw-board");
    board.style.setProperty("--cols", String(grid[0].length));
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        const cell = doc.createElement("span");
        const ch = grid[r].charAt(c);
        if (ch === "#") cell.setAttribute("class", "xw-square xw-block");
        else {
          cell.setAttribute("class", "xw-square xw-cell");
          if (showLetters) cell.setAttribute("data-letter", ch);
          const num = numbers[r][c];
          if (num) {
            const mark = doc.createElement("i");
            mark.textContent = String(num);
            cell.append(mark);
          }
          if (showLetters) {
            const letter = doc.createElement("span");
            letter.setAttribute("class", "xw-letter");
            letter.textContent = ch;
            cell.append(letter);
          }
        }
        board.append(cell);
      }
    }
    wrap.append(board);
    parent.append(wrap);
  }

  function clueList(title, items, showWord) {
    const block = doc.createElement("div");
    const heading = doc.createElement("h3");
    heading.textContent = title;
    block.append(heading);
    const list = doc.createElement("ol");
    for (let i = 0; i < items.length; i++) {
      const li = doc.createElement("li");
      li.value = items[i].number;
      li.setAttribute("data-word", items[i].word);
      li.setAttribute("data-row", String(items[i].row));
      li.setAttribute("data-col", String(items[i].col));
      const clue = clueLabel(items[i]);
      li.textContent = showWord ? items[i].word + " — " + clue : clue;
      list.append(li);
    }
    block.append(list);
    return block;
  }

  function paint(made) {
    current = made && made.ok ? made : null;
    puzzle.textContent = "";
    answers.textContent = "";
    left.textContent = "";
    if (!current || !current.grid.length) {
      const empty = doc.createElement("p");
      empty.textContent = "Your crossword will show up here.";
      puzzle.append(empty);
      if (current && current.unplaced.length) {
        let names = current.unplaced[0];
        for (let i = 1; i < current.unplaced.length; i++) names += ", " + current.unplaced[i];
        left.textContent = `Not placed: ${names}. Raise Maximum size, shorten the list, or change a word, then press Make crossword again.`;
      }
      return;
    }
    const puzzleTitle = doc.createElement("h2");
    puzzleTitle.textContent = "Crossword";
    puzzle.append(puzzleTitle);
    drawBoard(puzzle, current.grid, current.numbers, false);
    puzzle.append(clueList("Across", current.across, false));
    puzzle.append(clueList("Down", current.down, false));
    const answerTitle = doc.createElement("h2");
    answerTitle.textContent = "Answer";
    answers.append(answerTitle);
    drawBoard(answers, current.grid, current.numbers, true);
    answers.append(clueList("Across", current.across, true));
    answers.append(clueList("Down", current.down, true));
    answers.classList.add("answer-only");
    answers.classList.add("print-answer");
    doc.getElementById("btn-answers").querySelector(".btn-label").textContent = "Show answers";
    if (current.unplaced.length) {
      let names = current.unplaced[0];
      for (let i = 1; i < current.unplaced.length; i++) names += ", " + current.unplaced[i];
      left.textContent = `Not placed: ${names}. Raise Maximum size, shorten the list, or change a word, then press Make crossword again.`;
    }
  }

  function build() {
    const entries = parseEntries(input.value);
    if (!entries.length) {
      paint(null);
      status.textContent = "Type one word per line, or press Try example.";
      return null;
    }
    if (entries.length > MAX_WORDS) {
      paint(null);
      status.textContent = `Use ${MAX_WORDS} words or fewer. Split the list and press Make crossword again.`;
      return null;
    }
    const made = placeCrossword(entries, {
      maxSide: side(),
      autofill: !!autoBox.checked,
      extraWords: autoBox.checked ? FILL_WORDS : [],
    });
    paint(made);
    status.textContent = made.official
      ? "Example. APPLE is across and down."
      : autoBox.checked
        ? "Auto-fill is on. A common word is added only where it crosses a word you typed."
        : "Auto-fill is off. Only your words were placed.";
    return made;
  }

  input.addEventListener("input", () => build());
  sizeBox.addEventListener("change", () => {
    if (input.value.trim()) build();
  });
  autoBox.addEventListener("change", () => {
    if (input.value.trim()) build();
  });

  doc.getElementById("btn-example").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-example"), async () => {
      input.value = "APPLE";
      sizeBox.value = "15";
      autoBox.checked = false;
      build();
    }),
  );
  doc.getElementById("btn-make").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-make"), async () => {
      build();
    }),
  );
  doc.getElementById("btn-answers").addEventListener("click", () => {
    if (!current) {
      status.textContent = "Make a crossword first, or press Try example.";
      return;
    }
    const hidden = answers.classList.toggle("answer-only");
    doc.getElementById("btn-answers").querySelector(".btn-label").textContent = hidden ? "Show answers" : "Hide answers";
    status.textContent = hidden
      ? "Answers are hidden on this screen. Print still puts them on a separate page."
      : "Answers are shown below, separate from the puzzle.";
  });
  doc.getElementById("btn-print").addEventListener("click", () => {
    if (!current) {
      status.textContent = "Make a crossword first, or press Try example.";
      return;
    }
    status.textContent = "The printout has no ads. The puzzle page has no answers. The answer page is next.";
    if (typeof globalThis.print === "function") globalThis.print();
  });
  doc.getElementById("btn-pdf").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-pdf"), async () => {
      if (!current || !current.grid.length) {
        status.textContent = "Make a crossword first, or press Try example.";
        return;
      }
      const pdf = crosswordDocument({ grid: current.grid, across: current.across, down: current.down });
      downloadBlob(doc, "crossword.pdf", new Blob([pdf], { type: "application/pdf" }));
      status.textContent = "Downloaded crossword.pdf. Page 1 is the puzzle with no answers. The answer page is separate. There are no ads.";
    }),
  );
  doc.getElementById("btn-share").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-share"), async () => {
      if (!input.value.trim()) {
        status.textContent = "Type some words first, then press Share link.";
        return;
      }
      const loc = globalThis.location;
      const official = input.value.trim().toUpperCase() === "APPLE" && !autoBox.checked;
      const params = official
        ? "example=1"
        : `w=${encodeURIComponent(input.value)}&s=${encodeURIComponent(sizeBox.value)}&a=${autoBox.checked ? "1" : "0"}`;
      const url = `${loc.origin}${loc.pathname}#${params}`;
      const ok = await copyText(url);
      status.textContent = ok ? "Copied a link. The words are only in the # part, which is not uploaded." : COPY_FAILED;
    }),
  );
  doc.getElementById("btn-clear").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-clear"), async () => {
      input.value = "";
      sizeBox.value = "15";
      autoBox.checked = false;
      current = null;
      paint(null);
      const loc = globalThis.location;
      if (loc && loc.hash && globalThis.history?.replaceState) history.replaceState(null, "", loc.pathname + loc.search);
      status.textContent = "Cleared.";
    }),
  );

  const hashed = readHash();
  if (hashed?.example) {
    input.value = "APPLE";
    autoBox.checked = false;
    build();
  } else if (hashed?.words) {
    input.value = hashed.words;
    if (hashed.size) sizeBox.value = hashed.size;
    autoBox.checked = hashed.autofill;
    build();
  }
}

if (typeof document !== "undefined" && document.getElementById?.("crossword-words")) mount(document);
