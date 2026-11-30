import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { build, loadConfig } from "../scripts/build.js";
import { mount as mountGen } from "../src/client/sudoku-gen-page.js";
import { mount as mountSudoku } from "../src/client/sudoku-page.js";
import { sudokuDocument } from "../src/lib/pdf.js";
import {
  SYMBOLS_16,
  compactGrid,
  compactSymbols,
  followsBoxRules,
  generateSudokus,
  givensRespected,
  parseGrid,
  solutionCount,
  solve,
  solve16,
  uniqueSolution,
} from "../src/lib/sudoku.js";
import { headersFile, renderSite, sitemapXml } from "../src/render.js";
import { installBrowserGlobals, parseDocument } from "./helpers/dom.js";

const config = loadConfig();
const fixture = JSON.parse(readFileSync(new URL("./fixtures/batch7-expected.json", import.meta.url), "utf8"));
const pages = renderSite(config, { noindex: false });
const byPath = Object.fromEntries(pages.map((page) => [page.path, page.html]));
const WIKI = "530070000600195000098000060800060003400803001700020006060000280000419005000080079";
const ANSWER = "534678912672195348198342567859761423426853791713924856961537284287419635345286179";
const deferred = [
  "/vigenere-cipher/",
  "/playfair-cipher/",
  "/tap-code/",
  "/affine-cipher/",
  "/caesar-cipher/",
  "/killer-sudoku-solver/",
];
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

function sameGrid(left, right) {
  assert.equal(left.length, right.length);
  for (let i = 0; i < left.length; i++) assert.equal(left[i], right[i]);
}

test("batch 7 official sudoku cases", () => {
  assert.equal(fixture.cases.length, 7);
  for (const item of fixture.cases) {
    if (item.fn === "unique_solution") assert.equal(uniqueSolution(item.input), item.expected, item.id);
    else if (item.fn === "givens_respected") {
      assert.equal(givensRespected(item.input.puzzle, item.input.solution), item.expected);
    } else if (item.fn === "solution_count") assert.equal(solutionCount(item.input, 2), item.expected, item.id);
    else if (item.fn === "symbols_16") assert.equal(SYMBOLS_16, item.expected);
    else throw new Error(item.fn);
  }
  const parsed = parseGrid(WIKI);
  const solved = solve(parsed.values, { limit: 2 });
  assert.equal(solved.solutions.length, 1);
  assert.equal(compactGrid(solved.solutions[0]), ANSWER);
  assert.equal(uniqueSolution(WIKI), ANSWER);
  assert.equal(givensRespected(WIKI, ANSWER), true);
  assert.equal(uniqueSolution("0".repeat(81)), null);
  assert.equal(solutionCount("0".repeat(81), 2), 2);
  assert.equal(uniqueSolution("550070000" + WIKI.slice(9)), null);
  assert.equal(SYMBOLS_16, "123456789ABCDEFG");
});

test("generated puzzles are unique and a seed repeats", async () => {
  for (const difficulty of ["easy", "medium", "hard"]) {
    const made = await generateSudokus({ size: 9, difficulty, count: 1, seed: 42 });
    assert.equal(made.ok, true, difficulty);
    const item = made.puzzles[0];
    const solved = solve(item.puzzle, { limit: 2 });
    assert.equal(solved.solutions.length, 1, difficulty);
    sameGrid(solved.solutions[0], item.solution);
    for (let i = 0; i < item.puzzle.length; i++) {
      if (item.puzzle[i]) assert.equal(item.puzzle[i], item.solution[i]);
    }
    assert.equal(followsBoxRules(item.solution, 9), true);
  }
  const easy = await generateSudokus({ size: 9, difficulty: "easy", count: 1, seed: 42 });
  const hard = await generateSudokus({ size: 9, difficulty: "hard", count: 1, seed: 42 });
  assert.equal(easy.puzzles[0].givens > hard.puzzles[0].givens, true);

  const wide = await generateSudokus({ size: 16, difficulty: "medium", count: 1, seed: 7 });
  assert.equal(wide.ok, true);
  const grid = wide.puzzles[0];
  assert.equal(followsBoxRules(grid.puzzle, 16), true);
  assert.equal(followsBoxRules(grid.solution, 16), true);
  const again = solve16(grid.puzzle, { limit: 2 });
  assert.equal(again.solutions.length, 1);
  sameGrid(again.solutions[0], grid.solution);
  for (let i = 0; i < grid.puzzle.length; i++) {
    if (!grid.puzzle[i]) continue;
    assert.equal(grid.puzzle[i], grid.solution[i]);
    assert.equal(SYMBOLS_16.includes(compactSymbols([grid.puzzle[i]], 16)), true);
  }
  const easy16 = await generateSudokus({ size: 16, difficulty: "easy", count: 1, seed: 7 });
  const hard16 = await generateSudokus({ size: 16, difficulty: "hard", count: 1, seed: 7 });
  assert.equal(easy16.puzzles[0].givens > hard16.puzzles[0].givens, true);

  const first = await generateSudokus({ size: 9, difficulty: "easy", count: 2, seed: 99 });
  const second = await generateSudokus({ size: 9, difficulty: "easy", count: 2, seed: 99 });
  assert.equal(first.puzzles.length, 2);
  assert.equal(compactGrid(first.puzzles[0].puzzle), compactGrid(second.puzzles[0].puzzle));
  assert.equal(compactGrid(first.puzzles[1].puzzle), compactGrid(second.puzzles[1].puzzle));
  assert.notEqual(compactGrid(first.puzzles[0].puzzle), compactGrid(first.puzzles[1].puzzle));
});

