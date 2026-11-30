import { wordLadder } from "../lib/patterns.js";
import { WORD_LIST_LOAD_ERROR, loadWordIndex } from "../lib/wordlist.js";
import { COPY_FAILED, copyText, withBusy } from "./ui.js";

function readHash() {
  const hash = globalThis.location?.hash || "";
  if (!hash || hash === "#") return null;
  const params = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  if (!params.has("a") && !params.has("b")) return null;
  return { start: params.get("a") || "", end: params.get("b") || "" };
}

function joinPath(path) {
  let text = "";
  for (let i = 0; i < path.length; i++) {
    if (i) text += " \u2192 ";
    text += path[i];
  }
  return text;
}

export function mount(doc) {
  const start = doc.getElementById("ladder-start");
  const end = doc.getElementById("ladder-end");
  const pathEl = doc.getElementById("ladder-path");
  const status = doc.getElementById("ladder-status");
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
  async function run() {
    if (!start.value.trim() || !end.value.trim()) {
      current = [];
      pathEl.textContent = "";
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
    const made = wordLadder(index.words, index.offensive, start.value, end.value);
    if (!made.ok) {
      current = [];
      pathEl.textContent = "";
      say(made.error);
      return;
    }
    current = made.path;
    pathEl.textContent = joinPath(made.path);
    say(made.steps === 0 ? "Those are the same word." : `Shortest path: ${made.steps} ${made.steps === 1 ? "step" : "steps"}.`);
  }

  start.addEventListener("input", () => run());
  end.addEventListener("input", () => run());

  doc.getElementById("btn-example").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-example"), async () => {
      start.value = "COLD";
      end.value = "WARM";
      await run();
    }),
  );
  doc.getElementById("btn-copy").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-copy"), async () => {
      if (!current.length) {
        say("There is no path to copy yet. Type two words first.");
        return;
      }
      const ok = await copyText(joinPath(current));
      say(ok ? "Copied." : COPY_FAILED);
    }),
  );
  doc.getElementById("btn-share").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-share"), async () => {
      if (!start.value.trim() || !end.value.trim()) {
        say("Type both words first, then press Share link.");
        return;
      }
      const loc = globalThis.location;
      const url = `${loc.origin}${loc.pathname}#a=${encodeURIComponent(start.value)}&b=${encodeURIComponent(end.value)}`;
      const ok = await copyText(url);
      say(ok ? "Copied a link. The words are only in the # part, which is not uploaded." : COPY_FAILED);
    }),
  );
  doc.getElementById("btn-clear").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-clear"), async () => {
      start.value = "";
      end.value = "";
      current = [];
      pathEl.textContent = "";
      const loc = globalThis.location;
      if (loc && loc.hash && globalThis.history?.replaceState) history.replaceState(null, "", loc.pathname + loc.search);
      say("Cleared.");
    }),
  );

  const hashed = readHash();
  if (hashed) {
    start.value = hashed.start;
    end.value = hashed.end;
    run();
  }
}

if (typeof document !== "undefined" && document.getElementById?.("ladder-start")) mount(document);
