import { DEFAULT_CAGES, DEFAULT_SIZE, cageLabel, partitionError, solveMathCage } from "../lib/math-cage.js";
import { copyResult, pageCleared, setDisabled } from "./ext-ui.js";

function cloneCages(list) {
  return list.map((cage) => ({ ...cage, cells: cage.cells.slice() }));
}

export function mount(doc) {
  const sizeEl = doc.getElementById("cage-size");
  const targetEl = doc.getElementById("cage-target");
  const opEl = doc.getElementById("cage-op");
  const grid = doc.getElementById("cage-grid");
  const list = doc.getElementById("cage-list");
  const status = doc.getElementById("cage-status");
  const output = doc.getElementById("cage-output");
  let size = DEFAULT_SIZE;
  const cagesBySize = { 4: cloneCages(DEFAULT_CAGES) };
  let cages = cagesBySize[4];
  let selected = [];
  let last = "";
  let stop = false;

  function visibleCages() {
    const total = size * size;
    return cages.filter((cage) => cage.cells.every((cell) => cell >= 0 && cell < total));
  }

  function invalidate() {
    output.textContent = "";
    last = "";
    status.textContent = "";
    setDisabled(doc, ["btn-copy"], true);
  }

  function paint() {
    grid.textContent = "";
    grid.style.setProperty("--cols", String(size));
    const shown = visibleCages();
    const total = size * size;
    for (let i = 0; i < total; i++) {
      const btn = doc.createElement("button");
      btn.type = "button";
      btn.setAttribute("class", "cage-cell" + (selected.includes(i) ? " picked" : ""));
      const cage = shown.find((item) => item.cells.includes(i));
      btn.textContent = cage && cage.cells[0] === i ? cageLabel(cage) : "";
      btn.setAttribute("aria-label", `Row ${((i / size) | 0) + 1} column ${(i % size) + 1}`);
      btn.addEventListener("click", () => {
        if (selected.includes(i)) selected = selected.filter((n) => n !== i);
        else selected.push(i);
        paint();
      });
      grid.append(btn);
    }
    list.textContent = "";
    for (let i = 0; i < shown.length; i++) {
      const li = doc.createElement("li");
      li.textContent = `${shown[i].cells.map((n) => n + 1).join(", ")} → ${cageLabel(shown[i])}`;
      list.append(li);
    }
  }

  sizeEl.addEventListener("change", () => {
    const n = Number(sizeEl.value);
    if (!Number.isInteger(n) || n < 3 || n > 7) {
      status.textContent = "Use a grid from 3 to 7.";
      return;
    }
    cagesBySize[size] = cages;
    size = n;
    cages = cagesBySize[size] ? cloneCages(cagesBySize[size]) : [];
    cagesBySize[size] = cages;
    selected = [];
    invalidate();
    paint();
    status.textContent = "";
  });
  doc.getElementById("btn-add-cage")?.addEventListener("click", () => {
    const raw = String(targetEl.value || "").trim();
    const op = opEl.value;
    if (!selected.length) {
      status.textContent = "Select adjacent cells first.";
      return;
    }
    if (!raw) {
      status.textContent = "Enter a target number. An empty target is not treated as 0.";
      return;
    }
    const target = Number(raw);
    if (!Number.isFinite(target)) {
      status.textContent = "Enter a target number.";
      return;
    }
    cages = cages.filter((cage) => !cage.cells.some((cell) => selected.includes(cell)));
    cages.push({ cells: selected.slice().sort((a, b) => a - b), op, target });
    cagesBySize[size] = cages;
    selected = [];
    invalidate();
    paint();
    status.textContent = partitionError(visibleCages(), size) || "Cage added.";
  });
  doc.getElementById("btn-del-cage")?.addEventListener("click", () => {
    if (!selected.length) return;
    cages = cages.filter((cage) => !cage.cells.some((cell) => selected.includes(cell)));
    cagesBySize[size] = cages;
    selected = [];
    invalidate();
    paint();
  });
  doc.getElementById("btn-example")?.addEventListener("click", () => {
    size = 4;
    sizeEl.value = "4";
    cages = cloneCages(DEFAULT_CAGES);
    cagesBySize[4] = cages;
    selected = [];
    invalidate();
    paint();
    status.textContent = "";
  });
  doc.getElementById("btn-solve")?.addEventListener("click", () => {
    stop = false;
    const shown = visibleCages();
    const err = partitionError(shown, size);
    if (err) {
      invalidate();
      status.textContent = err;
      if (status.scrollIntoView) status.scrollIntoView({ block: "nearest" });
      return;
    }
    const made = solveMathCage(shown, size, 2);
    if (stop) return;
    if (made.status === "none") {
      status.textContent = "No solution.";
      output.textContent = "";
      last = "";
      if (status.scrollIntoView) status.scrollIntoView({ block: "nearest" });
    } else {
      status.textContent = made.status === "unique" ? "Unique solution." : "Multiple solutions.";
      output.textContent = made.text;
      last = made.text;
    }
    setDisabled(doc, ["btn-copy"], !last);
  });
  doc.getElementById("btn-stop")?.addEventListener("click", () => {
    stop = true;
    status.textContent = "Stopped.";
  });
  doc.getElementById("btn-copy")?.addEventListener("click", () => copyResult(doc, last, status));
  doc.getElementById("btn-clear")?.addEventListener("click", () => {
    cages = [];
    cagesBySize[size] = cages;
    selected = [];
    invalidate();
    paint();
    status.textContent = "Cleared the cages.";
  });
  if (pageCleared(doc)) {
    size = 4;
    sizeEl.value = "4";
    cages = [];
    cagesBySize[4] = cages;
    invalidate();
  }
  paint();
  if (!last) setDisabled(doc, ["btn-copy"], true);
}

if (typeof document !== "undefined" && document.getElementById("cage-grid")) mount(document);
