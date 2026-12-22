import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { build, loadConfig } from "../scripts/build.js";
import { mount, resultSummary } from "../src/client/missing-letter-page.js";
import { findPattern } from "../src/lib/crossword.js";
import {
  NEED_LETTER,
  NO_MATCH,
  TOO_LONG,
  conflictNote,
  findMissing,
  ignoredNote,
  lengthMismatch,
  normalizePattern,
} from "../src/lib/missing-letter.js";
import { hangmanMatches } from "../src/lib/patterns.js";
import { encodeLevels, parseLevelTsv, splitWords } from "../src/lib/wordlist.js";
import { menuGroups, tools } from "../src/registry.js";
import { renderSite, sitemapXml } from "../src/render.js";
import { installBrowserGlobals, parseDocument } from "./helpers/dom.js";

const config = loadConfig();
const pages = renderSite(config, { noindex: false });
const byPath = Object.fromEntries(pages.map((page) => [page.path, page.html]));
const words = splitWords(readFileSync(new URL("../data/enable1.txt", import.meta.url), "utf8"));
const levelMap = parseLevelTsv(readFileSync(new URL("../data/scowl-levels-le70.tsv", import.meta.url), "utf8"));
const offensiveText = readFileSync(new URL("../data/offensive-single.txt", import.meta.url), "utf8");
const offensive = new Set(splitWords(offensiveText));
const levels = encodeLevels(words, levelMap);
const title = "Missing Letter Word Finder \u2013 Find Words With Missing Letters";
const description =
  "Find words with missing letters. _ ? . are one letter, * is any run, and filters cover length, excluded letters, a prefix, and a suffix. It runs in your browser.";

function meta(source, key) {
  const match = source.match(new RegExp(`<meta ${key} content="([^"]*)"`));
  assert.ok(match, key);
  return match[1];
}

function section(source, className) {
  const start = source.indexOf(`class="${className}"`);
  assert.ok(start > 0, className);
  return source.slice(start, source.indexOf("</section>", start));
}

function search(input) {
  return findMissing(words, offensive, input);
}

function names(doc) {
  const nodes = doc.querySelectorAll("#ml-results .word");
  const out = [];
  for (let i = 0; i < nodes.length; i++) out.push(nodes[i].textContent);
  return out;
}

function docFor(searchText = "") {
  const doc = parseDocument(byPath["/missing-letter-word-finder/"]);
  installBrowserGlobals(doc, {
    origin: config.canonicalOrigin,
    pathname: "/missing-letter-word-finder/",
    search: searchText,
    hash: "",
  });
  globalThis.fetch = async (url) => {
    assert.equal(String(url).includes("?"), false);
    if (url === "/data/enable1.txt") return { ok: true, text: async () => words.join("\n") };
    if (url === "/data/levels.bin") {
      return { ok: true, arrayBuffer: async () => levels.buffer.slice(levels.byteOffset, levels.byteOffset + levels.byteLength) };
    }
    if (url === "/data/offensive.txt") return { ok: true, text: async () => offensiveText };
    throw new Error("unexpected fetch " + url);
  };
  return doc;
}

test("A_P_E and the same marks find ample and apple", () => {
  const expected = ["ample", "apple"];
  for (const pattern of ["A_P_E", "a?p?e", "A . P . E", "a p e"]) {
    const found = search({ pattern });
    assert.equal(found.ok, true, pattern);
    assert.equal(found.pattern, "a_p_e", pattern);
    assert.deepEqual(found.words, expected, pattern);
    assert.equal(found.hidden, 0, pattern);
  }
});

test("a*e at length 4 finds 23 words", () => {
  const found = search({ pattern: "a*e", length: "4" });
  assert.equal(found.ok, true);
  assert.deepEqual(found.words, [
    "abbe",
    "able",
    "abye",
    "ache",
    "acme",
    "acne",
    "acre",
    "adze",
    "agee",
    "ague",
    "aide",
    "ajee",
    "akee",
    "alae",
    "alee",
    "alme",
    "aloe",
    "amie",
    "ante",
    "apse",
    "arse",
    "awee",
    "axle",
  ]);
});

test("c_t excluding o finds cat and cut", () => {
  assert.deepEqual(search({ pattern: "c_t", exclude: "o" }).words, ["cat", "cut"]);
  assert.deepEqual(search({ pattern: "c_t", exclude: "O!" }).words, ["cat", "cut"]);
});

