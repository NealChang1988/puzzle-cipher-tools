import { copyText } from "./ui.js";

const KILLER =
  "5: 0\n3: 1\n7: 4\n6: 9\n1: 12\n9: 13\n5: 14\n9: 19\n8: 20\n6: 25\n8: 27\n6: 31\n3: 35\n4: 36\n8: 39\n3: 41\n1: 44\n7: 45\n2: 49\n6: 53\n6: 55\n2: 60\n8: 61\n4: 66\n1: 67\n9: 68\n5: 71\n8: 76\n7: 79\n9: 80\n10: 2 3\n17: 5 6\n3: 7 8\n9: 10 11\n7: 15 16\n8: 17\n4: 18 21\n6: 22 23\n12: 24 26\n14: 28 29\n8: 30 32\n6: 33 34\n8: 37 38\n12: 40 42\n9: 43\n4: 46 47\n13: 48 50\n13: 51 52\n10: 54 56\n8: 57 58\n11: 59 62\n10: 63 64\n13: 65 69\n3: 70\n7: 72 73\n7: 74 75\n7: 77 78";

const WS_GRID = ["CATXDOG", "ORANGEQ", "LMPEARZ", "DBANANA", "WOLFRED", "APPLEST", "YHORSEW"].join("\n");
const WS_WORDS = ["CAT", "DOG", "ORANGE", "PEAR", "BANANA", "WOLF", "APPLE", "HORSE", "COLD", "RED", "ZEBRA"].join("\n");
const SUDOKU = "530070000600195000098000060800060003400803001700020006060000280000419005000080079";
const CRYPTO =
  "YGXK LEGKT QFR LTCTF NTQKL QUG GXK YQZITKL WKGXUIZ YGKZI GF ZIOL EGFZOFTFZ Q FTV FQZOGF";

