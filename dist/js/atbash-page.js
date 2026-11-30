import { MAX_CHARS, TOO_LONG, atbash, textLength } from "../lib/ciphers.js";
import { COPY_FAILED, copyText, withBusy } from "./ui.js";

function readHash() {
  const hash = globalThis.location?.hash || "";
  if (!hash || hash === "#") return "";
  const body = hash.startsWith("#m=") ? hash.slice(3) : hash.slice(1);
  try {
    return decodeURIComponent(body);
  } catch {
    return body;
  }
}

export function mount(doc) {
  const input = doc.getElementById("atbash-input");
  const output = doc.getElementById("atbash-output");
  const note = doc.getElementById("atbash-note");
  const status = doc.getElementById("atbash-status");
  const busy = ["btn-example", "btn-copy", "btn-share", "btn-clear"].map((id) => doc.getElementById(id));

  function render() {
    const text = input.value;
    if (textLength(text) > MAX_CHARS) {
      output.value = "";
      note.textContent = "";
      status.textContent = TOO_LONG;
      return;
    }
    output.value = text ? atbash(text) : "";
    note.textContent = "";
    status.textContent = "";
  }

  input.addEventListener("input", () => {
    render();
  });

  doc.getElementById("btn-example").addEventListener("click", () =>
    withBusy(busy, async () => {
      input.value = "HELLO";
      render();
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
      const text = input.value;
      if (!text.trim()) {
        status.textContent = "Type a message first, then press Share link.";
        return;
      }
      const loc = globalThis.location;
      const url = `${loc.origin}${loc.pathname}#m=${encodeURIComponent(text)}`;
      const ok = await copyText(url);
      status.textContent = ok
        ? "Copied a link. The message is only in the # part, which is not uploaded."
        : COPY_FAILED;
    }),
  );

  doc.getElementById("btn-clear").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-clear"), async () => {
      input.value = "";
      output.value = "";
      note.textContent = "";
      const loc = globalThis.location;
      if (loc && loc.hash && globalThis.history?.replaceState) {
        history.replaceState(null, "", loc.pathname + loc.search);
      }
      status.textContent = "Cleared.";
    }),
  );

  const hashed = readHash();
  if (hashed) input.value = hashed;
  render();
}

if (typeof document !== "undefined" && document.getElementById?.("atbash-input")) {
  mount(document);
}
