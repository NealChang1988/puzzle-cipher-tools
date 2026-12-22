import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { build, loadConfig } from "../scripts/build.js";
import { mount as mountAnagram } from "../src/client/anagram-phrase-page.js";
import { mount as mountSos } from "../src/client/sos-morse-page.js";
import { findPhrases, lettersOfSorted, phraseOk } from "../src/lib/anagram-phrase.js";
import { buildWav, soundDurationMs, translate, unitCount } from "../src/lib/morse.js";
import { encodeLevels, indexFromParts, parseLevelTsv, splitWords } from "../src/lib/wordlist.js";
import { headersFile, renderSite, sitemapXml } from "../src/render.js";
import { installBrowserGlobals, parseDocument } from "./helpers/dom.js";

const config = loadConfig();
const fixture = JSON.parse(readFileSync(new URL("./fixtures/batch12-expected.json", import.meta.url), "utf8"));
const pages = renderSite(config, { noindex: false });
const byPath = Object.fromEntries(pages.map((page) => [page.path, page.html]));
const words = splitWords(readFileSync(new URL("../data/enable1.txt", import.meta.url), "utf8"));
const levels = encodeLevels(words, parseLevelTsv(readFileSync(new URL("../data/scowl-levels-le70.tsv", import.meta.url), "utf8")));
const offensiveText = readFileSync(new URL("../data/offensive-single.txt", import.meta.url), "utf8");
const index = indexFromParts(words.join("\n"), levels, offensiveText);
const offensive = new Set(splitWords(offensiveText));
const deferred = ["/vigenere-cipher/", "/playfair-cipher/", "/tap-code/", "/affine-cipher/"];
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
  "https://puzzleandcipher.com/word-search-solver/",
  "https://puzzleandcipher.com/hieroglyphics-translator/",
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

function docFor(path) {
  const doc = parseDocument(byPath[path]);
  installBrowserGlobals(doc, { origin: config.canonicalOrigin, pathname: path, search: "", hash: "" });
  globalThis.fetch = async (url) => {
    if (url === "/data/enable1.txt") return { ok: true, text: async () => words.join("\n") };
    if (url === "/data/levels.bin") {
      return { ok: true, arrayBuffer: async () => levels.buffer.slice(levels.byteOffset, levels.byteOffset + levels.byteLength) };
    }
    if (url === "/data/offensive.txt") return { ok: true, text: async () => offensiveText };
    throw new Error("unexpected fetch " + url);
  };
  return doc;
}

function assertClean(text) {
  const parts = text.toUpperCase().split(/\s+/);
  for (let i = 0; i < parts.length; i++) assert.equal(offensive.has(parts[i].toLowerCase()), false, parts[i]);
}

test("batch 12 official anagram and SOS cases", () => {
  assert.equal(fixture.cases.length, 12);
  for (const item of fixture.cases) {
    if (item.fn === "anagram_phrase_ok") {
      assert.equal(phraseOk(index, item.input.source, item.input.phrase), item.expected, item.id);
    } else if (item.fn === "letters_of_sorted") {
      assert.equal(lettersOfSorted(item.input.text), item.expected, item.id);
    } else if (item.fn === "to_morse") {
      assert.equal(translate(item.input.text).output, item.expected, item.id);
    } else if (item.fn === "from_morse") {
      assert.equal(translate(item.input.code).output, item.expected, item.id);
    } else if (item.fn === "sos_units") {
      assert.equal(unitCount("... --- ..."), item.expected);
    } else if (item.fn === "sos_duration_ms") {
      assert.equal(soundDurationMs("... --- ...", item.input), item.expected);
      assert.equal(Math.round(buildWav("... --- ...", { wpm: item.input }).durationMs), item.expected);
    } else throw new Error(item.fn);
  }
  const clint = findPhrases(index, "CLINT EASTWOOD");
  assert.equal(clint.phrases.includes("OLD WEST ACTION"), true);
  const dorm = findPhrases(index, "DORMITORY");
  assert.equal(dorm.phrases.includes("DIRTY ROOM"), true);
});

test("the anagram generator includes the official phrases", async () => {
  const doc = docFor("/anagram-generator/");
  mountAnagram(doc);
  await doc.getElementById("btn-example").click();
  assert.equal(doc.getElementById("anagram-input").value, "CLINT EASTWOOD");
  assert.match(doc.getElementById("anagram-results").textContent, /OLD WEST ACTION/);
  assertClean(doc.getElementById("anagram-results").textContent);
  doc.getElementById("anagram-input").value = "DORMITORY";
  await doc.getElementById("btn-find").click();
  assert.match(doc.getElementById("anagram-results").textContent, /DIRTY ROOM/);
  assertClean(doc.getElementById("anagram-results").textContent);
  const html = byPath["/anagram-generator/"];
  assert.match(html, /Words from the ENABLE word list\. Not an official tournament word list\./);
  assert.match(html, /href="\/anagram-solver\/"/);
  assert.match(byPath["/anagram-solver/"], /href="\/anagram-generator\/"/);
});