export const DEFAULTS = {
  morse: { "morse-input": "SOS", wpm: "20", pitch: "600" },
  anagram: { "letters-input": "LISTEN", "mode-all": true, "mode-any": false, "min-length": "3" },
  unscramble: { "letters-input": "P, L, O, E", "mode-all": false, "mode-any": true, "min-length": "3" },
  sudoku: { "paste-input": SUDOKU },
  maze: { "maze-title": "Class maze", "maze-width": "10", "maze-height": "10", "maze-seed": "12345", "maze-thickness": "2" },
  wingdings: { "wd-text": "Hello" },
  wordsearch: {
    "ws-title": "",
    "ws-words": "cat, dog, elephant, zebra, lion, hippo, ice cream, T-Rex",
    "ws-size": "12",
    "ws-seed": "1",
    "ws-case": "upper",
    "dir-E": true,
    "dir-S": true,
    "dir-SE": true,
    "dir-NE": true,
    "dir-W": false,
    "dir-N": false,
    "dir-NW": false,
    "dir-SW": false,
  },
  cryptogram: { "crypto-text": CRYPTO, "crypto-known": "", "crypto-self": true },
  crossword: { "cross-pattern": "C?T", "cross-length": "3" },
  "cipher-decoder": { "cipher-input": "... --- ..." },
  "cipher-identifier": { "cipher-input": "KHOOR ZRUOG" },
  nonogram: { "row-clues": "1 1\n5\n3\n5\n1 1", "col-clues": "1 1\n5\n3\n5\n1 1" },
  "morse-chart": { "chart-input": "SOS" },
  rot13: { "rot13-input": "HELLO" },
  "morse-decoder": { "morse-decode-input": "... --- ..." },
  "morse-audio": { "audio-wpm": "20" },
  pigpen: { "pigpen-input": "SOS" },
  atbash: { "atbash-input": "HELLO" },
  rail: { "rail-input": "WE ARE DISCOVERED FLEE AT ONCE", "rail-rails": "3" },
  "morse-practice": { "practice-wpm": "20", "practice-answer": "" },
  printable: { difficulty: "easy", "puzzle-count": "1", seed: "" },
  generator: { difficulty: "easy", "puzzle-count": "1", seed: "" },
  "crypto-puzzles": { "crypto-puzzle-input": "FOUR SCORE AND SEVEN YEARS AGO", "crypto-puzzle-seed": "", "crypto-puzzle-cipher": "" },
  runes: { "runes-input": "HELLO" },
  hangman: { "hangman-pattern": "c_t", "hangman-wrong": "o", "hangman-guesses": "6" },
  ladder: { "ladder-start": "COLD", "ladder-end": "WARM" },
  "ws-solver": { "ws-solve-grid": WS_GRID, "ws-solve-words": WS_WORDS },
  hiero: { "hiero-input": "HELLO" },
  polybius: { "poly-input": "HELLO" },
  a1z26: { "a1z26-input": "HELLO" },
  "anagram-gen": { "anagram-input": "CLINT EASTWOOD", "anagram-count": "2-3" },
  sos: { "sos-input": "SOS" },
  scramble: { "scramble-words": "APPLE\nBANANA\nORANGE", "scramble-seed": "1", "scramble-count": "8" },
  killer: { "killer-cages": KILLER, "killer-givens": "" },
  caesar: { "caesar-input": "HELLO", "caesar-shift": "3" },
  bacon: { "bacon-input": "HELLO" },
  "xw-maker": { "crossword-words": "APPLE", "crossword-size": "15" },
  missing: { "ml-pattern": "A_P_E", "ml-exclude": "", "ml-starts": "", "ml-ends": "" },
  scytale: { "scytale-input": "ATTACKATDAWN", "scytale-cols": "4", "scytale-pad": "X" },
  zebra: { "zebra-size": "3" },
  semaphore: { "sema-input": "HELP ME" },
  book: {
    "book-text": "The red fox runs\npast the blue gate\nand meets a fox",
    "book-message": "The fox meets",
    "book-line": true,
    "book-whole": false,
    "book-first": true,
    "book-rotate": false,
    "book-spell": false,
  },
  wheel: { "wheel-input": "HELLO WORLD", "wheel-shift": "3", "wheel-keyword": "" },
  cuneiform: { "cune-input": "a-ba-an" },
  "math-cage": { "cage-size": "4", "cage-target": "3", "cage-op": "+" },
  "nonogram-maker": { "maker-width": "5", "maker-height": "5" },
};

const KICK = {
  morse: ["input:morse-input"],
  anagram: ["input:letters-input"],
  unscramble: ["input:letters-input"],
  sudoku: ["input:paste-input", "click:btn-solve"],
  maze: ["change:maze-width"],
  wingdings: ["input:wd-text"],
  wordsearch: ["click:btn-example"],
  cryptogram: ["click:btn-solve"],
  crossword: ["input:cross-pattern", "click:btn-find"],
  "cipher-decoder": ["input:cipher-input"],
  "cipher-identifier": ["input:cipher-input"],
  nonogram: ["input:row-clues"],
  "morse-chart": ["input:chart-input"],
  rot13: ["input:rot13-input"],
  "morse-decoder": ["input:morse-decode-input"],
  "morse-audio": ["click:btn-example"],
  pigpen: ["input:pigpen-input"],
  atbash: ["input:atbash-input"],
  rail: ["input:rail-input"],
  "morse-practice": ["click:btn-example"],
  printable: ["click:btn-example"],
  generator: ["click:btn-example"],
  "crypto-puzzles": ["click:btn-example"],
  runes: ["input:runes-input"],
  hangman: ["input:hangman-pattern"],
  ladder: ["input:ladder-start"],
  "ws-solver": ["input:ws-solve-grid"],
  hiero: ["input:hiero-input"],
  polybius: ["input:poly-input"],
  a1z26: ["input:a1z26-input"],
  "anagram-gen": ["click:btn-find"],
  sos: ["input:sos-input"],
  scramble: ["input:scramble-words"],
  killer: ["click:btn-solve"],
  caesar: ["input:caesar-input"],
  bacon: ["input:bacon-input"],
  "xw-maker": ["input:crossword-words"],
  missing: ["click:btn-find"],
  scytale: ["input:scytale-input"],
  zebra: ["change:zebra-size"],
  semaphore: ["input:sema-input"],
  book: ["input:book-message"],
  wheel: ["input:wheel-input"],
  cuneiform: ["input:cune-input"],
  "math-cage": ["click:btn-example"],
  "nonogram-maker": ["click:btn-example"],
};

