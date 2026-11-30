import { MAX_CHARS, TOO_LONG, lettersFromPigpenIds, pigpen, pigpenIds, textLength } from "../lib/ciphers.js";
import { pigpenSvg } from "../lib/pigpen-svg.js";
import { COPY_FAILED, copyText, withBusy } from "./ui.js";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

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
  const input = doc.getElementById("pigpen-input");
  const output = doc.getElementById("pigpen-output");
  const ids = doc.getElementById("pigpen-ids");
  const letters = doc.getElementById("pigpen-letters");
  const note = doc.getElementById("pigpen-note");
  const status = doc.getElementById("pigpen-status");
  const palette = doc.getElementById("pigpen-palette");
  const busy = ["btn-example", "btn-copy", "btn-share", "btn-clear"].map((id) => doc.getElementById(id));

  const alphabetIds = pigpenIds(LETTERS);
  for (let i = 0; i < LETTERS.length; i++) {
    const button = doc.createElement("button");
    button.setAttribute("type", "button");
    button.setAttribute("class", "pigpen-key");
    button.setAttribute("data-id", alphabetIds[i]);
    button.setAttribute("data-letter", LETTERS[i]);
    button.setAttribute("aria-label", LETTERS[i]);
    button.innerHTML = pigpenSvg(alphabetIds[i]);
    button.addEventListener("click", () => {
      if (textLength(input.value + LETTERS[i]) > MAX_CHARS) {
        status.textContent = TOO_LONG;
        return;
      }
      input.value += LETTERS[i];
      render();
      status.textContent = `Added ${LETTERS[i]}.`;
    });
    palette.append(button);
  }

  function render() {
    const text = input.value;
    output.textContent = "";
    if (textLength(text) > MAX_CHARS) {
      ids.textContent = "";
      letters.textContent = "";
      note.textContent = "";
      status.textContent = TOO_LONG;
      return;
    }
    const drawn = pigpen(text);
    for (let i = 0; i < drawn.ids.length; i++) {
      const mark = doc.createElement("span");
      mark.setAttribute("class", "pigpen-mark");
      mark.setAttribute("data-id", drawn.ids[i]);
      mark.innerHTML = pigpenSvg(drawn.ids[i]);
      output.append(mark);
    }
    let idLine = "";
    for (let i = 0; i < drawn.ids.length; i++) {
      if (i) idLine += ", ";
      idLine += drawn.ids[i];
    }
    ids.textContent = idLine;
    const back = lettersFromPigpenIds(drawn.ids);
    letters.textContent = back.output;
    if (drawn.unknown.length) {
      let shown = "";
      for (let i = 0; i < drawn.unknown.length; i++) {
        if (i) shown += ", ";
        shown += drawn.unknown[i];
      }
      note.textContent = `These characters have no pigpen symbol: ${shown}. Only A to Z are drawn.`;
    } else note.textContent = "";
  }

  input.addEventListener("input", () => {
    status.textContent = "";
    render();
  });

  doc.getElementById("btn-example").addEventListener("click", () =>
    withBusy(busy, async () => {
      input.value = "SOS";
      render();
      status.textContent = "Example loaded.";
    }),
  );

  doc.getElementById("btn-copy").addEventListener("click", () =>
    withBusy(busy, async () => {
      if (!letters.textContent && !ids.textContent) {
        status.textContent = "There is nothing to copy yet. Type letters or tap a symbol.";
        return;
      }
      const block = `${letters.textContent}\n${ids.textContent}`.trim();
      const ok = await copyText(block);
      status.textContent = ok ? "Copied." : COPY_FAILED;
    }),
  );

  doc.getElementById("btn-share").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-share"), async () => {
      const text = letters.textContent || input.value;
      if (!text.trim()) {
        status.textContent = "Type a message first, then press Share link.";
        return;
      }
      const loc = globalThis.location;
      const url = `${loc.origin}${loc.pathname}#m=${encodeURIComponent(text)}`;
      const ok = await copyText(url);
      status.textContent = ok
        ? "Copied a link. The letters are only in the # part, which is not uploaded."
        : COPY_FAILED;
    }),
  );

  doc.getElementById("btn-clear").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-clear"), async () => {
      input.value = "";
      render();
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

if (typeof document !== "undefined" && document.getElementById?.("pigpen-input")) {
  mount(document);
}
