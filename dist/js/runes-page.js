import { NOTICE, runesDecode, runesEncode, unknownNote } from "../lib/runes.js";
import { COPY_FAILED, copyText, withBusy } from "./ui.js";

const HELLO = "HELLO";

function readHash() {
  const hash = globalThis.location?.hash || "";
  if (!hash || hash === "#") return null;
  const params = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  if (!params.has("m") && !params.has("mode")) return null;
  let text = params.get("m") || "";
  try {
    text = decodeURIComponent(text);
  } catch {
    /* keep the raw text */
  }
  return { text, mode: params.get("mode") === "decode" ? "decode" : "encode" };
}

export function mount(doc) {
  const input = doc.getElementById("runes-input");
  const output = doc.getElementById("runes-output");
  const note = doc.getElementById("runes-note");
  const status = doc.getElementById("runes-status");
  let mode = "encode";

  function setMode(next) {
    mode = next;
    doc.getElementById("mode-encode").setAttribute("aria-pressed", mode === "encode" ? "true" : "false");
    doc.getElementById("mode-decode").setAttribute("aria-pressed", mode === "decode" ? "true" : "false");
    render();
  }

  function render() {
    const made = mode === "decode" ? runesDecode(input.value) : runesEncode(input.value);
    output.value = made.output;
    note.textContent = unknownNote(made.unknown);
    status.textContent = "";
  }

  input.addEventListener("input", () => render());
  doc.getElementById("mode-encode").addEventListener("click", () => setMode("encode"));
  doc.getElementById("mode-decode").addEventListener("click", () => setMode("decode"));

  doc.getElementById("btn-example").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-example"), async () => {
      input.value = HELLO;
      setMode("encode");
      status.textContent = "Example loaded.";
    }),
  );

  doc.getElementById("btn-copy").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-copy"), async () => {
      if (!output.value) {
        status.textContent = "There is nothing to copy yet.";
        return;
      }
      const ok = await copyText(output.value);
      status.textContent = ok ? "Copied." : COPY_FAILED;
    }),
  );

  doc.getElementById("btn-share").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-share"), async () => {
      if (!input.value) {
        status.textContent = "Type something first, then press Share link.";
        return;
      }
      const loc = globalThis.location;
      const url = `${loc.origin}${loc.pathname}#m=${encodeURIComponent(input.value)}&mode=${mode}`;
      const ok = await copyText(url);
      status.textContent = ok ? "Copied a link. The text is only in the # part, which is not uploaded." : COPY_FAILED;
    }),
  );

  doc.getElementById("btn-clear").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-clear"), async () => {
      input.value = "";
      setMode("encode");
      output.value = "";
      note.textContent = "";
      const loc = globalThis.location;
      if (loc && loc.hash && globalThis.history?.replaceState) history.replaceState(null, "", loc.pathname + loc.search);
      status.textContent = "Cleared.";
    }),
  );

  const hashed = readHash();
  if (hashed) {
    input.value = hashed.text;
    mode = hashed.mode;
    doc.getElementById("mode-encode").setAttribute("aria-pressed", mode === "encode" ? "true" : "false");
    doc.getElementById("mode-decode").setAttribute("aria-pressed", mode === "decode" ? "true" : "false");
  }
  render();
  if (!doc.body.textContent.includes(NOTICE)) status.textContent = NOTICE;
}

if (typeof document !== "undefined" && document.getElementById?.("runes-input")) mount(document);
