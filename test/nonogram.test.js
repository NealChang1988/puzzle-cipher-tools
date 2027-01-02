import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { build, loadConfig } from "../scripts/build.js";
import { mount } from "../src/client/nonogram-page.js";
import { solveNonogram } from "../src/lib/nonogram.js";
import { headersFile, renderSite, sitemapXml } from "../src/render.js";
import { menuGroups } from "../src/registry.js";
import { installBrowserGlobals, parseDocument } from "./helpers/dom.js";

const config = loadConfig();
const fixture = JSON.parse(readFileSync(new URL("./fixtures/batch2-expected.json", import.meta.url), "utf8"));
const pages = renderSite(config, { noindex: false });
const html = pages.find((page) => page.path === "/nonogram-solver/").html;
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
  "https://puzzleandcipher.com/about/",
  "https://puzzleandcipher.com/privacy/",
  "https://puzzleandcipher.com/credits/",
];
const banned = ["Pic", "ross"].join("");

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

function pageDoc(hash = "") {
  const doc = parseDocument(html);
  installBrowserGlobals(doc, {
    origin: config.canonicalOrigin,
    pathname: "/nonogram-solver/",
    search: "",
    hash,
  });
  return doc;
}

function pictureFrom(doc) {
  const cells = doc.querySelectorAll(".nonogram-cell");
  if (!cells.length) return "";
  const width = Number(doc.querySelector(".nonogram").style["--cols"]);
  let out = "";
  for (let i = 0; i < cells.length; i++) {
    if (i && i % width === 0) out += "\n";
    out += cells[i].classList.contains("filled") ? "#" : ".";
  }
  return out;
}

test("nonogram fixture cases match status, count, and grid", () => {
  assert.equal(fixture.cases.length, 10);
  for (const item of fixture.cases) {
    const result = solveNonogram(item.rows, item.cols);
    assert.equal(result.status, item.status, item.name);
    assert.equal(result.count, item.count, item.name);
    assert.equal(result.grid, item.grid, item.name);
  }
});

test("the example, several solutions, and a run that does not fit", async () => {
  const doc = pageDoc();
  await mount(doc);
  await doc.getElementById("btn-example").click();
  assert.equal(pictureFrom(doc), ".#.#.\n#####\n.###.\n#####\n.#.#.");
  assert.equal(doc.getElementById("nonogram-text").textContent, pictureFrom(doc));
  assert.match(doc.getElementById("nonogram-status").textContent, /One solution/);

  doc.getElementById("row-clues").value = "1\n1";
  doc.getElementById("col-clues").value = "1\n1";
  await doc.getElementById("row-clues").dispatchEvent({ type: "input" });
  const several = doc.getElementById("nonogram-status").textContent;
  assert.match(several, /several/);
  assert.match(several, /Add a clue|check the numbers/);
  assert.equal(doc.querySelectorAll(".nonogram-cell").length, 0);

  doc.getElementById("row-clues").value = "5";
  doc.getElementById("col-clues").value = "1\n1\n1";
  await doc.getElementById("col-clues").dispatchEvent({ type: "input" });
  const blocked = doc.getElementById("nonogram-status").textContent;
  assert.match(blocked, /Check the numbers|No solution/);
  assert.equal(doc.querySelectorAll(".nonogram-cell").length, 0);

  await doc.getElementById("btn-copy").click();
  await doc.getElementById("btn-example").click();
  await doc.getElementById("btn-copy").click();
  assert.equal(globalThis.navigator.clipboard.written, ".#.#.\n#####\n.###.\n#####\n.#.#.");
  await doc.getElementById("btn-share").click();
  const shared = globalThis.navigator.clipboard.written;
  assert.ok(shared.startsWith("https://puzzleandcipher.com/nonogram-solver/#r="));
  assert.equal(shared.includes("?"), false);
  assert.ok(shared.includes("&c="));
});

test("a hash pre-fills both clue fields", async () => {
  const doc = pageDoc("#r=" + encodeURIComponent("1\n1") + "&c=" + encodeURIComponent("1\n1"));
  await mount(doc);
  assert.equal(doc.getElementById("row-clues").value, "1\n1");
  assert.equal(doc.getElementById("col-clues").value, "1\n1");
  assert.match(doc.getElementById("nonogram-status").textContent, /several/);
});