test("A_P_E excluding m finds apple", () => {
  assert.deepEqual(search({ pattern: "A_P_E", exclude: "m" }).words, ["apple"]);
});

test("A_P_E excluding l finds nothing", () => {
  const found = search({ pattern: "A_P_E", exclude: "l" });
  assert.equal(found.ok, true);
  assert.deepEqual(found.words, []);
  assert.equal(NO_MATCH.includes("No words found"), true);
});

test("QZ? and xyzzyq find nothing", () => {
  assert.deepEqual(search({ pattern: "QZ?" }).words, []);
  assert.deepEqual(search({ pattern: "xyzzyq" }).words, []);
});

test("starts with st and ends with y at length 5", () => {
  const found = search({ starts: "st", ends: "y", length: "5" });
  assert.deepEqual(found.words, ["stagy", "stimy", "stogy", "stony", "story", "stray", "stroy", "study", "stymy"]);
  assert.deepEqual(search({ starts: "S-T", ends: "y!", length: "5" }).words, found.words);
});

test("a*e with no length limit hides one offensive word", () => {
  const found = search({ pattern: "a*e" });
  assert.equal(found.ok, true);
  assert.equal(found.words.length, 1182);
  assert.equal(found.hidden, 1);
  let previous = "";
  for (let i = 0; i < found.words.length; i++) {
    const word = found.words[i];
    assert.equal(offensive.has(word), false);
    assert.equal(word.startsWith("a") && word.endsWith("e"), true);
    if (previous) {
      assert.equal(word.length >= previous.length, true);
      if (word.length === previous.length) assert.equal(word > previous, true);
    }
    previous = word;
  }
});

test("length mismatch, over 28 letters, blanks, and symbol stripping", () => {
  const mismatch = search({ pattern: "A_P_E", length: "4" });
  assert.equal(mismatch.ok, false);
  assert.equal(mismatch.error, lengthMismatch(5, 4));
  assert.match(mismatch.error, /already 5 letters long/);
  assert.match(mismatch.error, /selected length of 4/);
  assert.equal(search({ pattern: "a".repeat(29) }).error, TOO_LONG);
  assert.equal(search({ pattern: "a_p_e", length: "29" }).error, TOO_LONG);
  assert.equal(search({ starts: "a", length: "30" }).error, TOO_LONG);
  assert.equal(search({ pattern: "????" }).error, NEED_LETTER);
  assert.equal(search({ pattern: "*" }).error, NEED_LETTER);
  assert.equal(search({ pattern: "*****", length: "6" }).error, NEED_LETTER);
  assert.equal(search({ length: "5" }).error, NEED_LETTER);
  assert.equal(search({ pattern: "??" }).ok, true);
  assert.equal(search({ pattern: "???" }).ok, true);
  assert.ok(search({ pattern: "??" }).words.length > 0);
  assert.equal(normalizePattern("A-P_E!!"), "ap_e");
  assert.equal(normalizePattern("a**e"), "a*e");
  assert.equal(normalizePattern("a  *  e"), "a*e");
  assert.deepEqual(search({ pattern: "A-P_E!!" }).words, search({ pattern: "ap_e" }).words);
});

test("crossword and hangman keep their own blank rules", () => {
  const levelOf = new Map();
  const star = findPattern(words, levelOf, offensive, "a*e");
  const mark = findPattern(words, levelOf, offensive, "a?e");
  assert.equal(star.ok, true);
  assert.deepEqual(star.words, mark.words);
  assert.ok(star.words.length > 0);
  assert.ok(star.words.every((word) => word.length === 3));
  const hang = hangmanMatches(words, levelOf, offensive, "c_t", "o");
  assert.deepEqual(hang.words.slice().sort(), ["cat", "cut"]);
  const hangStar = hangmanMatches(words, levelOf, offensive, "a*e", "");
  assert.ok(hangStar.words.every((word) => word.length === 3));
});

test("Try example lists ample and apple", async () => {
  const doc = docFor();
  await mount(doc);
  assert.equal(doc.querySelector("h1").textContent, "Missing Letter Word Finder");
  await doc.getElementById("btn-example").click();
  assert.deepEqual(names(doc), ["ample", "apple"]);
  assert.match(doc.getElementById("ml-results").textContent, /2 words/);
  assert.equal(doc.getElementById("btn-more").hidden, true);
});

