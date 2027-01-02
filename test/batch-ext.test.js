import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { build, loadConfig } from "../scripts/build.js";
import { decodeBook, encodeBook, DEFAULT_BOOK } from "../src/lib/book-cipher.js";
import { innerAlphabet, keywordAlphabet, wheelTransform } from "../src/lib/cipher-wheel.js";
import { signsToSyllables, syllablesToSigns } from "../src/lib/cuneiform.js";
import { DEFAULT_CAGES, solveMathCage } from "../src/lib/math-cage.js";
import { DEFAULT_HEART, cluesFromGrid, formatClues, uniquenessOf } from "../src/lib/nonogram-maker.js";
import { nonogramPuzzlePdf, zebraPuzzlePdf } from "../src/lib/print-pdf.js";
import { scytaleDecode, scytaleEncode, scytaleTryAll } from "../src/lib/scytale.js";
import { SEMAPHORE, letterFromPose, poseFor, semaphoreToText, textToSemaphore } from "../src/lib/semaphore.js";
import { drawSemaphoreFigure, semaphoreArmGeometry, semaphoreArmTips, semaphoreVector } from "../src/client/semaphore-page.js";
import { chartRows } from "../src/lib/semaphore.js";
import { paintCipherWheel } from "../src/client/cipher-wheel-page.js";
import { paintNonogramCanvas } from "../src/client/nonogram-maker-page.js";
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

function keepCanvases(doc) {
  const made = [];
  const orig = doc.createElement.bind(doc);
  doc.createElement = (tag) => {
    const el = orig(tag);
    if (String(tag).toLowerCase() === "canvas") made.push(el);
    return el;
  };
  return made;
}

async function downloadedText() {
  const blobs = [];
  globalThis.URL.createObjectURL = (blob) => {
    blobs.push(blob);
    return "blob:test";
  };
  return blobs;
}

test("zebra headers stay whole and tool alerts sit above Share this tool", () => {
  const css = readFileSync(new URL("../src/site.css", import.meta.url), "utf8");
  assert.match(css, /\.zebra-head\s*\{[^}]*white-space:\s*nowrap/);
  assert.match(css, /\.zebra-head\s*\{[^}]*overflow-wrap:\s*normal/);
  assert.match(css, /\.zebra-board\s*\{[^}]*overflow-x:\s*auto/);
  assert.match(css, /\.zebra-board\s*\{[^}]*max-width:\s*100%/);
  for (const [path, id] of [
    ["/scytale-cipher/", "scytale-status"],
    ["/nonogram-maker/", "maker-status"],
    ["/nonogram-maker/", "maker-unique"],
    ["/math-cage-solver/", "cage-status"],
  ]) {
    const html = byPath[path];
    const statusAt = html.indexOf(`id="${id}"`);
    const shareAt = html.indexOf("Share this tool");
    const actionsAt = html.lastIndexOf('class="actions"');
    assert.ok(statusAt > 0 && shareAt > statusAt, `${path} ${id}`);
    assert.ok(actionsAt > statusAt, `${path} ${id} before actions`);
  }
});

