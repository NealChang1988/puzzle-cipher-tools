import { buildWav, translate } from "../lib/morse.js";
import { decodeMorseWav } from "../lib/morse-audio.js";
import { COPY_FAILED, copyText, withBusy } from "./ui.js";

const SOS = "... --- ...";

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

function workerUrl() {
  return new URL("../lib/morse-audio-worker.js", import.meta.url);
}

function decodeAsync(wav, wpm) {
  const url = workerUrl();
  if (url.protocol === "file:" || typeof Worker !== "function") {
    return Promise.resolve().then(() => decodeMorseWav(wav, { wpm }));
  }
  return new Promise((resolve, reject) => {
    let worker;
    try {
      worker = new Worker(url, { type: "module" });
    } catch (error) {
      reject(error);
      return;
    }
    worker.onmessage = (event) => {
      worker.terminate();
      resolve(event.data && event.data.result);
    };
    worker.onerror = () => {
      worker.terminate();
      reject(new Error("audio worker failed"));
    };
    worker.postMessage({ id: 1, wav, wpm });
  });
}

export function mount(doc) {
  const fileInput = doc.getElementById("audio-file");
  const wpmInput = doc.getElementById("audio-wpm");
  const morseOut = doc.getElementById("audio-morse");
  const textOut = doc.getElementById("audio-text");
  const status = doc.getElementById("audio-status");
  const log = doc.getElementById("audio-log");
  const busy = ["btn-example", "btn-copy", "btn-share", "btn-clear"].map((id) => doc.getElementById(id));
  let generation = 0;

  function wpm() {
    const value = Number(wpmInput.value);
    if (!Number.isFinite(value) || value < 5 || value > 40) return 20;
    return value;
  }

  function note(message) {
    status.textContent = message;
    log.textContent = log.textContent ? `${log.textContent}\n${message}` : message;
  }

  function show(result) {
    if (!result || result.error) {
      morseOut.value = result?.morse || "";
      textOut.value = "";
      note(result?.error || "This recording may be uneven or noisy, so it could not be read as Morse. Try the Morse Code Decoder and type the dots and dashes.");
      return;
    }
    morseOut.value = result.morse;
    textOut.value = result.text;
    note(`Decoded. ${result.text}`);
  }

  async function decodeBytes(bytes) {
    const gen = ++generation;
    note("Decoding\u2026");
    let result;
    try {
      result = await decodeAsync(bytes, wpm());
    } catch {
      if (gen !== generation) return;
      note("The decoder stopped. Try the Morse Code Decoder and type the dots and dashes.");
      return;
    }
    if (gen !== generation) return;
    show(result);
  }

  fileInput.addEventListener("change", () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const buffer = reader.result;
      const bytes = buffer instanceof ArrayBuffer ? new Uint8Array(buffer) : new Uint8Array();
      decodeBytes(bytes);
    };
    reader.onerror = () => {
      note("That file could not be read on this device. Choose the WAV again, or use the Morse Code Decoder.");
    };
    reader.readAsArrayBuffer(file);
  });

  doc.getElementById("btn-example").addEventListener("click", () =>
    withBusy(busy, async () => {
      wpmInput.value = "20";
      const made = buildWav(SOS, { wpm: 20, freq: 600 });
      if (made.error) {
        note(made.error);
        return;
      }
      await decodeBytes(made.wav);
    }),
  );

  doc.getElementById("btn-copy").addEventListener("click", () =>
    withBusy(busy, async () => {
      if (!textOut.value && !morseOut.value) {
        note("There is nothing to copy yet. Choose a WAV or press Try example.");
        return;
      }
      const block = `${textOut.value}\n${morseOut.value}`.trim();
      const ok = await copyText(block);
      note(ok ? "Copied." : COPY_FAILED);
    }),
  );

  doc.getElementById("btn-share").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-share"), async () => {
      const text = morseOut.value || textOut.value;
      if (!text.trim()) {
        note("Decode a recording first, then press Share link. The audio file is not put in the link.");
        return;
      }
      const loc = globalThis.location;
      const url = `${loc.origin}${loc.pathname}#m=${encodeURIComponent(text)}`;
      const ok = await copyText(url);
      note(ok ? "Copied a link. Only the text is after the #. The recording is not in the link." : COPY_FAILED);
    }),
  );

  doc.getElementById("btn-clear").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-clear"), async () => {
      generation += 1;
      fileInput.value = "";
      morseOut.value = "";
      textOut.value = "";
      log.textContent = "";
      const loc = globalThis.location;
      if (loc && loc.hash && globalThis.history?.replaceState) {
        history.replaceState(null, "", loc.pathname + loc.search);
      }
      status.textContent = "Cleared.";
    }),
  );

  const hashed = readHash();
  if (hashed) {
    morseOut.value = hashed;
    const read = translate(hashed, "morse");
    textOut.value = read.error ? "" : read.output;
    status.textContent = "Loaded from the link. The recording itself is not in the link.";
  } else if (doc.documentElement?.dataset?.pctState === "example" || doc.documentElement?.dataset?.pctState === "saved") {
    wpmInput.value = wpmInput.value || "20";
    const made = buildWav(SOS, { wpm: Number(wpmInput.value) || 20, freq: 600 });
    if (!made.error) decodeBytes(made.wav);
  }
}

if (typeof document !== "undefined" && document.getElementById?.("audio-file")) {
  mount(document);
}
