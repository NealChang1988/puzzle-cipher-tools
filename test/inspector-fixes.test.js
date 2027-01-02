import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { mount as mountMaker } from "../src/client/crossword-maker-page.js";
import { mount as mountMorse } from "../src/client/morse-page.js";
import { filterMenu, resetTool, start } from "../src/client/boot.js";
import { crosswordDocument, parseEntries, placeCrossword } from "../src/lib/crossword-maker.js";
import { wordSearchDocument, wordSearchPdf } from "../src/lib/pdf.js";
import { generateWordSearch } from "../src/lib/wordsearch.js";
import { renderSite } from "../src/render.js";
import { loadConfig } from "../scripts/build.js";
import { installBrowserGlobals, parseDocument } from "./helpers/dom.js";

const config = loadConfig();
const pages = renderSite(config, { noindex: false, ga4Id: "G-M1T2K264E0" });
const byPath = Object.fromEntries(pages.map((page) => [page.path, page.html]));

function runGa4({ href, referrer = "" }) {
  const start = new URL(href);
  const replaced = [];
  const location = {
    href: start.href,
    origin: start.origin,
    pathname: start.pathname,
    search: start.search,
    hash: start.hash,
  };
  const history = {
    replaceState(_state, _title, next) {
      replaced.push(String(next));
      const resolved = new URL(String(next), start.origin);
      location.pathname = resolved.pathname;
      location.search = resolved.search;
      location.hash = resolved.hash;
      location.href = resolved.origin + resolved.pathname + resolved.search + resolved.hash;
    },
  };
  const window = {
    dataLayer: [],
    location,
    history,
  };
  window.window = window;
  const context = {
    window,
    location,
    history,
    document: { referrer },
    URL,
    Date,
  };
  vm.createContext(context);
  const source = readFileSync(new URL("../src/client/ga4.js", import.meta.url), "utf8").replaceAll(
    "__GA4_ID__",
    "G-M1T2K264E0",
  );
  vm.runInContext(source, context);
  return { window, location, history, replaced, dataLayer: window.dataLayer };
}

function commands(dataLayer) {
  return dataLayer.map((entry) => Array.from(entry));
}

function pdfListHasParty(pdf) {
  return pdf.includes("(PARTY)") || pdf.includes("(P A R T Y)");
}

