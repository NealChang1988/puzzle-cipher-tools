import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { build, loadConfig } from "../scripts/build.js";
import { mount as mountCipher } from "../src/client/cipher-page.js";
import { mountA1Z26, mountPolybius } from "../src/client/number-cipher-page.js";
import { a1z26Decode, a1z26Encode, identify, polybiusDecode, polybiusEncode } from "../src/lib/ciphers.js";
import { headersFile, renderSite, sitemapXml } from "../src/render.js";
import { installBrowserGlobals, parseDocument } from "./helpers/dom.js";

const config = loadConfig();
const fixture = JSON.parse(readFileSync(new URL("./fixtures/batch10-expected.json", import.meta.url), "utf8"));
const pages = renderSite(config, { noindex: false });
const byPath = Object.fromEntries(pages.map((page) => [page.path, page.html]));
const words = readFileSync(new URL("../data/enable1.txt", import.meta.url), "utf8");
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
  globalThis.fetch = async (url) => {
    assert.equal(url, "/data/enable1.txt");
    return { ok: true, text: async () => words };
  };
  return doc;
}

test("batch 10 official polybius and A1Z26 cases", () => {
  assert.equal(fixture.cases.length, 10);
  for (const item of fixture.cases) {
    if (item.fn === "polybius_encode") assert.equal(polybiusEncode(item.input.text).output, item.expected, item.id);
    else if (item.fn === "polybius_decode") assert.equal(polybiusDecode(item.input.code).output, item.expected, item.id);
    else if (item.fn === "a1z26_encode") assert.equal(a1z26Encode(item.input.text).output, item.expected, item.id);
    else if (item.fn === "a1z26_decode") assert.equal(a1z26Decode(item.input.code).output, item.expected, item.id);
    else if (item.fn === "identify") {
      const found = identify(item.input.text);
      assert.equal(found.types[0], item.expected.types[0]);
      assert.equal(found.types[1], item.expected.types[1]);
      assert.equal(found.plain_by_type.a1z26, item.expected.plain_by_type.a1z26);
      assert.equal(found.plain_by_type.polybius, item.expected.plain_by_type.polybius);
    } else throw new Error(item.fn);
  }
  const short = identify("8 5");
  assert.equal(short.types.indexOf("a1z26"), 0);
  assert.equal(short.plain_by_type.a1z26, "HE");
  assert.equal(short.types.indexOf("polybius"), -1);
});

test("the Polybius page shows the square and reads 24 as I", async () => {
  const doc = docFor("/polybius-square/");
  mountPolybius(doc);
  assert.match(doc.body.textContent, /I and J share a cell/);
  assert.match(doc.body.textContent, /24 reads as I/);
  assert.ok(doc.querySelector(".poly-square"));
  assert.match(doc.querySelector(".poly-square").textContent, /I\/J/);
  await doc.getElementById("btn-example").click();
  assert.equal(doc.getElementById("poly-output").value, "23 15 31 31 34");
  doc.getElementById("poly-input").value = "IJ";
  await doc.getElementById("poly-input").dispatchEvent({ type: "input" });
  assert.equal(doc.getElementById("poly-output").value, "24 24");
  doc.getElementById("poly-input").value = "24";
  await doc.getElementById("mode-decode").click();
  assert.equal(doc.getElementById("poly-output").value, "I");
  doc.getElementById("poly-input").value = "23 15 31 31 34";
  await doc.getElementById("poly-input").dispatchEvent({ type: "input" });
  assert.equal(doc.getElementById("poly-output").value, "HELLO");
});

test("the A1Z26 page reads hyphens, spaces, and word breaks", async () => {
  const doc = docFor("/a1z26/");
  mountA1Z26(doc);
  await doc.getElementById("btn-example").click();
  assert.equal(doc.getElementById("a1z26-output").value, "8 5 12 12 15");
  doc.getElementById("a1z26-input").value = "8-5-12-12-15";
  await doc.getElementById("mode-decode").click();
  assert.equal(doc.getElementById("a1z26-output").value, "HELLO");
  doc.getElementById("a1z26-input").value = "8 5 12 12 15";
  await doc.getElementById("a1z26-input").dispatchEvent({ type: "input" });
  assert.equal(doc.getElementById("a1z26-output").value, "HELLO");
  doc.getElementById("a1z26-input").value = "1 20 20 1 3 11 / 1 20 / 4 1 23 14";
  await doc.getElementById("a1z26-input").dispatchEvent({ type: "input" });
  assert.equal(doc.getElementById("a1z26-output").value, "ATTACK AT DAWN");
});

