import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { build, loadConfig } from "../scripts/build.js";
import { mount as mountHiero } from "../src/client/hieroglyphs-page.js";
import { mount as mountSearch } from "../src/client/wordsearch-solve-page.js";
import { HIERO_NOTICE, hieroCodePointList, hieroCodepoints, hieroCodes, hieroDecode, hieroEncode, hieroLetterMap } from "../src/lib/hieroglyphs.js";
import { findWord, parseGrid } from "../src/lib/wordsearch-solve.js";
import { headersFile, renderSite, sitemapXml } from "../src/render.js";
import { installBrowserGlobals, parseDocument } from "./helpers/dom.js";

const config = loadConfig();
const fixture = JSON.parse(readFileSync(new URL("./fixtures/batch11-expected.json", import.meta.url), "utf8"));
const pages = renderSite(config, { noindex: false });
const byPath = Object.fromEntries(pages.map((page) => [page.path, page.html]));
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
  "https://puzzleandcipher.com/hangman-solver/",
  "https://puzzleandcipher.com/word-ladder-solver/",
  "https://puzzleandcipher.com/polybius-square/",
  "https://puzzleandcipher.com/a1z26/",
  "https://puzzleandcipher.com/about/",
  "https://puzzleandcipher.com/privacy/",
  "https://puzzleandcipher.com/credits/",
];

function samePath(left, right) {
  assert.equal(left.length, right.length);
  for (let i = 0; i < left.length; i++) {
    assert.equal(left[i][0], right[i][0]);
    assert.equal(left[i][1], right[i][1]);
  }
}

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
  installBrowserGlobals(doc, { origin: config.canonicalOrigin, pathname: path, search: "", hash: "" });
  return doc;
}

function readPath(text) {
  const path = [];
  const parts = text.split(";");
  for (let i = 0; i < parts.length; i++) {
    const pair = parts[i].split(",");
    path.push([Number(pair[0]), Number(pair[1])]);
  }
  return path;
}

test("batch 11 official word search and hieroglyph cases", () => {
  assert.equal(fixture.cases.length, 17);
  for (const item of fixture.cases) {
    if (item.fn === "wordsearch_find") samePath(findWord(item.input.grid, item.input.word), item.expected);
    else if (item.fn === "hiero_codes") sameList(hieroCodes(item.input.text), item.expected);
    else if (item.fn === "hiero_codepoints") sameList(hieroCodepoints(item.input.text), item.expected);
    else if (item.fn === "hiero_encode") assert.equal(hieroEncode(item.input.text).output, item.expected);
    else if (item.fn === "hiero_encode_equal") {
      assert.equal(hieroEncode(item.input.a).output === hieroEncode(item.input.b).output, item.expected);
    } else if (item.fn === "hiero_letter_map") {
      const map = hieroLetterMap();
      for (const letter of Object.keys(item.expected)) assert.equal(map[letter], item.expected[letter], letter);
    } else throw new Error(item.fn);
  }
  const spaced = parseGrid("C A T X D O G\nO R A N G E Q\n");
  assert.equal(spaced.ok, true);
  assert.equal(spaced.rows[0], "CATXDOG");
  const extra = ["ABC", "DEF", "GHI"];
  samePath(findWord(extra, "CBA"), [[0, 2], [0, 1], [0, 0]]);
  samePath(findWord(extra, "AEI"), [[0, 0], [1, 1], [2, 2]]);
  const points = hieroCodePointList();
  for (let i = 0; i < points.length; i++) assert.ok(points[i] >= 0x13000 && points[i] <= 0x1342f, points[i]);
  const hello = hieroDecode(hieroEncode("HELLO").output);
  assert.equal(hello.output, "H E or I L L O");
  sameList(hello.shared, ["E or I"]);
  assert.match(hieroDecode(hieroEncode("CAT").output).output, /C or K/);
  assert.match(hieroDecode(hieroEncode("SOS").output).output, /S O S/);
});

