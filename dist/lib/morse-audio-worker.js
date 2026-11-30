import { decodeMorseWav } from "./morse-audio.js";

self.onmessage = (event) => {
  const data = event.data || {};
  const result = decodeMorseWav(data.wav, { wpm: data.wpm });
  self.postMessage({ id: data.id, result });
};
