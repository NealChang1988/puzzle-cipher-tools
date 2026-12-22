import { findPhrases } from "../lib/anagram-phrase.js";
import { WORD_LIST_LOAD_ERROR, loadWordIndex } from "../lib/wordlist.js";
import { COPY_FAILED, copyText, withBusy } from "./ui.js";

const LOAD_ERROR = WORD_LIST_LOAD_ERROR.replace("Find words", "Find phrases");

function readHash() {
  const hash = globalThis.location?.hash || "";
  if (!hash || hash === "#") return null;
  const params = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  if (!params.has("q") && !params.has("n")) return null;
  return { text: params.get("q") || "", range: params.get("n") || "2-3" };
}

export function mount(doc) {
  const input = doc.getElementById("anagram-input");
  const results = doc.getElementById("anagram-results");
  const status = doc.getElementById("anagram-status");
  const count = doc.getElementById("anagram-count");
  let index = null;
  let phrases = [];

  function paint(made) {
    results.textContent = "";
    phrases = [];
    if (!made || made.empty) {
      results.textContent = "Phrases that use every letter will show up here.";
      return;
    }
    if (!made.ok) {
      const p = doc.createElement("p");
      p.setAttribute("class", "error");
      p.textContent = made.error;
      results.append(p);
      return;
    }
    if (!made.phrases.length) {
      const p = doc.createElement("p");
      p.textContent = made.partial
        ? "Time ran out before a phrase was found. Try fewer words, or shorten the name and press Find phrases again."
        : "No phrase found that uses every letter. Try a different word count, or open the Anagram Solver for one word.";
      results.append(p);
      return;
    }
    const list = doc.createElement("ul");
    list.setAttribute("class", "phrase-list");
    for (let i = 0; i < made.phrases.length; i++) {
      const phrase = made.phrases[i];
      phrases.push(phrase);
      const li = doc.createElement("li");
      const btn = doc.createElement("button");
      btn.type = "button";
      btn.textContent = phrase;
      btn.addEventListener("click", () =>
        withBusy(btn, async () => {
          const ok = await copyText(phrase);
          status.textContent = ok ? `Copied ${phrase}.` : COPY_FAILED;
        }),
      );
      li.append(btn);
      list.append(li);
    }
    results.append(list);
  }

  async function run() {
    await withBusy(doc.getElementById("btn-find"), async () => {
      try {
        if (!index) index = await loadWordIndex();
      } catch {
        status.textContent = LOAD_ERROR;
        return;
      }
      const made = findPhrases(index, input.value, { range: count.value });
      paint(made);
      if (!made.ok) status.textContent = "";
      else if (made.empty) status.textContent = "Type a name or phrase, then press Find phrases.";
      else if (made.partial && made.phrases.length) status.textContent = "Time ran out. These phrases were found so far.";
      else if (made.phrases.length) status.textContent = `${made.phrases.length} phrases. Common words are listed first. Click a phrase to copy it.`;
      else status.textContent = "";
    });
  }

  doc.getElementById("btn-find").addEventListener("click", () => run());
  doc.getElementById("btn-example").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-example"), async () => {
      input.value = "CLINT EASTWOOD";
      count.value = "2-3";
      await run();
      if ((results.textContent || "").includes("OLD WEST ACTION")) {
        status.textContent = "Example loaded. OLD WEST ACTION is in the list.";
      }
    }),
  );
  doc.getElementById("btn-copy").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-copy"), async () => {
      if (!phrases.length) {
        status.textContent = "There is nothing to copy yet. Press Find phrases first.";
        return;
      }
      let text = phrases[0];
      for (let i = 1; i < phrases.length; i++) text += "\n" + phrases[i];
      const ok = await copyText(text);
      status.textContent = ok ? "Copied." : COPY_FAILED;
    }),
  );
  doc.getElementById("btn-share").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-share"), async () => {
      if (!input.value.trim()) {
        status.textContent = "Type a name first, then press Share link.";
        return;
      }
      const loc = globalThis.location;
      const url = `${loc.origin}${loc.pathname}#q=${encodeURIComponent(input.value)}&n=${encodeURIComponent(count.value)}`;
      const ok = await copyText(url);
      status.textContent = ok ? "Copied a link. The name is only in the # part, which is not uploaded." : COPY_FAILED;
    }),
  );
  doc.getElementById("btn-clear").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-clear"), async () => {
      input.value = "";
      count.value = "2-3";
      phrases = [];
      paint({ empty: true });
      const loc = globalThis.location;
      if (loc && loc.hash && globalThis.history?.replaceState) history.replaceState(null, "", loc.pathname + loc.search);
      status.textContent = "Cleared.";
    }),
  );

  const hashed = readHash();
  const state = doc.documentElement?.dataset?.pctState;
  if (hashed) {
    input.value = hashed.text;
    const options = count.children || [];
    for (let i = 0; i < options.length; i++) {
      if (options[i].value === hashed.range) count.value = hashed.range;
    }
    run();
  } else if ((state === "example" || state === "saved") && input.value.trim()) {
    run();
  } else paint({ empty: true });
}

if (typeof document !== "undefined" && document.getElementById?.("anagram-input")) mount(document);
