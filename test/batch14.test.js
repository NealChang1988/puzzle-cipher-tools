import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { build, loadConfig } from "../scripts/build.js";
import { mount as mountKiller } from "../src/client/killer-page.js";
import {
  OFFICIAL_CAGES,
  cagesByName,
  cagesOk,
  digitsOf,
  formatCages,
  rowSumCages,
  sizeSupported,
  solveKiller,
} from "../src/lib/killer.js";
import { headersFile, renderSite, sitemapXml } from "../src/render.js";
import { installBrowserGlobals, parseDocument } from "./helpers/dom.js";

const config = loadConfig();
const fixture = JSON.parse(readFileSync(new URL("./fixtures/batch14-expected.json", import.meta.url), "utf8"));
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
  "https://puzzleandcipher.com/word-scramble-maker/",
  "https://puzzleandcipher.com/about/",
  "https://puzzleandcipher.com/privacy/",
  "https://puzzleandcipher.com/credits/",
];
const SOLUTION = "534678912672195348198342567859761423426853791713924856961537284287419635345286179";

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

function sameCages(left, right) {
  assert.equal(left.length, right.length);
  for (let i = 0; i < left.length; i++) {
    assert.equal(left[i].sum, right[i].sum);
    assert.equal(left[i].cells.length, right[i].cells.length);
    for (let k = 0; k < left[i].cells.length; k++) assert.equal(left[i].cells[k], right[i].cells[k]);
  }
}

test("batch 14 official killer cases", () => {
  assert.equal(fixture.cases.length, 11);
  sameCages(OFFICIAL_CAGES, fixture.officialCages);
  assert.equal(fixture.officialSolution, SOLUTION);
  for (const item of fixture.cases) {
    if (item.fn === "cages_ok") assert.equal(cagesOk(cagesByName(item.input.which)), item.expected, item.id);
    else if (item.fn === "solve_status") {
      const made = solveKiller(cagesByName(item.input.which), item.input.givens);
      assert.equal(made.status, item.expected, item.id);
    } else if (item.fn === "first_solution") {
      const made = solveKiller(cagesByName(item.input.which), item.input.givens);
      assert.equal(digitsOf(made.solutions[0]), item.expected, item.id);
    } else if (item.fn === "size_supported") assert.equal(sizeSupported(item.input.size), item.expected, item.id);
    else throw new Error(item.fn);
  }
});

test("the killer page shows the official solution and the other reports", async () => {
  const doc = docFor("/killer-sudoku-solver/");
  mountKiller(doc);
  await doc.getElementById("btn-example").click();
  assert.equal(doc.getElementById("killer-solution").textContent, SOLUTION);
  assert.match(doc.getElementById("killer-status").textContent, /One solution/);
  doc.getElementById("killer-givens").value = "9" + "0".repeat(80);
  await doc.getElementById("btn-solve").click();
  assert.match(doc.getElementById("killer-status").textContent, /no solution/i);
  doc.getElementById("killer-cages").value = formatCages(rowSumCages());
  doc.getElementById("killer-givens").value = "";
  await doc.getElementById("btn-solve").click();
  assert.match(doc.getElementById("killer-status").textContent, /more than one solution/i);
  const html = byPath["/killer-sudoku-solver/"];
  assert.equal(html.includes('id="size-16"'), false);
  assert.equal(html.includes(">16 by 16<"), false);
});

test("killer sudoku metadata, sitemap, and privacy", () => {
  const html = byPath["/killer-sudoku-solver/"];
  const description =
    "Killer sudoku solver: enter cage sums on a 9 by 9 grid to find the unique solution, or see if there are many or none. Everything runs in your browser.";
  assert.equal(html.match(/<title>([^<]*)<\/title>/)[1], "Killer Sudoku Solver \u2013 Solve by Cage Sums");
  assert.equal(html.match(/<h1>([^<]*)<\/h1>/)[1], "Killer Sudoku Solver");
  assert.equal("/killer-sudoku-solver/".endsWith("/"), true);
  assert.match(html, /<link rel="canonical" href="https:\/\/puzzleandcipher.com\/killer-sudoku-solver\/">/);
  assert.equal(meta(html, 'name="description"'), description);
  assert.equal(description.length, 150);
  assert.equal(meta(html, 'property="og:image"'), "https://puzzleandcipher.com/og/killer-sudoku-solver.png");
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
  assert.ok(xml.includes("<loc>https://puzzleandcipher.com/killer-sudoku-solver/</loc>"));
  for (const banned of deferred) assert.equal(xml.includes(banned), false);
  const dir = mkdtempSync(join(tmpdir(), "pct-batch14-"));
  build({ distDir: dir, noindex: false, config });
  const headers = readFileSync(join(dir, "_headers"), "utf8");
  assert.match(headers, /worker-src 'self'/);
  assert.match(headers, /form-action 'none'/);
  assert.match(headers, /microphone=\(\)/);
  assert.equal(readFileSync(join(dir, "sitemap.xml"), "utf8").match(/<loc>/g).length, 37);
  assert.match(readFileSync(join(dir, "robots.txt"), "utf8"), /Allow: \//);
  assert.match(headersFile(false), /worker-src 'self'/);
});