const SAVED_KICK = {
  wordsearch: [],
  "morse-audio": [],
  "morse-practice": ["input:practice-answer"],
  printable: ["click:btn-generate"],
  generator: ["click:btn-generate"],
  "crypto-puzzles": ["input:crypto-puzzle-input"],
  "xw-maker": ["input:crossword-words"],
  scramble: ["input:scramble-words"],
};

const SELF_START = new Set(["anagram-gen", "cryptogram", "scramble", "crypto-puzzles", "morse-audio", "morse-practice"]);

const CLEAR_KEEP = {
  "morse-practice": { "practice-wpm": "20" },
  cryptogram: { "crypto-self": true },
  "math-cage": { "cage-size": "4", "cage-target": "3", "cage-op": "+" },
  "nonogram-maker": { "maker-width": "5", "maker-height": "5" },
  wheel: { "wheel-shift": "3" },
};

const SAVE_OMIT = {
  book: ["book-text", "book-message", "book-file"],
};

const HASH_SKIP = new Set([
  "crypto-puzzles",
  "killer",
  "anagram-gen",
  "scramble",
  "hangman",
  "ladder",
  "ws-solver",
  "xw-maker",
  "nonogram",
  "printable",
  "generator",
  "morse-practice",
  "missing",
]);

const TRANSLATE = new Set([
  "morse",
  "morse-decoder",
  "morse-chart",
  "morse-audio",
  "rot13",
  "caesar",
  "atbash",
  "bacon",
  "rail",
  "pigpen",
  "runes",
  "hiero",
  "polybius",
  "a1z26",
  "wingdings",
  "sos",
  "cipher-decoder",
  "cipher-identifier",
]);

const SOLVE = new Set(["btn-solve", "btn-find", "btn-check"]);
const GENERATE = new Set(["btn-generate", "btn-make", "btn-new"]);

function storage() {
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}

function keyFor(id) {
  return "pct:" + id;
}

function fields(doc) {
  const root = doc.querySelector(".tool") || doc.getElementById("tool");
  if (!root?.querySelectorAll) return [];
  const omit = SAVE_OMIT[globalThis.document?.body?.dataset?.tool] || [];
  return [...root.querySelectorAll("textarea, input, select")].filter((el) => el.id && el.type !== "file" && !omit.includes(el.id));
}

function readFields(doc) {
  const data = {};
  for (const el of fields(doc)) {
    if (el.type === "checkbox" || el.type === "radio") data[el.id] = !!el.checked;
    else data[el.id] = el.value;
  }
  const root = doc.querySelector(".tool");
  if (root?.querySelectorAll) {
    for (const el of root.querySelectorAll("[aria-pressed]")) {
      if (el.id) data["pressed:" + el.id] = el.getAttribute("aria-pressed");
    }
  }
  return data;
}

function fieldKind(el) {
  return el.type || el.getAttribute?.("type") || "";
}

function writeField(doc, id, value) {
  if (id.startsWith("pressed:")) {
    doc.getElementById(id.slice(8))?.setAttribute("aria-pressed", value);
    return;
  }
  const el = doc.getElementById(id);
  if (!el) return;
  const kind = fieldKind(el);
  if (kind === "checkbox" || kind === "radio") el.checked = value === true || value === "true";
  else el.value = value == null ? "" : String(value);
}

export function applyFields(doc, values) {
  if (!values) return;
  for (const id of Object.keys(values)) writeField(doc, id, values[id]);
}

