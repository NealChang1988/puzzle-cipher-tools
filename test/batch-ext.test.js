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
import { poseFor, semaphoreToText, textToSemaphore } from "../src/lib/semaphore.js";
import { drawSemaphoreFigure } from "../src/client/semaphore-page.js";
import { DEFAULT_PUZZLE, solveZebra } from "../src/lib/zebra.js";
import { renderSite, sitemapXml } from "../src/render.js";
import { mount as mountBook } from "../src/client/book-cipher-page.js";
import { mount as mountWheel } from "../src/client/cipher-wheel-page.js";
import { mount as mountCage } from "../src/client/math-cage-page.js";
import { mount as mountMaker } from "../src/client/nonogram-maker-page.js";
import { mount as mountSema } from "../src/client/semaphore-page.js";
import { mount as mountZebra } from "../src/client/zebra-page.js";
import { installBrowserGlobals, parseDocument } from "./helpers/dom.js";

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
  const visible = [
    ["/morse-code-alphabet-chart/", "/semaphore-flag/"],
    ["/cryptogram-solver/", "/book-cipher/"],
    ["/caesar-cipher/", "/cipher-wheel/"],
    ["/hieroglyphics-translator/", "/cuneiform-translator/"],
    ["/killer-sudoku-solver/", "/math-cage-solver/"],
  ];
  for (const [from, to] of visible) {
    const html = byPath[from];
    const faqAt = html.indexOf('<section class="faq">');
    const beforeFaq = faqAt === -1 ? html : html.slice(0, faqAt);
    assert.match(beforeFaq, new RegExp(`href="${to}"`), `${from} visible backlink`);
  }
  const home = byPath["/"];
  assert.match(home, /<title>Morse Code Translator/);
  for (const name of ["Scytale Cipher", "Book Cipher", "Cipher Wheel", "Semaphore Flag", "Cuneiform Translator", "Math Cage Solver", "Nonogram Maker", "Zebra Puzzle"]) {
    assert.match(home, new RegExp(`>${name}<`));
  }
});

function docFor(path) {
  const doc = parseDocument(byPath[path]);
  installBrowserGlobals(doc, { origin: config.canonicalOrigin, pathname: path, search: "", hash: "" });
  return doc;
}

