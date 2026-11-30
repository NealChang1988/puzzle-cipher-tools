import {
  MAX_CHARS,
  TOO_LONG,
  a1z26Decode,
  a1z26Encode,
  polybiusDecode,
  polybiusEncode,
  textLength,
} from "../lib/ciphers.js";
import { COPY_FAILED, copyText, withBusy } from "./ui.js";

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
  const mode = params.get("mode") === "decode" ? "decode" : params.get("mode") === "encode" ? "encode" : "";
  return { text, mode };
}

function looksLikeNumbers(text) {
  let digit = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charAt(i);
    if ((ch >= "A" && ch <= "Z") || (ch >= "a" && ch <= "z")) return false;
    if (ch >= "0" && ch <= "9") digit = true;
  }
  return digit;
}

function noteFor(unknown) {
  if (!unknown || !unknown.length) return "";
  let shown = "";
  for (let i = 0; i < unknown.length; i++) {
    if (i) shown += ", ";
    shown += unknown[i];
  }
  return `These characters were not used: ${shown}. Remove these characters, or put spaces between number pairs.`;
}

export function mountNumberCipher(doc, { inputId, outputId, noteId, statusId, encode, decode }) {
  const input = doc.getElementById(inputId);
  const output = doc.getElementById(outputId);
  const note = doc.getElementById(noteId);
  const status = doc.getElementById(statusId);
  let mode = "encode";

  function setMode(next) {
    mode = next;
    doc.getElementById("mode-encode").setAttribute("aria-pressed", mode === "encode" ? "true" : "false");
    doc.getElementById("mode-decode").setAttribute("aria-pressed", mode === "decode" ? "true" : "false");
    render();
  }

  function render() {
    if (textLength(input.value) > MAX_CHARS) {
      output.value = "";
      note.textContent = "";
      status.textContent = TOO_LONG;
      return;
    }
    const result = mode === "decode" ? decode(input.value) : encode(input.value);
    output.value = result.output || "";
    note.textContent = noteFor(result.unknown);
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
      if (!input.value.trim()) {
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
    mode = hashed.mode || (looksLikeNumbers(hashed.text) ? "decode" : "encode");
    doc.getElementById("mode-encode").setAttribute("aria-pressed", mode === "encode" ? "true" : "false");
    doc.getElementById("mode-decode").setAttribute("aria-pressed", mode === "decode" ? "true" : "false");
  }
  render();
}

export function mountPolybius(doc) {
  return mountNumberCipher(doc, {
    inputId: "poly-input",
    outputId: "poly-output",
    noteId: "poly-note",
    statusId: "poly-status",
    encode: polybiusEncode,
    decode: polybiusDecode,
  });
}

export function mountA1Z26(doc) {
  return mountNumberCipher(doc, {
    inputId: "a1z26-input",
    outputId: "a1z26-output",
    noteId: "a1z26-note",
    statusId: "a1z26-status",
    encode: a1z26Encode,
    decode: a1z26Decode,
  });
}

if (typeof document !== "undefined" && document.getElementById?.("poly-input")) mountPolybius(document);
if (typeof document !== "undefined" && document.getElementById?.("a1z26-input")) mountA1Z26(document);