test("nonogram page metadata, sitemap, headers, and privacy", () => {
  const description =
    "Nonogram solver: enter the row and column number clues and fill the grid. A unique puzzle draws in black and white. Everything runs in your browser.";
  assert.equal(description.length, 148);
  assert.match(html, /<title>Nonogram Solver \u2013 Fill the Grid From the Clues<\/title>/);
  assert.match(html, /<h1>Nonogram Solver<\/h1>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/puzzleandcipher.com\/nonogram-solver\/">/);
  assert.equal(meta(html, 'name="description"'), description);
  assert.equal(meta(html, 'property="og:title"'), "Nonogram Solver \u2013 Fill the Grid From the Clues");
  assert.equal(meta(html, 'property="og:image"'), "https://puzzleandcipher.com/og/nonogram-solver.png");
  assert.match(html, /<link rel="icon" href="\/favicon.svg"/);
  assert.match(html, /Everything runs in your browser; nothing you type is uploaded\./);
  assert.match(html, /mailto:alan\.chang198807@gmail\.com/);
  const how = section(html, "how");
  assert.equal(how.split("<li>").length - 1, 3);
  assert.match(how, /Row clues/);
  assert.match(how, /Column clues/);
  assert.match(how, /Try example/);
  assert.match(how, /Copy/);
  assert.match(section(html, "example"), /<h2>Example<\/h2>/);
  assert.match(section(html, "faq"), /<h2>FAQ<\/h2>/);
  assert.equal(html.includes("<form"), false);
  for (const bannedUrl of deferred) assert.equal(html.includes(bannedUrl), false);

  const numbers = menuGroups.find((group) => group.label === "Number puzzles");
  assert.deepEqual(numbers.ids, ["sudoku", "printable", "generator", "killer", "math-cage", "maze", "nonogram", "nonogram-maker", "zebra"]);

  const xml = sitemapXml(config);
  const locs = xml.match(/<loc>[^<]+<\/loc>/g);
  assert.equal(locs.length, 49);
  for (const url of previous) assert.ok(xml.includes(`<loc>${url}</loc>`), url);
  assert.ok(xml.includes("<loc>https://puzzleandcipher.com/nonogram-solver/</loc>"));
  for (const bannedUrl of deferred) assert.equal(xml.includes(bannedUrl), false);

  const csp = headersFile(false);
  assert.match(csp, /worker-src 'self'/);
  assert.match(csp, /form-action 'none'/);
  assert.match(csp, /microphone=\(\)/);
});

test("built headers keep the worker policy and the new name stays out of the files", () => {
  const dir = mkdtempSync(join(tmpdir(), "pct-nonogram-"));
  build({ distDir: dir, noindex: false, config });
  const headers = readFileSync(join(dir, "_headers"), "utf8");
  assert.match(headers, /worker-src 'self'/);
  assert.match(headers, /form-action 'none'/);
  assert.match(headers, /microphone=\(\)/);
  const found = [];
  const roots = [dir, new URL("..", import.meta.url).pathname];
  const extra = [
    "src/lib/nonogram.js",
    "src/lib/nonogram-worker.js",
    "src/client/nonogram-page.js",
    "src/nonogram-html.js",
    "test/nonogram.test.js",
    "test/fixtures/batch2-expected.json",
  ];
  function walk(path) {
    const info = statSync(path);
    if (info.isDirectory()) {
      const names = readdirSync(path);
      for (let i = 0; i < names.length; i++) walk(join(path, names[i]));
      return;
    }
    if (/\.(png|woff2|ico|bin)$/i.test(path)) return;
    const text = readFileSync(path);
    if (text.includes(Buffer.from(banned))) found.push(path);
  }
  walk(dir);
  for (let i = 0; i < extra.length; i++) {
    const path = join(roots[1], extra[i]);
    if (readFileSync(path).includes(Buffer.from(banned))) found.push(path);
  }
  assert.deepEqual(found, []);
  assert.equal(readFileSync(join(dir, "sitemap.xml"), "utf8").match(/<loc>/g).length, 49);
});