test("QA fixes: zebra status, custom editor, book clear, wheel shift, cages, nonogram, semaphore PNG", async () => {
  const zebraHtml = byPath["/zebra-puzzle/"];
  const statusAt = zebraHtml.indexOf('id="zebra-status"');
  const gridAt = zebraHtml.indexOf('id="zebra-grid"');
  const checkAt = zebraHtml.indexOf('id="btn-check-marks"');
  assert.ok(checkAt > 0 && statusAt > checkAt && statusAt < gridAt);

  const zebra = docFor("/zebra-puzzle/");
  mountZebra(zebra);
  await zebra.getElementById("btn-check-marks").click();
  assert.match(zebra.getElementById("zebra-status").textContent, /Marks agree|unique solution|disagree/i);
  zebra.getElementById("zebra-size").value = "custom";
  await zebra.getElementById("zebra-size").dispatchEvent({ type: "change" });
  const custom = zebra.getElementById("zebra-custom");
  custom.value = "Name: Ann, Bea, Cy\nDrink: Tea, Coffee, Juice\nPet: Cat, Dog, Fish\nBea at 2\nTea at 1\nCoffee same Dog\nCy same Fish\nCat at 1";
  await custom.dispatchEvent({ type: "input" });
  assert.equal(custom.value.includes("Ann"), true);
  zebra.getElementById("zebra-size").value = "3";
  await zebra.getElementById("zebra-size").dispatchEvent({ type: "change" });
  assert.equal(custom.value.includes("Ann"), true);
  zebra.getElementById("zebra-size").value = "custom";
  await zebra.getElementById("zebra-size").dispatchEvent({ type: "change" });
  custom.value = "not a puzzle";
  await custom.dispatchEvent({ type: "input" });
  assert.match(zebra.getElementById("zebra-status").textContent, /Could not read|Add at least|category/i);
  assert.equal(zebra.getElementById("btn-copy").disabled, true);
  await zebra.getElementById("btn-clear").click();
  assert.equal(custom.value, "");
  zebra.getElementById("zebra-size").value = "custom";
  await zebra.getElementById("zebra-size").dispatchEvent({ type: "change" });
  custom.value = "Name: Ann, Bea, Cy\nDrink: Tea, Coffee, Juice";
  await custom.dispatchEvent({ type: "input" });
  zebra.getElementById("zebra-size").value = "3";
  await zebra.getElementById("btn-clear").click();
  assert.equal(custom.value, "");
  assert.equal(zebra.getElementById("zebra-clues").textContent, "");
  assert.equal(zebra.getElementById("zebra-grid").textContent, "");

  const book = docFor("/book-cipher/");
  mountBook(book);
  assert.match(book.getElementById("book-preview").textContent, /The red fox runs/);
  await book.getElementById("btn-clear").click();
  assert.equal(book.getElementById("book-preview").textContent.includes("The red fox"), false);
  assert.equal(book.getElementById("book-text").value, "");
  book.documentElement.dataset.pctState = "cleared";
  const bookReload = docFor("/book-cipher/");
  bookReload.documentElement.dataset.pctState = "cleared";
  mountBook(bookReload);
  assert.equal(bookReload.getElementById("book-text").value, "");
  assert.equal(bookReload.getElementById("book-output").value, "");
  assert.equal(bookReload.getElementById("book-preview").textContent.includes("fox"), false);
  bookReload.getElementById("book-text").value = "The red fox runs\npast the blue gate\nand meets a fox";
  bookReload.getElementById("book-message").value = "The fox meets";
  bookReload.documentElement.dataset.pctState = "example";
  await bookReload.getElementById("book-message").dispatchEvent({ type: "input" });
  assert.equal(bookReload.getElementById("book-output").value, "1:1 1:3 3:2");
  assert.equal(bookReload.getElementById("btn-copy").disabled, false);

  const wheel = docFor("/cipher-wheel/");
  mountWheel(wheel);
  wheel.getElementById("wheel-shift").value = "";
  await wheel.getElementById("wheel-shift").dispatchEvent({ type: "input" });
  assert.match(wheel.getElementById("wheel-status").textContent, /shift/i);
  assert.equal(wheel.getElementById("wheel-output").value, "");
  assert.equal(wheel.getElementById("btn-copy").disabled, true);

  const cage = docFor("/math-cage-solver/");
  mountCage(cage);
  await cage.getElementById("btn-example").click();
  assert.equal(cage.getElementById("cage-list").children.length, 8);
  cage.getElementById("cage-size").value = "5";
  await cage.getElementById("cage-size").dispatchEvent({ type: "change" });
  cage.getElementById("cage-size").value = "4";
  await cage.getElementById("cage-size").dispatchEvent({ type: "change" });
  assert.equal(cage.getElementById("cage-list").children.length, 8);
  cage.getElementById("cage-target").value = "";
  await cage.getElementById("cage-grid").children[0].click();
  await cage.getElementById("btn-add-cage").click();
  assert.match(cage.getElementById("cage-status").textContent, /empty target|target number/i);
  await cage.getElementById("btn-clear").click();
  await cage.getElementById("btn-solve").click();
  assert.match(cage.getElementById("cage-status").textContent, /cage|cell|cover|partition|missing/i);
  assert.equal(cage.getElementById("cage-status").textContent.trim().length > 0, true);
  await cage.getElementById("btn-example").click();
  await cage.getElementById("btn-solve").click();
  assert.match(cage.getElementById("cage-output").textContent, /1 2 3 4/);
  assert.equal(cage.getElementById("btn-copy").disabled, false);
  await cage.getElementById("cage-grid").children[6].click();
  await cage.getElementById("btn-del-cage").click();
  cage.getElementById("cage-op").value = "=";
  cage.getElementById("cage-target").value = "1";
  await cage.getElementById("cage-grid").children[6].click();
  await cage.getElementById("btn-add-cage").click();
  await cage.getElementById("btn-solve").click();
  assert.match(cage.getElementById("cage-status").textContent, /No solution/);
  assert.equal(cage.getElementById("cage-output").textContent, "");
  assert.equal(cage.getElementById("btn-copy").disabled, true);
  await cage.getElementById("btn-example").click();
  await cage.getElementById("btn-solve").click();
  await cage.getElementById("cage-grid").children[0].click();
  await cage.getElementById("btn-del-cage").click();
  assert.equal(cage.getElementById("cage-status").textContent.includes("Unique solution"), false);
  assert.equal(cage.getElementById("cage-output").textContent, "");
  await cage.getElementById("btn-del-cage").click();
  cage.getElementById("cage-size").value = "5";
  await cage.getElementById("cage-size").dispatchEvent({ type: "change" });
  assert.equal(cage.getElementById("cage-output").textContent, "");
  assert.equal(cage.getElementById("btn-copy").disabled, true);

  const maker = docFor("/nonogram-maker/");
  mountMaker(maker);
  assert.match(maker.getElementById("maker-clues").textContent, /1 1 \/ 5 \/ 5 \/ 3 \/ 1/);
  maker.getElementById("maker-width").value = "1";
  await maker.getElementById("maker-width").dispatchEvent({ type: "input" });
  assert.equal(maker.getElementById("maker-clues").textContent, "");
  assert.match(maker.getElementById("maker-status").textContent, /5 to 15/);
  assert.equal(maker.getElementById("btn-answer-pdf").disabled, true);
  assert.equal(maker.getElementById("btn-answer-png").disabled, true);
  assert.equal(maker.getElementById("btn-share").disabled, true);
  assert.equal(maker.getElementById("share-copy-tool").disabled, false);
  maker.getElementById("maker-width").value = "5";
  await maker.getElementById("maker-width").dispatchEvent({ type: "input" });
  assert.equal(maker.getElementById("maker-status").textContent.includes("5 to 15"), false);
  maker.getElementById("maker-width").value = "12";
  await maker.getElementById("maker-width").dispatchEvent({ type: "input" });
  maker.getElementById("maker-width").value = "5";
  maker.getElementById("maker-height").value = "5";
  await maker.getElementById("maker-width").dispatchEvent({ type: "input" });
  assert.match(maker.getElementById("maker-clues").textContent, /1 1 \/ 5 \/ 5 \/ 3 \/ 1/);
  maker.documentElement.dataset.pctState = "cleared";
  const makerReload = docFor("/nonogram-maker/");
  makerReload.documentElement.dataset.pctState = "cleared";
  mountMaker(makerReload);
  assert.equal(makerReload.getElementById("maker-width").value, "5");
  assert.equal(makerReload.getElementById("maker-height").value, "5");
  assert.equal(makerReload.querySelectorAll(".maker-cell").length, 25);
  assert.equal(makerReload.querySelectorAll(".maker-cell.filled").length, 0);
  assert.equal(makerReload.getElementById("maker-clues").textContent, "");
  assert.equal(makerReload.getElementById("btn-copy").disabled, true);

  const sema = docFor("/semaphore-flag/");
  mountSema(sema);
  assert.match(sema.getElementById("sema-output").value, /H E L P/);
  const calls = [];
  const ctx = {
    save() {},
    restore() {},
    beginPath() {
      calls.push("path");
    },
    arc() {
      calls.push("arc");
    },
    fill() {},
    stroke() {
      calls.push("stroke");
    },
    moveTo() {},
    lineTo() {
      calls.push("line");
    },
    fillRect() {
      calls.push("flag");
    },
  };
  drawSemaphoreFigure(ctx, poseFor("H"), 40, 30, 1);
  assert.ok(calls.includes("arc"));
  assert.ok(calls.filter((item) => item === "flag").length >= 4);
  assert.ok(calls.filter((item) => item === "line").length >= 2);
});
