import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { build, loadConfig } from "../scripts/build.js";
import { decodeBook, encodeBook, DEFAULT_BOOK } from "../src/lib/book-cipher.js";
import { keywordAlphabet, wheelTransform } from "../src/lib/cipher-wheel.js";
import { signsToSyllables, syllablesToSigns } from "../src/lib/cuneiform.js";
import { DEFAULT_CAGES, solveMathCage } from "../src/lib/math-cage.js";
import { DEFAULT_HEART, cluesFromGrid, formatClues, uniquenessOf } from "../src/lib/nonogram-maker.js";
import { nonogramPuzzlePdf, zebraPuzzlePdf } from "../src/lib/print-pdf.js";
import { scytaleDecode, scytaleEncode, scytaleTryAll } from "../src/lib/scytale.js";
import { semaphoreToText, textToSemaphore } from "../src/lib/semaphore.js";
import { DEFAULT_PUZZLE, solveZebra } from "../src/lib/zebra.js";
import { renderSite, sitemapXml } from "../src/render.js";

const config = loadConfig();
const pages = renderSite(config, { noindex: false });
const byPath = Object.fromEntries(pages.map((page) => [page.path, page.html]));
const NEW = [
  "/scytale-cipher/",
  "/zebra-puzzle/",
  "/semaphore-flag/",
  "/book-cipher/",
  "/cipher-wheel/",
  "/cuneiform-translator/",
  "/math-cage-solver/",
  "/nonogram-maker/",
];
const EXISTING = [
  "/",
  "/anagram-solver/",
  "/unscramble-words/",
  "/sudoku-solver/",
  "/maze-generator/",
  "/wingdings-translator/",
  "/word-search-generator/",
  "/cryptogram-solver/",
  "/crossword-solver/",
  "/cipher-decoder/",
  "/cipher-identifier/",
  "/nonogram-solver/",
  "/morse-code-alphabet-chart/",
  "/rot13/",
  "/morse-code-decoder/",
  "/morse-code-audio-translator/",
  "/pigpen-cipher/",
  "/atbash-cipher/",
  "/rail-fence-cipher/",
  "/morse-code-practice/",
  "/printable-sudoku/",
  "/sudoku-generator/",
  "/cryptogram-puzzles/",
  "/runes-translator/",
  "/hangman-solver/",
  "/word-ladder-solver/",
  "/word-search-solver/",
  "/hieroglyphics-translator/",
  "/polybius-square/",
  "/a1z26/",
  "/anagram-generator/",
  "/sos-morse-code/",
  "/word-scramble-maker/",
  "/killer-sudoku-solver/",
  "/caesar-cipher/",
  "/bacon-cipher/",
  "/crossword-maker/",
  "/missing-letter-word-finder/",
  "/about/",
  "/privacy/",
  "/credits/",
];

function words(html) {
  const text = html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z]+;/g, " ");
  return text.split(/\s+/).filter(Boolean).length;
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else out.push(path);
  }
  return out;
}

test("batch 1 extension algorithms match the worked examples", () => {
  const enc = scytaleEncode("ATTACK AT DAWN", 4, "X");
  assert.equal(enc.output, "ACDTKATAWATN");
  assert.deepEqual(enc.rows, ["ATTA", "CKAT", "DAWN"]);
  assert.equal(scytaleDecode(enc.output, 4).output, "ATTACKATDAWN");
  const pad = scytaleEncode("ABCDEFGHIJ", 4, "X");
  assert.equal(pad.padded, 2);
  assert.match(pad.note, /10 letters pad 2 Xs to 12/);
  assert.equal(scytaleTryAll("ACDTKATAWATN").rows.length, 19);

  assert.equal(encodeBook("The fox meets", DEFAULT_BOOK).output, "1:1 1:3 3:2");
  assert.equal(encodeBook("the the fox fox", DEFAULT_BOOK, { repeat: "rotate" }).output, "1:1 2:2 1:3 3:4");
  assert.equal(decodeBook("2:3 3:4", DEFAULT_BOOK).output, "blue fox");
  const missing = encodeBook("cat", DEFAULT_BOOK);
  assert.equal(missing.ok, false);
  assert.deepEqual(missing.missing, ["cat"]);
  const bad = decodeBook("9:1", DEFAULT_BOOK);
  assert.equal(bad.ok, false);
  assert.match(bad.error, /out of range/);

  assert.equal(wheelTransform("HELLO WORLD", 3, "", "encode").output, "KHOOR ZRUOG");
  assert.equal(wheelTransform("KHOOR ZRUOG", 3, "", "decode").output, "HELLO WORLD");
  assert.equal(keywordAlphabet("ZEBRA"), "ZEBRACDFGHIJKLMNOPQSTUVWXY");

  const signs = syllablesToSigns("a-ba-an");
  assert.equal(signs.output, "𒀀𒁀𒀭");
  assert.equal(signsToSyllables(signs.output).output, "a-ba-an");
  const unknown = syllablesToSigns("hello");
  assert.equal(unknown.ok, false);
  assert.match(unknown.error, /position 1/);
  assert.equal(unknown.output, "hello");

  const sem = textToSemaphore("A12B");
  assert.deepEqual(
    sem.steps.map((step) => step.source),
    ["A", "Numbers follow", "1", "2", "Letters follow", "B"],
  );
  assert.equal(semaphoreToText(sem.steps.map((step) => step.token)).output, "A12B");
  const flagged = textToSemaphore("HI!");
  assert.equal(flagged.ok, false);
  assert.match(flagged.error, /position 3/);

  const zebra = solveZebra(DEFAULT_PUZZLE, 2);
  assert.equal(zebra.status, "unique");
  assert.match(zebra.text, /Alex \/ Tea \/ Cat/);
  assert.match(zebra.text, /Blair \/ Coffee \/ Dog/);
  assert.match(zebra.text, /Casey \/ Juice \/ Fish/);
  const clash = solveZebra(
    {
      ...DEFAULT_PUZZLE,
      clues: DEFAULT_PUZZLE.clues.concat([{ type: "at", item: "Blair", pos: 1, text: "Blair lives in house 1." }]),
    },
    2,
  );
  assert.equal(clash.status, "none");

  const math = solveMathCage(DEFAULT_CAGES, 4, 2);
  assert.equal(math.status, "unique");
  assert.equal(math.text, "1 2 3 4\n2 1 4 3\n3 4 1 2\n4 3 2 1");
  const none = solveMathCage(
    DEFAULT_CAGES.map((cage, i) => (i === 0 ? { ...cage, target: 99 } : cage)),
    4,
    2,
  );
  assert.equal(none.status, "none");

  const clues = cluesFromGrid(DEFAULT_HEART);
  assert.equal(formatClues(clues.rowClues), "1 1 / 5 / 5 / 3 / 1");
  assert.equal(formatClues(clues.colClues), "2 / 4 / 4 / 4 / 2");
  assert.equal(uniquenessOf(DEFAULT_HEART).status, "unique");
});

