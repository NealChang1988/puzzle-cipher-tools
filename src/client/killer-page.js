import {
  MULTI,
  NONE,
  OFFICIAL_CAGES,
  TIMEOUT,
  digitsOf,
  formatCages,
  parseCages,
  parseGivens,
  solveKiller,
} from "../lib/killer.js";
import { COPY_FAILED, copyText, withBusy } from "./ui.js";

const LIMIT_MS = 2000;

function readHash() {
  const hash = globalThis.location?.hash || "";
  if (!hash || hash === "#") return null;
  const params = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  if (!params.has("example") && !params.has("c") && !params.has("g")) return null;
  let cages = params.get("c") || "";
  try {
    cages = decodeURIComponent(cages);
  } catch {
    /* keep the raw text */
  }
  return { example: params.get("example") === "1", cages, givens: params.get("g") || "" };
}

export function mount(doc) {
  const cagesInput = doc.getElementById("killer-cages");
  const givensInput = doc.getElementById("killer-givens");
  const status = doc.getElementById("killer-status");
  const solution = doc.getElementById("killer-solution");
  const sumInput = doc.getElementById("killer-sum");
  const values = [];
  const given = [];
  const solved = [];
  const picked = [];
  for (let i = 0; i < 81; i++) {
    values.push(0);
    given.push(false);
    solved.push(false);
    picked.push(false);
  }
  let mode = "draw";
  let selected = 0;
  let cageAt = [];
  for (let i = 0; i < 81; i++) cageAt.push(-1);

  function paint() {
    for (let i = 0; i < 81; i++) {
      const cell = doc.getElementById("kcell-" + i);
      cell.textContent = values[i] ? String(values[i]) : "";
      cell.classList.toggle("given", given[i]);
      cell.classList.toggle("solved", solved[i]);
      cell.classList.toggle("picked", picked[i]);
      cell.classList.toggle("selected", mode === "digit" && selected === i);
      const cage = cageAt[i];
      if (cage >= 0) cell.setAttribute("data-cage", String(cage));
      else cell.removeAttribute("data-cage");
    }
  }

  function readGivensArray() {
    const parsed = parseGivens(givensInput.value);
    if (!parsed.ok) return parsed;
    for (let i = 0; i < 81; i++) {
      if (given[i]) parsed.values[i] = values[i];
    }
    return parsed;
  }

  function syncGivensBox() {
    let text = "";
    let any = false;
    for (let i = 0; i < 81; i++) {
      const digit = given[i] ? values[i] : 0;
      if (digit) any = true;
      text += String(digit);
    }
    givensInput.value = any ? text : "";
  }

  function applyCages(text) {
    const parsed = parseCages(text);
    for (let i = 0; i < 81; i++) cageAt[i] = -1;
    if (!parsed.ok) return parsed;
    for (let c = 0; c < parsed.cages.length; c++) {
      const cells = parsed.cages[c].cells;
      for (let k = 0; k < cells.length; k++) cageAt[cells[k]] = c;
    }
    return parsed;
  }

  function showResult(result) {
    for (let i = 0; i < 81; i++) solved[i] = false;
    if (result.status === "invalid") {
      solution.textContent = "";
      status.textContent = result.error || BAD_CAGES;
      paint();
      return;
    }
    if (result.status === "timeout") {
      solution.textContent = "";
      status.textContent = TIMEOUT;
      paint();
      return;
    }
    if (result.status === "none") {
      solution.textContent = "";
      status.textContent = NONE;
      paint();
      return;
    }
    if (result.status === "multiple") {
      solution.textContent = "";
      status.textContent = MULTI;
      paint();
      return;
    }
    const answer = result.solutions[0];
    for (let i = 0; i < 81; i++) {
      values[i] = answer[i];
      solved[i] = !given[i];
    }
    const digits = digitsOf(answer);
    solution.textContent = digits;
    status.textContent = "One solution.";
    paint();
  }

  function solveNow() {
    const cages = applyCages(cagesInput.value);
    if (!cages.ok) {
      showResult({ status: "invalid", error: cages.error });
      return;
    }
    const givens = readGivensArray();
    if (!givens.ok) {
      showResult({ status: "invalid", error: givens.error });
      return;
    }
    const result = solveKiller(cages.cages, givens.values, { limit: 2, deadline: Date.now() + LIMIT_MS });
    showResult(result);
  }

  cagesInput.addEventListener("input", () => {
    applyCages(cagesInput.value);
    paint();
  });

  function setMode(next) {
    mode = next;
    doc.getElementById("mode-draw").setAttribute("aria-pressed", mode === "draw" ? "true" : "false");
    doc.getElementById("mode-digit").setAttribute("aria-pressed", mode === "digit" ? "true" : "false");
    paint();
  }
  doc.getElementById("mode-draw").addEventListener("click", () => setMode("draw"));
  doc.getElementById("mode-digit").addEventListener("click", () => setMode("digit"));

  for (let i = 0; i < 81; i++) {
    doc.getElementById("kcell-" + i).addEventListener("click", () => {
      if (mode === "draw") {
        picked[i] = !picked[i];
        paint();
        return;
      }
      selected = i;
      paint();
    });
  }

  function writeDigit(digit) {
    values[selected] = digit;
    given[selected] = digit !== 0;
    solved[selected] = false;
    syncGivensBox();
    paint();
  }
  for (let n = 0; n <= 9; n++) {
    doc.getElementById("knum-" + n).addEventListener("click", () => {
      setMode("digit");
      writeDigit(n);
    });
  }

  doc.getElementById("btn-add").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-add"), async () => {
      const cells = [];
      for (let i = 0; i < 81; i++) if (picked[i]) cells.push(i);
      if (!cells.length) {
        status.textContent = "Draw a cage first: press Draw cage, tap the cells, then press Add cage.";
        return;
      }
      const sum = Number(sumInput.value);
      if (sum !== (sum | 0) || sum < 1) {
        status.textContent = "Type the cage sum, a whole number, then press Add cage.";
        return;
      }
      let line = sum + ": " + cells[0];
      for (let i = 1; i < cells.length; i++) line += " " + cells[i];
      const current = cagesInput.value.trim();
      cagesInput.value = current ? current + "\n" + line : line;
      for (let i = 0; i < 81; i++) picked[i] = false;
      applyCages(cagesInput.value);
      status.textContent = "Cage added. Press Solve when the cages cover the whole grid.";
      paint();
    }),
  );

  doc.getElementById("btn-example").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-example"), async () => {
      cagesInput.value = formatCages(OFFICIAL_CAGES);
      givensInput.value = "";
      for (let i = 0; i < 81; i++) {
        values[i] = 0;
        given[i] = false;
        solved[i] = false;
        picked[i] = false;
      }
      solveNow();
      status.textContent = "Example loaded. " + status.textContent;
    }),
  );

  doc.getElementById("btn-solve").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-solve"), async () => {
      solveNow();
    }),
  );

  doc.getElementById("btn-hint").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-hint"), async () => {
      const cages = applyCages(cagesInput.value);
      if (!cages.ok) {
        status.textContent = cages.error;
        solution.textContent = "";
        return;
      }
      const givens = readGivensArray();
      if (!givens.ok) {
        status.textContent = givens.error;
        return;
      }
      const result = solveKiller(cages.cages, givens.values, { limit: 2, deadline: Date.now() + LIMIT_MS });
      if (result.status === "timeout") {
        status.textContent = TIMEOUT;
        return;
      }
      if (result.status !== "unique") {
        status.textContent = result.status === "multiple" ? MULTI + " A hint needs one solution. Add a known digit and press Hint again." : NONE;
        solution.textContent = "";
        return;
      }
      const answer = result.solutions[0];
      let index = -1;
      for (let i = 0; i < 81; i++) {
        if (!givens.values[i]) {
          index = i;
          break;
        }
      }
      if (index < 0) {
        status.textContent = "Every cell already has a digit.";
        return;
      }
      values[index] = answer[index];
      given[index] = true;
      solved[index] = false;
      syncGivensBox();
      paint();
      const row = ((index / 9) | 0) + 1;
      const col = (index % 9) + 1;
      status.textContent = `Row ${row}, column ${col} is ${answer[index]}. That digit is safe because these cages have one solution.`;
    }),
  );

  doc.getElementById("btn-share").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-share"), async () => {
      if (!cagesInput.value.trim()) {
        status.textContent = "Enter the cages first, then press Share link.";
        return;
      }
      const loc = globalThis.location;
      const official = cagesInput.value.trim() === formatCages(OFFICIAL_CAGES) && !givensInput.value.trim();
      const params = official
        ? "example=1"
        : `c=${encodeURIComponent(cagesInput.value)}&g=${encodeURIComponent(givensInput.value)}`;
      const url = `${loc.origin}${loc.pathname}#${params}`;
      const ok = await copyText(url);
      status.textContent = ok ? "Copied a link. The puzzle is only in the # part, which is not uploaded." : COPY_FAILED;
    }),
  );

  doc.getElementById("btn-clear").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-clear"), async () => {
      cagesInput.value = "";
      givensInput.value = "";
      sumInput.value = "10";
      for (let i = 0; i < 81; i++) {
        values[i] = 0;
        given[i] = false;
        solved[i] = false;
        picked[i] = false;
        cageAt[i] = -1;
      }
      solution.textContent = "";
      setMode("draw");
      paint();
      const loc = globalThis.location;
      if (loc && loc.hash && globalThis.history?.replaceState) history.replaceState(null, "", loc.pathname + loc.search);
      status.textContent = "Cleared.";
    }),
  );

  const hashed = readHash();
  if (hashed?.example) {
    cagesInput.value = formatCages(OFFICIAL_CAGES);
    solveNow();
  } else if (hashed && (hashed.cages || hashed.givens)) {
    cagesInput.value = hashed.cages;
    givensInput.value = hashed.givens;
    const parsed = parseGivens(hashed.givens);
    if (parsed.ok) {
      for (let i = 0; i < 81; i++) {
        values[i] = parsed.values[i];
        given[i] = parsed.values[i] !== 0;
      }
    }
    solveNow();
  } else paint();
}

if (typeof document !== "undefined" && document.getElementById?.("killer-cages")) mount(document);
