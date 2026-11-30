import { hieroDecode, hieroEncode } from "../lib/hieroglyphs.js";
import { COPY_FAILED, copyText, withBusy } from "./ui.js";

const MAX = 2000;
const TOO_LONG = "Too long \u2014 please split the message into parts under 2,000 characters.";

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

function lengthOf(text) {
  let count = 0;
  for (const _ch of String(text)) count += 1;
  return count;
}

export function mount(doc) {
  const input = doc.getElementById("hiero-input");
  const output = doc.getElementById("hiero-output");
  const codes = doc.getElementById("hiero-codes");
  const note = doc.getElementById("hiero-note");
  const status = doc.getElementById("hiero-status");
  let mode = "encode";

  function setMode(next) {
    mode = next;
    doc.getElementById("mode-encode").setAttribute("aria-pressed", mode === "encode" ? "true" : "false");
    doc.getElementById("mode-decode").setAttribute("aria-pressed", mode === "decode" ? "true" : "false");
    render();
  }

  function render() {
    if (lengthOf(input.value) > MAX) {
      output.value = "";
      codes.textContent = "";
      note.textContent = "";
      status.textContent = TOO_LONG;
      return;
    }
    if (mode === "decode") {
      const made = hieroDecode(input.value);
      output.value = made.output;
      codes.textContent = made.shared.length
        ? "A shared sign is not one unique letter. This reading lists every letter it can be."
        : "";
      note.textContent = "";
    } else {
      const made = hieroEncode(input.value);
      output.value = made.output;
      let line = "";
      for (let i = 0; i < made.codes.length; i++) {
        if (i) line += " ";
        line += made.codes[i];
      }
      codes.textContent = line;
      if (made.unknown.length) {
        let shown = made.unknown[0];
        for (let i = 1; i < made.unknown.length; i++) shown += ", " + made.unknown[i];
        note.textContent = `These marks are not A to Z letters, so they were left as typed: ${shown}`;
      } else note.textContent = "";
    }
    if (!status.textContent.startsWith("Example") && !status.textContent.startsWith("Copied")) status.textContent = "";
  }

  input.addEventListener("input", () => {
    status.textContent = "";
    render();
  });
  doc.getElementById("mode-encode").addEventListener("click", () => setMode("encode"));
  doc.getElementById("mode-decode").addEventListener("click", () => setMode("decode"));

  doc.getElementById("btn-example").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-example"), async () => {
      input.value = "HELLO";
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
      output.value = "";
      codes.textContent = "";
      note.textContent = "";
      setMode("encode");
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
}

if (typeof document !== "undefined" && document.getElementById?.("hiero-input")) mount(document);
