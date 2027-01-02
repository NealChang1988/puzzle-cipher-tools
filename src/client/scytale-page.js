import { MAX_CHARS, scytaleDecode, scytaleEncode, scytaleTryAll } from "../lib/scytale.js";
import { copyResult, intValue, setDisabled } from "./ext-ui.js";

const EXAMPLE = "ATTACKATDAWN";

export function mount(doc) {
  const input = doc.getElementById("scytale-input");
  const output = doc.getElementById("scytale-output");
  const colsEl = doc.getElementById("scytale-cols");
  const padEl = doc.getElementById("scytale-pad");
  const grid = doc.getElementById("scytale-grid");
  const note = doc.getElementById("scytale-note");
  const status = doc.getElementById("scytale-status");
  const allBox = doc.getElementById("scytale-all");
  let mode = "encode";
  let last = "";

  function fail(message) {
    output.value = "";
    last = "";
    grid.textContent = "";
    note.textContent = "";
    status.textContent = message;
    allBox.hidden = true;
    setDisabled(doc, ["btn-copy"], true);
    if (status.scrollIntoView) status.scrollIntoView({ block: "nearest" });
  }

  function paintGrid(rows) {
    grid.textContent = "";
    if (!rows || !rows.length) return;
    const table = doc.createElement("table");
    table.className = "letter-grid";
    for (let r = 0; r < rows.length; r++) {
      const tr = doc.createElement("tr");
      for (let c = 0; c < rows[r].length; c++) {
        const td = doc.createElement("td");
        td.textContent = rows[r].charAt(c);
        tr.append(td);
      }
      table.append(tr);
    }
    grid.append(table);
  }

  function render() {
    const text = input.value;
    if ([...text].length > MAX_CHARS) return fail("Use 1,000 characters or fewer.");
    const cols = intValue(colsEl, 2, 20);
    if (cols == null) return fail("Use 2 to 20 letters per row.");
    if (mode === "encode") {
      const pad = String(padEl.value || "").trim();
      const made = scytaleEncode(text, cols, pad);
      if (!made.ok) return fail(made.error);
      output.value = made.output;
      last = made.output;
      paintGrid(made.rows);
      note.textContent = made.note || "";
      status.textContent = "";
      allBox.hidden = true;
      setDisabled(doc, ["btn-copy"], false);
      return;
    }
    const made = scytaleDecode(text, cols);
    if (!made.ok) return fail(made.error);
    output.value = made.output;
    last = made.output;
    paintGrid(made.rows);
    note.textContent = made.note || "";
    status.textContent = "";
    setDisabled(doc, ["btn-copy"], false);
  }

  function setMode(next) {
    mode = next;
    doc.getElementById("mode-encode").setAttribute("aria-pressed", mode === "encode" ? "true" : "false");
    doc.getElementById("mode-decode").setAttribute("aria-pressed", mode === "decode" ? "true" : "false");
    render();
  }

  input.addEventListener("input", render);
  colsEl.addEventListener("input", render);
  padEl.addEventListener("input", render);
  doc.getElementById("mode-encode").addEventListener("click", () => setMode("encode"));
  doc.getElementById("mode-decode").addEventListener("click", () => setMode("decode"));
  doc.getElementById("btn-example")?.addEventListener("click", () => {
    input.value = EXAMPLE;
    colsEl.value = "4";
    padEl.value = "X";
    setMode("encode");
  });
  doc.getElementById("btn-swap")?.addEventListener("click", () => {
    if (!output.value) return;
    input.value = output.value;
    setMode(mode === "encode" ? "decode" : "encode");
  });
  doc.getElementById("btn-all")?.addEventListener("click", () => {
    const made = scytaleTryAll(input.value);
    if (!made.ok) return fail(made.error);
    allBox.hidden = false;
    allBox.removeAttribute("hidden");
    allBox.textContent = made.rows
      .map((row) => (row.ok ? `${row.cols}: ${row.output}` : `${row.cols}: ${row.error}`))
      .join("\n");
    status.textContent = "Listed every column count from 2 to 20.";
  });
  doc.getElementById("btn-play")?.addEventListener("click", () => {
    status.textContent = mode === "encode" ? "Wrote rows, then read columns." : "Filled columns, then read rows.";
  });
  doc.getElementById("btn-copy")?.addEventListener("click", () => copyResult(doc, last, status));
  doc.getElementById("btn-clear")?.addEventListener("click", () => {
    input.value = "";
    fail("Type a message to wrap.");
  });
  render();
}

if (typeof document !== "undefined" && document.getElementById("scytale-input")) mount(document);
