import { buildWav, soundDurationMs, translate } from "../lib/morse.js";
import { practiceCorrect } from "../lib/morse-practice.js";
import { loadWordIndex } from "../lib/wordlist.js";
import { COPY_FAILED, copyText, downloadBlob, withBusy } from "./ui.js";

const SOS = "SOS";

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
  const answer = doc.getElementById("practice-answer");
  const prompt = doc.getElementById("practice-prompt");
  const verdict = doc.getElementById("practice-verdict");
  const status = doc.getElementById("practice-status");
  const wpmInput = doc.getElementById("practice-wpm");
  const busy = ["btn-example", "btn-play", "btn-again", "btn-wav", "btn-new"].map((id) => doc.getElementById(id));
  const reveal = doc.getElementById("btn-reveal");
  const revealed = doc.getElementById("practice-reveal");
  let target = "";
  let mode = "hear";
  let shown = false;
  let words = [];
  let loading = null;

  function wpm() {
    const value = Number(wpmInput.value);
    if (!Number.isFinite(value)) return 20;
    return Math.min(40, Math.max(5, Math.round(value)));
  }

  function morseFor(text) {
    const result = translate(text, "text");
    return result.error ? "" : result.output;
  }

  function currentWav() {
    const morse = morseFor(target);
    if (!morse) return { error: "There is nothing to play yet. Press Try example." };
    return buildWav(morse, { wpm: wpm(), freq: 600 });
  }

  function hideAnswer() {
    shown = false;
    revealed.textContent = "";
    revealed.setAttribute("hidden", "");
    reveal.setAttribute("hidden", "");
  }

  function showPrompt() {
    if (!target) {
      prompt.textContent = "Press Try example to hear a short signal at 20 WPM.";
      return;
    }
    if (mode === "read") {
      prompt.textContent = `Type the Morse for ${target}.`;
      return;
    }
    prompt.textContent = "Listen, then type the letters. Case does not matter.";
  }

  function judge() {
    if (!target) {
      verdict.textContent = "";
      verdict.removeAttribute("data-correct");
      return;
    }
    const typed = answer.value;
    if (!typed.trim()) {
      verdict.textContent = "";
      verdict.removeAttribute("data-correct");
      return;
    }
    const expected = mode === "read" ? morseFor(target) : target;
    const ok = practiceCorrect(typed, expected);
    verdict.textContent = ok ? "Correct." : "Incorrect.";
    verdict.setAttribute("data-correct", ok ? "true" : "false");
    if (!ok && mode === "hear" && !shown) reveal.removeAttribute("hidden");
    else if (ok || mode !== "hear") reveal.setAttribute("hidden", "");
  }

  function setMode(next) {
    mode = next;
    doc.getElementById("mode-hear").setAttribute("aria-pressed", mode === "hear" ? "true" : "false");
    doc.getElementById("mode-read").setAttribute("aria-pressed", mode === "read" ? "true" : "false");
    showPrompt();
    judge();
  }

  function loadDrill(text) {
    target = String(text || "").trim().toUpperCase();
    answer.value = "";
    hideAnswer();
    showPrompt();
    verdict.textContent = "";
    verdict.removeAttribute("data-correct");
    const made = currentWav();
    if (made.error) {
      status.textContent = made.error;
      return made;
    }
    const ms = Math.round(soundDurationMs(morseFor(target), wpm()));
    status.textContent = `New word ready. ${target.length} letters, ${ms} ms at ${wpm()} WPM. Press Play.`;
    return made;
  }

  async function play() {
    const made = currentWav();
    if (made.error) {
      status.textContent = made.error;
      return;
    }
    const ms = Math.round(made.durationMs);
    status.textContent = `Playing. ${ms} ms at ${wpm()} WPM.`;
    try {
      const blob = new Blob([made.wav], { type: "audio/wav" });
      const url = globalThis.URL?.createObjectURL ? URL.createObjectURL(blob) : "";
      if (!url || typeof Audio === "undefined") return;
      const audio = new Audio(url);
      await audio.play();
      if (globalThis.URL?.revokeObjectURL) setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch {
      /* The tone is still prepared. Playback can fail when sound is blocked. */
    }
  }

  function loadWordList() {
    if (loading) return loading;
    loading = loadWordIndex().then((index) => {
      const picked = [];
      for (let i = 0; i < index.words.length; i++) {
        const word = index.words[i];
        if (word.length < 3 || word.length > 5) continue;
        if (index.offensive.has(word)) continue;
        if ((index.levelOf.get(word) || 0) !== 10) continue;
        picked.push(word.toUpperCase());
      }
      words = picked;
      return words;
    });
    return loading;
  }

  answer.addEventListener("input", () => judge());
  wpmInput.addEventListener("input", () => {
    if (target) loadDrill(target);
  });
  doc.getElementById("mode-hear").addEventListener("click", () => setMode("hear"));
  doc.getElementById("mode-read").addEventListener("click", () => setMode("read"));

  doc.getElementById("btn-example").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-example"), async () => {
      wpmInput.value = "20";
      setMode("hear");
      loadDrill(SOS);
      await play();
    }),
  );

  doc.getElementById("btn-play").addEventListener("click", () => withBusy(doc.getElementById("btn-play"), () => play()));
  doc.getElementById("btn-again").addEventListener("click", () => withBusy(doc.getElementById("btn-again"), () => play()));

  doc.getElementById("btn-wav").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-wav"), async () => {
      const made = currentWav();
      if (made.error) {
        status.textContent = made.error;
        return;
      }
      const name = mode === "hear" && !shown ? "morse-practice.wav" : `morse-${target.toLowerCase() || "practice"}.wav`;
      downloadBlob(doc, name, new Blob([made.wav], { type: "audio/wav" }));
      status.textContent = "Downloaded the tone.";
    }),
  );

  doc.getElementById("btn-new").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-new"), async () => {
      try {
        await loadWordList();
      } catch {
        status.textContent = "The word list did not load. Press Try example to practise SOS.";
        return;
      }
      if (!words.length) {
        status.textContent = "No short words were ready. Press Try example to practise SOS.";
        return;
      }
      const word = words[Math.floor(Math.random() * words.length)];
      loadDrill(word);
    }),
  );

  reveal.setAttribute("hidden", "");
  reveal.addEventListener("click", () => {
    if (!target || mode !== "hear") return;
    shown = true;
    revealed.removeAttribute("hidden");
    revealed.textContent = `The word is ${target}.`;
    reveal.setAttribute("hidden", "");
  });

  doc.getElementById("btn-clear").addEventListener("click", () => {
    answer.value = "";
    judge();
    status.textContent = "Cleared the answer. The drill is still ready.";
  });

  doc.getElementById("btn-share")?.addEventListener("click", () =>
    withBusy(doc.getElementById("btn-share"), async () => {
      const word = target || "SOS";
      const loc = globalThis.location;
      const url = `${loc.origin}${loc.pathname}#m=${encodeURIComponent(word)}`;
      const ok = await copyText(url);
      status.textContent = ok
        ? "Copied a link. The drill is only in the # part, which is not uploaded."
        : COPY_FAILED;
    }),
  );

  const hashed = readHash();
  if (hashed) loadDrill(hashed);
  else if (doc.documentElement?.dataset?.pctState === "example" || doc.documentElement?.dataset?.pctState === "saved") {
    setMode("read");
    loadDrill(SOS);
  }
}

if (typeof document !== "undefined" && document.getElementById?.("practice-answer")) {
  mount(document);
}
