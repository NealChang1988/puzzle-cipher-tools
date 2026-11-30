import { hangmanMatches, wrongLetters } from "../lib/patterns.js";
import { WORD_LIST_LOAD_ERROR, loadWordIndex } from "../lib/wordlist.js";
import { COPY_FAILED, copyText, withBusy } from "./ui.js";

function readHash() {
  const hash = globalThis.location?.hash || "";
  if (!hash || hash === "#") return null;
  const params = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  if (!params.has("p") && !params.has("w")) return null;
  return { pattern: params.get("p") || "", wrong: params.get("w") || "", guesses: params.get("g") || "" };
}

export function mount(doc) {
  const pattern = doc.getElementById("hangman-pattern");
  const wrong = doc.getElementById("hangman-wrong");
  const guesses = doc.getElementById("hangman-guesses");
  const left = doc.getElementById("hangman-left");
  const results = doc.getElementById("hangman-results");
  const status = doc.getElementById("hangman-status");
  let dictionary = null;
  let loading = null;
  let current = [];

  function say(text) {
    status.textContent = text;
  }
  function load() {
    if (dictionary) return Promise.resolve(dictionary);
    if (loading) return loading;
    loading = loadWordIndex()
      .then((index) => {
        dictionary = index;
        return index;
      })
      .catch(() => {
        loading = null;
        throw new Error(WORD_LIST_LOAD_ERROR);
      });
    return loading;
  }
  function paintLeft() {
    const start = Number(guesses.value);
    const used = wrongLetters(wrong.value).length;
    const remaining = Number.isFinite(start) ? Math.max(0, Math.round(start) - used) : 0;
    left.textContent = `Guesses left: ${remaining}`;
  }
  function paint(words) {
    results.textContent = "";
    current = words;
    for (let i = 0; i < words.length && i < 300; i++) {
      const item = doc.createElement("li");
      item.textContent = words[i];
      results.append(item);
    }
  }
  async function run() {
    paintLeft();
    if (!pattern.value.trim()) {
      paint([]);
      say("");
      return;
    }
    let index;
    try {
      index = await load();
    } catch (error) {
      say(error.message || WORD_LIST_LOAD_ERROR);
      return;
    }
    const found = hangmanMatches(index.words, index.levelOf, index.offensive, pattern.value, wrong.value);
    if (!found.ok) {
      paint([]);
      say(found.error);
      return;
    }
    paint(found.words);
    const extra = found.words.length > 300 ? " Showing the first 300. Add a letter you know to shorten the list." : "";
    const hidden = found.hidden ? ` ${found.hidden} offensive ${found.hidden === 1 ? "word" : "words"} hidden.` : "";
    say(found.words.length ? `${found.words.length} ${found.words.length === 1 ? "word still fits" : "words still fit"}.${hidden}${extra}` : "No word fits. Check the pattern, or remove a wrong letter.");
  }

  pattern.addEventListener("input", () => run());
  wrong.addEventListener("input", () => run());
  guesses.addEventListener("input", () => paintLeft());

  doc.getElementById("btn-example").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-example"), async () => {
      pattern.value = "c_t";
      wrong.value = "o";
      guesses.value = "6";
      await run();
      say("Example loaded. cat and cut still fit.");
    }),
  );
  doc.getElementById("btn-copy").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-copy"), async () => {
      if (!current.length) {
        say("There is nothing to copy yet. Type a pattern first.");
        return;
      }
      let text = "";
      const limit = Math.min(current.length, 300);
      for (let i = 0; i < limit; i++) {
        if (i) text += ", ";
        text += current[i];
      }
      const ok = await copyText(text);
      say(ok ? "Copied." : COPY_FAILED);
    }),
  );
  doc.getElementById("btn-share").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-share"), async () => {
      if (!pattern.value.trim()) {
        say("Type a pattern first, then press Share link.");
        return;
      }
      const loc = globalThis.location;
      const url = `${loc.origin}${loc.pathname}#p=${encodeURIComponent(pattern.value)}&w=${encodeURIComponent(wrong.value)}&g=${encodeURIComponent(guesses.value)}`;
      const ok = await copyText(url);
      say(ok ? "Copied a link. The pattern is only in the # part, which is not uploaded." : COPY_FAILED);
    }),
  );
  doc.getElementById("btn-clear").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-clear"), async () => {
      pattern.value = "";
      wrong.value = "";
      guesses.value = "6";
      paint([]);
      paintLeft();
      const loc = globalThis.location;
      if (loc && loc.hash && globalThis.history?.replaceState) history.replaceState(null, "", loc.pathname + loc.search);
      say("Cleared.");
    }),
  );

  paintLeft();
  const hashed = readHash();
  if (hashed) {
    pattern.value = hashed.pattern;
    wrong.value = hashed.wrong;
    if (hashed.guesses) guesses.value = hashed.guesses;
    run();
  }
}

if (typeof document !== "undefined" && document.getElementById?.("hangman-pattern")) mount(document);
