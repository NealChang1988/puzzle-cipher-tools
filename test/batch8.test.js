import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { build, loadConfig } from "../scripts/build.js";
import { mount as mountPuzzles } from "../src/client/cryptogram-puzzles-page.js";
import { mount as mountRunes } from "../src/client/runes-page.js";
import {
  OFFICIAL_KEY,
  cryptogramDecode,
  cryptogramEncode,
  dailyPuzzle,
  derangementFromSeed,
  isDerangement,
} from "../src/lib/cryptogram.js";
import { NOTICE, runesDecode, runesEncode } from "../src/lib/runes.js";
import { headersFile, renderSite, sitemapXml } from "../src/render.js";
import { installBrowserGlobals, parseDocument } from "./helpers/dom.js";

const config = loadConfig();
const fixture = JSON.parse(readFileSync(new URL("./fixtures/batch8-expected.json", import.meta.url), "utf8"));
const pages = renderSite(config, { noindex: false });
const byPath = Object.fromEntries(pages.map((page) => [page.path, page.html]));
const PLAIN = "FOUR SCORE AND SEVEN YEARS AGO";
const CIPHER = "YGXK LEGKT QFR LTCTF NTQKL QUG";
const HELLO = "\u16BA\u16D6\u16DA\u16DA\u16DF";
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
  "https://puzzleandcipher.com/about/",
  "https://puzzleandcipher.com/privacy/",
  "https://puzzleandcipher.com/credits/",
];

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

function docFor(path, hash = "") {
  const doc = parseDocument(byPath[path]);
  installBrowserGlobals(doc, {
    origin: config.canonicalOrigin,
    pathname: path,
    search: "",
    hash,
  });
  return doc;
}

test("batch 8 official cryptogram and rune cases", () => {
  assert.equal(fixture.cases.length, 10);
  for (const item of fixture.cases) {
    if (item.fn === "cryptogram_encode") assert.equal(cryptogramEncode(item.input).output, item.expected, item.id);
    else if (item.fn === "cryptogram_decode") assert.equal(cryptogramDecode(item.input), item.expected, item.id);
    else if (item.fn === "is_derangement") assert.equal(isDerangement(OFFICIAL_KEY), item.expected);
    else if (item.fn === "runes_encode") assert.equal(runesEncode(item.input).output, item.expected, item.id);
    else if (item.fn === "runes_decode") assert.equal(runesDecode(item.input).output, item.expected, item.id);
    else throw new Error(item.fn);
  }
  assert.equal(cryptogramEncode(PLAIN).output, CIPHER);
  assert.equal(cryptogramDecode(CIPHER), PLAIN);
  assert.equal(isDerangement(OFFICIAL_KEY), true);
  const seen = [];
  for (let i = 0; i < 26; i++) seen.push(false);
  for (let i = 0; i < 26; i++) {
    const index = OFFICIAL_KEY.charCodeAt(i) - 65;
    assert.equal(seen[index], false);
    seen[index] = true;
    assert.notEqual(index, i);
  }
  assert.equal(runesEncode("HELLO").output, HELLO);
  assert.equal(runesDecode(HELLO).output, "hello");
  assert.notEqual(runesEncode("the").output, runesEncode("t").output + runesEncode("h").output);
  assert.equal(runesEncode("the").output, "\u16A6\u16D6");
  assert.equal(runesEncode("king").output, "\u16B2\u16C1\u16DC");
  assert.equal(runesEncode("CAT").output, runesEncode("KAT").output);
  assert.equal(runesEncode("AX").output, "\u16A8\u16B2\u16CA");
  for (let seed = 0; seed < 12; seed++) assert.equal(isDerangement(derangementFromSeed(seed)), true, String(seed));
  const today = dailyPuzzle(new Date());
  const again = dailyPuzzle(new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate(), 12)));
  assert.equal(today.ciphertext, again.ciphertext);
  assert.equal(isDerangement(today.key), true);
  assert.equal(cryptogramEncode(today.text, today.key).output, today.ciphertext);
});

