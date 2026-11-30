import { MAX_CHARS, TOO_LONG, railFenceDecode, railFenceEncode, textLength } from "../lib/ciphers.js";
import { COPY_FAILED, copyText, withBusy } from "./ui.js";

const EXAMPLE = "WE ARE DISCOVERED FLEE AT ONCE";

function readHash() {
  const hash = globalThis.location?.hash || "";
  if (!hash || hash === "#") return null;
  const params = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  if (!params.has("m") && !params.has("rails")) return null;
  let text = params.get("m") || "";
  try {
    text = decodeURIComponent(text);
  } catch {
    /* keep the raw text */
  }
  return {
    text,
    rails: params.get("rails") || "3",
    mode: params.get("mode") === "decode" ? "decode" : "encode",
  };
}

export function mount(doc) {
  const input = doc.getElementById("rail-input");
  const output = doc.getElementById("rail-output");
  const railsInput = doc.getElementById("rail-rails");
  const note = doc.getElementById("rail-note");
  const status = doc.getElementById("rail-status");
  const busy = ["btn-example", "btn-copy", "btn-share", "btn-clear"].map((id) => doc.getElementById(id));
  let mode = "encode";

  function rails() {
    const value = Number(railsInput.value);
    if (!Number.isInteger(value)) return null;
    return value;
  }

  function setMode(next) {
    mode = next;
    doc.getElementById("mode-encode").setAttribute("aria-pressed", mode === "encode" ? "true" : "false");
    doc.getElementById("mode-decode").setAttribute("aria-pressed", mode === "decode" ? "true" : "false");
    render();
  }

  function render() {
    const text = input.value;
    if (textLength(text) > MAX_CHARS) {
      output.value = "";
      note.textContent = "";
      status.textContent = TOO_LONG;
      return;
    }
    const count = rails();
    if (!text.trim()) {
      output.value = "";
      note.textContent = "Spaces are removed first.";
      status.textContent = "";
      return;
    }
    if (count == null || count < 2) {
      output.value = "";
      note.textContent = "";
      status.textContent = "Use 2 or more rails. A rail fence needs at least two rows for the zigzag.";
      return;
    }
    const result = mode === "decode" ? railFenceDecode(text, count) : railFenceEncode(text, count);
    if (result.note && result.note.startsWith("Use 2")) {
      output.value = "";
      note.textContent = "";
      status.textContent = "Use 2 or more rails. A rail fence needs at least two rows for the zigzag.";
      return;
    }
    output.value = result.output;
    note.textContent = result.note || "Spaces are removed first.";
    status.textContent = "";
  }

  input.addEventListener("input", () => render());
  railsInput.addEventListener("input", () => render());
  doc.getElementById("mode-encode").addEventListener("click", () => setMode("encode"));
  doc.getElementById("mode-decode").addEventListener("click", () => setMode("decode"));

  doc.getElementById("btn-example").addEventListener("click", () =>
    withBusy(busy, async () => {
      input.value = EXAMPLE;
      railsInput.value = "3";
      setMode("encode");
      status.textContent = "Example loaded.";
    }),
  );

  doc.getElementById("btn-copy").addEventListener("click", () =>
    withBusy(busy, async () => {
      if (!output.value) {
        status.textContent = "There is nothing to copy yet. Type a message first.";
        return;
      }
      const ok = await copyText(output.value);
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
      const url = `${loc.origin}${loc.pathname}#m=${encodeURIComponent(input.value)}&rails=${encodeURIComponent(railsInput.value)}&mode=${mode}`;
      const ok = await copyText(url);
      status.textContent = ok
        ? "Copied a link. The message is only in the # part, which is not uploaded."
        : COPY_FAILED;
    }),
  );

  doc.getElementById("btn-clear").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-clear"), async () => {
      input.value = "";
      railsInput.value = "3";
      setMode("encode");
      output.value = "";
      note.textContent = "Spaces are removed first.";
      const loc = globalThis.location;
      if (loc && loc.hash && globalThis.history?.replaceState) {
        history.replaceState(null, "", loc.pathname + loc.search);
      }
      status.textContent = "Cleared.";
    }),
  );

  const hashed = readHash();
  if (hashed) {
    input.value = hashed.text;
    railsInput.value = hashed.rails;
    mode = hashed.mode;
    doc.getElementById("mode-encode").setAttribute("aria-pressed", mode === "encode" ? "true" : "false");
    doc.getElementById("mode-decode").setAttribute("aria-pressed", mode === "decode" ? "true" : "false");
  }
  render();
}

if (typeof document !== "undefined" && document.getElementById?.("rail-input")) {
  mount(document);
}