test("the identifier links A1Z26 and Polybius inside the results", async () => {
  const doc = docFor("/cipher-identifier/");
  await mountCipher(doc);
  doc.getElementById("cipher-input").value = "8-5-12-12-15";
  await doc.getElementById("cipher-input").dispatchEvent({ type: "input" });
  const items = doc.querySelectorAll("#cipher-results .guess");
  assert.equal(items[0].getAttribute("data-type"), "a1z26");
  assert.equal(items[1].getAttribute("data-type"), "polybius");
  assert.match(items[0].textContent, /HELLO/);
  assert.match(items[1].textContent, /BBE/);
  const links = doc.querySelectorAll("#cipher-results a");
  let a1 = null;
  let poly = null;
  for (let i = 0; i < links.length; i++) {
    const href = links[i].getAttribute("href") || "";
    if (href.startsWith("/a1z26/")) a1 = links[i];
    if (href.startsWith("/polybius-square/")) poly = links[i];
    assert.equal(href.includes("/tap-code/"), false);
    assert.equal(href.includes("/caesar-cipher/"), false);
  }
  assert.ok(a1);
  assert.ok(poly);
  assert.match(a1.getAttribute("href"), /#m=/);
  assert.match(poly.getAttribute("href"), /#m=/);

  doc.getElementById("cipher-input").value = "8 5";
  await doc.getElementById("cipher-input").dispatchEvent({ type: "input" });
  const again = doc.querySelectorAll("#cipher-results .guess");
  assert.equal(again[0].getAttribute("data-type"), "a1z26");
  for (let i = 0; i < again.length; i++) assert.notEqual(again[i].getAttribute("data-type"), "polybius");
  const later = doc.querySelectorAll("#cipher-results a");
  for (let i = 0; i < later.length; i++) assert.equal((later[i].getAttribute("href") || "").includes("/polybius-square/"), false);
});

test("polybius and A1Z26 pages have their own copy", () => {
  const specs = [
    {
      path: "/polybius-square/",
      title: "Polybius Square \u2013 Letters to Number Pairs",
      h1: "Polybius Square",
      description:
        "Polybius square: write English letters as number pairs on a 5 by 5 grid. I and J share a cell, and 24 reads as I. Everything runs in your browser.",
      og: "https://puzzleandcipher.com/og/polybius-square.png",
      descriptionLength: 146,
    },
    {
      path: "/a1z26/",
      title: "A1Z26 Cipher \u2013 A Is 1, Z Is 26",
      h1: "A1Z26 Cipher",
      description:
        "A1Z26 cipher: A is 1 and Z is 26. Encode a word as numbers, or decode numbers separated by spaces, hyphens, or commas. Everything runs in your browser.",
      og: "https://puzzleandcipher.com/og/a1z26.png",
      descriptionLength: 151,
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
  const left = byPath["/polybius-square/"];
  const right = byPath["/a1z26/"];
  assert.notEqual(left.match(/<h1>[^<]+<\/h1>/)[0], right.match(/<h1>[^<]+<\/h1>/)[0]);
  assert.notEqual(left.match(/<title>[^<]+<\/title>/)[0], right.match(/<title>[^<]+<\/title>/)[0]);
  assert.notEqual(left.match(/<p class="lede">[^<]*<\/p>/)[0], right.match(/<p class="lede">[^<]*<\/p>/)[0]);
  assert.notEqual(section(left, "how"), section(right, "how"));
  assert.notEqual(section(left, "example"), section(right, "example"));
  assert.notEqual(section(left, "faq"), section(right, "faq"));
  assert.equal(byPath["/cipher-identifier/"].includes('href="/tap-code/'), false);
  assert.equal(byPath["/cipher-identifier/"].includes('href="/caesar-cipher/'), false);
});

test("the sitemap has 31 urls and the headers stay strict", () => {
  const xml = sitemapXml(config);
  assert.equal(xml.match(/<loc>/g).length, 35);
  for (const url of previous) assert.ok(xml.includes(`<loc>${url}</loc>`), url);
  assert.ok(xml.includes("<loc>https://puzzleandcipher.com/polybius-square/</loc>"));
  assert.ok(xml.includes("<loc>https://puzzleandcipher.com/a1z26/</loc>"));
  for (const banned of deferred) assert.equal(xml.includes(banned), false);
  const dir = mkdtempSync(join(tmpdir(), "pct-batch10-"));
  build({ distDir: dir, noindex: false, config });
  const headers = readFileSync(join(dir, "_headers"), "utf8");
  assert.match(headers, /worker-src 'self'/);
  assert.match(headers, /form-action 'none'/);
  assert.match(headers, /microphone=\(\)/);
  assert.equal(readFileSync(join(dir, "sitemap.xml"), "utf8").match(/<loc>/g).length, 35);
  assert.match(readFileSync(join(dir, "robots.txt"), "utf8"), /Allow: \//);
  assert.match(headersFile(false), /worker-src 'self'/);
});
