import { DEFAULT_CAGES, DEFAULT_SIZE, cageLabel, partitionError, solveMathCage } from "../lib/math-cage.js";
import { copyResult, setDisabled } from "./ext-ui.js";

export function mount(doc) {
  const sizeEl = doc.getElementById("cage-size");
  const targetEl = doc.getElementById("cage-target");
  const opEl = doc.getElementById("cage-op");
  const grid = doc.getElementById("cage-grid");
  const list = doc.getElementById("cage-list");
  const status = doc.getElementById("cage-status");
  const output = doc.getElementById("cage-output");
  let size = DEFAULT_SIZE;
  let cages = DEFAULT_CAGES.map((cage) => ({ ...cage, cells: cage.cells.slice() }));
  let selected = [];
  let last = "";
  let stop = false;

  function paint() {
    grid.textContent = "";
    grid.style.setProperty("--cols", String(size));
    const total = size * size;
    for (let i = 0; i < total; i++) {
      const btn = doc.createElement("button");
      btn.type = "button";
      btn.className = "cage-cell" + (selected.includes(i) ? " picked" : "");
      const cage = cages.find((item) => item.cells.includes(i));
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
    for (let i = 0; i < cages.length; i++) {
      const li = doc.createElement("li");
      li.textContent = `${cages[i].cells.map((n) => n + 1).join(", ")} → ${cageLabel(cages[i])}`;
      list.append(li);
    }
  }

  sizeEl.addEventListener("change", () => {
    const n = Number(sizeEl.value);
    if (!Number.isInteger(n) || n < 3 || n > 7) {
      status.textContent = "Use a grid from 3 to 7.";
      return;
    }
    size = n;
    cages = [];
    selected = [];
    output.textContent = "";
    last = "";
    paint();
  });
  doc.getElementById("btn-add-cage")?.addEventListener("click", () => {
    const target = Number(targetEl.value);
    const op = opEl.value;
    if (!selected.length) {
      status.textContent = "Select adjacent cells first.";
      return;
    }
    if (!Number.isFinite(target)) {
      status.textContent = "Enter a target number.";
      return;
    }
    cages = cages.filter((cage) => !cage.cells.some((cell) => selected.includes(cell)));
    cages.push({ cells: selected.slice().sort((a, b) => a - b), op, target });
    selected = [];
    paint();
    status.textContent = partitionError(cages, size) || "Cage added.";
  });
  doc.getElementById("btn-del-cage")?.addEventListener("click", () => {
    if (!selected.length) return;
    cages = cages.filter((cage) => !cage.cells.some((cell) => selected.includes(cell)));
    selected = [];
    paint();
  });
  doc.getElementById("btn-example")?.addEventListener("click", () => {
    size = 4;
    sizeEl.value = "4";
    cages = DEFAULT_CAGES.map((cage) => ({ ...cage, cells: cage.cells.slice() }));
    selected = [];
    paint();
    status.textContent = "";
  });
  doc.getElementById("btn-solve")?.addEventListener("click", () => {
    stop = false;
    const err = partitionError(cages, size);
    if (err) {
      status.textContent = err;
      output.textContent = "";
      last = "";
      setDisabled(doc, ["btn-copy"], true);
      return;
    }
    const made = solveMathCage(cages, size, 2);
    if (stop) return;
    if (made.status === "none") {
      status.textContent = "No solution";
      output.textContent = "No solution";
      last = "No solution";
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
    selected = [];
    output.textContent = "";
    last = "";
    paint();
    status.textContent = "Cleared the cages.";
    setDisabled(doc, ["btn-copy"], true);
  });
  paint();
}

if (typeof document !== "undefined" && document.getElementById("cage-grid")) mount(document);
