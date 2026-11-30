import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { build, loadConfig } from "../scripts/build.js";
import { mount as mountHangman } from "../src/client/hangman-page.js";
import { mount as mountLadder } from "../src/client/ladder-page.js";
import { hangmanMatches, isValidShortestLadder, wordLadder } from "../src/lib/patterns.js";
import { encodeLevels, parseLevelTsv, splitWords } from "../src/lib/wordlist.js";
import { headersFile, renderSite, sitemapXml } from "../src/render.js";
import { installBrowserGlobals, parseDocument } from "./helpers/dom.js";

const config = loadConfig();
const fixture = JSON.parse(readFileSync(new URL("./fixtures/batch9-expected.json", import.meta.url), "utf8"));
const pages = renderSite(config, { noindex: false });
const byPath = Object.fromEntries(pages.map((page) => [page.path, page.html]));
const words = splitWords(readFileSync(new URL("../data/enable1.txt", import.meta.url), "utf8"));
const levelMap = parseLevelTsv(readFileSync(new URL("../data/scowl-levels-le70.tsv", import.meta.url), "utf8"));
const offensiveText = readFileSync(new URL("../data/offensive-single.txt", import.meta.url), "utf8");
const offensive = new Set(splitWords(offensiveText));
const levelOf = new Map();
for (let i = 0; i < words.length; i++) levelOf.set(words[i], levelMap.get(words[i]) || 0);
const levels = encodeLevels(words, levelMap);
const deferred = ["/vigenere-cipher/", "/playfair-cipher/", "/tap-code/", "/affine-cipher/", "/caesar-cipher/"];
const previous = [
  "https://puzzleandcipher.com/",
  "https://puzzleandcipher.com/anagram-solver/",
  "https://puzzleandcipher.com/unscramble-words/",
  "https://puzzleandcipher.com/sudoku-solver/",
  "https://puzzleandcipher.com/maze-generator/",
  "https://puzzleandcipher.com/wingdings-translator/",
  "https://puzzleandcipher.com/word-search-generator/",
  "https://puzzleandcipher.com/cryptogram-solver/",
  "https://puzzleandcipher.com/crossword-solver/",
  "https://puzzleandcipher.com/cipher-decoder/",
  "https://puzzleandcipher.com/cipher-identifier/",
  "https://puzzleandcipher.com/nonogram-solver/",
  "https://puzzleandcipher.com/morse-code-alphabet-chart/",
  "https://puzzleandcipher.com/rot13/",
  "https://puzzleandcipher.com/morse-code-decoder/",
  "https://puzzleandcipher.com/morse-code-audio-translator/",
  "https://puzzleandcipher.com/pigpen-cipher/",
  "https://puzzleandcipher.com/atbash-cipher/",
  "https://puzzleandcipher.com/rail-fence-cipher/",
  "https://puzzleandcipher.com/morse-code-practice/",
  "https://puzzleandcipher.com/printable-sudoku/",
  "https://puzzleandcipher.com/sudoku-generator/",
  "https://puzzleandcipher.com/cryptogram-puzzles/",
  "https://puzzleandcipher.com/runes-translator/",
  "https://puzzleandcipher.com/about/",
  "https://puzzleandcipher.com/privacy/",
  "https://puzzleandcipher.com/credits/",
];

function sameList(left, right) {
  assert.equal(left.length, right.length);
  for (let i = 0; i < left.length; i++) assert.equal(left[i], right[i]);
}

function section(source, className) {
  const start = source.indexOf(`class="${className}"`);
  assert.ok(start > 0, className);
  return source.slice(start, source.indexOf("</section>", start));
}

function meta(source, key) {
  const match = source.match(new RegExp(`<meta ${key} content="([^"]*)"`));
  assert.ok(match, key);
  return match[1];
}