test("the word search solver marks the official words and misses ZEBRA", async () => {
  const doc = docFor("/word-search-solver/");
  mountSearch(doc);
  await doc.getElementById("btn-example").click();
  const items = doc.querySelectorAll("#ws-found li");
  const byWord = {};
  for (let i = 0; i < items.length; i++) byWord[items[i].getAttribute("data-word")] = readPath(items[i].getAttribute("data-path"));
  const official = [
    ["CAT", [[0, 0], [0, 1], [0, 2]]],
    ["DOG", [[0, 4], [0, 5], [0, 6]]],
    ["ORANGE", [[1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5]]],
    ["PEAR", [[2, 2], [2, 3], [2, 4], [2, 5]]],
    ["BANANA", [[3, 1], [3, 2], [3, 3], [3, 4], [3, 5], [3, 6]]],
    ["WOLF", [[4, 0], [4, 1], [4, 2], [4, 3]]],
    ["APPLE", [[5, 0], [5, 1], [5, 2], [5, 3], [5, 4]]],
    ["HORSE", [[6, 1], [6, 2], [6, 3], [6, 4], [6, 5]]],
    ["COLD", [[0, 0], [1, 0], [2, 0], [3, 0]]],
    ["RED", [[4, 4], [4, 5], [4, 6]]],
  ];
  for (let i = 0; i < official.length; i++) samePath(byWord[official[i][0]], official[i][1]);
  assert.equal(byWord.ZEBRA, undefined);
  assert.match(doc.getElementById("ws-missing").textContent, /ZEBRA/);
  const hits = doc.querySelectorAll(".letter-grid .hit");
  assert.ok(hits.length >= 10);

  doc.getElementById("ws-solve-grid").value = "C A T X D O G\nO R A N G E Q\nL M P E A R Z\nD B A N A N A\nW O L F R E D\nA P P L E S T\nY H O R S E W";
  doc.getElementById("ws-solve-words").value = "CAT";
  await doc.getElementById("ws-solve-grid").dispatchEvent({ type: "input" });
  assert.equal(doc.querySelector("#ws-found li").getAttribute("data-path"), "0,0;0,1;0,2");
  assert.match(doc.querySelector("#ws-found li").textContent, /right\. Path \(0,0\) \(0,1\) \(0,2\)/);
});

test("the hieroglyphics page uses the official HELLO signs", async () => {
  const html = byPath["/hieroglyphics-translator/"];
  assert.ok(html.indexOf(HIERO_NOTICE) < html.indexOf('id="hiero-input"'));
  assert.match(html, /C and K share a sign/);
  assert.match(html, /E and I share a sign/);
  assert.match(html, /U and W share a sign/);
  assert.match(html, /F and V share a sign/);
  const doc = docFor("/hieroglyphics-translator/");
  mountHiero(doc);
  assert.equal(doc.getElementById("hiero-notice").textContent, HIERO_NOTICE);
  await doc.getElementById("btn-example").click();
  assert.equal(doc.getElementById("hiero-output").value, hieroEncode("HELLO").output);
  assert.equal(doc.getElementById("hiero-codes").textContent, "O4 M17 E23 E23 Z7");
  doc.getElementById("hiero-input").value = "CAT";
  await doc.getElementById("hiero-input").dispatchEvent({ type: "input" });
  const cat = doc.getElementById("hiero-output").value;
  doc.getElementById("hiero-input").value = "KAT";
  await doc.getElementById("hiero-input").dispatchEvent({ type: "input" });
  assert.equal(doc.getElementById("hiero-output").value, cat);
  doc.getElementById("hiero-input").value = "SOS";
  await doc.getElementById("hiero-input").dispatchEvent({ type: "input" });
  assert.equal(doc.getElementById("hiero-codes").textContent, "S29 Z7 S29");
  doc.getElementById("hiero-input").value = hieroEncode("HELLO").output;
  await doc.getElementById("mode-decode").click();
  assert.equal(doc.getElementById("hiero-output").value, "H E or I L L O");
  assert.match(doc.getElementById("hiero-codes").textContent, /not one unique letter/);
});

