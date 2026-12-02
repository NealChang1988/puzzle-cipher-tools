import {
  NO_MATCH,
  PAGE_SIZE,
  findMissing,
} from "../lib/missing-letter.js";
import { WORD_LIST_LOAD_ERROR, loadWordIndex } from "../lib/wordlist.js";
import { COPY_FAILED, copyText, withBusy } from "./ui.js";

function readQuery() {
  const search = globalThis.location?.search || "";
  if (!search || search === "?") return null;
  const params = new URLSearchParams(search.charAt(0) === "?" ? search.slice(1) : search);
  if (!params.has("p") && !params.has("l") && !params.has("x") && !params.has("s") && !params.has("e") && !params.has("o")) {
    return null;
  }
  return {
    pattern: params.get("p") || "",
    length: params.get("l") || "",
    exclude: params.get("x") || "",
    starts: params.get("s") || "",
    ends: params.get("e") || "",
    order: params.get("o") === "az" ? "alpha" : "length",
  };
}

function commas(n) {
  const text = String(n);
  let out = "";
  for (let i = 0; i < text.length; i++) {
    if (i && (text.length - i) % 3 === 0) out += ",";
    out += text.charAt(i);
  }
  return out;
}

function byAlpha(a, b) {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

export function mount(doc) {
  const pattern = doc.getElementById("ml-pattern");
  const length = doc.getElementById("ml-length");
  const exclude = doc.getElementById("ml-exclude");
  const starts = doc.getElementById("ml-starts");
  const ends = doc.getElementById("ml-ends");
  const results = doc.getElementById("ml-results");
  const status = doc.getElementById("ml-status");
  const more = doc.getElementById("btn-more");
  const byLength = doc.getElementById("btn-by-length");
  const alpha = doc.getElementById("btn-az");
  let dictionary = null;
  let loading = null;
  let last = null;
  let shown = PAGE_SIZE;
  let order = "length";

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
  function syncOrder() {
    byLength.setAttribute("aria-pressed", order === "length" ? "true" : "false");
    alpha.setAttribute("aria-pressed", order === "alpha" ? "true" : "false");
  }
  function viewOf(words) {
    if (order === "alpha") return words.slice().sort(byAlpha);
    return words;
  }
  function wordButton(word) {
    const li = doc.createElement("li");
    const button = doc.createElement("button");
    button.type = "button";
    button.setAttribute("class", "word");
    button.textContent = word;
    button.addEventListener("click", () =>
      withBusy(button, async () => {
        const ok = await copyText(word);
        say(ok ? `Copied ${word}.` : COPY_FAILED);
      }),
    );
    li.append(button);
    return li;
  }
  function paint() {
    results.replaceChildren();
    if (!last) {
      results.textContent = "Matching words will show up here.";
      more.hidden = true;
      return;
    }
    if (!last.ok) {
      const p = doc.createElement("p");
      p.className = "error";
      p.textContent = last.error;
      results.append(p);
      more.hidden = true;
      return;
    }
    const summary = doc.createElement("p");
    summary.className = "count";
    const noun = last.words.length === 1 ? "word" : "words";
    summary.textContent = last.hidden
      ? `${commas(last.words.length)} ${noun}. ${commas(last.hidden)} hidden.`
      : `${commas(last.words.length)} ${noun}.`;
    results.append(summary);
    if (!last.words.length) {
      const empty = doc.createElement("p");
      empty.textContent = NO_MATCH;
      results.append(empty);
      more.hidden = true;
      return;
    }
    const view = viewOf(last.words);
    const slice = view.slice(0, shown);
    if (order === "alpha") {
      const ul = doc.createElement("ul");
      ul.className = "words";
      for (let i = 0; i < slice.length; i++) ul.append(wordButton(slice[i]));
      results.append(ul);
    } else {
      let group = 0;
      let ul = null;
      for (let i = 0; i < slice.length; i++) {
        const word = slice[i];
        if (word.length !== group) {
          group = word.length;
          const heading = doc.createElement("h3");
          heading.textContent = `${group} letters`;
          results.append(heading);
          ul = doc.createElement("ul");
          ul.className = "words";
          results.append(ul);
        }
        ul.append(wordButton(word));
      }
    }
    more.hidden = shown >= view.length;
  }
  async function run() {
    let index;
    try {
      index = await load();
    } catch (error) {
      say(error.message || WORD_LIST_LOAD_ERROR);
      return;
    }
    last = findMissing(index.words, index.offensive, {
      pattern: pattern.value,
      length: length.value,
      exclude: exclude.value,
      starts: starts.value,
      ends: ends.value,
    });
    shown = PAGE_SIZE;
    paint();
    if (!last.ok) {
      say(last.error);
      return;
    }
    if (!last.words.length) {
      say(NO_MATCH);
      return;
    }
    say(order === "alpha" ? "Alphabetical order. Click a word to copy it, or press Copy all." : "Shortest words are first. Click a word to copy it, or press Copy all.");
  }
  function queryFromForm() {
    const params = new URLSearchParams();
    if (pattern.value) params.set("p", pattern.value);
    if (length.value) params.set("l", length.value);
    if (exclude.value) params.set("x", exclude.value);
    if (starts.value) params.set("s", starts.value);
    if (ends.value) params.set("e", ends.value);
    if (order === "alpha") params.set("o", "az");
    return params.toString();
  }

  doc.getElementById("btn-find").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-find"), () => run()),
  );
  doc.getElementById("btn-example").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-example"), async () => {
      pattern.value = "A_P_E";
      length.value = "";
      exclude.value = "";
      starts.value = "";
      ends.value = "";
      await run();
      say("Example loaded. ample and apple.");
    }),
  );
  more.addEventListener("click", () => {
    shown += PAGE_SIZE;
    paint();
  });
  byLength.addEventListener("click", () => {
    order = "length";
    syncOrder();
    if (last) paint();
  });
  alpha.addEventListener("click", () => {
    order = "alpha";
    syncOrder();
    if (last) paint();
  });
  doc.getElementById("btn-copy").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-copy"), async () => {
      if (!last?.ok || !last.words.length) {
        say("There are no words to copy. Change the pattern and press Find words.");
        return;
      }
      const view = viewOf(last.words);
      const ok = await copyText(view.join("\n"));
      say(ok ? `Copied ${view.length} words.` : COPY_FAILED);
    }),
  );
  doc.getElementById("btn-link").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-link"), async () => {
      const loc = globalThis.location;
      const qs = queryFromForm();
      const url = `${loc.origin}${loc.pathname}${qs ? `?${qs}` : ""}`;
      const ok = await copyText(url);
      say(ok ? "Copied a link that restores this search." : COPY_FAILED);
    }),
  );
  doc.getElementById("btn-clear").addEventListener("click", () => {
    pattern.value = "";
    length.value = "";
    exclude.value = "";
    starts.value = "";
    ends.value = "";
    last = null;
    shown = PAGE_SIZE;
    order = "length";
    syncOrder();
    paint();
    const loc = globalThis.location;
    if (loc && loc.search && globalThis.history?.replaceState) history.replaceState(null, "", loc.pathname);
    say("Cleared.");
  });

  const startup = readQuery();
  if (startup) {
    pattern.value = startup.pattern;
    length.value = startup.length;
    exclude.value = startup.exclude;
    starts.value = startup.starts;
    ends.value = startup.ends;
    order = startup.order;
    syncOrder();
    return run();
  }
  syncOrder();
  paint();
  return Promise.resolve();
}

if (typeof document !== "undefined" && document.getElementById?.("ml-pattern")) mount(document);