test("both pages load the official puzzle and keep answers separate", async () => {
  for (const path of ["/printable-sudoku/", "/sudoku-generator/"]) {
    const doc = docFor(path);
    mountGen(doc);
    assert.match(doc.body.textContent, /about 46/);
    assert.match(doc.body.textContent, /about 26/);
    assert.match(doc.body.textContent, /about 180/);
    await doc.getElementById("btn-example").click();
    const sheet = doc.querySelector(".gen-sheet");
    assert.equal(sheet.getAttribute("data-puzzle"), WIKI);
    assert.equal(sheet.getAttribute("data-answer"), ANSWER);
    assert.equal(doc.getElementById("answers").classList.contains("print-answer"), true);
    assert.equal(doc.getElementById("answers").classList.contains("answer-only"), true);
    assert.match(doc.getElementById("answers").textContent, new RegExp(ANSWER));
    await doc.getElementById("btn-print").click();
    assert.match(doc.getElementById("gen-status").textContent, /no ads/i);
    assert.match(doc.getElementById("gen-status").textContent, /separate/);
    const pdf = sudokuDocument([
      { size: 9, puzzle: parseGrid(WIKI).values, solution: parseGrid(ANSWER).values },
    ]);
    assert.match(pdf, /^%PDF/);
    assert.equal((pdf.match(/\/Type \/Page /g) || []).length, 2);
    assert.equal(/advert|sponsor/i.test(pdf), false);
    await doc.getElementById("btn-pdf").click();
    assert.match(doc.getElementById("gen-status").textContent, /no ads/i);
  }

  const doc = docFor("/sudoku-generator/");
  mountGen(doc);
  doc.getElementById("seed").value = "11";
  doc.getElementById("difficulty").value = "easy";
  await doc.getElementById("btn-generate").click();
  const link = doc.querySelector("#puzzles a");
  assert.match(link.getAttribute("href"), /^\/sudoku-solver\/#g=[0-9]{81}$/);
  const href = link.getAttribute("href");
  const grid = href.slice(href.indexOf("#g=") + 3);
  const solver = docFor("/sudoku-solver/", "#g=" + grid);
  mountSudoku(solver);
  assert.equal(solver.getElementById("cell-0").textContent, grid.charAt(0) === "0" ? "" : grid.charAt(0));
  assert.equal(solver.getElementById("paste-input").value, grid);

  doc.getElementById("puzzle-count").value = "2";
  await doc.getElementById("btn-generate").click();
  const sheets = doc.querySelectorAll("#puzzles .gen-sheet");
  assert.equal(sheets.length, 2);
  const again = docFor("/sudoku-generator/");
  mountGen(again);
  again.getElementById("seed").value = "11";
  again.getElementById("puzzle-count").value = "2";
  await again.getElementById("btn-generate").click();
  const second = again.querySelectorAll("#puzzles .gen-sheet");
  assert.equal(second[0].getAttribute("data-puzzle"), sheets[0].getAttribute("data-puzzle"));
  assert.equal(second[1].getAttribute("data-puzzle"), sheets[1].getAttribute("data-puzzle"));

  const printCss = readFileSync(new URL("../src/site.css", import.meta.url), "utf8");
  const printBlock = printCss.slice(printCss.lastIndexOf("@media print"));
  assert.match(printBlock, /#puzzles \.gen-sheet,\s*#answers \.gen-sheet\s*\{[^}]*break-inside:\s*avoid/);
  assert.match(printBlock, /#puzzles \.gen-sheet \+ \.gen-sheet,\s*#answers \.gen-sheet \+ \.gen-sheet\s*\{[^}]*break-before:\s*page/);
  assert.match(printCss, /\.print-answer[\s\S]*break-before:\s*page/);
  assert.equal(doc.getElementById("answers").classList.contains("print-answer"), true);
  const puzzleSheets = doc.querySelectorAll("#puzzles .gen-sheet");
  const answerSheets = doc.querySelectorAll("#answers .gen-sheet");
  assert.equal(puzzleSheets.length, 2);
  assert.equal(answerSheets.length, 2);
  assert.equal(puzzleSheets[0].parent, doc.getElementById("puzzles"));
  assert.equal(puzzleSheets[1].parent, doc.getElementById("puzzles"));
  assert.equal(answerSheets[0].parent, doc.getElementById("answers"));
  assert.equal(answerSheets[1].parent, doc.getElementById("answers"));
  const pair = [];
  for (let i = 0; i < 2; i++) {
    pair.push({
      size: 9,
      puzzle: parseGrid(puzzleSheets[i].getAttribute("data-puzzle")).values,
      solution: parseGrid(puzzleSheets[i].getAttribute("data-answer")).values,
    });
  }
  const twoPdf = sudokuDocument(pair);
  assert.equal((twoPdf.match(/\/Type \/Page /g) || []).length, 4);
  assert.equal(/advert|sponsor/i.test(twoPdf), false);

  const wide = docFor("/printable-sudoku/");
  mountGen(wide);
  await wide.getElementById("size-16").click();
  wide.getElementById("seed").value = "5";
  await wide.getElementById("btn-generate").click();
  const made = wide.querySelector("#puzzles .gen-sheet");
  assert.equal(made.getAttribute("data-puzzle").length, 256);
  assert.match(made.getAttribute("data-puzzle"), /^[0-9A-G]+$/);
  assert.equal(wide.querySelector("#puzzles a"), null);
});

test("printable sudoku and the generator have their own copy", () => {
  const specs = [
    {
      path: "/printable-sudoku/",
      title: "Printable Sudoku \u2013 Free Sudoku Puzzles to Print",
      h1: "Printable Sudoku",
      description:
        "Printable sudoku: make free 9 by 9 or 16 by 16 puzzles with a separate answer page. Print or save a PDF, with no ads. Everything runs in your browser.",
      og: "https://puzzleandcipher.com/og/printable-sudoku.png",
      descriptionLength: 150,
    },
    {
      path: "/sudoku-generator/",
      title: "Sudoku Generator \u2013 Make a Puzzle With Its Answer",
      h1: "Sudoku Generator",
      description:
        "Sudoku generator: make a 9 by 9 or 16 by 16 puzzle with its unique answer. Choose a difficulty and an optional seed. Everything runs in your browser.",
      og: "https://puzzleandcipher.com/og/sudoku-generator.png",
      descriptionLength: 149,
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
  assert.notEqual(specs[0].h1, specs[1].h1);
  assert.notEqual(specs[0].title, specs[1].title);
  const left = byPath[specs[0].path];
  const right = byPath[specs[1].path];
  assert.notEqual(left.match(/<p class="lede">[^<]*<\/p>/)[0], right.match(/<p class="lede">[^<]*<\/p>/)[0]);
  assert.notEqual(section(left, "how"), section(right, "how"));
  assert.notEqual(section(left, "example"), section(right, "example"));
  assert.notEqual(section(left, "faq"), section(right, "faq"));
  assert.match(byPath["/sudoku-solver/"], /Make a printable puzzle/);
  assert.match(byPath["/sudoku-solver/"], /href="\/sudoku-generator\/"/);
  assert.equal(byPath["/sudoku-solver/"].includes("/caesar-cipher/"), false);
});

test("the sitemap has 25 urls and the headers stay strict", () => {
  const xml = sitemapXml(config);
  assert.equal(xml.match(/<loc>/g).length, 25);
  for (const url of previous) assert.ok(xml.includes(`<loc>${url}</loc>`), url);
  assert.ok(xml.includes("<loc>https://puzzleandcipher.com/printable-sudoku/</loc>"));
  assert.ok(xml.includes("<loc>https://puzzleandcipher.com/sudoku-generator/</loc>"));
  for (const banned of deferred) assert.equal(xml.includes(banned), false);

  const dir = mkdtempSync(join(tmpdir(), "pct-batch7-"));
  build({ distDir: dir, noindex: false, config });
  const headers = readFileSync(join(dir, "_headers"), "utf8");
  assert.match(headers, /worker-src 'self'/);
  assert.match(headers, /form-action 'none'/);
  assert.match(headers, /microphone=\(\)/);
  assert.equal(readFileSync(join(dir, "sitemap.xml"), "utf8").match(/<loc>/g).length, 25);
  assert.match(readFileSync(join(dir, "robots.txt"), "utf8"), /Allow: \//);
  assert.match(headersFile(false), /worker-src 'self'/);
  assert.match(headersFile(false), /form-action 'none'/);
});