function blank(doc) {
  for (const el of fields(doc)) {
    if (fieldKind(el) === "checkbox" || fieldKind(el) === "radio") el.checked = false;
    else if (String(el.tagName).toLowerCase() === "select") el.selectedIndex = 0;
    else if (fieldKind(el) === "range") el.value = el.getAttribute?.("value") || el.value;
    else el.value = "";
  }
}

function poke(doc, id, type) {
  const el = doc.getElementById(id);
  if (!el) return;
  el.dispatchEvent(new Event(type, { bubbles: true }));
}

export function runKick(doc, toolId, mode) {
  const steps = mode === "fresh" ? KICK[toolId] || [] : mode === "saved" ? SAVED_KICK[toolId] ?? KICK[toolId] ?? [] : [];
  for (const step of steps) {
    const split = step.indexOf(":");
    const kind = step.slice(0, split);
    const id = step.slice(split + 1);
    if (kind === "click") doc.getElementById(id)?.click();
    else poke(doc, id, kind);
  }
}

function plainPageUrl() {
  const loc = globalThis.location;
  return loc.origin + loc.pathname;
}

export function canonicalPageUrl(doc) {
  const links = doc.querySelectorAll ? doc.querySelectorAll("link") : [];
  for (const link of links) {
    if ((link.getAttribute?.("rel") || "") !== "canonical") continue;
    const href = link.getAttribute("href") || "";
    if (!href) continue;
    try {
      const url = new URL(href, "https://puzzleandcipher.com");
      return url.origin + url.pathname;
    } catch {
      /* try the next link */
    }
  }
  const path = globalThis.location?.pathname || "/";
  return "https://puzzleandcipher.com" + path;
}

function track(name, extra) {
  const gtag = globalThis.gtag;
  if (typeof gtag !== "function") return;
  const loc = globalThis.location;
  const pageLocation = loc ? `${loc.origin || ""}${loc.pathname || "/"}` : "";
  let pageReferrer = "";
  try {
    const ref = globalThis.document?.referrer || "";
    if (ref) {
      const parsed = new URL(ref);
      pageReferrer = parsed.origin + parsed.pathname;
    }
  } catch {
    pageReferrer = "";
  }
  gtag("event", name, {
    tool_page: loc?.pathname || "/",
    site_language: "en",
    page_location: pageLocation,
    page_referrer: pageReferrer,
    ...extra,
  });
}

function closest(node, tag) {
  let el = node;
  while (el && el !== document) {
    if (el.tagName && String(el.tagName).toLowerCase() === tag) return el;
    el = el.parentElement || el.parent || null;
  }
  return null;
}

function hasClass(node, name) {
  let el = node;
  while (el && el !== document) {
    if (el.classList?.contains?.(name)) return el;
    el = el.parentElement || el.parent || null;
  }
  return null;
}

export function start(doc) {
  const toolId = doc.body?.dataset?.tool || "";
  setupSearch(doc);
  if (!toolId) return;
  const state = prepare(doc, toolId);
  const later = () => finish(doc, toolId, state);
  if (typeof setTimeout === "function") setTimeout(later, 0);
  else later();
}

export function prepare(doc, toolId) {
  const hash = globalThis.location?.hash || "";
  const hasHash = hash && hash !== "#";
  const liveSearch = globalThis.location?.search || "";
  const search = liveSearch && liveSearch !== "?" ? liveSearch : globalThis.__pctSearch || "";
  const box = storage();
  let saved = null;
  if (box) {
    try {
      saved = JSON.parse(box.getItem(keyFor(toolId)) || "null");
    } catch {
      saved = null;
    }
  }
  let state = "example";
  if (hasHash || (toolId === "missing" && search)) {
    state = "hash";
    if (doc.body.dataset.share === "generic" && hash.startsWith("#s=")) {
      try {
        applyFields(doc, JSON.parse(decodeURIComponent(hash.slice(3))));
      } catch {
        /* keep the example fields */
      }
    }
  } else if (saved?.cleared) {
    state = "cleared";
    blank(doc);
    applyFields(doc, CLEAR_KEEP[toolId]);
  } else if (saved?.values) {
    state = "saved";
    applyFields(doc, saved.values);
  } else {
    applyFields(doc, DEFAULTS[toolId]);
  }
  if (doc.documentElement?.dataset) doc.documentElement.dataset.pctState = state;
  return state;
}