test("ga4.js strips query and hash from Analytics URLs and denies ad personalization first", () => {
  const href =
    "https://puzzle-cipher-tools-preview.nealchang1988.workers.dev/rot13/?text=SECRETAPPLE99&utm_source=SECRETSRC#m=SECRETAPPLE99";
  const referrer = "https://example.test/from/?q=SECRETAPPLE99#SECRETAPPLE99";
  const ran = runGa4({ href, referrer });
  const queued = commands(ran.dataLayer);

  assert.equal(queued[0][0], "consent");
  assert.equal(queued[0][1], "default");
  assert.equal(queued[0][2].ad_storage, "denied");
  assert.equal(queued[0][2].ad_user_data, "denied");
  assert.equal(queued[0][2].ad_personalization, "denied");
  assert.equal(queued[0][2].analytics_storage, "granted");
  assert.equal(queued[1][0], "js");

  assert.equal(ran.location.search, "");
  assert.equal(ran.location.hash, "#m=SECRETAPPLE99");
  assert.equal(ran.location.href.includes("?"), false);
  assert.equal(ran.location.pathname + ran.location.search, "/rot13/");
  assert.ok(ran.replaced.length >= 1);
  assert.equal(String(ran.replaced[0]).includes("?"), false);
  assert.equal(ran.window.__pctSearch.includes("SECRETAPPLE99"), true);

  const serialized = JSON.stringify(queued);
  assert.equal(serialized.includes("SECRETAPPLE99"), false);
  assert.equal(serialized.includes("SECRETSRC"), false);
  assert.equal(serialized.includes("?text="), false);
  assert.equal(serialized.includes("#m="), false);

  const set = queued.find((item) => item[0] === "set");
  const cfg = queued.find((item) => item[0] === "config");
  const view = queued.find((item) => item[0] === "event" && item[1] === "page_view");
  assert.ok(set && cfg);
  assert.equal(view, undefined);
  for (const item of [set[1], cfg[2]]) {
    assert.equal(item.page_location.includes("?"), false);
    assert.equal(item.page_location.includes("#"), false);
    assert.equal(item.page_referrer.includes("?"), false);
    assert.equal(item.page_referrer.includes("#"), false);
    assert.equal(item.page_location, "https://puzzle-cipher-tools-preview.nealchang1988.workers.dev/rot13/");
    assert.equal(item.page_referrer, "https://example.test/from/");
  }
  assert.equal(set[1].allow_ad_personalization_signals, false);
  assert.equal(cfg[2].allow_ad_personalization_signals, false);
  assert.equal(cfg[2].send_page_view, true);
  assert.equal(queued.filter((item) => item[0] === "event" && item[1] === "page_view").length, 0);
  ran.window.gtag("event", "copy_result", {
    page_location: "https://puzzle-cipher-tools-preview.nealchang1988.workers.dev/rot13/",
    page_referrer: "https://example.test/from/",
  });
  const after = commands(ran.window.dataLayer);
  assert.equal(after.filter((item) => item[0] === "event" && item[1] === "page_view").length, 0);
  const copy = after.find((item) => item[0] === "event" && item[1] === "copy_result");
  assert.equal(copy[2].page_location.includes("?"), false);
  assert.equal(copy[2].page_referrer.includes("?"), false);

  const ga = readFileSync(new URL("../src/client/ga4.js", import.meta.url), "utf8");
  assert.match(ga, /consent/);
  assert.match(ga, /replaceState/);
  assert.equal(ga.includes("<script"), false);
});

test("word search PDF lists NFKC words that the screen and PNG already show", () => {
  const puzzle = generateWordSearch({
    text: "cake, balloon, ＰＡＲＴＹ",
    size: 12,
    directions: ["E", "S", "SE", "NE"],
    seed: 1,
  });
  assert.equal(puzzle.ok, true);
  const originals = puzzle.placed.map((item) => item.original);
  assert.equal(originals.some((word) => /party/i.test(word.normalize("NFKC"))), true);
  assert.ok(originals.some((word) => word.normalize("NFKC").toLowerCase() === "cake"));
  assert.ok(originals.some((word) => word.normalize("NFKC").toLowerCase() === "balloon"));

  const puzzlePage = wordSearchPdf(puzzle, { title: "Word search", answer: false });
  const answerPage = wordSearchPdf(puzzle, { title: "Word search", answer: true });
  const pdf = wordSearchDocument(puzzle, "Word search");
  assert.equal(pdfListHasParty(puzzlePage.stream), true);
  assert.equal(pdfListHasParty(answerPage.stream), true);
  assert.equal(pdfListHasParty(pdf), true);
  assert.match(puzzlePage.stream, /\(cake\)/);
  assert.match(puzzlePage.stream, /\(balloon\)/);
  assert.match(answerPage.stream, /\(cake\)/);
  assert.match(answerPage.stream, /\(balloon\)/);

  const birthday = generateWordSearch({
    text: "cake, balloon, Ｂｉｒｔｈｄａｙ, ＰＡＲＴＹ",
    size: 15,
    seed: 1,
  });
  assert.equal(birthday.ok, true);
  const birthdayPdf = wordSearchDocument(birthday, "Birthday");
  assert.equal(pdfListHasParty(birthdayPdf), true);
  assert.match(birthdayPdf, /\(Birthday\)/);
});

