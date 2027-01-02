import { zebraAnswerPdf, zebraPuzzlePdf } from "../lib/print-pdf.js";
import { BUILTIN, DEFAULT_PUZZLE, checkMarks, solveZebra } from "../lib/zebra.js";
import { copyResult, downloadPdf, pageCleared, setDisabled } from "./ext-ui.js";

function knownItems(puzzle) {
  const set = new Set();
  for (let i = 0; i < puzzle.categories.length; i++) {
    for (let k = 0; k < puzzle.categories[i].items.length; k++) set.add(puzzle.categories[i].items[k]);
  }
  return set;
}

export function parseCustom(text) {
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
  if (categories.length > 5) return { error: "Use 5 categories or fewer." };
  if (clues.length > 30) return { error: "Use 30 clues or fewer." };
  const houses = categories[0].items.length;
  if (houses < 3 || houses > 5) return { error: "Each category needs 3 to 5 items." };
  for (let i = 0; i < categories.length; i++) {
    if (categories[i].items.length !== houses) return { error: "Each category needs one item per house." };
  }
  const puzzle = { houses, categories, clues };
  const names = knownItems(puzzle);
  for (let i = 0; i < clues.length; i++) {
    const clue = clues[i];
    const refs = [clue.item, clue.a, clue.b].filter(Boolean);
    for (let k = 0; k < refs.length; k++) {
      if (!names.has(refs[k])) return { error: `Unknown item "${refs[k]}" in a clue.` };
    }
  }
  return { puzzle, error: "" };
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
  let customDraft = custom ? custom.value : "";
  let customMode = sizeEl.value === "custom";

  function key(a, b) {
    return a < b ? `${a}|${b}` : `${b}|${a}`;
  }

  function currentPuzzle() {
    if (sizeEl.value === "custom") {
      const parsed = parseCustom(custom.value);
      if (parsed.error) return parsed;
      const solved = solveZebra(parsed.puzzle, 2);
      if (solved.status === "none") return { error: "No solution. These custom clues contradict each other or cannot be placed." };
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
        btn.setAttribute("class", "zebra-cell");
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

  function fail(message) {
    status.textContent = message;
    show("", false);
    setDisabled(doc, ["btn-pdf"], true);
    if (status.scrollIntoView) status.scrollIntoView({ block: "nearest" });
  }

  function loadPuzzle(keepMarks) {
    if (custom) customDraft = custom.value;
    const got = currentPuzzle();
    builder.hidden = sizeEl.value !== "custom";
    if (sizeEl.value === "custom") builder.removeAttribute("hidden");
    else builder.setAttribute("hidden", "");
    if (got.error) {
      cluesEl.textContent = "";
      grid.textContent = "";
      fail(got.error);
      return;
    }
    puzzle = got.puzzle;
    if (!keepMarks) {
      marks = {};
      history = [];
    }
    paintClues();
    paintGrid();
    status.textContent = "";
    show("", false);
    setDisabled(doc, ["btn-pdf"], false);
  }

  sizeEl.addEventListener("change", () => {
    customMode = sizeEl.value === "custom";
    loadPuzzle(false);
  });
  custom?.addEventListener("input", () => {
    customDraft = custom.value;
    if (sizeEl.value === "custom") loadPuzzle(false);
  });
  doc.getElementById("btn-undo")?.addEventListener("click", () => {
    if (!history.length) return;
    marks = history.pop();
    paintGrid();
  });
  doc.getElementById("btn-solve")?.addEventListener("click", () => {
    const got = currentPuzzle();
    if (got.error) return fail(got.error);
    const made = solveZebra(puzzle, 2);
    if (made.status === "none") {
      fail("No solution");
      return;
    }
    status.textContent = made.status === "unique" ? "Unique solution." : "Multiple solutions.";
    show(made.text, true);
    if (status.scrollIntoView) status.scrollIntoView({ block: "nearest" });
  });
  doc.getElementById("btn-check")?.addEventListener("click", () => {
    const got = currentPuzzle();
    if (got.error) return fail(got.error);
    const made = solveZebra(puzzle, 2);
    status.textContent = made.status === "unique" ? "The unique answer is shown." : made.status === "none" ? "No solution" : "Multiple solutions.";
    show(made.text || "No solution", made.status !== "none");
    if (status.scrollIntoView) status.scrollIntoView({ block: "nearest" });
  });
  doc.getElementById("btn-check-marks")?.addEventListener("click", () => {
    const got = currentPuzzle();
    if (got.error) return fail(got.error);
    const list = Object.keys(marks).map((k) => {
      const [a, b] = k.split("|");
      return { a, b, value: marks[k] };
    });
    const made = checkMarks(puzzle, list);
    status.textContent = made.ok ? "Marks agree with the unique solution." : made.error;
    if (status.scrollIntoView) status.scrollIntoView({ block: "nearest" });
  });
  doc.getElementById("btn-pdf")?.addEventListener("click", () => {
    const got = currentPuzzle();
    if (got.error) {
      fail(got.error);
      return;
    }
    downloadPdf(doc, "zebra-puzzle.pdf", zebraPuzzlePdf(got.puzzle));
    status.textContent = "Downloaded a blank puzzle PDF with no answer.";
  });
  doc.getElementById("btn-answer-pdf")?.addEventListener("click", () => {
    const made = solveZebra(puzzle, 1);
    downloadPdf(doc, "zebra-answer.pdf", zebraAnswerPdf(puzzle, made.text || "No solution"));
  });
  doc.getElementById("btn-copy")?.addEventListener("click", () => copyResult(doc, last, status));
  doc.getElementById("btn-example")?.addEventListener("click", () => {
    sizeEl.value = "3";
    loadPuzzle(false);
  });
  doc.getElementById("btn-clear")?.addEventListener("click", () => {
    marks = {};
    history = [];
    if (custom) {
      custom.value = "";
      customDraft = "";
    }
    if (customMode || sizeEl.value === "custom" || (builder && !builder.hidden)) {
      customMode = true;
      sizeEl.value = "custom";
      builder.hidden = false;
      builder.removeAttribute("hidden");
      puzzle = { houses: 3, categories: [], clues: [] };
      cluesEl.textContent = "";
      grid.textContent = "";
      fail("Cleared the custom puzzle. Add categories and clues.");
      return;
    }
    paintGrid();
    show("", false);
    setDisabled(doc, ["btn-pdf"], false);
    status.textContent = "Cleared the marks.";
  });
  if (pageCleared(doc)) {
    sizeEl.value = "3";
    if (custom) custom.value = "";
    puzzle = DEFAULT_PUZZLE;
    paintClues();
    paintGrid();
    show("", false);
    setDisabled(doc, ["btn-pdf"], false);
    status.textContent = "";
  } else {
    if (custom && customDraft) custom.value = customDraft;
    loadPuzzle(false);
  }
}

if (typeof document !== "undefined" && document.getElementById("zebra-grid")) mount(document);
