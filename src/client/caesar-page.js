import { CHECKING_LETTERS, TOO_LONG, caesar, listCaesarShifts, textLength } from "../lib/ciphers.js";
import { COPY_FAILED, copyText, withBusy } from "./ui.js";

const SHIFT_ERROR = "Use a shift from 0 to 25. The usual shift is 3. Change the shift and try again.";

let wordSet = null;
let loading = null;

function loadWords() {
  if (!loading) {
    loading = fetch("/data/enable1.txt").then(async (res) => {
      if (!res.ok) throw new Error("word list");
      const text = await res.text();
      const set = new Set();
      const lines = text.split("\n");
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].replace(/^\uFEFF/, "").trim().toLowerCase();
        if (line) set.add(line);
      }
      wordSet = set;
      return set;
    });
  }
  return loading;
}

function readHash() {
  const hash = globalThis.location?.hash || "";
  if (!hash || hash === "#") return null;
  const params = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  if (!params.has("m") && !params.has("s") && !params.has("mode")) return null;
  let text = params.get("m") || "";
  try {
    text = decodeURIComponent(text);
  } catch {
    /* keep the raw text */
  }
  const mode = params.get("mode");
  return {
    text,
    shift: params.get("s"),
    mode: mode === "decode" || mode === "break" ? mode : "encode",
  };
}

export function mount(doc) {
  const input = doc.getElementById("caesar-input");
  const output = doc.getElementById("caesar-output");
  const shiftBox = doc.getElementById("caesar-shift");
  const breaks = doc.getElementById("caesar-breaks");
  const status = doc.getElementById("caesar-status");
  let mode = "encode";

  function shiftValue() {
    const text = String(shiftBox.value).trim();
    if (!/^\d+$/.test(text)) return null;
    const value = Number(text);
    if (value < 0 || value > 25) return null;
    return value;
  }

  function setMode(next) {
    mode = next;
    doc.getElementById("mode-encode").setAttribute("aria-pressed", mode === "encode" ? "true" : "false");
    doc.getElementById("mode-decode").setAttribute("aria-pressed", mode === "decode" ? "true" : "false");
    doc.getElementById("mode-break").setAttribute("aria-pressed", mode === "break" ? "true" : "false");
    render();
  }

  function paintBreak(rows) {
    breaks.textContent = "";
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const item = doc.createElement("li");
      item.setAttribute("class", i === 0 ? "guess best" : "guess");
      item.setAttribute("data-shift", String(row.shift));
      const title = doc.createElement("h3");
      title.textContent = `Shift ${row.shift}`;
      const plain = doc.createElement("p");
      plain.setAttribute("class", "guess-plain");
      plain.textContent = row.plain;
      item.append(title, plain);
      breaks.append(item);
    }
  }

  function render() {
    if (textLength(input.value) > 10000) {
      output.value = "";
      breaks.textContent = "";
      status.textContent = TOO_LONG;
      return;
    }
    if (mode === "break") {
      output.value = "";
      if (!wordSet) {
        breaks.textContent = "";
        status.textContent = CHECKING_LETTERS;
        loadWords()
          .then(() => {
            if (mode === "break") render();
          })
          .catch(() => {
            status.textContent = "The word list did not load. Check your connection and press Auto-break again.";
          });
        return;
      }
      const rows = listCaesarShifts(input.value, wordSet);
      paintBreak(rows);
      if (rows.length) {
        output.value = rows[0].plain;
        status.textContent = `Best shift ${rows[0].shift}. ${rows.length} shifts are listed, highest score first.`;
      } else status.textContent = "";
      return;
    }
    breaks.textContent = "";
    const shift = shiftValue();
    if (shift == null) {
      output.value = "";
      status.textContent = SHIFT_ERROR;
      return;
    }
    const amount = mode === "decode" ? (26 - shift) % 26 : shift;
    output.value = caesar(input.value, amount);
    status.textContent = "";
  }

  input.addEventListener("input", () => render());
  shiftBox.addEventListener("input", () => render());
  doc.getElementById("mode-encode").addEventListener("click", () => setMode("encode"));
  doc.getElementById("mode-decode").addEventListener("click", () => setMode("decode"));
  doc.getElementById("mode-break").addEventListener("click", () =>
    withBusy(doc.getElementById("mode-break"), async () => {
      mode = "break";
      doc.getElementById("mode-encode").setAttribute("aria-pressed", "false");
      doc.getElementById("mode-decode").setAttribute("aria-pressed", "false");
      doc.getElementById("mode-break").setAttribute("aria-pressed", "true");
      if (!wordSet) {
        status.textContent = CHECKING_LETTERS;
        try {
          await loadWords();
        } catch {
          status.textContent = "The word list did not load. Check your connection and press Auto-break again.";
          return;
        }
      }
      render();
    }),
  );

  doc.getElementById("btn-example").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-example"), async () => {
      input.value = "HELLO";
      shiftBox.value = "3";
      setMode("encode");
      status.textContent = "Example loaded.";
    }),
  );
  doc.getElementById("btn-copy").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-copy"), async () => {
      const text = mode === "break" ? breaks.textContent : output.value;
      if (!text) {
        status.textContent = "There is nothing to copy yet. Type a message first.";
        return;
      }
      const ok = await copyText(mode === "break" ? output.value : output.value);
      status.textContent = ok ? "Copied." : COPY_FAILED;
    }),
  );
  doc.getElementById("btn-share").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-share"), async () => {
      if (!input.value.trim()) {
        status.textContent = "Type a message first, then press Share link.";
        return;
      }
      const loc = globalThis.location;
      const url = `${loc.origin}${loc.pathname}#m=${encodeURIComponent(input.value)}&s=${encodeURIComponent(shiftBox.value)}&mode=${mode}`;
      const ok = await copyText(url);
      status.textContent = ok ? "Copied a link. The message is only in the # part, which is not uploaded." : COPY_FAILED;
    }),
  );
  doc.getElementById("btn-clear").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-clear"), async () => {
      input.value = "";
      output.value = "";
      shiftBox.value = "3";
      breaks.textContent = "";
      setMode("encode");
      const loc = globalThis.location;
      if (loc && loc.hash && globalThis.history?.replaceState) history.replaceState(null, "", loc.pathname + loc.search);
      status.textContent = "Cleared.";
    }),
  );

  const hashed = readHash();
  if (hashed) {
    input.value = hashed.text;
    if (hashed.shift != null) shiftBox.value = hashed.shift;
    mode = hashed.mode;
    doc.getElementById("mode-encode").setAttribute("aria-pressed", mode === "encode" ? "true" : "false");
    doc.getElementById("mode-decode").setAttribute("aria-pressed", mode === "decode" ? "true" : "false");
    doc.getElementById("mode-break").setAttribute("aria-pressed", mode === "break" ? "true" : "false");
  }
  render();
}

if (typeof document !== "undefined" && document.getElementById?.("caesar-input")) mount(document);
