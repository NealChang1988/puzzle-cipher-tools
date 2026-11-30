import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { build, loadConfig } from "../scripts/build.js";
import { mount as mountScramble } from "../src/client/scramble-page.js";
import { canDiffer, makeSheet, needsNote, sameLetters, scrambleDocument, scrambleOk, sheetLines } from "../src/lib/scramble.js";
import { headersFile, renderSite, sitemapXml } from "../src/render.js";
import { installBrowserGlobals, parseDocument } from "./helpers/dom.js";

const config = loadConfig();
const fixture = JSON.parse(readFileSync(new URL("./fixtures/batch13-expected.json", import.meta.url), "utf8"));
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
  "https://puzzleandcipher.com/word-search-solver/",
  "https://puzzleandcipher.com/hieroglyphics-translator/",
  "https://puzzleandcipher.com/anagram-generator/",
  "https://puzzleandcipher.com/sos-morse-code/",
  "https://puzzleandcipher.com/about/",
  "https://puzzleandcipher.com/privacy/",
  "https://puzzleandcipher.com/credits/",
];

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

function docFor(path) {
  const doc = parseDocument(byPath[path]);
  installBrowserGlobals(doc, { origin: config.canonicalOrigin, pathname: path, search: "", hash: "" });
  return doc;
}

function scrambles(doc) {
  const nodes = doc.querySelectorAll("#scramble-puzzle li");
  const values = [];
  for (let i = 0; i < nodes.length; i++) values.push(nodes[i].getAttribute("data-scramble"));
  return values;
}

test("batch 13 official scramble cases", () => {
  assert.equal(fixture.cases.length, 12);
  for (const item of fixture.cases) {
    if (item.fn === "scramble_ok") assert.equal(scrambleOk(item.input.word, item.input.scramble), item.expected, item.id);
    else if (item.fn === "same_letters") assert.equal(sameLetters(item.input.word, item.input.scramble), item.expected, item.id);
    else if (item.fn === "needs_note") assert.equal(needsNote(item.input.word), item.expected, item.id);
    else if (item.fn === "can_differ") assert.equal(canDiffer(item.input.word), item.expected, item.id);
    else throw new Error(item.fn);
  }
  const first = makeSheet("APPLE\nBANANA\nORANGE", { seed: 4 });
  const second = makeSheet("apple\nbanana\norange", { seed: 99 });
  assert.deepEqual(
    first.rows.map((row) => row.scramble),
    ["PELPA", "NANABA", "EGARON"],
  );
  assert.deepEqual(
    second.rows.map((row) => row.scramble),
    first.rows.map((row) => row.scramble),
  );
  const aaa = makeSheet("AAA", { seed: 1 });
  assert.equal(aaa.rows[0].scramble, "AAA");
  assert.equal(aaa.rows[0].note, true);
  const seeded = makeSheet("CAT\nDOG\nFISH", { seed: 7 });
  const again = makeSheet("CAT\nDOG\nFISH", { seed: 7 });
  for (let i = 0; i < seeded.rows.length; i++) {
    assert.equal(seeded.rows[i].scramble, again.rows[i].scramble);
    assert.equal(scrambleOk(seeded.rows[i].word, seeded.rows[i].scramble), true);
  }
});