test("a search with no matches shows a clear message", async () => {
  const doc = docFor();
  await mount(doc);
  doc.getElementById("ml-pattern").value = "QZ?";
  await doc.getElementById("btn-find").click();
  assert.match(doc.getElementById("ml-results").textContent, /No words found/);
  assert.equal(names(doc).length, 0);
  doc.getElementById("ml-pattern").value = "xyzzyq";
  await doc.getElementById("btn-find").click();
  assert.match(doc.getElementById("ml-results").textContent, /No words found/);
  assert.equal(doc.getElementById("ml-status").textContent.includes("No words found"), false);
  assert.equal(doc.getElementById("ml-results").textContent.split("No words found").length - 1, 1);
  doc.getElementById("ml-pattern").value = "A_P_E";
  doc.getElementById("ml-exclude").value = "l";
  await doc.getElementById("btn-find").click();
  assert.match(doc.getElementById("ml-results").textContent, /No words found/);
  assert.equal(doc.getElementById("ml-results").textContent.includes("apple"), false);
});

test("the page explains a fixed-length mismatch and a pattern past 28", async () => {
  const doc = docFor();
  await mount(doc);
  doc.getElementById("ml-pattern").value = "A_P_E";
  doc.getElementById("ml-length").value = "4";
  await doc.getElementById("btn-find").click();
  assert.match(doc.getElementById("ml-results").textContent, /already 5 letters long/);
  assert.match(doc.getElementById("ml-results").textContent, /selected length of 4/);
  assert.equal(names(doc).length, 0);
  doc.getElementById("ml-pattern").value = "a".repeat(29);
  doc.getElementById("ml-length").value = "";
  await doc.getElementById("btn-find").click();
  assert.match(doc.getElementById("ml-results").textContent, /no words longer than 28 letters/);
  doc.getElementById("ml-pattern").value = "????";
  await doc.getElementById("btn-find").click();
  assert.match(doc.getElementById("ml-results").textContent, /at least one letter you know/i);
});

test("a*e shows 300 words first, then more, and copies every visible word", async () => {
  const doc = docFor();
  await mount(doc);
  doc.getElementById("ml-pattern").value = "a*e";
  await doc.getElementById("btn-find").click();
  const found = search({ pattern: "a*e" });
  assert.equal(names(doc).length, 300);
  assert.match(doc.getElementById("ml-results").textContent, /1,182 words/);
  assert.match(doc.getElementById("ml-results").textContent, /1 offensive word hidden/);
  assert.equal(doc.getElementById("ml-results").textContent.includes("1 hidden."), false);
  assert.equal(doc.getElementById("btn-more").hidden, false);
  assert.equal(doc.querySelector("#ml-results h3").textContent.includes("letters"), true);
  await doc.getElementById("btn-more").click();
  assert.equal(names(doc).length, 600);
  assert.match(doc.getElementById("ml-results").textContent, /1,182 words/);
  await doc.getElementById("btn-copy").click();
  const copied = globalThis.navigator.clipboard.written.split("\n");
  assert.equal(copied.length, 1182);
  assert.equal(copied[300], found.words[300]);
  assert.deepEqual(copied, found.words);
  await doc.getElementById("btn-az").click();
  const alpha = found.words.slice().sort();
  assert.equal(names(doc)[0], alpha[0]);
  assert.equal(doc.querySelectorAll("#ml-results h3").length, 0);
  assert.equal(doc.getElementById("btn-az").getAttribute("aria-pressed"), "true");
  await doc.getElementById("btn-copy").click();
  assert.deepEqual(globalThis.navigator.clipboard.written.split("\n"), alpha);
});

test("Copy link restores starts, ends, and length", async () => {
  const doc = docFor();
  await mount(doc);
  doc.getElementById("ml-starts").value = "st";
  doc.getElementById("ml-ends").value = "y";
  doc.getElementById("ml-length").value = "5";
  await doc.getElementById("btn-find").click();
  assert.equal(names(doc).length, 9);
  await doc.getElementById("btn-link").click();
  const url = new URL(globalThis.navigator.clipboard.written);
  assert.equal(url.pathname, "/missing-letter-word-finder/");
  assert.equal(url.searchParams.get("s"), "st");
  assert.equal(url.searchParams.get("e"), "y");
  assert.equal(url.searchParams.get("l"), "5");
  const again = docFor(url.search);
  await mount(again);
  assert.deepEqual(names(again), ["stagy", "stimy", "stogy", "stony", "story", "stray", "stroy", "study", "stymy"]);
});