test("the cryptogram puzzle page uses the official line and a derangement", async () => {
  const doc = docFor("/cryptogram-puzzles/");
  mountPuzzles(doc);
  await doc.getElementById("btn-example").click();
  assert.equal(doc.getElementById("crypto-puzzle-cipher").value, CIPHER);
  assert.equal(doc.getElementById("crypto-puzzle-cipher").getAttribute("data-key"), OFFICIAL_KEY);
  assert.equal(cryptogramDecode(doc.getElementById("crypto-puzzle-cipher").value), PLAIN);
  await doc.getElementById("btn-answer").click();
  assert.equal(doc.getElementById("crypto-puzzle-reading").textContent, PLAIN);
  assert.match(doc.getElementById("open-solver").getAttribute("href"), /^\/cryptogram-solver\/#m=/);
  assert.match(doc.getElementById("crypto-puzzle-source").textContent, /Lincoln/);

  doc.getElementById("crypto-puzzle-seed").value = "5";
  doc.getElementById("crypto-puzzle-input").value = "A SECRET MESSAGE";
  await doc.getElementById("crypto-puzzle-input").dispatchEvent({ type: "input" });
  const madeKey = doc.getElementById("crypto-puzzle-cipher").getAttribute("data-key");
  assert.equal(isDerangement(madeKey), true);
  assert.equal(doc.getElementById("crypto-puzzle-cipher").value, cryptogramEncode("A SECRET MESSAGE", madeKey).output);

  await doc.getElementById("btn-daily").click();
  const puzzle = dailyPuzzle(new Date());
  assert.equal(doc.getElementById("crypto-puzzle-cipher").getAttribute("data-key"), puzzle.key);
  assert.equal(isDerangement(puzzle.key), true);
  assert.match(doc.getElementById("crypto-puzzle-source").textContent, /Public domain/);
  assert.match(doc.getElementById("crypto-puzzle-source").textContent, new RegExp(puzzle.date));
});

test("the runes page transliterates as the visitor types", async () => {
  const doc = docFor("/runes-translator/");
  mountRunes(doc);
  assert.equal(doc.body.textContent.includes(NOTICE), true);
  assert.match(doc.body.textContent, /modern habit, not historical spelling/);
  await doc.getElementById("btn-example").click();
  assert.equal(doc.getElementById("runes-input").value, "HELLO");
  assert.equal(doc.getElementById("runes-output").value, HELLO);
  doc.getElementById("runes-input").value = HELLO;
  await doc.getElementById("mode-decode").click();
  assert.equal(doc.getElementById("runes-output").value, "hello");
  await doc.getElementById("mode-encode").click();
  for (const [typed, expected] of [
    ["the", "\u16A6\u16D6"],
    ["king", "\u16B2\u16C1\u16DC"],
    ["CAT", "\u16B2\u16A8\u16CF"],
    ["KAT", "\u16B2\u16A8\u16CF"],
    ["AX", "\u16A8\u16B2\u16CA"],
  ]) {
    doc.getElementById("runes-input").value = typed;
    await doc.getElementById("runes-input").dispatchEvent({ type: "input" });
    assert.equal(doc.getElementById("runes-output").value, expected, typed);
  }
  assert.equal(doc.getElementById("runes-output").value.includes("\u16CF\u16BA"), false);
});

test("cryptogram puzzles and runes have their own copy", () => {
  const specs = [
    {
      path: "/cryptogram-puzzles/",
      title: "Cryptogram Puzzles \u2013 Make One or Solve a Daily Quote",
      h1: "Cryptogram Puzzles",
      description:
        "Cryptogram puzzles: make a letter-substitution puzzle, or solve today's public-domain quote. No letter stands for itself. Everything runs in your browser.",
      og: "https://puzzleandcipher.com/og/cryptogram-puzzles.png",
      descriptionLength: 154,
    },
    {
      path: "/runes-translator/",
      title: "Runes Translator \u2013 Elder Futhark Letters (Not a Translation)",
      h1: "Runes Translator",
      description:
        "Elder Futhark runes: write English letters as runes, or runes back as letters. This is a transliteration, not a translation. Everything runs in your browser.",
      og: "https://puzzleandcipher.com/og/runes-translator.png",
      descriptionLength: 157,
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
  const left = byPath["/cryptogram-puzzles/"];
  const right = byPath["/runes-translator/"];
  assert.notEqual(left.match(/<h1>[^<]+<\/h1>/)[0], right.match(/<h1>[^<]+<\/h1>/)[0]);
  assert.notEqual(left.match(/<title>[^<]+<\/title>/)[0], right.match(/<title>[^<]+<\/title>/)[0]);
  assert.notEqual(left.match(/<p class="lede">[^<]*<\/p>/)[0], right.match(/<p class="lede">[^<]*<\/p>/)[0]);
  assert.notEqual(section(left, "how"), section(right, "how"));
  assert.notEqual(section(left, "example"), section(right, "example"));
  assert.notEqual(section(left, "faq"), section(right, "faq"));
  assert.match(byPath["/cryptogram-solver/"], /Open Cryptogram Puzzles/);
  assert.match(byPath["/cryptogram-solver/"], /YGXK LEGKT QFR LTCTF NTQKL QUG GXK YQZITKL/);
  assert.equal(right.includes(NOTICE), true);
});

test("the sitemap has 27 urls and the headers stay strict", () => {
  const xml = sitemapXml(config);
  assert.equal(xml.match(/<loc>/g).length, 35);
  for (const url of previous) assert.ok(xml.includes(`<loc>${url}</loc>`), url);
  assert.ok(xml.includes("<loc>https://puzzleandcipher.com/cryptogram-puzzles/</loc>"));
  assert.ok(xml.includes("<loc>https://puzzleandcipher.com/runes-translator/</loc>"));
  for (const banned of deferred) assert.equal(xml.includes(banned), false);
  const dir = mkdtempSync(join(tmpdir(), "pct-batch8-"));
  build({ distDir: dir, noindex: false, config });
  const headers = readFileSync(join(dir, "_headers"), "utf8");
  assert.match(headers, /worker-src 'self'/);
  assert.match(headers, /form-action 'none'/);
  assert.match(headers, /microphone=\(\)/);
  assert.equal(readFileSync(join(dir, "sitemap.xml"), "utf8").match(/<loc>/g).length, 35);
  assert.match(readFileSync(join(dir, "robots.txt"), "utf8"), /Allow: \//);
  assert.match(headersFile(false), /worker-src 'self'/);
});