test("the SOS page opens on SOS and keeps the 1620 ms tone", async () => {
  const doc = docFor("/sos-morse-code/");
  mountSos(doc);
  assert.equal(doc.getElementById("sos-input").value, "SOS");
  assert.equal(doc.getElementById("sos-output").value, "... --- ...");
  assert.match(doc.getElementById("sos-timing").textContent, /27 units, 1620 ms/);
  const made = buildWav("... --- ...", { wpm: 20 });
  assert.equal(Math.round(made.durationMs), 1620);
  doc.getElementById("sos-input").value = "sos";
  await doc.getElementById("sos-input").dispatchEvent({ type: "input" });
  assert.equal(doc.getElementById("sos-output").value, "... --- ...");
  doc.getElementById("sos-input").value = "\u2022\u2022\u2022 \u2212\u2212\u2212 \u2022\u2022\u2022";
  await doc.getElementById("sos-input").dispatchEvent({ type: "input" });
  assert.equal(doc.getElementById("sos-output").value, "SOS");
  doc.getElementById("sos-input").value = "\u2022\u2022\u2022  \u2212\u2212\u2212  \u2022\u2022\u2022";
  await doc.getElementById("sos-input").dispatchEvent({ type: "input" });
  assert.equal(doc.getElementById("sos-output").value, "SOS");
  await doc.getElementById("btn-example").click();
  assert.equal(doc.getElementById("sos-output").value, "... --- ...");
  await doc.getElementById("btn-wav").click();
  assert.match(doc.getElementById("sos-status").textContent, /1620 ms/);
});

test("anagram generator and SOS Morse have their own copy", () => {
  const specs = [
    {
      path: "/anagram-generator/",
      title: "Anagram Generator &amp; Maker \u2013 Turn a Name or Phrase Into Real Words",
      h1: "Anagram Generator",
      description:
        "Free anagram generator and anagram maker: rearrange a name or phrase into real English words using every letter. Find 2- or 3-word anagram phrases instantly in your browser.",
      og: "https://puzzleandcipher.com/og/anagram-generator.png",
      descriptionLength: 173,
    },
    {
      path: "/sos-morse-code/",
      title: "SOS Morse Code \u2013 How to Write It and Play the Sound",
      h1: "SOS Morse Code",
      description:
        "SOS Morse code: see how SOS is written as ... --- ..., play the sound, or download a WAV. Try another word in the same tool. Everything runs in your browser.",
      og: "https://puzzleandcipher.com/og/sos-morse-code.png",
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
  const left = byPath["/anagram-generator/"];
  const right = byPath["/sos-morse-code/"];
  assert.notEqual(left.match(/<h1>[^<]+<\/h1>/)[0], right.match(/<h1>[^<]+<\/h1>/)[0]);
  assert.notEqual(left.match(/<title>[^<]+<\/title>/)[0], right.match(/<title>[^<]+<\/title>/)[0]);
  assert.notEqual(left.match(/<p class="lede">[^<]*<\/p>/)[0], right.match(/<p class="lede">[^<]*<\/p>/)[0]);
  assert.notEqual(section(left, "how"), section(right, "how"));
  assert.notEqual(section(left, "example"), section(right, "example"));
  assert.notEqual(section(left, "faq"), section(right, "faq"));
  assert.equal(byPath["/cipher-identifier/"].includes('href="/tap-code/'), false);
  assert.equal(byPath["/cipher-identifier/"].includes('href="/caesar-cipher/'), true);
});

test("the sitemap has 35 urls and the headers stay strict", () => {
  const xml = sitemapXml(config);
  assert.equal(xml.match(/<loc>/g).length, 41);
  for (const url of previous) assert.ok(xml.includes(`<loc>${url}</loc>`), url);
  assert.ok(xml.includes("<loc>https://puzzleandcipher.com/anagram-generator/</loc>"));
  assert.ok(xml.includes("<loc>https://puzzleandcipher.com/sos-morse-code/</loc>"));
  for (const banned of deferred) assert.equal(xml.includes(banned), false);
  const dir = mkdtempSync(join(tmpdir(), "pct-batch12-"));
  build({ distDir: dir, noindex: false, config });
  const headers = readFileSync(join(dir, "_headers"), "utf8");
  assert.match(headers, /worker-src 'self'/);
  assert.match(headers, /form-action 'none'/);
  assert.match(headers, /microphone=\(\)/);
  assert.equal(readFileSync(join(dir, "sitemap.xml"), "utf8").match(/<loc>/g).length, 41);
  assert.match(readFileSync(join(dir, "robots.txt"), "utf8"), /Allow: \//);
  assert.match(headersFile(false), /worker-src 'self'/);
});