test("puzzle PDFs omit answers", () => {
  const zebra = zebraPuzzlePdf(DEFAULT_PUZZLE);
  assert.equal(zebra.includes("Alex / Tea / Cat"), false);
  assert.equal(zebra.includes("Blair / Coffee / Dog"), false);
  assert.match(zebra, /no answer/);
  const clues = cluesFromGrid(DEFAULT_HEART);
  const pdf = nonogramPuzzlePdf(clues.rowClues, clues.colClues);
  assert.equal(pdf.includes("#####"), false);
  assert.equal(pdf.includes(".#.#."), false);
  assert.match(pdf, /no answer/);
});

test("new pages have metadata, 800 words, JSON-LD, and no CSP inline markup", () => {
  for (const path of NEW) {
    const html = byPath[path];
    assert.ok(html, path);
    assert.match(html, /<html lang="en">/);
    assert.match(html, new RegExp(`<link rel="canonical" href="https://puzzleandcipher.com${path}">`));
    assert.match(html, /property="og:image"/);
    assert.match(html, /"@type":"WebApplication"/);
    assert.equal(html.includes("FAQPage"), false, path);
    assert.equal(html.includes("HowTo"), false, path);
    assert.equal(html.includes("aggregateRating"), false, path);
    assert.equal(/\sstyle=/.test(html), false, path);
    assert.equal(/<script>/.test(html), false, path);
    assert.ok(words(html) >= 800, `${path} words ${words(html)}`);
    assert.equal(/kenken/i.test(html), false, path);
  }
  assert.equal(byPath["/semaphore-flag/"].includes("Semaphore Flag Translator"), true);
  assert.match(byPath["/semaphore-flag/"], /Shown as you see the signaler/);
  assert.match(byPath["/cuneiform-translator/"], /not a scholarly translation/);
  assert.match(byPath["/book-cipher/"], /stay on this page only/);
});

test("sitemap has 49 URLs, existing paths stay, and built output has no trademark string", () => {
  const xml = sitemapXml(config);
  assert.equal(xml.match(/<loc>/g).length, 49);
  for (const path of EXISTING) assert.ok(xml.includes(`<loc>https://puzzleandcipher.com${path}</loc>`), path);
  for (const path of NEW) assert.ok(xml.includes(`<loc>https://puzzleandcipher.com${path}</loc>`), path);
  const dir = mkdtempSync(join(tmpdir(), "pct-ext-"));
  build({ distDir: dir, noindex: false, config });
  const files = walk(dir);
  for (const file of files) {
    if (!/\.(html|js|css|xml|txt|webmanifest)$/.test(file)) continue;
    const text = readFileSync(file, "utf8");
    assert.equal(/kenken/i.test(text), false, file);
  }
  const robots = readFileSync(join(dir, "robots.txt"), "utf8");
  for (const bot of ["Googlebot", "Bingbot", "OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "Claude-SearchBot"]) {
    assert.match(robots, new RegExp(`User-agent: ${bot}`));
  }
  assert.equal(robots.includes("llms.txt"), false);
});

test("existing pages keep trailing slashes and gain the requested backlinks", () => {
  const pairs = [
    ["/rail-fence-cipher/", "/scytale-cipher/"],
    ["/sudoku-solver/", "/zebra-puzzle/"],
    ["/morse-code-alphabet-chart/", "/semaphore-flag/"],
    ["/cryptogram-solver/", "/book-cipher/"],
    ["/caesar-cipher/", "/cipher-wheel/"],
    ["/hieroglyphics-translator/", "/cuneiform-translator/"],
    ["/killer-sudoku-solver/", "/math-cage-solver/"],
    ["/nonogram-solver/", "/nonogram-maker/"],
  ];
  for (const [from, to] of pairs) {
    assert.match(byPath[from], new RegExp(`href="${to}"`));
    assert.match(byPath[from], new RegExp(`rel="canonical" href="https://puzzleandcipher.com${from}"`));
  }
  const home = byPath["/"];
  assert.match(home, /<title>Morse Code Translator/);
  for (const name of ["Scytale Cipher", "Book Cipher", "Cipher Wheel", "Semaphore Flag", "Cuneiform Translator", "Math Cage Solver", "Nonogram Maker", "Zebra Puzzle"]) {
    assert.match(home, new RegExp(`>${name}<`));
  }
});
