import { zebraAnswerPdf, zebraPuzzlePdf } from "../lib/print-pdf.js";
import { BUILTIN, DEFAULT_PUZZLE, checkMarks, solveZebra } from "../lib/zebra.js";
import { copyResult, downloadPdf, setDisabled } from "./ext-ui.js";

function parseCustom(text) {
  const lines = String(text || "")
    .split(/\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const categories = [];
  const clues = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const cat = line.match(/^([^:]+):\s*(.+)$/);
    if (cat && !/\b(at|same|diff|left|next)\b/i.test(line)) {
      categories.push({
        name: cat[1].trim(),
        items: cat[2].split(",").map((item) => item.trim()).filter(Boolean),
      });
      continue;
    }
    let m = line.match(/^(.+?)\s+at\s+(\d+)$/i);
    if (m) {
      clues.push({ type: "at", item: m[1].trim(), pos: Number(m[2]), text: line });
      continue;
    }
    m = line.match(/^(.+?)\s+same\s+(.+)$/i);
    if (m) {
      clues.push({ type: "same", a: m[1].trim(), b: m[2].trim(), text: line });
      continue;
    }
    m = line.match(/^(.+?)\s+diff\s+(.+)$/i);
    if (m) {
      clues.push({ type: "diff", a: m[1].trim(), b: m[2].trim(), text: line });
      continue;
    }
    m = line.match(/^(.+?)\s+left\s+(.+)$/i);
    if (m) {
      clues.push({ type: "left", a: m[1].trim(), b: m[2].trim(), text: line });
      continue;
    }
    m = line.match(/^(.+?)\s+next\s+(.+)$/i);
    if (m) {
      clues.push({ type: "next", a: m[1].trim(), b: m[2].trim(), text: line });
      continue;
    }
    return { error: `Could not read this line: ${line}` };
  }
  if (!categories.length) return { error: "Add at least one category line." };
  const houses = categories[0].items.length;
  return { puzzle: { houses, categories, clues }, error: "" };
}

