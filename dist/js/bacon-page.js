import { TOO_LONG, baconDecode, baconEncode, textLength } from "../lib/ciphers.js";
import { COPY_FAILED, copyText, withBusy } from "./ui.js";

function readHash() {
  const hash = globalThis.location?.hash || "";
  if (!hash || hash === "#") return null;
  const params = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  if (!params.has("m") && !params.has("v") && !params.has("mode")) return null;
  let text = params.get("m") || "";
  try {
    text = decodeURIComponent(text);
  } catch {
    /* keep the raw text */
  }
  return {
    text,
    variant: params.get("v") === "26" ? 26 : 24,
    mode: params.get("mode") === "decode" ? "decode" : "encode",
  };
}

export function mount(doc) {
  const input = doc.getElementById("bacon-input");
  const output = doc.getElementById("bacon-output");
  const note = doc.getElementById("bacon-note");
  const status = doc.getElementById("bacon-status");
  let variant = 24;
  let mode = "encode";

  function setVariant(next) {
    variant = next === 26 ? 26 : 24;
    doc.getElementById("bacon-24").setAttribute("aria-pressed", variant === 24 ? "true" : "false");
    doc.getElementById("bacon-26").setAttribute("aria-pressed", variant === 26 ? "true" : "false");
    render();
  }

  function setMode(next) {
    mode = next === "decode" ? "decode" : "encode";
    doc.getElementById("bacon-encode").setAttribute("aria-pressed", mode === "encode" ? "true" : "false");
    doc.getElementById("bacon-decode").setAttribute("aria-pressed", mode === "decode" ? "true" : "false");
    render();
  }

  function render() {
    if (textLength(input.value) > 10000) {
      output.value = "";
      note.textContent = "";
      status.textContent = TOO_LONG;
      return;
    }
    if (mode === "decode") {
      const made = baconDecode(input.value, variant);
      output.value = made.output;
      note.textContent = made.unknown.length ? `Left out: ${made.unknown.join(", ")}` : "";
    } else {
      const made = baconEncode(input.value, variant);
      output.value = made.output;
      const back = baconDecode(made.output, variant).output;
      note.textContent = made.output ? `Reads back as ${back}.` : "";
      if (made.unknown.length) note.textContent += (note.textContent ? " " : "") + `Left out: ${made.unknown.join(", ")}`;
    }
    if (!status.textContent.startsWith("Example") && !status.textContent.startsWith("Copied")) status.textContent = "";
  }

  input.addEventListener("input", () => {
    status.textContent = "";
    render();
  });
  doc.getElementById("bacon-24").addEventListener("click", () => setVariant(24));
  doc.getElementById("bacon-26").addEventListener("click", () => setVariant(26));
  doc.getElementById("bacon-encode").addEventListener("click", () => setMode("encode"));
  doc.getElementById("bacon-decode").addEventListener("click", () => setMode("decode"));

  doc.getElementById("btn-example").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-example"), async () => {
      input.value = "HELLO";
      setVariant(24);
      setMode("encode");
      status.textContent = "Example loaded.";
    }),
  );
  doc.getElementById("btn-copy").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-copy"), async () => {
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
      const url = `${loc.origin}${loc.pathname}#m=${encodeURIComponent(input.value)}&v=${variant}&mode=${mode}`;
      const ok = await copyText(url);
      status.textContent = ok ? "Copied a link. The message is only in the # part, which is not uploaded." : COPY_FAILED;
    }),
  );
  doc.getElementById("btn-clear").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-clear"), async () => {
      input.value = "";
      output.value = "";
      note.textContent = "";
      setVariant(24);
      setMode("encode");
      const loc = globalThis.location;
      if (loc && loc.hash && globalThis.history?.replaceState) history.replaceState(null, "", loc.pathname + loc.search);
      status.textContent = "Cleared.";
    }),
  );

  const hashed = readHash();
  if (hashed) {
    input.value = hashed.text;
    variant = hashed.variant;
    mode = hashed.mode;
    doc.getElementById("bacon-24").setAttribute("aria-pressed", variant === 24 ? "true" : "false");
    doc.getElementById("bacon-26").setAttribute("aria-pressed", variant === 26 ? "true" : "false");
    doc.getElementById("bacon-encode").setAttribute("aria-pressed", mode === "encode" ? "true" : "false");
    doc.getElementById("bacon-decode").setAttribute("aria-pressed", mode === "decode" ? "true" : "false");
  }
  render();
}

if (typeof document !== "undefined" && document.getElementById?.("bacon-input")) mount(document);
