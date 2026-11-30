import { solveWordSearch } from "../lib/wordsearch-solve.js";
import { COPY_FAILED, copyText, withBusy } from "./ui.js";

const EXAMPLE_GRID = ["CATXDOG", "ORANGEQ", "LMPEARZ", "DBANANA", "WOLFRED", "APPLEST", "YHORSEW"].join("\n");
const EXAMPLE_WORDS = ["CAT", "DOG", "ORANGE", "PEAR", "BANANA", "WOLF", "APPLE", "HORSE", "COLD", "RED", "ZEBRA"].join("\n");

function readHash() {
  const hash = globalThis.location?.hash || "";
  if (!hash || hash === "#") return null;
  const params = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  if (!params.has("g") && !params.has("w")) return null;
  return { grid: params.get("g") || "", words: params.get("w") || "" };
}

function pathText(path) {
  let text = "";
  for (let i = 0; i < path.length; i++) {
    if (i) text += ";";
    text += path[i][0] + "," + path[i][1];
  }
  return text;
}

function pathLabel(path) {
  let text = "";
  for (let i = 0; i < path.length; i++) {
    if (i) text += " ";
    text += "(" + path[i][0] + "," + path[i][1] + ")";
  }
  return text;
}

export function mount(doc) {
  const grid = doc.getElementById("ws-solve-grid");
  const words = doc.getElementById("ws-solve-words");
  const results = doc.getElementById("ws-solve-results");
  const status = doc.getElementById("ws-solve-status");
  let summary = "";

  function paint(made) {
    results.textContent = "";
    summary = "";
    if (!made || !made.ok) {
      if (made && made.error) status.textContent = made.error;
      return;
    }
    const board = doc.createElement("div");
    board.setAttribute("class", "solve-board");
    const cells = doc.createElement("div");
    cells.setAttribute("class", "letter-grid");
    cells.style.setProperty("--cols", String(made.rows[0].length));
    const hits = [];
    for (let i = 0; i < made.found.length; i++) {
      const path = made.found[i].path;
      for (let p = 0; p < path.length; p++) hits.push(path[p][0] + "," + path[p][1]);
    }
    for (let r = 0; r < made.rows.length; r++) {
      for (let c = 0; c < made.rows[r].length; c++) {
        const cell = doc.createElement("span");
        cell.textContent = made.rows[r].charAt(c);
        if (hits.indexOf(r + "," + c) !== -1) cell.setAttribute("class", "hit");
        cells.append(cell);
      }
    }
    board.append(cells);
    results.append(board);
    const list = doc.createElement("ul");
    list.setAttribute("id", "ws-found");
    for (let i = 0; i < made.found.length; i++) {
      const item = made.found[i];
      const li = doc.createElement("li");
      li.setAttribute("data-word", item.word);
      li.setAttribute("data-path", pathText(item.path));
      const start = item.path[0];
      li.textContent = `${item.word}: row ${start[0] + 1}, column ${start[1] + 1}, ${item.direction}. Path ${pathLabel(item.path)}`;
      list.append(li);
      if (summary) summary += "\n";
      summary += li.textContent;
    }
    results.append(list);
    const missing = doc.createElement("p");
    missing.setAttribute("id", "ws-missing");
    if (made.missing.length) {
      let names = made.missing[0];
      for (let i = 1; i < made.missing.length; i++) names += ", " + made.missing[i];
      missing.textContent = "Not found: " + names;
      summary += "\n" + missing.textContent;
    } else missing.textContent = "Every word was found.";
    results.append(missing);
    status.textContent = "";
  }

  function run() {
    if (!grid.value.trim() && !words.value.trim()) {
      results.textContent = "";
      summary = "";
      status.textContent = "";
      return;
    }
    paint(solveWordSearch(grid.value, words.value));
  }

  grid.addEventListener("input", () => run());
  words.addEventListener("input", () => run());

  doc.getElementById("btn-example").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-example"), async () => {
      grid.value = EXAMPLE_GRID;
      words.value = EXAMPLE_WORDS;
      run();
      status.textContent = "Example loaded.";
    }),
  );
  doc.getElementById("btn-copy").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-copy"), async () => {
      if (!summary) {
        status.textContent = "There is nothing to copy yet. Paste a grid first.";
        return;
      }
      const ok = await copyText(summary);
      status.textContent = ok ? "Copied." : COPY_FAILED;
    }),
  );
  doc.getElementById("btn-share").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-share"), async () => {
      if (!grid.value.trim()) {
        status.textContent = "Paste a grid first, then press Share link.";
        return;
      }
      const loc = globalThis.location;
      const url = `${loc.origin}${loc.pathname}#g=${encodeURIComponent(grid.value)}&w=${encodeURIComponent(words.value)}`;
      const ok = await copyText(url);
      status.textContent = ok ? "Copied a link. The puzzle is only in the # part, which is not uploaded." : COPY_FAILED;
    }),
  );
  doc.getElementById("btn-clear").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-clear"), async () => {
      grid.value = "";
      words.value = "";
      results.textContent = "";
      summary = "";
      const loc = globalThis.location;
      if (loc && loc.hash && globalThis.history?.replaceState) history.replaceState(null, "", loc.pathname + loc.search);
      status.textContent = "Cleared.";
    }),
  );

  const hashed = readHash();
  if (hashed) {
    grid.value = hashed.grid;
    words.value = hashed.words;
    run();
  }
}

if (typeof document !== "undefined" && document.getElementById?.("ws-solve-grid")) mount(document);
