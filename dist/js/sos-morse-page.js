import {
  MAX_SOUND_MS,
  buildWav,
  segments,
  soundDurationMs,
  timings,
  translate,
  unitCount,
  unknownMessage,
} from "../lib/morse.js";
import { COPY_FAILED, copyText, downloadBlob, slugName, withBusy } from "./ui.js";

const WPM = 20;

function readHash() {
  const hash = globalThis.location?.hash || "";
  if (!hash.startsWith("#m=")) return null;
  try {
    return decodeURIComponent(hash.slice(3));
  } catch {
    return hash.slice(3);
  }
}

export function mount(doc) {
  const input = doc.getElementById("sos-input");
  const output = doc.getElementById("sos-output");
  const note = doc.getElementById("sos-note");
  const timing = doc.getElementById("sos-timing");
  const status = doc.getElementById("sos-status");
  let audio = null;
  let oscillator = null;

  function current() {
    return translate(input.value, "auto");
  }

  function render() {
    const result = current();
    if (result.error) {
      output.value = "";
      note.textContent = result.error;
      timing.textContent = "";
      return;
    }
    output.value = result.output || "";
    note.textContent = result.unknown?.length ? unknownMessage(result.unknown) : "";
    if (result.morse) {
      const units = unitCount(result.morse);
      const ms = Math.round(soundDurationMs(result.morse, WPM));
      timing.textContent = `${units} units, ${ms} ms at 20 words per minute.`;
    } else timing.textContent = "";
  }

  input.addEventListener("input", () => {
    status.textContent = "";
    render();
  });

  doc.getElementById("btn-example").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-example"), async () => {
      input.value = "SOS";
      render();
      status.textContent = "Example loaded.";
    }),
  );
  doc.getElementById("btn-play").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-play"), async () => {
      const result = current();
      if (result.error) {
        status.textContent = result.error;
        return;
      }
      if (!result.morse) {
        status.textContent = "There is nothing to play yet. Type a message first.";
        return;
      }
      if (soundDurationMs(result.morse, WPM) > MAX_SOUND_MS) {
        status.textContent = "This sound is longer than 10 minutes. Shorten the message and press Play again.";
        return;
      }
      const played = await play(result.morse);
      const sos = result.morse === "... --- ...";
      status.textContent = played
        ? sos
          ? "Playing three short, three long, three short."
          : "Playing."
        : "This browser did not play the sound. Press Download WAV and open the file instead.";
    }),
  );
  doc.getElementById("btn-wav").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-wav"), async () => {
      const result = current();
      if (result.error) {
        status.textContent = result.error;
        return;
      }
      const built = buildWav(result.morse || "", { wpm: WPM, freq: 600 });
      if (built.error) {
        status.textContent = built.error;
        return;
      }
      const name = `morse-${slugName(result.plain || "sos", "sos")}.wav`;
      downloadBlob(doc, name, new Blob([built.wav], { type: "audio/wav" }));
      status.textContent = `Downloaded ${name}. ${Math.round(built.durationMs)} ms at 20 words per minute.`;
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
      const url = `${loc.origin}${loc.pathname}#m=${encodeURIComponent(input.value)}`;
      const ok = await copyText(url);
      status.textContent = ok ? "Copied a link. The message is only in the # part, which is not uploaded." : COPY_FAILED;
    }),
  );
  doc.getElementById("btn-clear").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-clear"), async () => {
      stopNode(oscillator);
      oscillator = null;
      input.value = "";
      output.value = "";
      note.textContent = "";
      timing.textContent = "";
      const loc = globalThis.location;
      if (loc && loc.hash && globalThis.history?.replaceState) history.replaceState(null, "", loc.pathname + loc.search);
      status.textContent = "Cleared.";
    }),
  );

  const hashed = readHash();
  if (hashed !== null) input.value = hashed;
  render();

  async function play(morse) {
    const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Ctx) return false;
    try {
      if (!audio) audio = new Ctx();
      if (audio.state === "suspended" && audio.resume) await audio.resume();
      stopNode(oscillator);
      const dot = timings(WPM).dot / 1000;
      const t0 = (audio.currentTime || 0) + 0.03;
      let t = t0;
      const osc = audio.createOscillator();
      const gain = audio.createGain ? audio.createGain() : null;
      osc.frequency.value = 600;
      if (gain) {
        osc.connect(gain);
        gain.connect(audio.destination);
        gain.gain.setValueAtTime(0, t0);
      } else osc.connect(audio.destination);
      for (const seg of segments(morse)) {
        const dur = seg.units * dot;
        if (seg.on && gain) {
          gain.gain.setValueAtTime(0.7, t);
          gain.gain.setValueAtTime(0, t + Math.max(0, dur - 0.005));
        }
        t += dur;
      }
      osc.start(t0);
      osc.stop(t + 0.02);
      oscillator = osc;
      return true;
    } catch {
      return false;
    }
  }
}

function stopNode(node) {
  try {
    node?.stop?.();
  } catch {
    /* already stopped */
  }
}

if (typeof document !== "undefined" && document.getElementById?.("sos-input")) mount(document);