test("crossword maker treats comma or semicolon lists as separate words", async () => {
  const comma = parseEntries("apple, pear, plum, grape, peach");
  assert.deepEqual(
    comma.map((item) => item.word),
    ["APPLE", "PEAR", "PLUM", "GRAPE", "PEACH"],
  );
  const semi = parseEntries("apple; pear; plum; grape; peach");
  assert.deepEqual(
    semi.map((item) => item.word),
    ["APPLE", "PEAR", "PLUM", "GRAPE", "PEACH"],
  );
  const lines = parseEntries("apple\npear\nplum");
  assert.deepEqual(
    lines.map((item) => item.word),
    ["APPLE", "PEAR", "PLUM"],
  );
  const piped = parseEntries("APPLE | A fruit");
  assert.equal(piped.length, 1);
  assert.equal(piped[0].word, "APPLE");
  assert.equal(piped[0].clue, "A fruit");
  const colon = parseEntries("APPLE: A fruit");
  assert.equal(colon[0].word, "APPLE");
  assert.match(colon[0].clue, /fruit/i);
  const dashed = parseEntries("APPLE - A fruit");
  assert.equal(dashed[0].word, "APPLE");
  assert.match(dashed[0].clue, /fruit/i);

  const made = placeCrossword(comma, { maxSide: 15, autofill: false });
  assert.equal(made.ok, true);
  assert.equal(made.official, undefined);
  const placed = new Set([...(made.across || []), ...(made.down || [])].map((item) => item.word));
  for (const word of ["APPLE", "PEAR", "PLUM", "GRAPE", "PEACH"]) {
    assert.equal(placed.has(word) || made.unplaced.includes(word), true, word);
  }
  assert.equal(placed.has("APPLE"), true);
  assert.equal(made.across.some((item) => item.clue === "pear, plum, grape, peach"), false);

  const html = byPath["/crossword-maker/"];
  const doc = parseDocument(html);
  installBrowserGlobals(doc, { origin: config.canonicalOrigin, pathname: "/crossword-maker/", search: "", hash: "" });
  await mountMaker(doc);
  doc.getElementById("crossword-words").value = "apple, pear, plum, grape, peach";
  await doc.getElementById("btn-make").dispatchEvent({ type: "click" });
  const status = doc.getElementById("crossword-status").textContent;
  const puzzle = doc.getElementById("crossword-puzzle").textContent;
  const answers = doc.getElementById("crossword-answers").textContent;
  assert.equal(status.includes("Example. APPLE is across and down."), false);
  assert.equal(puzzle.includes("pear, plum, grape, peach"), false);
  assert.equal(answers.includes("APPLE"), true);
  assert.equal(answers.includes("PEAR"), true);
  assert.equal(answers.includes("PLUM"), true);
  assert.equal(answers.includes("GRAPE"), true);
  assert.equal(answers.includes("PEACH"), true);

  const pdf = crosswordDocument({ grid: made.grid, across: made.across, down: made.down });
  assert.match(pdf, /APPLE/);
  assert.match(pdf, /PEAR/);
  assert.equal(pdf.includes("pear, plum, grape, peach"), false);
});

function memoryStore() {
  return {
    map: new Map(),
    getItem(key) {
      return this.map.has(key) ? this.map.get(key) : null;
    },
    setItem(key, value) {
      this.map.set(key, String(value));
    },
    removeItem(key) {
      this.map.delete(key);
    },
  };
}

test("Reset defaults restores Morse speed 20 WPM and pitch 600 Hz", async () => {
  globalThis.localStorage = memoryStore();
  const doc = parseDocument(byPath["/"]);
  doc.addEventListener = () => {};
  installBrowserGlobals(doc, { origin: config.canonicalOrigin, pathname: "/", search: "", hash: "" });
  doc.body.dataset.tool = "morse";
  doc.body.dataset.share = "native";
  mountMorse(doc);
  start(doc);
  await new Promise((resolve) => setTimeout(resolve, 20));
  doc.getElementById("wpm").value = "15";
  await doc.getElementById("wpm").dispatchEvent({ type: "input" });
  doc.getElementById("pitch").value = "500";
  await doc.getElementById("pitch").dispatchEvent({ type: "input" });
  assert.equal(doc.getElementById("wpm-value").textContent, "15");
  resetTool(doc, "morse");
  assert.equal(doc.getElementById("wpm").value, "20");
  assert.equal(doc.getElementById("pitch").value, "600");
  assert.equal(doc.getElementById("wpm-value").textContent, "20");
  assert.equal(doc.getElementById("pitch-value").textContent, "600");
  const saved = JSON.parse(globalThis.localStorage.getItem("pct:morse") || "null");
  if (saved?.values) {
    assert.equal(saved.values.wpm, "20");
    assert.equal(saved.values.pitch, "600");
  }
});