function finish(doc, toolId, state) {
  wireShare(doc, toolId);
  wireMemory(doc, toolId);
  wireEvents(doc, toolId);
  if (state === "cleared") return;
  if (SELF_START.has(toolId)) return;
  if (state === "hash" && HASH_SKIP.has(toolId)) return;
  if (state === "hash") runKick(doc, toolId, "saved");
  else if (state === "saved") runKick(doc, toolId, "saved");
  else runKick(doc, toolId, "fresh");
}

function wireShare(doc, toolId) {
  const native = doc.getElementById("share-native");
  if (native && typeof globalThis.navigator?.share === "function") {
    native.hidden = false;
    native.removeAttribute("hidden");
    native.addEventListener("click", async () => {
      const url = canonicalPageUrl(doc);
      try {
        await navigator.share({ title: doc.title || "Puzzle & Cipher Tools", url });
        note(doc, "Shared.");
      } catch {
        note(doc, "Share was cancelled.");
      }
    });
  }
  doc.getElementById("share-discord")?.addEventListener("click", async () => {
    const ok = await copyText(canonicalPageUrl(doc));
    note(doc, ok ? "Link copied. Paste it in Discord." : "Copy failed.");
  });
  doc.getElementById("share-copy-tool")?.addEventListener("click", async () => {
    const ok = await copyText(canonicalPageUrl(doc));
    note(doc, ok ? "Copied the tool link." : "Copy failed.");
  });
  if (doc.body.dataset.share === "generic") {
    doc.getElementById("btn-share")?.addEventListener("click", async () => {
      const payload = readFields(doc);
      const url = plainPageUrl() + "#s=" + encodeURIComponent(JSON.stringify(payload));
      const status = doc.querySelector(".tool .status");
      const ok = await copyText(url);
      if (status) status.textContent = ok ? "Copied a link. The puzzle is only in the # part, which is not uploaded." : "Copy failed.";
    });
  }
  void toolId;
}

function note(doc, text) {
  const el = doc.getElementById("recommend-status");
  if (el) el.textContent = text;
}

function wireMemory(doc, toolId) {
  let timer = 0;
  let clearing = false;
  const save = () => {
    if (clearing) return;
    const box = storage();
    if (!box) return;
    box.setItem(keyFor(toolId), JSON.stringify({ values: readFields(doc) }));
  };
  const schedule = () => {
    if (clearing) return;
    if (typeof setTimeout !== "function") {
      save();
      return;
    }
    clearTimeout(timer);
    timer = setTimeout(save, 150);
  };
  for (const el of fields(doc)) {
    el.addEventListener("input", schedule);
    el.addEventListener("change", schedule);
  }
  doc.getElementById("btn-clear")?.addEventListener(
    "click",
    () => {
      clearing = true;
      if (typeof clearTimeout === "function") clearTimeout(timer);
      applyFields(doc, CLEAR_KEEP[toolId]);
      const box = storage();
      if (box) box.setItem(keyFor(toolId), JSON.stringify({ cleared: true }));
      clearing = false;
    },
    true,
  );
  doc.getElementById("btn-reset")?.addEventListener("click", () => {
    clearing = true;
    resetTool(doc, toolId);
    clearing = false;
    save();
  });
}

export function resetTool(doc, toolId) {
  const box = storage();
  if (box) box.removeItem(keyFor(toolId));
  blank(doc);
  applyFields(doc, DEFAULTS[toolId] || {});
  syncRangeLabels(doc);
  if (doc.documentElement?.dataset) doc.documentElement.dataset.pctState = "example";
  const loc = globalThis.location;
  if (loc && (loc.hash || loc.search) && globalThis.history?.replaceState) {
    history.replaceState(null, "", loc.pathname);
  }
  runKick(doc, toolId, "fresh");
}

