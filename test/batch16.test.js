import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { build, loadConfig } from "../scripts/build.js";
import { mount as mountMaker } from "../src/client/crossword-maker-page.js";
import {
  autofillDefault,
  clueOptional,
  consistentWords,
  crosswordDocument,
  listUnplaced,
  officialAcross,
  officialAppleGrid,
  officialDown,
  placeCrossword,
  puzzleCells,
  puzzleHasLetters,
} from "../src/lib/crossword-maker.js";
import { headersFile, renderSite, sitemapXml } from "../src/render.js";
import { installBrowserGlobals, parseDocument } from "./helpers/dom.js";

const config = loadConfig();
const fixture = JSON.parse(readFileSync(new URL("./fixtures/batch16-expected.json", import.meta.url), "utf8"));
const pages = renderSite(config, { noindex: false });
const byPath = Object.fromEntries(pages.map((page) => [page.path, page.html]));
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
  "https://puzzleandcipher.com/anagram-generator/",
  "https://puzzleandcipher.com/sos-morse-code/",
  "https://puzzleandcipher.com/word-scramble-maker/",
  "https://puzzleandcipher.com/killer-sudoku-solver/",
  "https://puzzleandcipher.com/caesar-cipher/",
  "https://puzzleandcipher.com/bacon-cipher/",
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

function docFor(path, hash = "") {
  const doc = parseDocument(byPath[path]);
  installBrowserGlobals(doc, { origin: config.canonicalOrigin, pathname: path, search: "", hash });
  return doc;
}

function runCase(item) {
  const input = item.input;
  if (item.fn === "official_apple_grid") return officialAppleGrid();
  if (item.fn === "crossword_consistent") return consistentWords(input.grid, input.words);
  if (item.fn === "official_across") return officialAcross();
  if (item.fn === "official_down") return officialDown();
  if (item.fn === "puzzle_cells") return puzzleCells(input.grid);
  if (item.fn === "puzzle_has_letters") return puzzleHasLetters(input.grid);
  if (item.fn === "list_unplaced") return listUnplaced(input.words, input.placed);
  if (item.fn === "autofill_default") return autofillDefault();
  if (item.fn === "clue_optional") return clueOptional(input.word, input.clue);
  throw new Error(item.fn);
}

function readGrid(root) {
  const board = root.querySelector(".xw-board");
  if (!board) return [];
  const cols = Number(board.style["--cols"]);
  const cells = root.querySelectorAll(".xw-square");
  const rows = [];
  let line = "";
  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i];
    line += cell.classList.contains("xw-block") ? "#" : cell.getAttribute("data-letter") || ".";
    if (line.length === cols) {
      rows.push(line);
      line = "";
    }
  }
  return rows;
}

function clueWords(root) {
  const items = root.querySelectorAll("li");
  const out = [];
  for (let i = 0; i < items.length; i++) {
    out.push({
      word: items[i].getAttribute("data-word"),
      row: Number(items[i].getAttribute("data-row")),
      col: Number(items[i].getAttribute("data-col")),
      text: items[i].textContent,
    });
  }
  return out;
}

test("batch 16 official crossword maker cases", () => {
  assert.equal(fixture.length, 11);
  for (let i = 0; i < fixture.length; i++) {
    assert.deepEqual(runCase(fixture[i]), fixture[i].expected, fixture[i].id);
  }
  const made = placeCrossword([{ word: "APPLE", clue: "" }]);
  assert.deepEqual(made.grid, ["#A###", "#P###", "APPLE", "#L###", "#E###"]);
  assert.deepEqual(made.across, [{ word: "APPLE", row: 2, col: 0, number: 2, clue: "" }]);
  assert.deepEqual(made.down, [{ word: "APPLE", row: 0, col: 1, number: 1, clue: "" }]);
  assert.equal(made.autofill, false);
  const leftover = placeCrossword(
    [
      { word: "APPLE", clue: "" },
      { word: "XYZZY", clue: "" },
    ],
    { maxSide: 15, autofill: false },
  );
  assert.deepEqual(leftover.unplaced, ["XYZZY"]);
});

test("Try example shows the official grid and lists a leftover word", async () => {
  const doc = docFor("/crossword-maker/");
  await mountMaker(doc);
  assert.equal(doc.getElementById("crossword-autofill").checked, false);
  await doc.getElementById("btn-example").dispatchEvent({ type: "click" });
  const puzzle = doc.getElementById("crossword-puzzle");
  const answers = doc.getElementById("crossword-answers");
  assert.deepEqual(readGrid(puzzle), ["#.###", "#.###", ".....", "#.###", "#.###"]);
  assert.equal(/[A-Z]/.test(puzzle.querySelector(".xw-board").textContent), false);
  assert.equal(puzzle.textContent.includes("APPLE"), false);
  assert.deepEqual(readGrid(answers), ["#A###", "#P###", "APPLE", "#L###", "#E###"]);
  const clues = clueWords(answers);
  assert.deepEqual(
    clues.map((item) => ({ word: item.word, row: item.row, col: item.col })),
    [
      { word: "APPLE", row: 2, col: 0 },
      { word: "APPLE", row: 0, col: 1 },
    ],
  );
  assert.deepEqual(
    clueWords(puzzle).map((item) => item.text),
    ["(5)", "(5)"],
  );
  doc.getElementById("crossword-words").value = "APPLE\nXYZZY";
  await doc.getElementById("btn-make").dispatchEvent({ type: "click" });
  assert.match(doc.getElementById("crossword-left").textContent, /XYZZY/);
  assert.match(doc.getElementById("crossword-left").textContent, /Maximum size/);
});