export function mount(doc) {
  const sizeEl = doc.getElementById("zebra-size");
  const cluesEl = doc.getElementById("zebra-clues");
  const grid = doc.getElementById("zebra-grid");
  const builder = doc.getElementById("zebra-builder");
  const custom = doc.getElementById("zebra-custom");
  const status = doc.getElementById("zebra-status");
  const output = doc.getElementById("zebra-output");
  let puzzle = DEFAULT_PUZZLE;
  let marks = {};
  let history = [];
  let last = "";

  function key(a, b) {
    return a < b ? `${a}|${b}` : `${b}|${a}`;
  }

  function currentPuzzle() {
    if (sizeEl.value === "custom") {
      const parsed = parseCustom(custom.value);
      if (parsed.error) return parsed;
      return { puzzle: parsed.puzzle };
    }
    return { puzzle: BUILTIN[Number(sizeEl.value)] || DEFAULT_PUZZLE };
  }

  function paintClues() {
    cluesEl.textContent = "";
    for (let i = 0; i < puzzle.clues.length; i++) {
      const li = doc.createElement("li");
      li.textContent = puzzle.clues[i].text;
      cluesEl.append(li);
    }
  }

  function items() {
    const list = [];
    for (let c = 0; c < puzzle.categories.length; c++) {
      for (let i = 0; i < puzzle.categories[c].items.length; i++) list.push(puzzle.categories[c].items[i]);
    }
    return list;
  }

  function paintGrid() {
    grid.textContent = "";
    const names = items();
    grid.style.setProperty("--cols", String(names.length + 1));
    const corner = doc.createElement("span");
    corner.className = "zebra-head";
    grid.append(corner);
    for (let c = 0; c < names.length; c++) {
      const head = doc.createElement("span");
      head.className = "zebra-head";
      head.textContent = names[c];
      grid.append(head);
    }
    for (let r = 0; r < names.length; r++) {
      const side = doc.createElement("span");
      side.className = "zebra-head";
      side.textContent = names[r];
      grid.append(side);
      for (let c = 0; c < names.length; c++) {
        if (c <= r) {
          const blank = doc.createElement("span");
          blank.className = "zebra-skip";
          grid.append(blank);
          continue;
        }
        const btn = doc.createElement("button");
        btn.type = "button";
        btn.className = "zebra-cell";
        const k = key(names[r], names[c]);
        const value = marks[k] || "";
        btn.textContent = value === "yes" ? "✓" : value === "no" ? "×" : "";
        btn.setAttribute("aria-label", `${names[r]} and ${names[c]}`);
        btn.addEventListener("click", () => cycle(k, names[r], names[c]));
        grid.append(btn);
      }
    }
  }

  function cycle(k, a, b) {
    history.push({ ...marks });
    const cur = marks[k] || "";
    const next = cur === "" ? "no" : cur === "no" ? "yes" : "";
    if (!next) delete marks[k];
    else marks[k] = next;
    if (next === "yes") {
      const names = items();
      for (let i = 0; i < names.length; i++) {
        if (names[i] !== a && names[i] !== b) {
          marks[key(a, names[i])] = "no";
          marks[key(b, names[i])] = "no";
        }
      }
    }
    paintGrid();
  }

  function show(text, ok) {
    output.textContent = text;
    last = ok ? text : "";
    setDisabled(doc, ["btn-copy", "btn-answer-pdf"], !ok);
  }

  function loadPuzzle() {
    const got = currentPuzzle();
    if (got.error) {
      status.textContent = got.error;
      return;
    }
    puzzle = got.puzzle;
    marks = {};
    history = [];
    builder.hidden = sizeEl.value !== "custom";
    if (sizeEl.value === "custom") builder.removeAttribute("hidden");
    else builder.setAttribute("hidden", "");
    paintClues();
    paintGrid();
    status.textContent = "";
    show("", false);
  }

  sizeEl.addEventListener("change", loadPuzzle);
  custom?.addEventListener("input", () => {
    if (sizeEl.value === "custom") loadPuzzle();
  });
  doc.getElementById("btn-undo")?.addEventListener("click", () => {
    if (!history.length) return;
    marks = history.pop();
    paintGrid();
  });
  doc.getElementById("btn-solve")?.addEventListener("click", () => {
    const made = solveZebra(puzzle, 2);
    if (made.status === "none") {
      status.textContent = "No solution";
      show("No solution", true);
      return;
    }
    status.textContent = made.status === "unique" ? "Unique solution." : "Multiple solutions.";
    show(made.text, true);
  });
  doc.getElementById("btn-check")?.addEventListener("click", () => {
    const made = solveZebra(puzzle, 2);
    status.textContent = made.status === "unique" ? "The unique answer is shown." : made.status === "none" ? "No solution" : "Multiple solutions.";
    show(made.text || "No solution", true);
  });
  doc.getElementById("btn-check-marks")?.addEventListener("click", () => {
    const list = Object.keys(marks).map((k) => {
      const [a, b] = k.split("|");
      return { a, b, value: marks[k] };
    });
    const made = checkMarks(puzzle, list);
    status.textContent = made.ok ? "Marks agree with the unique solution." : made.error;
  });
  doc.getElementById("btn-pdf")?.addEventListener("click", () => {
    downloadPdf(doc, "zebra-puzzle.pdf", zebraPuzzlePdf(puzzle));
    status.textContent = "Downloaded a blank puzzle PDF with no answer.";
  });
  doc.getElementById("btn-answer-pdf")?.addEventListener("click", () => {
    const made = solveZebra(puzzle, 1);
    downloadPdf(doc, "zebra-answer.pdf", zebraAnswerPdf(puzzle, made.text || "No solution"));
  });
  doc.getElementById("btn-copy")?.addEventListener("click", () => copyResult(doc, last, status));
  doc.getElementById("btn-example")?.addEventListener("click", () => {
    sizeEl.value = "3";
    loadPuzzle();
  });
  doc.getElementById("btn-clear")?.addEventListener("click", () => {
    marks = {};
    paintGrid();
    show("", false);
    status.textContent = "Cleared the marks.";
  });
  loadPuzzle();
}

if (typeof document !== "undefined" && document.getElementById("zebra-grid")) mount(document);