function scrollResult(id) {
  const go = () => {
    const el = document.getElementById(id);
    if (el?.scrollIntoView) el.scrollIntoView({ block: "center", inline: "nearest" });
  };
  if (typeof setTimeout === "function") {
    setTimeout(go, 0);
    setTimeout(go, 60);
    setTimeout(go, 240);
  } else go();
}

function wireEvents(doc, toolId) {
  doc.addEventListener("click", (event) => {
    const btn = closest(event.target, "button") || closest(event.target, "a");
    if (!btn) return;
    const id = btn.id;
    const trusted = event.isTrusted !== false;
    if (trusted && SOLVE.has(id)) track("solve");
    if (trusted && GENERATE.has(id)) track("generate");
    if (trusted && (id === "btn-copy" || id === "btn-copy-symbols" || id === "btn-copy-text")) track("copy_result");
    if (trusted && (id === "btn-share" || id === "btn-link")) track("copy_puzzle_link");
    if (trusted && (id === "btn-png" || id === "btn-pdf" || id === "btn-wav" || id === "btn-txt" || id === "btn-download")) track("download");
    if (trusted && id === "btn-print") track("print");
    if (trusted && id === "btn-example") track("load_example");
    if (trusted && id === "btn-clear") track("clear_start_over");
    if (trusted && id === "btn-reset") track("reset_defaults");
    if (trusted && id === "share-whatsapp") track("share_tool", { share_method: "whatsapp" });
    if (trusted && id === "share-discord") track("share_tool", { share_method: "discord" });
    if (trusted && id === "share-x") track("share_tool", { share_method: "x" });
    if (trusted && id === "share-copy-tool") track("share_tool", { share_method: "copy" });
    if (trusted && id === "share-native") track("share_tool", { share_method: "native" });
    if (trusted && (hasClass(btn, "related-list") || hasClass(event.target, "related-list"))) track("open_related_tool");
    if (trusted && id === "btn-make") scrollResult("crossword-puzzle");
    if (trusted && id === "btn-generate") scrollResult("puzzles");
    if (trusted && (id === "btn-check" || (id === "btn-solve" && doc.getElementById("sudoku-status")))) scrollResult("sudoku-status");
  });
  if (TRANSLATE.has(toolId)) {
    let timer = 0;
    for (const el of fields(doc)) {
      if (String(el.tagName).toLowerCase() !== "textarea" && el.type !== "text") continue;
      el.addEventListener("input", (event) => {
        if (event.isTrusted === false) return;
        clearTimeout(timer);
        timer = setTimeout(() => track("translate"), 400);
      });
    }
  }
}

function queryTokens(query) {
  return String(query || "")
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
}

function toolHaystack(tool, name) {
  const keys = tool?.keys ? tool.keys.join(" ") : "";
  return `${name || ""} ${tool?.name || ""} ${tool?.id || ""} ${tool?.path || ""} ${keys}`.toLowerCase();
}

function matchesQuery(tool, name, query) {
  const tokens = queryTokens(query);
  if (!tokens.length) return true;
  const hay = toolHaystack(tool, name);
  return tokens.every((token) => hay.includes(token));
}

function syncRangeLabels(doc) {
  const wpm = doc.getElementById("wpm");
  const pitch = doc.getElementById("pitch");
  if (wpm) {
    const label = doc.getElementById("wpm-value");
    if (label) label.textContent = String(wpm.value || "20");
    wpm.dispatchEvent?.(new Event("input", { bubbles: true }));
  }
  if (pitch) {
    const label = doc.getElementById("pitch-value");
    if (label) label.textContent = String(pitch.value || "600");
    pitch.dispatchEvent?.(new Event("input", { bubbles: true }));
  }
}