test("Recommend Share appears when navigator.share exists and shares only the tool URL", async () => {
  const doc = parseDocument(byPath["/rot13/"]);
  doc.addEventListener = () => {};
  installBrowserGlobals(doc, {
    origin: "https://puzzle-cipher-tools-preview.nealchang1988.workers.dev",
    pathname: "/rot13/",
    search: "",
    hash: "#m=SECRETAPPLE99",
  });
  doc.body.dataset.tool = "rot13";
  doc.body.dataset.share = "native";
  let shared = null;
  globalThis.navigator.share = async (payload) => {
    shared = payload;
  };
  start(doc);
  await new Promise((resolve) => setTimeout(resolve, 20));
  const button = doc.getElementById("share-native");
  assert.equal(button.hidden, false);
  assert.equal(button.getAttribute("hidden"), null);
  doc.getElementById("rot13-input").value = "SECRETAPPLE99";
  await button.dispatchEvent({ type: "click" });
  assert.equal(shared.url, "https://puzzleandcipher.com/rot13/");
  assert.equal(String(shared.url).includes("#"), false);
  assert.equal(String(shared.url).includes("SECRETAPPLE99"), false);
  assert.equal("text" in shared, false);
  const boot = readFileSync(new URL("../src/client/boot.js", import.meta.url), "utf8");
  assert.match(boot, /typeof (?:globalThis\.)?navigator(?:\?)?\.share === ["']function["']/);
});

test("tool search matches every word in a multi-word query", () => {
  const doc = parseDocument(byPath["/"]);
  installBrowserGlobals(doc, { origin: config.canonicalOrigin, pathname: "/", search: "", hash: "" });
  const list = JSON.parse(doc.getElementById("tool-index").textContent);
  filterMenu(doc, list, "morse practice");
  const visible = [...doc.querySelectorAll(".tool-menu .menu-group a")]
    .filter((link) => !link.hidden)
    .map((link) => link.textContent);
  assert.deepEqual(visible, ["Morse Code Practice"]);
});

test("homepage how-to and FAQ use Copy puzzle link", () => {
  const home = byPath["/"];
  assert.equal(home.includes("Share link"), false);
  assert.match(home, /Copy puzzle link/);
  const faq = home.match(/<section class="faq">([\s\S]*?)<\/section>/);
  assert.ok(faq);
  assert.equal(faq[1].includes("Share link"), false);
  assert.match(faq[1], /Copy puzzle link/);
});

test("privacy page mentions Google Analytics requests without puzzle text", () => {
  const privacy = byPath["/privacy/"];
  assert.equal(
    privacy.includes(
      "When you use a tool, the only network requests are for the page itself, and, on the letter tools, for the word-list files.",
    ),
    false,
  );
  assert.match(privacy, /Google Analytics/);
  assert.match(privacy, /does not include|not include|without .*input|no .*typed/i);
});

test("phone sudoku and killer grids use larger tap targets without a 276px cap", () => {
  const css = readFileSync(new URL("../src/site.css", import.meta.url), "utf8");
  assert.equal(css.includes("width: min(100%, 276px)"), false);
  assert.match(css, /touch-action:\s*manipulation/);
  assert.match(css, /#killer-grid|\.grid/);
});
