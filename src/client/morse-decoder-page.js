import { MAX_CHARS, SPACE_LETTERS, TEXT_NOT_MORSE, morseDirectionHint, translate, unknownMessage } from "../lib/morse.js";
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
  const input = doc.getElementById("morse-decode-input");
  const output = doc.getElementById("morse-decode-output");
  const unknown = doc.getElementById("morse-decode-unknown");
  const status = doc.getElementById("morse-decode-status");
  const busy = ["btn-example", "btn-copy", "btn-share", "btn-clear"].map((id) => doc.getElementById(id));

  function showTextHint() {
    output.value = "";
    unknown.textContent = "";
    unknown.append(TEXT_NOT_MORSE.replace(" open the Morse Code Translator.", " open the "));
    const link = doc.createElement("a");
    link.setAttribute("href", "/");
    link.textContent = "Morse Code Translator";
    unknown.append(link, ".");
  }

  function render() {
    const hint = [...input.value].length > MAX_CHARS ? "" : morseDirectionHint(input.value);
    if (input.value.trim() && hint === "text") {
      showTextHint();
      return;
    }
    if (input.value.trim() && hint === "spaces") {
      output.value = "";
      unknown.textContent = SPACE_LETTERS;
      return;
    }
    const result = translate(input.value, "morse");
    if (result.error) {
      output.value = "";
      unknown.textContent = "";
      status.textContent = result.error;
      return;
    }
    output.value = result.output;
    unknown.textContent = result.unknown?.length ? unknownMessage(result.unknown) : "";
    if (status.textContent.startsWith("Too long")) status.textContent = "";
    else if (!input.value.trim()) status.textContent = "";
  }

  input.addEventListener("input", () => {
    status.textContent = "";
    render();
  });

  doc.getElementById("btn-example").addEventListener("click", () =>
    withBusy(busy, async () => {
      input.value = "... --- ...";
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
      unknown.textContent = "";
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

if (typeof document !== "undefined" && document.getElementById?.("morse-decode-input")) {
  mount(document);
}