test("Crossword Maker metadata, sitemap, headers, and privacy", () => {
  const html = byPath["/crossword-maker/"];
  const description =
    "Crossword maker: turn your own words into a printable crossword with optional clues. Auto-fill stays off unless you turn it on. Everything runs in your browser.";
  assert.equal(html.match(/<title>([^<]*)<\/title>/)[1], "Crossword Maker \u2013 Free Printable Crossword Puzzle Maker");
  assert.equal(html.match(/<h1>([^<]*)<\/h1>/)[1], "Crossword Maker");
  assert.equal("/crossword-maker/".endsWith("/"), true);
  assert.match(html, /<link rel="canonical" href="https:\/\/puzzleandcipher.com\/crossword-maker\/">/);
  assert.equal(meta(html, 'name="description"'), description);
  assert.equal(description.length, 160);
  assert.equal(meta(html, 'property="og:image"'), "https://puzzleandcipher.com/og/crossword-maker.png");
  assert.match(html, /<link rel="icon" href="\/favicon.svg"/);
  assert.match(html, /Everything runs in your browser; nothing you type is uploaded\./);
  assert.match(html, /mailto:alan\.chang198807@gmail\.com/);
  assert.match(section(html, "how"), /<h2>How to use<\/h2>/);
  assert.match(section(html, "how"), /Try example/);
  assert.match(section(html, "example"), /<h2>Example<\/h2>/);
  assert.match(section(html, "faq"), /<h2>FAQ<\/h2>/);
  assert.match(html, /href="\/crossword-solver\/"/);
  assert.equal(html.includes("<form"), false);
  assert.equal(html.includes('id="crossword-autofill"'), true);
  assert.equal(html.includes('id="crossword-autofill" checked'), false);
  for (const banned of deferred) assert.equal(html.includes(banned), false, banned);

  const xml = sitemapXml(config);
  assert.equal(xml.match(/<loc>/g).length, 41);
  for (const url of previous) assert.ok(xml.includes(`<loc>${url}</loc>`), url);
  assert.ok(xml.includes("<loc>https://puzzleandcipher.com/crossword-maker/</loc>"));
  for (const banned of deferred) assert.equal(xml.includes(banned), false);

  const dir = mkdtempSync(join(tmpdir(), "pct-batch16-"));
  build({ distDir: dir, noindex: false, config });
  const headers = readFileSync(join(dir, "_headers"), "utf8");
  assert.match(headers, /worker-src 'self'/);
  assert.match(headers, /form-action 'none'/);
  assert.match(headers, /microphone=\(\)/);
  assert.equal(readFileSync(join(dir, "sitemap.xml"), "utf8").match(/<loc>/g).length, 41);
  assert.match(readFileSync(join(dir, "robots.txt"), "utf8"), /Allow: \//);
  assert.equal(readFileSync(join(dir, "robots.txt"), "utf8").includes("noindex"), false);
  assert.match(headersFile(false), /worker-src 'self'/);
});

test("the puzzle PDF has no answers and the answer page is separate", async () => {
  const doc = docFor("/crossword-maker/");
  let printed = 0;
  globalThis.print = () => {
    printed += 1;
  };
  await mountMaker(doc);
  await doc.getElementById("btn-example").dispatchEvent({ type: "click" });
  const puzzle = doc.getElementById("crossword-puzzle");
  const answers = doc.getElementById("crossword-answers");
  assert.equal(answers.classList.contains("answer-only"), true);
  assert.equal(answers.classList.contains("print-answer"), true);
  assert.equal(/[A-Z]/.test(puzzle.querySelector(".xw-board").textContent), false);
  assert.equal(puzzle.textContent.includes("APPLE"), false);
  assert.match(answers.textContent, /APPLE/);
  await doc.getElementById("btn-print").dispatchEvent({ type: "click" });
  assert.equal(printed, 1);
  assert.match(doc.getElementById("crossword-status").textContent, /no ads/);
  const pdf = crosswordDocument(["#A###", "#P###", "APPLE", "#L###", "#E###"]);
  assert.match(pdf, /\/Count 2/);
  const streams = pdf.split("\nstream\n").slice(1).map((part) => part.split("\nendstream")[0]);
  assert.equal(streams.length, 2);
  assert.equal(streams[0].includes("(A)"), false);
  assert.equal(streams[0].includes("(P)"), false);
  assert.equal(streams[0].includes("(L)"), false);
  assert.equal(streams[0].includes("(E)"), false);
  assert.match(streams[0], /\(Crossword\)/);
  assert.match(streams[1], /\(Answer\)/);
  assert.match(streams[1], /\(A\)/);
  assert.match(streams[1], /\(P\)/);
  assert.match(streams[1], /\(L\)/);
  assert.match(streams[1], /\(E\)/);
  assert.equal(pdf.toLowerCase().includes("advert"), false);
  await doc.getElementById("btn-pdf").dispatchEvent({ type: "click" });
  assert.match(doc.getElementById("crossword-status").textContent, /no answers/);
});