test("Enter in Pattern, Exclude letters, Starts with, or Ends with runs the search", async () => {
  const doc = docFor();
  await mount(doc);
  const pattern = doc.getElementById("ml-pattern");
  pattern.value = "a_p_e";
  await pattern.dispatchEvent({ type: "keydown", key: "Enter" });
  assert.deepEqual(names(doc), ["ample", "apple"]);

  doc.getElementById("ml-exclude").value = "m";
  await doc.getElementById("ml-exclude").dispatchEvent({ type: "keydown", key: "Enter" });
  assert.deepEqual(names(doc), ["apple"]);

  pattern.value = "";
  doc.getElementById("ml-exclude").value = "";
  doc.getElementById("ml-starts").value = "st";
  doc.getElementById("ml-ends").value = "y";
  doc.getElementById("ml-length").value = "5";
  await doc.getElementById("ml-ends").dispatchEvent({ type: "keydown", key: "Enter" });
  assert.equal(names(doc).length, 9);

  doc.getElementById("ml-ends").value = "";
  doc.getElementById("ml-length").value = "";
  doc.getElementById("ml-starts").value = "app";
  await doc.getElementById("ml-starts").dispatchEvent({ type: "keydown", code: "Enter" });
  assert.ok(names(doc).includes("apple"));
});

test("ignored characters and conflicting filters are explained in plain English", async () => {
  assert.equal(ignoredNote({ pattern: "a1_p!e" }), "Searched for: A_PE (ignored: 1 !)");
  assert.equal(ignoredNote({ pattern: "é_p_e" }), "Searched for: _P_E (ignored: é)");
  assert.equal(ignoredNote({ pattern: "c_t", exclude: "O!" }), "Searched for: C_T (ignored: !)");
  assert.equal(ignoredNote({ pattern: "A_P_E" }), "");
  assert.equal(conflictNote({ pattern: "c_t", exclude: "c" }), "Exclude letters has c, which is already in your pattern.");
  assert.equal(conflictNote({ pattern: "a_p_e", starts: "b" }), 'Starts with "b" conflicts with your pattern starting with "a".');
  assert.equal(conflictNote({ starts: "st", exclude: "s" }), "Exclude letters has s, which is already in Starts with.");
  assert.equal(conflictNote({ ends: "y", exclude: "y" }), "Exclude letters has y, which is already in Ends with.");
  assert.equal(conflictNote({ pattern: "a_p_e", ends: "x" }), 'Ends with "x" conflicts with your pattern ending with "e".');
  assert.equal(conflictNote({ pattern: "A_P_E", exclude: "m" }), "");
  assert.equal(resultSummary(1182, 1), "1,182 words. 1 offensive word hidden.");
  assert.equal(resultSummary(10, 2), "10 words. 2 offensive words hidden.");
  assert.equal(resultSummary(1, 0), "1 word.");

  const doc = docFor();
  await mount(doc);
  doc.getElementById("ml-pattern").value = "a1_p!e";
  await doc.getElementById("btn-find").click();
  const ignored = doc.getElementById("ml-results").textContent;
  assert.match(ignored, /0 words\./);
  assert.match(ignored, /Searched for: A_PE \(ignored: 1 !\)/);
  assert.equal(ignored.split("No words found").length - 1, 1);
  assert.equal(doc.getElementById("ml-status").textContent.includes("No words found"), false);
  assert.equal(doc.getElementById("ml-status").textContent.includes("Searched for"), false);

  doc.getElementById("ml-pattern").value = "é_p_e";
  await doc.getElementById("btn-find").click();
  assert.match(doc.getElementById("ml-results").textContent, /Searched for: _P_E \(ignored: é\)/);
  assert.deepEqual(names(doc), ["apse", "epee", "spae", "spue"]);
  assert.equal(doc.getElementById("ml-results").textContent.includes("No words found"), false);

  doc.getElementById("ml-pattern").value = "a_p_e";
  doc.getElementById("ml-starts").value = "b";
  await doc.getElementById("btn-find").click();
  assert.match(doc.getElementById("ml-results").textContent, /Starts with "b" conflicts with your pattern starting with "a"\./);
  assert.equal(names(doc).length, 0);
  assert.equal(doc.getElementById("ml-status").textContent.includes("conflicts"), false);

  doc.getElementById("ml-starts").value = "";
  doc.getElementById("ml-pattern").value = "c_t";
  doc.getElementById("ml-exclude").value = "c";
  await doc.getElementById("btn-find").click();
  assert.match(doc.getElementById("ml-results").textContent, /Exclude letters has c, which is already in your pattern\./);
  assert.equal(doc.getElementById("ml-results").textContent.split("No words found").length - 1, 1);
});

