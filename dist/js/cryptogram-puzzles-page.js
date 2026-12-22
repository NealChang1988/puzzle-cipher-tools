import {
  OFFICIAL_KEY,
  OFFICIAL_PLAIN,
  cryptogramDecode,
  cryptogramEncode,
  dailyPuzzle,
  decodeWith,
  derangementFromSeed,
  isDerangement,
} from "../lib/cryptogram.js";
import { COPY_FAILED, copyText, withBusy } from "./ui.js";

function encodeShare(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function decodeShare(value) {
  let b64 = String(value).replace(/-/g, "+").replace(/_/g, "/");
  while (b64.length % 4) b64 += "=";
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function readHash() {
  const hash = globalThis.location?.hash || "";
  if (!hash || hash === "#") return null;
  const params = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  if (!params.has("m") && !params.has("p") && !params.has("mode")) return null;
  let text = "";
  if (params.has("p")) {
    try {
      text = decodeShare(params.get("p") || "");
    } catch {
      text = "";
    }
  } else if (params.has("m")) {
    text = params.get("m") || "";
    try {
      text = decodeURIComponent(text);
    } catch {
      /* keep the raw text */
    }
  }
  return { text, mode: params.get("mode") || "make", seed: params.get("seed") || "" };
}

export function mount(doc) {
  const input = doc.getElementById("crypto-puzzle-input");
  const cipher = doc.getElementById("crypto-puzzle-cipher");
  const source = doc.getElementById("crypto-puzzle-source");
  const grid = doc.getElementById("crypto-puzzle-grid");
  const reading = doc.getElementById("crypto-puzzle-reading");
  const status = doc.getElementById("crypto-puzzle-status");
  const seedInput = doc.getElementById("crypto-puzzle-seed");
  const solver = doc.getElementById("open-solver");
  let key = OFFICIAL_KEY;
  let mode = "make";
  let quoteSource = "";

  function setMode(next) {
    mode = next;
    doc.getElementById("mode-make").setAttribute("aria-pressed", mode === "make" ? "true" : "false");
    doc.getElementById("mode-daily").setAttribute("aria-pressed", mode === "daily" ? "true" : "false");
  }

  function guesses() {
    const assign = new Map();
    const boxes = grid.querySelectorAll("input");
    for (let i = 0; i < boxes.length; i++) {
      const letter = (boxes[i].value || "").toUpperCase().replace(/[^A-Z]/g, "");
      if (letter) assign.set(boxes[i].getAttribute("data-cipher"), letter.charAt(0));
    }
    return assign;
  }

  function paintReading() {
    reading.textContent = cipher.value ? decodeWith(cipher.value, guesses()) : "";
  }

  function buildGrid() {
    grid.textContent = "";
    const seen = [];
    const text = cipher.value;
    for (let i = 0; i < text.length; i++) {
      const ch = text.charAt(i);
      if (ch < "A" || ch > "Z" || seen.indexOf(ch) !== -1) continue;
      seen.push(ch);
      const label = doc.createElement("label");
      const box = doc.createElement("input");
      box.setAttribute("data-cipher", ch);
      box.setAttribute("maxlength", "1");
      box.setAttribute("aria-label", `Letter for ${ch}`);
      box.addEventListener("input", () => {
        const letter = (box.value || "").toUpperCase().replace(/[^A-Z]/g, "");
        box.value = letter.charAt(0) || "";
        if (box.value) {
          const boxes = grid.querySelectorAll("input");
          for (let n = 0; n < boxes.length; n++) {
            if (boxes[n] !== box && boxes[n].value.toUpperCase() === box.value) {
              box.value = "";
              status.textContent = "That letter is already used. Each real letter is used once.";
              paintReading();
              return;
            }
          }
        }
        status.textContent = "";
        paintReading();
      });
      label.append(ch, box);
      grid.append(label);
    }
    paintReading();
  }

  function show(text, nextKey, note) {
    if (!isDerangement(nextKey)) {
      cipher.value = "";
      cipher.removeAttribute("data-key");
      status.textContent = "This key is not usable. Try another seed.";
      return;
    }
    const made = cryptogramEncode(text, nextKey);
    if (made.error) {
      cipher.value = "";
      status.textContent = made.error;
      return;
    }
    key = nextKey;
    input.value = text;
    cipher.value = made.output;
    cipher.setAttribute("data-key", key);
    source.textContent = note;
    solver.setAttribute("href", `/cryptogram-solver/#m=${encodeURIComponent(made.output)}`);
    buildGrid();
    status.textContent = "";
  }

  function ensureSeed() {
    if (!seedInput.value.trim()) seedInput.value = String(Date.now() % 1000000);
    return Number(seedInput.value) >>> 0;
  }

  input.addEventListener("input", () => {
    if (mode === "daily") return;
    setMode("make");
    quoteSource = "Your sentence. No letter stands for itself.";
    show(input.value, derangementFromSeed(seedInput.value.trim() || ensureSeed()), quoteSource);
  });
  seedInput.addEventListener("input", () => {
    if (mode === "daily" || mode === "example") return;
    if (!input.value) return;
    show(input.value, derangementFromSeed(seedInput.value.trim() || 1), quoteSource || "Your sentence. No letter stands for itself.");
  });

  doc.getElementById("mode-make").addEventListener("click", () => setMode("make"));
  doc.getElementById("mode-daily").addEventListener("click", () => doc.getElementById("btn-daily").click());

  doc.getElementById("btn-example").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-example"), async () => {
      setMode("make");
      quoteSource = "Abraham Lincoln, Gettysburg Address, 1863. Public domain.";
      show(OFFICIAL_PLAIN, OFFICIAL_KEY, quoteSource);
      status.textContent = "Example loaded.";
    }),
  );

  doc.getElementById("btn-daily").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-daily"), async () => {
      const puzzle = dailyPuzzle(new Date());
      setMode("daily");
      quoteSource = `${puzzle.source}. Public domain. UTC date ${puzzle.date}.`;
      show(puzzle.text, puzzle.key, quoteSource);
      status.textContent = `Today's quote for ${puzzle.date} UTC. The same date makes the same puzzle.`;
    }),
  );

  doc.getElementById("btn-hint").addEventListener("click", () => {
    if (!cipher.value) {
      status.textContent = "Type a sentence or press Try example first.";
      return;
    }
    const plain = cryptogramDecode(cipher.value, key);
    const boxes = grid.querySelectorAll("input");
    for (let i = 0; i < cipher.value.length; i++) {
      const ch = cipher.value.charAt(i);
      if (ch < "A" || ch > "Z") continue;
      const answer = plain.charAt(i);
      let box = null;
      for (let n = 0; n < boxes.length; n++) {
        if (boxes[n].getAttribute("data-cipher") === ch) box = boxes[n];
      }
      if (box && box.value.toUpperCase() !== answer) {
        for (let n = 0; n < boxes.length; n++) {
          if (boxes[n] !== box && boxes[n].value.toUpperCase() === answer) boxes[n].value = "";
        }
        box.value = answer;
        paintReading();
        status.textContent = `Hint: ${ch} stands for ${answer}.`;
        return;
      }
    }
    status.textContent = "Every letter is already filled.";
  });

  doc.getElementById("btn-answer").addEventListener("click", () => {
    if (!cipher.value) {
      status.textContent = "Type a sentence or press Try example first.";
      return;
    }
    const plain = cryptogramDecode(cipher.value, key);
    const boxes = grid.querySelectorAll("input");
    const filled = new Map();
    for (let i = 0; i < cipher.value.length; i++) {
      const ch = cipher.value.charAt(i);
      if (ch >= "A" && ch <= "Z") filled.set(ch, plain.charAt(i));
    }
    for (let n = 0; n < boxes.length; n++) {
      boxes[n].value = filled.get(boxes[n].getAttribute("data-cipher")) || "";
    }
    paintReading();
    status.textContent = "Answer shown.";
  });

  doc.getElementById("btn-copy").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-copy"), async () => {
      if (!cipher.value) {
        status.textContent = "There is nothing to copy yet.";
        return;
      }
      const ok = await copyText(cipher.value);
      status.textContent = ok ? "Copied the ciphertext." : COPY_FAILED;
    }),
  );

  doc.getElementById("btn-share").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-share"), async () => {
      if (!input.value.trim()) {
        status.textContent = "Type a sentence first, then press Share link.";
        return;
      }
      const loc = globalThis.location;
      const params = `p=${encodeShare(input.value)}&mode=${mode}&seed=${encodeURIComponent(seedInput.value || "")}`;
      const url = `${loc.origin}${loc.pathname}#${params}`;
      const ok = await copyText(url);
      status.textContent = ok
        ? "Copied a link. The sentence is encoded in the # part, so the answer is not written out there. Nothing is uploaded."
        : COPY_FAILED;
    }),
  );

  doc.getElementById("btn-clear").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-clear"), async () => {
      input.value = "";
      cipher.value = "";
      cipher.removeAttribute("data-key");
      seedInput.value = "";
      source.textContent = "";
      grid.textContent = "";
      reading.textContent = "";
      setMode("make");
      solver.setAttribute("href", "/cryptogram-solver/");
      const loc = globalThis.location;
      if (loc && loc.hash && globalThis.history?.replaceState) history.replaceState(null, "", loc.pathname + loc.search);
      status.textContent = "Cleared.";
    }),
  );

  const hashed = readHash();
  if (hashed?.mode === "example") {
    quoteSource = "Abraham Lincoln, Gettysburg Address, 1863. Public domain.";
    show(hashed.text || OFFICIAL_PLAIN, OFFICIAL_KEY, quoteSource);
  } else if (hashed?.mode === "daily") {
    doc.getElementById("btn-daily").click();
  } else if (hashed?.text) {
    if (hashed.seed) seedInput.value = hashed.seed;
    quoteSource = "Your sentence. No letter stands for itself.";
    show(hashed.text, derangementFromSeed(hashed.seed ? hashed.seed : ensureSeed()), quoteSource);
  } else if (doc.documentElement?.dataset?.pctState === "example" || doc.documentElement?.dataset?.pctState === "saved") {
    if (input.value.trim() && seedInput.value.trim()) {
      quoteSource = "Your sentence. No letter stands for itself.";
      show(input.value, derangementFromSeed(seedInput.value), quoteSource);
    } else {
      quoteSource = "Abraham Lincoln, Gettysburg Address, 1863. Public domain.";
      show(OFFICIAL_PLAIN, OFFICIAL_KEY, quoteSource);
      status.textContent = "Example loaded.";
    }
  }
}

if (typeof document !== "undefined" && document.getElementById?.("crypto-puzzle-input")) mount(document);