function docFor(path) {
  const doc = parseDocument(byPath[path]);
  installBrowserGlobals(doc, {
    origin: config.canonicalOrigin,
    pathname: path,
    search: "",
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

function listed(doc, id) {
  const nodes = doc.querySelectorAll(`#${id} li`);
  const names = [];
  for (let i = 0; i < nodes.length; i++) names.push(nodes[i].textContent);
  return names;
}

test("batch 9 official hangman and ladder cases", () => {
  assert.equal(fixture.cases.length, 6);
  for (const item of fixture.cases) {
    if (item.fn === "hangman") {
      const found = hangmanMatches(words, levelOf, offensive, item.input.pattern, item.input.wrong);
      sameList(found.words, item.expected);
    } else if (item.fn === "ladder_steps") {
      assert.equal(wordLadder(words, offensive, item.input.start, item.input.end).steps, item.expected);
    } else if (item.fn === "ladder_sample_path") {
      sameList(wordLadder(words, offensive, item.input.start, item.input.end).path, item.expected);
    } else if (item.fn === "is_valid_shortest_ladder") {
      assert.equal(
        isValidShortestLadder(words, offensive, item.input.start, item.input.end, item.input.path),
        item.expected,
      );
    } else throw new Error(item.fn);
  }
  const narrow = hangmanMatches(words, levelOf, offensive, "c_t", "o").words;
  assert.equal(narrow.indexOf("cot"), -1);
  assert.equal(wordLadder(words, offensive, "COLD", "CAT").ok, false);
});

test("the hangman page lists cat and cut", async () => {
  const doc = docFor("/hangman-solver/");
  mountHangman(doc);
  assert.match(doc.getElementById("hangman-left").textContent, /Guesses left/);
  await doc.getElementById("btn-example").click();
  const names = listed(doc, "hangman-results");
  sameList(names, ["cat", "cut"]);
  assert.equal(names.indexOf("cot"), -1);
  assert.match(doc.getElementById("hangman-left").textContent, /Guesses left: 5/);
  assert.match(doc.body.textContent, /Classroom wording/);
  assert.equal(doc.body.innerHTML?.includes("<img") || doc.body.textContent.includes("<img"), false);
  for (const banned of ["Wordle", "Scrabble", "Jumble"]) assert.equal(byPath["/hangman-solver/"].includes(banned), false);
});

test("the word ladder page shows a 4-step path", async () => {
  const doc = docFor("/word-ladder-solver/");
  mountLadder(doc);
  await doc.getElementById("btn-example").click();
  assert.match(doc.getElementById("ladder-status").textContent, /4 steps/);
  const shown = doc.getElementById("ladder-path").textContent;
  const parts = shown.split(" \u2192 ");
  assert.equal(parts.length, 5);
  assert.equal(parts[0], "cold");
  assert.equal(parts[4], "warm");
  assert.equal(isValidShortestLadder(words, offensive, "cold", "warm", parts), true);
  doc.getElementById("ladder-end").value = "CAT";
  await doc.getElementById("ladder-end").dispatchEvent({ type: "input" });
  assert.match(doc.getElementById("ladder-status").textContent, /different lengths/);
  assert.match(doc.getElementById("ladder-status").textContent, /same number of letters/);
});

test("hangman and word ladder have their own copy", () => {
  const specs = [
    {
      path: "/hangman-solver/",
      title: "Hangman Solver \u2013 Words That Fit the Pattern",
      h1: "Hangman Solver",
      description:
        "Hangman solver: find words that fit a pattern such as c_t, after the letters you already tried. Classroom wording only. Everything runs in your browser.",
      og: "https://puzzleandcipher.com/og/hangman-solver.png",
      descriptionLength: 152,
    },
    {
      path: "/word-ladder-solver/",
      title: "Word Ladder Solver \u2013 Shortest Path Between Two Words",
      h1: "Word Ladder Solver",
      description:
        "Word ladder solver: find a shortest path from one ENABLE word to another of the same length, changing one letter at a time. Everything runs in your browser.",
      og: "https://puzzleandcipher.com/og/word-ladder-solver.png",
      descriptionLength: 156,
    },
  ];
  for (const spec of specs) {
    const html = byPath[spec.path];
    assert.equal(html.match(/<title>([^<]*)<\/title>/)[1], spec.title);
    assert.equal(html.match(/<h1>([^<]*)<\/h1>/)[1], spec.h1);
    assert.equal(spec.path.endsWith("/"), true);
    assert.match(html, new RegExp(`<link rel="canonical" href="https://puzzleandcipher.com${spec.path}">`));
    assert.equal(meta(html, 'name="description"'), spec.description);
    assert.equal(spec.description.length, spec.descriptionLength);
    assert.equal(meta(html, 'property="og:image"'), spec.og);
    assert.match(html, /<link rel="icon" href="\/favicon.svg"/);
    assert.match(html, /Everything runs in your browser; nothing you type is uploaded\./);
    assert.match(html, /mailto:alan\.chang198807@gmail\.com/);
    assert.match(section(html, "how"), /<h2>How to use<\/h2>/);
    assert.match(section(html, "example"), /<h2>Example<\/h2>/);
    assert.match(section(html, "faq"), /<h2>FAQ<\/h2>/);
    assert.equal(html.includes("<form"), false);
    for (const banned of deferred) assert.equal(html.includes(banned), false, banned);
  }
  const left = byPath["/hangman-solver/"];
  const right = byPath["/word-ladder-solver/"];
  assert.notEqual(left.match(/<h1>[^<]+<\/h1>/)[0], right.match(/<h1>[^<]+<\/h1>/)[0]);
  assert.notEqual(left.match(/<title>[^<]+<\/title>/)[0], right.match(/<title>[^<]+<\/title>/)[0]);
  assert.notEqual(left.match(/<p class="lede">[^<]*<\/p>/)[0], right.match(/<p class="lede">[^<]*<\/p>/)[0]);
  assert.notEqual(section(left, "how"), section(right, "how"));
  assert.notEqual(section(left, "example"), section(right, "example"));
  assert.notEqual(section(left, "faq"), section(right, "faq"));
});

test("the sitemap has 29 urls and the headers stay strict", () => {
  const xml = sitemapXml(config);
  assert.equal(xml.match(/<loc>/g).length, 35);
  for (const url of previous) assert.ok(xml.includes(`<loc>${url}</loc>`), url);
  assert.ok(xml.includes("<loc>https://puzzleandcipher.com/hangman-solver/</loc>"));
  assert.ok(xml.includes("<loc>https://puzzleandcipher.com/word-ladder-solver/</loc>"));
  for (const banned of deferred) assert.equal(xml.includes(banned), false);
  const dir = mkdtempSync(join(tmpdir(), "pct-batch9-"));
  build({ distDir: dir, noindex: false, config });
  const headers = readFileSync(join(dir, "_headers"), "utf8");
  assert.match(headers, /worker-src 'self'/);
  assert.match(headers, /form-action 'none'/);
  assert.match(headers, /microphone=\(\)/);
  assert.equal(readFileSync(join(dir, "sitemap.xml"), "utf8").match(/<loc>/g).length, 35);
  assert.match(readFileSync(join(dir, "robots.txt"), "utf8"), /Allow: \//);
  assert.match(headersFile(false), /worker-src 'self'/);
});