test("sorting replaces a stale status line", async () => {
  const doc = docFor();
  await mount(doc);
  doc.getElementById("ml-pattern").value = "A_P_E";
  await doc.getElementById("btn-find").click();
  assert.match(doc.getElementById("ml-status").textContent, /Shortest words are first/);
  await doc.querySelector("#ml-results .word").click();
  assert.match(doc.getElementById("ml-status").textContent, /Copied ample/);
  await doc.getElementById("btn-az").click();
  assert.match(doc.getElementById("ml-status").textContent, /Alphabetical order/);
  assert.equal(doc.getElementById("ml-status").textContent.includes("Copied"), false);
  assert.equal(doc.getElementById("ml-status").textContent.includes("Shortest"), false);
  await doc.getElementById("btn-by-length").click();
  assert.match(doc.getElementById("ml-status").textContent, /Shortest words are first/);
  assert.equal(doc.getElementById("ml-status").textContent.includes("Alphabetical"), false);
});

test("a search writes the query so Back restores it", async () => {
  const doc = docFor();
  const calls = [];
  globalThis.history.replaceState = (state, title, url) => {
    calls.push(String(url));
  };
  await mount(doc);
  doc.getElementById("ml-pattern").value = "A_P_E";
  doc.getElementById("ml-exclude").value = "m";
  await doc.getElementById("btn-find").click();
  assert.equal(calls.at(-1), "/missing-letter-word-finder/?p=A_P_E&x=m");
  assert.deepEqual(names(doc), ["apple"]);
  await doc.getElementById("btn-az").click();
  assert.equal(calls.at(-1), "/missing-letter-word-finder/?p=A_P_E&x=m&o=az");
  const again = docFor("?p=A_P_E&x=m&o=az");
  await mount(again);
  assert.equal(again.getElementById("ml-pattern").value, "A_P_E");
  assert.equal(again.getElementById("ml-exclude").value, "m");
  assert.equal(again.getElementById("btn-az").getAttribute("aria-pressed"), "true");
  assert.deepEqual(names(again), ["apple"]);
  assert.equal(again.getElementById("ml-advanced-fields").classList.contains("is-open"), true);
});

test("results scroll into view only when they start outside the viewport", async () => {
  const doc = docFor();
  await mount(doc);
  const results = doc.getElementById("ml-results");
  let scrolled = null;
  results.scrollIntoView = (opts) => {
    scrolled = opts;
  };
  results.getBoundingClientRect = () => ({ top: 884, height: 80, bottom: 964 });
  globalThis.innerWidth = 375;
  globalThis.innerHeight = 812;
  doc.getElementById("ml-pattern").value = "A_P_E";
  await doc.getElementById("btn-find").click();
  assert.deepEqual(names(doc), ["ample", "apple"]);
  assert.deepEqual(scrolled, { block: "start", behavior: "smooth" });
  assert.equal(results.style["scroll-margin-top"], "80px");

  scrolled = null;
  results.getBoundingClientRect = () => ({ top: 240, height: 80, bottom: 320 });
  globalThis.innerWidth = 1280;
  globalThis.innerHeight = 900;
  await doc.getElementById("btn-find").click();
  assert.equal(scrolled, null);

  scrolled = null;
  results.getBoundingClientRect = () => ({ top: 900, height: 40, bottom: 940 });
  globalThis.innerWidth = 375;
  globalThis.innerHeight = 812;
  doc.getElementById("ml-pattern").value = "";
  await doc.getElementById("btn-example").click();
  assert.deepEqual(names(doc), ["ample", "apple"]);
  assert.deepEqual(scrolled, { block: "start", behavior: "smooth" });

  scrolled = null;
  doc.getElementById("ml-pattern").value = "";
  await doc.getElementById("btn-find").click();
  assert.match(doc.getElementById("ml-results").textContent, /at least one letter you know/i);
  assert.equal(doc.getElementById("ml-status").textContent.includes("at least one letter"), false);
  assert.deepEqual(scrolled, { block: "start", behavior: "smooth" });
});

