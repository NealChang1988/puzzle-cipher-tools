import { scrambleDocument, makeSheet, pickCommonWords, sheetLines, MAX_COMMON } from "../lib/scramble.js";
import { WORD_LIST_LOAD_ERROR, loadWordIndex } from "../lib/wordlist.js";
import { COPY_FAILED, copyText, downloadBlob, withBusy } from "./ui.js";

const LOAD_ERROR = WORD_LIST_LOAD_ERROR.replace("Find words", "Fill from common words");

function readHash() {
  const hash = globalThis.location?.hash || "";
  if (!hash || hash === "#") return null;
  const params = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  if (!params.has("example") && !params.has("w") && !params.has("seed")) return null;
  return {
    example: params.get("example") === "1",
    words: params.get("w") || "",
    seed: params.get("seed") || "1",
    hint: params.get("hint") === "1",
    count: params.get("count") || "",
  };
}

function seedValue(doc) {
  const value = Number(doc.getElementById("scramble-seed").value);
  return Number.isFinite(value) && value !== 0 ? value : 1;
}

function countValue(doc) {
  const value = Number(doc.getElementById("scramble-count").value);
  if (!Number.isFinite(value) || value < 1) return { ok: false, error: "Use at least 1 common word." };
  if (value > MAX_COMMON) {
    return { ok: false, error: `Use ${MAX_COMMON} common words or fewer. Lower Common words and press Fill from common words again.` };
  }
  return { ok: true, count: value };
}