export function filterMenu(doc, list, query) {
  const byPath = new Map();
  for (let i = 0; i < list.length; i++) byPath.set(list[i].path, list[i]);
  let shown = 0;
  const groups = doc.querySelectorAll(".tool-menu .menu-group");
  for (const group of groups) {
    let any = false;
    const links = group.querySelectorAll("a");
    for (const link of links) {
      const tool = byPath.get(link.getAttribute("href"));
      const name = (link.textContent || "").toLowerCase();
      const match = matchesQuery(tool, name, query);
      if (match) {
        link.hidden = false;
        link.removeAttribute("hidden");
        any = true;
        if (query) shown += 1;
      } else {
        link.hidden = true;
        link.setAttribute("hidden", "");
      }
    }
    if (query && !any) {
      group.hidden = true;
      group.setAttribute("hidden", "");
    } else {
      group.hidden = false;
      group.removeAttribute("hidden");
    }
  }
  let empty = doc.getElementById("menu-search-empty");
  if (!empty) {
    empty = doc.createElement("p");
    empty.id = "menu-search-empty";
    empty.className = "menu-empty";
    empty.textContent = "No matching tools";
    const panel = doc.querySelector(".menu-panel");
    if (panel) panel.append(empty);
  }
  if (query && shown === 0) {
    empty.hidden = false;
    empty.removeAttribute("hidden");
  } else if (empty) {
    empty.hidden = true;
    empty.setAttribute("hidden", "");
  }
}

function setupSearch(doc) {
  const node = doc.getElementById("tool-index");
  if (!node) return;
  let list = [];
  try {
    list = JSON.parse(node.textContent || "[]");
  } catch {
    list = [];
  }
  for (const input of doc.querySelectorAll(".tool-search")) {
    const box = input.parentElement?.querySelector?.(".search-results") || doc.getElementById(input.getAttribute("data-results") || "");
    const paint = () => {
      const query = input.value.trim().toLowerCase();
      if (input.id === "menu-search") {
        filterMenu(doc, list, query);
        if (box) {
          box.hidden = true;
          box.setAttribute("hidden", "");
          box.textContent = "";
        }
        return;
      }
      if (!box) return;
      box.textContent = "";
      if (!query) {
        box.hidden = true;
        box.setAttribute("hidden", "");
        return;
      }
      const matches = [];
      for (let i = 0; i < list.length; i++) {
        const tool = list[i];
        const name = tool.name.toLowerCase();
        let rank = 3;
        if (name.startsWith(query)) rank = 0;
        else if (name.includes(query)) rank = 1;
        else if (matchesQuery(tool, name, query)) rank = 2;
        else {
          for (let k = 0; k < tool.keys.length; k++) {
            if (tool.keys[k].includes(query)) {
              rank = 2;
              break;
            }
          }
        }
        if (rank < 3) matches.push({ tool, rank, i });
      }
      matches.sort((a, b) => a.rank - b.rank || a.i - b.i);
      const shown = matches.slice(0, 8).map((item) => item.tool);
      if (!matches.length) {
        box.hidden = true;
        box.setAttribute("hidden", "");
        return;
      }
      box.hidden = false;
      box.removeAttribute("hidden");
      for (const tool of shown) {
        const link = doc.createElement("a");
        link.setAttribute("href", tool.path);
        link.textContent = tool.name;
        box.append(link);
      }
    };
    input.addEventListener("input", (event) => {
      paint();
      if (event.isTrusted !== false) track("search_tools");
    });
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        const first = box?.querySelector?.("a");
        if (first) {
          event.preventDefault?.();
          globalThis.location.href = first.getAttribute("href");
        }
      }
      if (event.key === "Escape") {
        input.value = "";
        if (box) {
          box.hidden = true;
          box.setAttribute("hidden", "");
          box.textContent = "";
        }
        const menu = doc.querySelector(".tool-menu");
        if (menu) menu.open = false;
      }
    });
  }
}

if (typeof document !== "undefined" && document.body?.dataset) start(document);