test("the word scramble page shows the official sheet and keeps AAA", async () => {
  const doc = docFor("/word-scramble-maker/");
  mountScramble(doc);
  await doc.getElementById("btn-example").click();
  assert.deepEqual(scrambles(doc), ["PELPA", "NANABA", "EGARON"]);
  const puzzle = doc.getElementById("scramble-puzzle").textContent;
  assert.equal(puzzle.includes("APPLE"), false);
  assert.equal(puzzle.includes("BANANA"), false);
  assert.equal(puzzle.includes("ORANGE"), false);
  const answers = doc.querySelectorAll("#scramble-answers li");
  assert.equal(answers[0].getAttribute("data-word"), "APPLE");
  assert.equal(answers[0].getAttribute("data-scramble"), "PELPA");
  assert.equal(answers[1].getAttribute("data-word"), "BANANA");
  assert.equal(answers[2].getAttribute("data-word"), "ORANGE");
  assert.match(answers[0].textContent, /PELPA/);
  assert.match(answers[0].textContent, /APPLE/);
  await doc.getElementById("btn-example").click();
  assert.deepEqual(scrambles(doc), ["PELPA", "NANABA", "EGARON"]);

  doc.getElementById("scramble-words").value = "AAA";
  await doc.getElementById("scramble-words").dispatchEvent({ type: "input" });
  assert.equal(scrambles(doc)[0], "AAA");
  assert.match(doc.getElementById("scramble-puzzle").textContent, /could not be scrambled/);
  assert.equal(doc.querySelector("#scramble-answers li").getAttribute("data-word"), "AAA");

  const rows = makeSheet("APPLE\nBANANA\nORANGE").rows;
  const puzzleLines = sheetLines(rows, { answers: false }).join("\n");
  const answerLines = sheetLines(rows, { answers: true }).join("\n");
  assert.equal(puzzleLines.includes("APPLE"), false);
  assert.match(answerLines, /PELPA {2}APPLE/);
  const pdf = scrambleDocument(rows);
  assert.match(pdf, /Letter scramble/);
  assert.match(pdf, /Answer/);
  assert.match(pdf, /PELPA/);
  assert.match(pdf, /APPLE/);
});

test("word scramble maker metadata, sitemap, and privacy", () => {
  const html = byPath["/word-scramble-maker/"];
  const description =
    "Word scramble maker: turn a word list into a printable letter-scramble worksheet, with a separate answer page. Everything runs in your browser.";
  assert.equal(html.match(/<title>([^<]*)<\/title>/)[1], "Word Scramble Maker \u2013 Printable Letter-Scramble Worksheets");
  assert.equal(html.match(/<h1>([^<]*)<\/h1>/)[1], "Word Scramble Maker");
  assert.equal("/word-scramble-maker/".endsWith("/"), true);
  assert.match(html, /<link rel="canonical" href="https:\/\/puzzleandcipher.com\/word-scramble-maker\/">/);
  assert.equal(meta(html, 'name="description"'), description);
  assert.equal(description.length, 143);
  assert.equal(meta(html, 'property="og:image"'), "https://puzzleandcipher.com/og/word-scramble-maker.png");
  assert.match(html, /<link rel="icon" href="\/favicon.svg"/);
  assert.match(html, /Everything runs in your browser; nothing you type is uploaded\./);
  assert.match(html, /mailto:alan\.chang198807@gmail\.com/);
  assert.match(section(html, "how"), /<h2>How to use<\/h2>/);
  assert.match(section(html, "example"), /<h2>Example<\/h2>/);
  assert.match(section(html, "faq"), /<h2>FAQ<\/h2>/);
  assert.equal(html.includes("<form"), false);
  for (const banned of deferred) assert.equal(html.includes(banned), false, banned);

  const xml = sitemapXml(config);
  assert.equal(xml.match(/<loc>/g).length, 37);
  for (const url of previous) assert.ok(xml.includes(`<loc>${url}</loc>`), url);
  assert.ok(xml.includes("<loc>https://puzzleandcipher.com/word-scramble-maker/</loc>"));
  for (const banned of deferred) assert.equal(xml.includes(banned), false);
  const dir = mkdtempSync(join(tmpdir(), "pct-batch13-"));
  build({ distDir: dir, noindex: false, config });
  const headers = readFileSync(join(dir, "_headers"), "utf8");
  assert.match(headers, /worker-src 'self'/);
  assert.match(headers, /form-action 'none'/);
  assert.match(headers, /microphone=\(\)/);
  assert.equal(readFileSync(join(dir, "sitemap.xml"), "utf8").match(/<loc>/g).length, 37);
  assert.match(readFileSync(join(dir, "robots.txt"), "utf8"), /Allow: \//);
  assert.match(headersFile(false), /worker-src 'self'/);
});