export function mount(doc) {
  const input = doc.getElementById("scramble-words");
  const puzzle = doc.getElementById("scramble-puzzle");
  const answers = doc.getElementById("scramble-answers");
  const status = doc.getElementById("scramble-status");
  const hintBox = doc.getElementById("scramble-hint");
  let index = null;
  let rows = [];

  function hintOn() {
    return !!hintBox.checked;
  }

  function paint(made) {
    puzzle.textContent = "";
    answers.textContent = "";
    rows = [];
    if (!made || !made.ok) {
      if (made && made.error) status.textContent = made.error;
      const empty = doc.createElement("p");
      empty.textContent = "Your worksheet will show up here.";
      puzzle.append(empty);
      return;
    }
    rows = made.rows;
    const hint = hintOn();
    const puzzleList = doc.createElement("ol");
    puzzleList.setAttribute("class", "scramble-sheet");
    const puzzleLines = sheetLines(rows, { hint, answers: false });
    for (let i = 0; i < rows.length; i++) {
      const li = doc.createElement("li");
      li.setAttribute("data-scramble", rows[i].scramble);
      if (rows[i].note) li.setAttribute("data-note", "1");
      li.textContent = puzzleLines[i].replace(/^\d+\. /, "");
      puzzleList.append(li);
    }
    const title = doc.createElement("h2");
    title.textContent = "Letter scramble";
    puzzle.append(title, puzzleList);

    const answerList = doc.createElement("ol");
    answerList.setAttribute("class", "scramble-sheet");
    const answerLines = sheetLines(rows, { answers: true });
    for (let i = 0; i < rows.length; i++) {
      const li = doc.createElement("li");
      li.setAttribute("data-word", rows[i].word);
      li.setAttribute("data-scramble", rows[i].scramble);
      li.textContent = answerLines[i].replace(/^\d+\. /, "");
      answerList.append(li);
    }
    const answerTitle = doc.createElement("h2");
    answerTitle.textContent = "Answer";
    answers.append(answerTitle, answerList);
    answers.classList.add("answer-only");
    answers.classList.add("print-answer");
    doc.getElementById("btn-answers").querySelector(".btn-label").textContent = "Show answers";
  }

  function renderCustom() {
    const made = makeSheet(input.value, { seed: seedValue(doc) });
    paint(made);
    if (made.ok) status.textContent = made.official ? "Example loaded." : `${made.rows.length} words. Seed ${made.seed}.`;
  }

  input.addEventListener("input", () => renderCustom());
  doc.getElementById("scramble-seed").addEventListener("input", () => {
    if (input.value.trim()) renderCustom();
  });
  hintBox.addEventListener("change", () => {
    if (rows.length) paint({ ok: true, rows, official: false, seed: seedValue(doc) });
  });

  doc.getElementById("btn-example").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-example"), async () => {
      input.value = "APPLE\nBANANA\nORANGE";
      renderCustom();
    }),
  );

  doc.getElementById("btn-common").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-common"), async () => {
      const count = countValue(doc);
      if (!count.ok) {
        status.textContent = count.error;
        return;
      }
      try {
        if (!index) index = await loadWordIndex();
      } catch {
        status.textContent = LOAD_ERROR;
        return;
      }
      const words = pickCommonWords(index, count.count, seedValue(doc));
      if (!words.length) {
        status.textContent = "No common words were ready. Press Fill from common words again.";
        return;
      }
      let text = words[0];
      for (let i = 1; i < words.length; i++) text += "\n" + words[i];
      input.value = text;
      renderCustom();
    }),
  );

  doc.getElementById("btn-answers").addEventListener("click", () => {
    if (!rows.length) {
      status.textContent = "Make a sheet first, or press Try example.";
      return;
    }
    const hidden = answers.classList.toggle("answer-only");
    doc.getElementById("btn-answers").querySelector(".btn-label").textContent = hidden ? "Show answers" : "Hide answers";
    status.textContent = hidden
      ? "Answers are hidden on this screen. Print still puts them on a separate page."
      : "Answers are shown below, separate from the puzzle.";
  });

  doc.getElementById("btn-print").addEventListener("click", () => {
    if (!rows.length) {
      status.textContent = "Make a sheet first, or press Try example.";
      return;
    }
    status.textContent = "The printout has no ads. The puzzle is first and the answers are on a separate page.";
    if (typeof globalThis.print === "function") globalThis.print();
  });

  doc.getElementById("btn-pdf").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-pdf"), async () => {
      if (!rows.length) {
        status.textContent = "Make a sheet first, or press Try example.";
        return;
      }
      const pdf = scrambleDocument(rows, { hint: hintOn() });
      downloadBlob(doc, "word-scramble.pdf", new Blob([pdf], { type: "application/pdf" }));
      status.textContent = "Downloaded word-scramble.pdf. The puzzle is page 1 and the answers are on a separate page. There are no ads.";
    }),
  );

  doc.getElementById("btn-share").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-share"), async () => {
      if (!input.value.trim()) {
        status.textContent = "Type some words first, then press Share link.";
        return;
      }
      const loc = globalThis.location;
      const official = input.value.trim().toUpperCase().replace(/\s+/g, "\n") === "APPLE\nBANANA\nORANGE";
      const params = official
        ? "example=1"
        : `w=${encodeURIComponent(input.value)}&seed=${encodeURIComponent(String(seedValue(doc)))}&hint=${hintOn() ? "1" : "0"}&count=${encodeURIComponent(doc.getElementById("scramble-count").value || "8")}`;
      const url = `${loc.origin}${loc.pathname}#${params}`;
      const ok = await copyText(url);
      status.textContent = ok ? "Copied a link. The words are only in the # part, which is not uploaded." : COPY_FAILED;
    }),
  );

  doc.getElementById("btn-clear").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-clear"), async () => {
      input.value = "";
      doc.getElementById("scramble-seed").value = "1";
      doc.getElementById("scramble-count").value = "8";
      hintBox.checked = false;
      rows = [];
      paint(null);
      const loc = globalThis.location;
      if (loc && loc.hash && globalThis.history?.replaceState) history.replaceState(null, "", loc.pathname + loc.search);
      status.textContent = "Cleared.";
    }),
  );

  const hashed = readHash();
  if (hashed?.example) {
    input.value = "APPLE\nBANANA\nORANGE";
    renderCustom();
  } else if (hashed?.words) {
    input.value = hashed.words;
    doc.getElementById("scramble-seed").value = hashed.seed;
    hintBox.checked = hashed.hint;
    if (hashed.count) doc.getElementById("scramble-count").value = hashed.count;
    renderCustom();
  } else if ((doc.documentElement?.dataset?.pctState === "example" || doc.documentElement?.dataset?.pctState === "saved") && input.value.trim()) {
    renderCustom();
  }
}

if (typeof document !== "undefined" && document.getElementById?.("scramble-words")) mount(document);