test("word search solver and hieroglyphics have their own copy", () => {
  const specs = [
    {
      path: "/word-search-solver/",
      title: "Word Search Solver \u2013 Find Every Word in the Grid",
      h1: "Word Search Solver",
      description:
        "Word search solver: paste a letter grid and a word list to mark every word in eight directions. Missing words are listed. Everything runs in your browser.",
      og: "https://puzzleandcipher.com/og/word-search-solver.png",
      descriptionLength: 154,
    },
    {
      path: "/hieroglyphics-translator/",
      title: "Hieroglyphics Translator \u2013 English Letters to Signs (Not a Translation)",
      h1: "Hieroglyphics Translator",
      description:
        "Hieroglyphics translator: map A-Z to Unicode Egyptian signs. This is a letter convention, not a translation into Egyptian. Everything runs in your browser.",
      og: "https://puzzleandcipher.com/og/hieroglyphics-translator.png",
      descriptionLength: 155,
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
  const left = byPath["/word-search-solver/"];
  const right = byPath["/hieroglyphics-translator/"];
  assert.notEqual(left.match(/<h1>[^<]+<\/h1>/)[0], right.match(/<h1>[^<]+<\/h1>/)[0]);
  assert.notEqual(left.match(/<title>[^<]+<\/title>/)[0], right.match(/<title>[^<]+<\/title>/)[0]);
  assert.notEqual(left.match(/<p class="lede">[^<]*<\/p>/)[0], right.match(/<p class="lede">[^<]*<\/p>/)[0]);
  assert.notEqual(section(left, "how"), section(right, "how"));
  assert.notEqual(section(left, "example"), section(right, "example"));
  assert.notEqual(section(left, "faq"), section(right, "faq"));
  assert.equal(byPath["/cipher-identifier/"].includes('href="/tap-code/'), false);
  assert.equal(byPath["/cipher-identifier/"].includes('href="/caesar-cipher/'), false);
  assert.match(right, /\/css\/hieroglyphs\.css/);
  assert.equal(left.includes("hieroglyphs.css"), false);
  assert.match(byPath["/credits/"], /Puzzle Cipher Hieroglyphs/);
  assert.match(byPath["/credits/"], /Noto Sans Egyptian Hieroglyphs/);
});

test("the sitemap has 33 urls and the headers stay strict", () => {
  const xml = sitemapXml(config);
  assert.equal(xml.match(/<loc>/g).length, 33);
  for (const url of previous) assert.ok(xml.includes(`<loc>${url}</loc>`), url);
  assert.ok(xml.includes("<loc>https://puzzleandcipher.com/word-search-solver/</loc>"));
  assert.ok(xml.includes("<loc>https://puzzleandcipher.com/hieroglyphics-translator/</loc>"));
  for (const banned of deferred) assert.equal(xml.includes(banned), false);
  const dir = mkdtempSync(join(tmpdir(), "pct-batch11-"));
  build({ distDir: dir, noindex: false, config });
  const headers = readFileSync(join(dir, "_headers"), "utf8");
  assert.match(headers, /worker-src 'self'/);
  assert.match(headers, /form-action 'none'/);
  assert.match(headers, /microphone=\(\)/);
  assert.equal(readFileSync(join(dir, "sitemap.xml"), "utf8").match(/<loc>/g).length, 33);
  assert.match(readFileSync(join(dir, "robots.txt"), "utf8"), /Allow: \//);
  assert.match(headersFile(false), /worker-src 'self'/);
});

test("the hieroglyph font subset covers the official signs", () => {
  const script = `
from fontTools.ttLib import TTFont
import json
font = TTFont("fonts/puzzle-cipher-hieroglyphs.woff2")
family = font["name"].getDebugName(1)
if "Noto" in family or "Wingding" in family:
    raise SystemExit(family)
print(json.dumps(sorted(font.getBestCmap())))
`;
  const run = spawnSync("python3", ["-c", script], {
    cwd: fileURLToPath(new URL("..", import.meta.url)),
    encoding: "utf8",
  });
  assert.equal(run.status, 0, run.stderr);
  const covered = new Set(JSON.parse(run.stdout));
  const points = hieroCodePointList();
  for (let i = 0; i < points.length; i++) assert.equal(covered.has(points[i]), true, points[i]);
  assert.equal(points.length, 22);
});