test("the page is English only and uses the shared shell", () => {
  const html = byPath["/missing-letter-word-finder/"];
  assert.equal(html.match(/<title>([^<]*)<\/title>/)[1], title);
  assert.equal(html.match(/<h1>([^<]*)<\/h1>/)[1], "Missing Letter Word Finder");
  assert.equal(meta(html, 'name="description"'), description);
  assert.equal(meta(html, 'property="og:title"'), title);
  assert.equal(meta(html, 'property="og:description"'), description);
  assert.equal(meta(html, 'property="og:image"'), "https://puzzleandcipher.com/og/missing-letter-word-finder.png");
  assert.match(html, /<link rel="canonical" href="https:\/\/puzzleandcipher\.com\/missing-letter-word-finder\/">/);
  assert.match(html, /<html lang="en">/);
  assert.equal(html.includes("hreflang"), false);
  assert.match(html, /Everything runs in your browser; nothing you type is uploaded\./);
  assert.match(html, /Words from ENABLE \(a free English word list\)\. Not an official tournament word list\./);
  assert.ok((html.match(/ENABLE \(a free English word list\)/g) || []).length >= 2);
  assert.equal((html.match(/ENABLE/g) || []).length, (html.match(/ENABLE \(a free English word list\)/g) || []).length);
  assert.match(html, /_, \?, or \. stands for one missing letter/);
  assert.equal(html.includes("using _ ? . for one missing letter"), false);
  assert.equal(html.includes("_ ? . is one letter"), false);
  assert.equal(html.includes("starts-with"), false);
  assert.equal(html.includes("ends-with"), false);
  assert.match(html, /mailto:alan\.chang198807@gmail\.com/);
  assert.equal(html.includes("<form"), false);
  assert.equal(html.includes("style="), false);
  assert.equal(html.includes("onclick="), false);
  const lower = html.toLowerCase();
  for (const banned of ["wordle", "scrabble", "jumble", "cheat", "official example"]) {
    assert.equal(lower.includes(banned), false, banned);
  }
  const how = section(html, "how");
  for (const label of ["Try example", "Find words", "Copy all", "Copy link", "Show more", "A\u2013Z", "By length"]) {
    assert.equal(how.includes(label), true, label);
  }
  assert.match(section(html, "example"), /<th>Before<\/th><th>After<\/th>/);
  assert.match(section(html, "example"), /ample, apple/);
  assert.match(section(html, "faq"), /<h2>FAQ<\/h2>/);
  assert.match(html, /<h2>Related tools<\/h2>/);
  assert.match(html, /href="\/crossword-solver\/"/);
  assert.match(html, /href="\/hangman-solver\/"/);
  const moreStart = html.indexOf('<section class="related">');
  const moreHtml = html.slice(moreStart, html.indexOf("</section>", moreStart));
  const relatedLinks = moreHtml.match(/<a href="[^"]+">/g) || [];
  assert.ok(relatedLinks.length >= 3 && relatedLinks.length <= 5);
  assert.equal(moreHtml.includes("/missing-letter-word-finder/"), false);
  assert.equal(moreHtml.includes("/sudoku-solver/"), false);
  const crosswordMoreStart = byPath["/crossword-solver/"].indexOf('<section class="related">');
  const crosswordMore = byPath["/crossword-solver/"].slice(
    crosswordMoreStart,
    byPath["/crossword-solver/"].indexOf("</section>", crosswordMoreStart),
  );
  const crosswordLinks = crosswordMore.match(/<a href="[^"]+">/g) || [];
  assert.ok(crosswordLinks.length >= 3 && crosswordLinks.length <= 5);
  assert.equal(crosswordMore.includes('href="/crossword-solver/"'), false);
  const crosses = [...html.matchAll(/<p class="limits ml-cross">([\s\S]*?)<\/p>/g)].map((item) => item[1]);
  assert.equal(crosses.length, 3);
  assert.match(crosses[0], /<a href="\/crossword-solver\/">Crossword Solver<\/a>/);
  assert.match(crosses[1], /<a href="\/hangman-solver\/">Hangman Solver<\/a>/);
  assert.match(crosses[2], /Missing Letter Word Finder/);
  assert.match(crosses[2], /Starts with/);
  assert.match(crosses[2], /Ends with/);
  assert.equal(crosses[2].includes("<a "), false);
  assert.match(byPath["/crossword-solver/"], /starts-with, and ends-with filters/);
  assert.equal(byPath["/crossword-solver/"].includes("ml-cross"), false);
  assert.equal(byPath["/hangman-solver/"].includes("ml-cross"), false);
  function buttonMarkup(source, id) {
    const start = source.indexOf(`id="${id}"`);
    assert.ok(start > 0, id);
    const from = source.lastIndexOf("<button", start);
    return source.slice(from, source.indexOf("</button>", start));
  }
  assert.match(buttonMarkup(html, "btn-find"), /<circle /);
  for (const id of ["btn-by-length", "btn-az", "btn-more"]) {
    assert.equal(buttonMarkup(html, id).includes("<circle"), false, id);
  }
  assert.match(html, /id="ml-filters-toggle"/);
  assert.match(html, />More filters</);
  const home = byPath["/"];
  assert.match(home, /href="\/missing-letter-word-finder\/"/);
  assert.match(home, /Missing Letter Word Finder/);
  const group = html.slice(html.indexOf("Word puzzles"), html.indexOf("Number puzzles"));
  assert.match(group, /href="\/missing-letter-word-finder\/"[^>]*>Missing Letter Word Finder<\/a>/);
  const wordGroup = menuGroups.find((item) => item.label === "Word puzzles");
  assert.equal(wordGroup.ids.includes("missing"), true);
  assert.equal(tools.some((tool) => tool.id === "missing" && tool.name === "Missing Letter Word Finder"), true);

  for (const path of ["/missing-letter-word-finder/", "/crossword-solver/", "/hangman-solver/"]) {
    const page = byPath[path];
    assert.match(page, /fixed-length grid where \* is 1 letter/);
    assert.match(page, /guessed wrong letters/);
    assert.match(page, /_, \?, and \. are 1 letter, \* is 0 or more letters/);
  }
  assert.match(byPath["/crossword-solver/"], /href="\/missing-letter-word-finder\/"/);
  assert.match(byPath["/crossword-solver/"], /href="\/hangman-solver\/"/);
  assert.match(byPath["/hangman-solver/"], /href="\/missing-letter-word-finder\/"/);
  assert.match(byPath["/hangman-solver/"], /href="\/crossword-solver\/"/);

  const xml = sitemapXml(config);
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((item) => item[1]);
  const origin = config.canonicalOrigin.replace(/\/$/, "");
  const expected = [...tools.map((tool) => origin + tool.path), `${origin}/about/`, `${origin}/privacy/`, `${origin}/credits/`];
  assert.deepEqual(locs, expected);
  assert.equal(locs.length, 41);
  assert.equal(locs.filter((loc) => loc.endsWith("/missing-letter-word-finder/")).length, 1);
});

test("SITE_URL is used for the canonical link and the built page is indexed", () => {
  const preview = renderSite({ ...config, canonicalOrigin: "https://preview.example" }, { noindex: false });
  const html = preview.find((page) => page.path === "/missing-letter-word-finder/").html;
  assert.match(html, /<link rel="canonical" href="https:\/\/preview\.example\/missing-letter-word-finder\/">/);
  assert.match(html, /property="og:image" content="https:\/\/preview\.example\/og\/missing-letter-word-finder\.png"/);
  const dir = mkdtempSync(join(tmpdir(), "pct-missing-"));
  build({ distDir: dir, noindex: false, config });
  const built = readFileSync(join(dir, "missing-letter-word-finder", "index.html"), "utf8");
  assert.match(built, /<h1>Missing Letter Word Finder<\/h1>/);
  assert.match(readFileSync(join(dir, "sitemap.xml"), "utf8"), /<loc>https:\/\/puzzleandcipher\.com\/missing-letter-word-finder\/<\/loc>/);
  assert.equal(readFileSync(join(dir, "js", "missing-letter-page.js"), "utf8").includes("findMissing"), true);
  assert.equal(readFileSync(join(dir, "og", "missing-letter-word-finder.png")).length > 1000, true);
});