test("QA exports and decode: semaphore right, zebra PDF, nonogram PNG, wheel PNG, book spelling", async () => {
  const dirs = ["down", "down-left", "left", "up-left", "up", "up-right", "right", "down-right"];
  const right = semaphoreVector("right");
  assert.ok(right.x > 0.99);
  assert.ok(Math.abs(right.y) < 0.01);
  assert.equal(semaphoreVector("down").angle, 90);
  assert.ok(semaphoreVector("left").x < -0.99);
  assert.ok(semaphoreVector("up").y < -0.99);
  for (const dir of dirs) {
    const vec = semaphoreVector(dir);
    assert.ok(Math.abs(Math.hypot(vec.x, vec.y) - 1) < 1e-9, dir);
  }

  const sema = docFor("/semaphore-flag/");
  mountSema(sema);
  sema.getElementById("sema-input").value = "F";
  await sema.getElementById("sema-input").dispatchEvent({ type: "input" });
  const svg = sema.getElementById("sema-stage").querySelector("svg");
  const arms = svg.querySelectorAll("line").filter((line) => line.getAttribute("data-dir"));
  const rightArm = arms.find((line) => line.getAttribute("data-dir") === "right");
  assert.ok(rightArm);
  assert.equal(Number(rightArm.getAttribute("y1")), Number(rightArm.getAttribute("y2")));
  assert.ok(Number(rightArm.getAttribute("x2")) > Number(rightArm.getAttribute("x1")));
  const pngCalls = [];
  drawSemaphoreFigure(
    {
      save() {},
      restore() {},
      beginPath() {},
      arc() {},
      fill() {},
      stroke() {},
      moveTo(x, y) {
        pngCalls.push({ x, y, kind: "move" });
      },
      lineTo(x, y) {
        pngCalls.push({ x, y, kind: "line" });
      },
      fillRect() {},
    },
    poseFor("F"),
    40,
    30,
    1,
  );
  const rightTip = pngCalls.filter((item) => item.kind === "line").at(-1);
  assert.ok(rightTip.x > 40);
  assert.ok(Math.abs(rightTip.y - (30 + 24)) < 0.01);
  const fArms = semaphoreArmGeometry(poseFor("F"), 40, 54, 40, 1);
  const shoulderStart = pngCalls.find((item, index) => item.kind === "move" && pngCalls[index + 1]?.kind === "line" && Math.abs(item.y - 54) < 0.01 && Math.abs(pngCalls[index + 1].y - 54) < 0.01 && pngCalls[index + 1].x !== item.x);
  assert.ok(shoulderStart);
  const shoulderEnd = pngCalls[pngCalls.indexOf(shoulderStart) + 1];
  assert.equal(shoulderStart.x, Math.min(40, fArms.left.x1, fArms.right.x1));
  assert.equal(shoulderEnd.x, Math.max(40, fArms.left.x1, fArms.right.x1));

  const zebra = docFor("/zebra-puzzle/");
  mountZebra(zebra);
  assert.equal(zebra.getElementById("btn-pdf").disabled, false);
  const blobs = await downloadedText();
  await zebra.getElementById("btn-pdf").click();
  const defaultPdf = await blobs.at(-1).text();
  assert.match(defaultPdf, /Blair lives in house 2/);
  assert.equal(defaultPdf.includes(" re S"), false);
  assert.match(defaultPdf, /Fish/);
  assert.match(defaultPdf, /blank logic grid/);
  assert.equal(defaultPdf.includes("Alex / Tea / Cat"), false);
  zebra.getElementById("zebra-size").value = "custom";
  await zebra.getElementById("zebra-size").dispatchEvent({ type: "change" });
  const custom = zebra.getElementById("zebra-custom");
  custom.value = "Name: Amy, Bea, Cy\nDrink: Tea, Coffee, Juice\nPet: Cat, Dog, Fish\nAmy at 1\nAmy at 2\nTea at 1\nCat at 1";
  await custom.dispatchEvent({ type: "input" });
  assert.match(zebra.getElementById("zebra-status").textContent, /No solution/);
  assert.equal(zebra.getElementById("btn-pdf").disabled, true);
  assert.equal(zebra.getElementById("btn-copy").disabled, true);
  custom.value = "Name: Amy, Bea, Cy\nDrink: Tea, Coffee, Juice\nPet: Cat, Dog, Fish\nBea at 2\nTea at 1\nCoffee same Dog\nCy same Fish\nCat at 1";
  await custom.dispatchEvent({ type: "input" });
  assert.equal(zebra.getElementById("btn-pdf").disabled, false);
  await zebra.getElementById("btn-pdf").click();
  const customPdf = await blobs.at(-1).text();
  assert.match(customPdf, /Amy/);
  assert.match(customPdf, /Bea at 2/);
  assert.equal(customPdf.includes("Blair lives in house 2"), false);
  assert.equal(customPdf.includes(" re S"), false);

  const maker = docFor("/nonogram-maker/");
  mountMaker(maker);
  const makerCanvases = keepCanvases(maker);
  await maker.getElementById("btn-png").click();
  const puzzlePng = makerCanvases.at(-1);
  const texts = puzzlePng.draws.filter((item) => item.op === "fillText").map((item) => item.text);
  assert.ok(texts.includes("5"));
  assert.ok(texts.includes("1 1"));
  assert.ok(texts.includes("4"));
  assert.equal(puzzlePng.dataset.answerCells, "0");
  assert.equal(
    puzzlePng.draws.some((item) => item.op === "fillRect" && item.fill === "#1c1915"),
    false,
  );
  assert.ok(puzzlePng.draws.filter((item) => item.op === "strokeRect").length >= 25);
  const left = Number(puzzlePng.dataset.clueLeft);
  const top = Number(puzzlePng.dataset.clueTop);
  assert.ok(puzzlePng.draws.some((item) => item.op === "fillText" && item.x < left));
  assert.ok(puzzlePng.draws.some((item) => item.op === "fillText" && item.y < top));
  const scratch = maker.createElement("canvas");
  paintNonogramCanvas(scratch, scratch.getContext("2d"), DEFAULT_HEART, false);
  assert.ok(scratch.draws.some((item) => item.op === "fillText" && item.text === "2"));

  const wheel = docFor("/cipher-wheel/");
  mountWheel(wheel);
  wheel.getElementById("wheel-shift").value = "3";
  wheel.getElementById("wheel-keyword").value = "ZEBRA";
  await wheel.getElementById("wheel-shift").dispatchEvent({ type: "input" });
  const wheelCanvases = keepCanvases(wheel);
  await wheel.getElementById("btn-png").click();
  const wheelPng = wheelCanvases.at(-1);
  assert.equal(wheelPng.dataset.wheelInner, innerAlphabet(3, "ZEBRA"));
  assert.ok(wheelPng.draws.filter((item) => item.op === "arc").length >= 3);
  const wheelLetters = wheelPng.draws.filter((item) => item.op === "fillText").map((item) => item.text);
  assert.ok(wheelLetters.includes("A"));
  assert.ok(wheelLetters.includes(innerAlphabet(3, "ZEBRA").charAt(0)));
  assert.ok(wheelPng.draws.filter((item) => item.op === "lineTo").length >= 26);
  const wheelScratch = wheel.createElement("canvas");
  paintCipherWheel(wheelScratch, wheelScratch.getContext("2d"), 0, "");
  assert.equal(wheelScratch.dataset.wheelLetters, "52");

  const spelled = encodeBook("HELP ME", DEFAULT_BOOK, { spell: true });
  assert.equal(spelled.output, "[1:1:2 1:1:3 2:3:2 2:1:1] [3:2:1 1:1:3]");
  assert.equal(decodeBook(spelled.output, DEFAULT_BOOK).output, "HELP ME");
  const mixed = encodeBook("The HELP meets", DEFAULT_BOOK, { spell: true });
  assert.equal(decodeBook(mixed.output, DEFAULT_BOOK).output, "The HELP meets");
  const whole = encodeBook("HELP ME", DEFAULT_BOOK, { spell: true, numbering: "whole" });
  assert.match(whole.output, /\[\d+:\d+/);
  assert.equal(whole.output.includes("1:1:2"), false);
  assert.equal(decodeBook(whole.output, DEFAULT_BOOK, { numbering: "whole" }).output, "HELP ME");
  const wholeMixed = encodeBook("The HELP meets", DEFAULT_BOOK, { spell: true, numbering: "whole" });
  assert.equal(decodeBook(wholeMixed.output, DEFAULT_BOOK, { numbering: "whole" }).output, "The HELP meets");

  const book = docFor("/book-cipher/");
  mountBook(book);
  book.getElementById("book-spell").checked = true;
  book.getElementById("book-message").value = "HELP ME";
  await book.getElementById("book-message").dispatchEvent({ type: "input" });
  const encoded = book.getElementById("book-output").value;
  assert.equal(encoded, spelled.output);
  await book.getElementById("mode-decode").click();
  book.getElementById("book-message").value = encoded;
  await book.getElementById("book-message").dispatchEvent({ type: "input" });
  assert.equal(book.getElementById("book-output").value, "HELP ME");
  assert.equal(book.getElementById("book-status").textContent.includes("out of range"), false);
});

test("semaphore Wikipedia poses, zebra PDF grid lines, and unique letter pairs", () => {
  const expected = {
    A: ["down-left", "down"],
    B: ["left", "down"],
    C: ["up-left", "down"],
    D: ["up", "down"],
    E: ["down", "up-right"],
    F: ["down", "right"],
    G: ["down", "down-right"],
    H: ["down-left", "left"],
    I: ["down-left", "up-left"],
    J: ["up", "right"],
    K: ["down-left", "up"],
    L: ["down-left", "up-right"],
    M: ["down-left", "right"],
    N: ["down-left", "down-right"],
    O: ["left", "up-left"],
    P: ["left", "up"],
    Q: ["left", "up-right"],
    R: ["left", "right"],
    S: ["down-right", "left"],
    T: ["up-left", "up"],
    U: ["up-left", "up-right"],
    V: ["up", "down-right"],
    W: ["right", "up-right"],
    X: ["down-right", "up-right"],
    Y: ["up-left", "right"],
    Z: ["down-right", "right"],
  };
  const pairs = new Set();
  for (const letter of Object.keys(expected)) {
    const pose = SEMAPHORE[letter];
    assert.deepEqual([pose.left, pose.right], expected[letter], letter);
    const key = pose.left + "|" + pose.right;
    assert.equal(pairs.has(key), false, letter);
    pairs.add(key);
    assert.equal(letterFromPose(pose.left, pose.right), letter);
    assert.equal(letterFromPose(pose.right, pose.left), letter);
  }
  assert.equal(pairs.size, 26);
  assert.deepEqual([SEMAPHORE.NUM.left, SEMAPHORE.NUM.right], ["up", "up-right"]);
  assert.deepEqual([SEMAPHORE.SPACE.left, SEMAPHORE.SPACE.right], ["down", "down"]);
  const alphabet = textToSemaphore("ABCDEFGHIJKLMNOPQRSTUVWXYZ");
  assert.equal(semaphoreToText(alphabet.steps.map((step) => step.token)).output, "ABCDEFGHIJKLMNOPQRSTUVWXYZ");
  const digits = textToSemaphore("0123456789");
  assert.equal(semaphoreToText(digits.steps.map((step) => step.token)).output, "0123456789");
  const help = textToSemaphore("HELP ME");
  assert.equal(semaphoreToText(help.steps.map((step) => step.token)).output, "HELP ME");
  assert.equal(letterFromPose("left", "down-right"), "S");
  assert.equal(letterFromPose("down-right", "left"), "S");
  assert.equal(semaphoreToText(["NUM", "1", "2", "J", "B"]).output, "12B");
  assert.equal(semaphoreToText(["NUM", "1", "2", "J", "B"]).unknown.length, 0);
  assert.equal(semaphoreToText(["NUM", "A", "B", "SPACE", "B"]).output, "12 B");
  assert.equal(help.steps.some((step) => step.token === "H" && poseFor("H").left === "down-left"), true);
  const chart = byPath["/semaphore-flag/"];
  assert.match(chart, /<td>H<\/td><td>down-left<\/td><td>left<\/td>/);
  assert.match(chart, /<td>R<\/td><td>left<\/td><td>right<\/td>/);
  assert.match(chart, /<td>Numbers follow<\/td><td>up<\/td><td>up-right<\/td>/);

  const pdf = zebraPuzzlePdf(DEFAULT_PUZZLE);
  const grid = pdf.split("Zebra Puzzle blank logic grid")[1] || "";
  assert.equal(grid.includes(" re S"), false);
  const vertical = [...grid.matchAll(/([0-9.]+) ([0-9.]+) m \1 ([0-9.]+) l S/g)];
  assert.equal(vertical.length, 11);
  const xs = vertical.map((item) => Number(item[1]));
  assert.equal(Math.max(...xs) > Math.min(...xs), true);
  assert.match(grid, /Fish/);
  assert.equal(pdf.includes("Alex / Tea / Cat"), false);
});

function rectHitsCircle(rect, cx, cy, r) {
  const nx = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const ny = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  return Math.hypot(nx - cx, ny - cy) < r;
}

function flagBoxes(pose) {
  const tips = semaphoreArmTips(pose, 70, 52, 42);
  const boxes = [];
  for (const tip of [tips.left, tips.right]) {
    const vec = semaphoreVector(tip.dir);
    const tipX = tip.x + vec.x * 8;
    const tipY = tip.y + vec.y * 8;
    const px = -vec.y;
    const py = vec.x;
    for (const sign of [-1, 1]) {
      const cx = tipX + px * sign * 3.4;
      const cy = tipY + py * sign * 3.4;
      boxes.push({ x: cx - 5, y: cy - 3.2, w: 10, h: 6.4 });
    }
  }
  return boxes;
}

test("semaphore flags stay outside the head and torso on every pose", async () => {
  const rows = chartRows();
  assert.equal(rows.length, 38);
  for (const row of rows) {
    const pose = { left: row.left, right: row.right };
    for (const box of flagBoxes(pose)) {
      assert.equal(rectHitsCircle(box, 70, 28, 7), false, row.letter + " head");
      const arms = semaphoreArmGeometry(pose, 70, 52, 42, 1);
      for (const arm of [arms.left, arms.right]) {
        const vec = semaphoreVector(arm.dir);
        const dx = arm.x2 - arm.x1;
        const dy = arm.y2 - arm.y1;
        const len = Math.hypot(dx, dy);
        assert.ok(Math.abs(dx / len - vec.x) < 1e-6, row.letter + " " + arm.dir);
        assert.ok(Math.abs(dy / len - vec.y) < 1e-6, row.letter + " " + arm.dir);
        if (arm.dir === "up" || arm.dir === "down") assert.equal(arm.x1, arm.x2, row.letter + " vertical");
      }
      const torso = { x: 67, y: 36, w: 6, h: 32 };
      const overlap = box.x < torso.x + torso.w && box.x + box.w > torso.x && box.y < torso.y + torso.h && box.y + box.h > torso.y;
      assert.equal(overlap, false, row.letter + " torso");
    }
  }
  const sema = docFor("/semaphore-flag/");
  mountSema(sema);
  const canvases = [];
  const orig = sema.createElement.bind(sema);
  sema.createElement = (tag) => {
    const el = orig(tag);
    if (String(tag).toLowerCase() === "canvas") canvases.push(el);
    return el;
  };
  sema.getElementById("sema-input").value = "HELP ME ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789";
  await sema.getElementById("sema-input").dispatchEvent({ type: "input" });
  await sema.getElementById("btn-png").click();
  assert.ok(Number(canvases.at(-1).dataset.labelGap) >= 14);

  const figures = sema.getElementById("sema-stage").querySelectorAll("svg");
  assert.ok(figures.length >= 38);
  for (const svg of figures) {
    const arms = svg.querySelectorAll("line").filter((line) => line.getAttribute("data-dir"));
    const shoulder = svg.querySelectorAll("line").find((line) => line.getAttribute("data-shoulder") === "1");
    assert.ok(shoulder);
    assert.equal(Number(shoulder.getAttribute("y1")), 52);
    assert.equal(Number(shoulder.getAttribute("y2")), 52);
    const starts = [70, ...arms.map((line) => Number(line.getAttribute("x1")))];
    assert.equal(Number(shoulder.getAttribute("x1")), Math.min(...starts));
    assert.equal(Number(shoulder.getAttribute("x2")), Math.max(...starts));
    for (const arm of arms) {
      const x1 = Number(arm.getAttribute("x1"));
      assert.ok(x1 >= Number(shoulder.getAttribute("x1")) - 1e-6 && x1 <= Number(shoulder.getAttribute("x2")) + 1e-6);
    }
  }
});

test("semaphore decode ignores flag order and reads numeric runs", async () => {
  const sema = docFor("/semaphore-flag/");
  mountSema(sema);
  await sema.getElementById("mode-decode").click();
  for (let i = 0; i < 2; i++) await sema.getElementById("btn-left-rot").click();
  for (let i = 0; i < 7; i++) await sema.getElementById("btn-right-rot").click();
  assert.equal(sema.getElementById("sema-left-label").textContent, "left");
  assert.equal(sema.getElementById("sema-right-label").textContent, "down-right");
  await sema.getElementById("btn-append").click();
  assert.equal(sema.getElementById("sema-output").value, "S");
  await sema.getElementById("btn-undo").click();
  for (let i = 0; i < 5; i++) await sema.getElementById("btn-left-rot").click();
  for (let i = 0; i < 3; i++) await sema.getElementById("btn-right-rot").click();
  assert.equal(sema.getElementById("sema-left-label").textContent, "down-right");
  assert.equal(sema.getElementById("sema-right-label").textContent, "left");
  await sema.getElementById("btn-append").click();
  assert.equal(sema.getElementById("sema-output").value, "S");

  await sema.getElementById("btn-clear").click();
  await sema.getElementById("mode-decode").click();
  const rows = sema.querySelectorAll(".sema-chart tr");
  for (const label of ["Numbers follow", "1", "2", "Letters follow", "B"]) {
    const row = rows.find((item) => item.children[0] && item.children[0].textContent === label);
    assert.ok(row, label);
    await row.click();
  }
  assert.equal(sema.getElementById("sema-output").value, "12B");
  assert.equal(sema.getElementById("sema-status").textContent, "");
  const figures = sema.getElementById("sema-stage").querySelectorAll("figure");
  assert.equal(figures.length, 5);
  for (const figure of figures) {
    assert.ok(figure.querySelector("svg"), figure.textContent);
    assert.equal(figure.querySelectorAll("line").filter((line) => line.getAttribute("data-dir")).length, 2);
  }
  assert.deepEqual(
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"].map((digit) => poseFor(digit)),
    ["A", "B", "C", "D", "E", "F", "G", "H", "I", "K"].map((letter) => poseFor(letter)),
  );
  const canvases = [];
  const orig = sema.createElement.bind(sema);
  sema.createElement = (tag) => {
    const el = orig(tag);
    if (String(tag).toLowerCase() === "canvas") canvases.push(el);
    return el;
  };
  await sema.getElementById("btn-png").click();
  const canvas = canvases.at(-1);
  assert.equal(canvas.dataset.flagCount, "5");
  assert.equal(canvas.dataset.drewFlags, "1");
  assert.ok((canvas.draws || []).length > 0);
});
