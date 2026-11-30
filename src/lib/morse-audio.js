/**
 * Decode a Morse tone recording by volume (on versus off).
 * A WAV from buildWav("... --- ...", { wpm: 20, freq: 600 }) reads back as SOS.
 */

import { translate } from "./morse.js";

export const MAX_AUDIO_MS = 10 * 60 * 1000;

const TOO_LONG =
  "This recording is longer than 10 minutes. Shorten it, or use the Morse Code Decoder and type the dots and dashes.";
const NOISY =
  "This recording may be uneven or noisy, so it could not be read as Morse. Try the Morse Code Decoder and type the dots and dashes.";
const NOT_WAV =
  "This file is not a WAV recording. Choose a WAV, or type the dots and dashes in the Morse Code Decoder.";
const NOT_PCM =
  "This WAV is not 16-bit PCM, which is the kind this page can read. Export a simple WAV, or use the Morse Code Decoder.";

function ascii(bytes, offset, length) {
  let text = "";
  for (let i = 0; i < length; i++) text += String.fromCharCode(bytes[offset + i]);
  return text;
}

export function parseWavPcm(bytes) {
  const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || []);
  if (data.length < 44) return { error: NOT_WAV };
  if (ascii(data, 0, 4) !== "RIFF" || ascii(data, 8, 4) !== "WAVE") return { error: NOT_WAV };
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let offset = 12;
  let sampleRate = 0;
  let channels = 0;
  let bits = 0;
  let format = 0;
  let pcm = null;
  while (offset + 8 <= data.length) {
    const id = ascii(data, offset, 4);
    const size = view.getUint32(offset + 4, true);
    const body = offset + 8;
    if (id === "fmt ") {
      format = view.getUint16(body, true);
      channels = view.getUint16(body + 2, true);
      sampleRate = view.getUint32(body + 4, true);
      bits = view.getUint16(body + 14, true);
    } else if (id === "data") {
      pcm = { body, size };
      break;
    }
    const step = size + (size % 2);
    offset = body + step;
  }
  if (!pcm || format !== 1 || bits !== 16 || channels < 1 || !sampleRate) return { error: NOT_PCM };
  const frame = 2 * channels;
  const count = Math.floor(pcm.size / frame);
  const samples = new Float32Array(count);
  let cursor = pcm.body;
  for (let i = 0; i < count; i++) {
    let sum = 0;
    for (let c = 0; c < channels; c++) {
      sum += view.getInt16(cursor, true) / 32768;
      cursor += 2;
    }
    samples[i] = sum / channels;
  }
  return { samples, sampleRate };
}

function runsOf(samples, sampleRate, threshold) {
  const runs = [];
  if (!samples.length) return runs;
  const window = Math.max(1, Math.round(sampleRate * 0.005));
  let on = false;
  let count = 0;
  let started = false;
  for (let i = 0; i < samples.length; i += window) {
    const end = Math.min(samples.length, i + window);
    let peak = 0;
    for (let j = i; j < end; j++) {
      const amp = samples[j] < 0 ? -samples[j] : samples[j];
      if (amp > peak) peak = amp;
    }
    const hot = peak >= threshold;
    const samplesInWindow = end - i;
    if (!started) {
      on = hot;
      count = samplesInWindow;
      started = true;
      continue;
    }
    if (hot === on) count += samplesInWindow;
    else {
      runs.push({ on, ms: (count / sampleRate) * 1000 });
      on = hot;
      count = samplesInWindow;
    }
  }
  if (started) runs.push({ on, ms: (count / sampleRate) * 1000 });
  return runs;
}

function morseFromRuns(runs, unitMs) {
  const letters = [];
  const words = [];
  let letter = "";
  function pushLetter() {
    if (!letter) return;
    letters.push(letter);
    letter = "";
  }
  function pushWord() {
    pushLetter();
    if (!letters.length) return;
    let word = "";
    for (let i = 0; i < letters.length; i++) {
      if (i) word += " ";
      word += letters[i];
    }
    words.push(word);
    letters.length = 0;
  }
  let started = false;
  for (let i = 0; i < runs.length; i++) {
    const run = runs[i];
    if (!started) {
      if (!run.on) continue;
      started = true;
    }
    const units = run.ms / unitMs;
    if (run.on) {
      letter += units < 2 ? "." : "-";
    } else if (units < 2) {
      /* gap inside a letter */
    } else if (units < 5) {
      pushLetter();
    } else {
      pushWord();
    }
  }
  pushWord();
  let morse = "";
  for (let i = 0; i < words.length; i++) {
    if (i) morse += " / ";
    morse += words[i];
  }
  return morse;
}

export function decodeMorseWav(bytes, { wpm = 20 } = {}) {
  const parsed = parseWavPcm(bytes);
  if (parsed.error) return { error: parsed.error, morse: "", text: "" };
  const durationMs = (parsed.samples.length / parsed.sampleRate) * 1000;
  if (durationMs > MAX_AUDIO_MS) return { error: TOO_LONG, morse: "", text: "" };
  let max = 0;
  for (let i = 0; i < parsed.samples.length; i++) {
    const amp = parsed.samples[i] < 0 ? -parsed.samples[i] : parsed.samples[i];
    if (amp > max) max = amp;
  }
  if (max < 0.01) return { error: NOISY, morse: "", text: "" };
  const speed = Number(wpm);
  const unitMs = 1200 / (Number.isFinite(speed) && speed > 0 ? speed : 20);
  const morse = morseFromRuns(runsOf(parsed.samples, parsed.sampleRate, max * 0.2), unitMs);
  if (!morse) return { error: NOISY, morse: "", text: "" };
  const result = translate(morse, "morse");
  if (result.error) return { error: result.error, morse, text: "" };
  const bare = String(result.output || "").replace(/[#\s]/g, "");
  if (!bare) return { error: NOISY, morse, text: "" };
  return { error: null, morse, text: result.output };
}
