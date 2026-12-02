import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { build, loadConfig } from "../scripts/build.js";
import { mount as mountBacon } from "../src/client/bacon-page.js";
import { mount as mountCaesar } from "../src/client/caesar-page.js";
import { mount as mountCipher } from "../src/client/cipher-page.js";
import { baconDecode, baconEncode, breakCaesar, caesar, listCaesarShifts } from "../src/lib/ciphers.js";
import { headersFile, renderSite, sitemapXml } from "../src/render.js";
import { installBrowserGlobals, parseDocument } from "./helpers/dom.js";

const config = loadConfig();
const fixture = JSON.parse(readFileSync(new URL("./fixtures/batch15-expected.json", import.meta.url), "utf8"));
const words = new Set();
for (const line of readFileSync(new URL("../data/enable1.txt", import.meta.url), "utf8").split("\n")) {
  const word = line.replace(/^\uFEFF/, "").trim().toLowerCase();
  if (word) words.add(word);
}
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
  globalThis.fetch = async (url) => {
    assert.equal(url, "/data/enable1.txt");
    const lines = [];
    for (const word of words) lines.push(word);
    return { ok: true, text: async () => lines.join("\n") };
  };
  return doc;
}

test("batch 15 official Caesar and Bacon cases", () => {
  assert.equal(fixture.cases.length, 11);
  for (const item of fixture.cases) {
    if (item.fn === "caesar_encode") assert.equal(caesar(item.input.text, item.input.shift), item.expected, item.id);
    else if (item.fn === "caesar_decode") {
      assert.equal(caesar(item.input.text, (26 - item.input.shift) % 26), item.expected, item.id);
    } else if (item.fn === "caesar_break_shift") {
      assert.equal(breakCaesar(item.input.text, words, { includeZero: false }).shift, item.expected, item.id);
      assert.equal(listCaesarShifts(item.input.text, words)[0].shift, item.expected, item.id);
    } else if (item.fn === "caesar_break_plain") {
      assert.equal(breakCaesar(item.input.text, words, { includeZero: false }).plain, item.expected, item.id);
      assert.equal(listCaesarShifts(item.input.text, words)[0].plain, item.expected, item.id);
    } else if (item.fn === "bacon_encode") {
      assert.equal(baconEncode(item.input.text, Number(item.input.variant)).output, item.expected, item.id);
    } else if (item.fn === "bacon_decode") {
      assert.equal(baconDecode(item.input.code, Number(item.input.variant)).output, item.expected, item.id);
    } else throw new Error(item.fn);
  }
  const rows = listCaesarShifts("KHOOR ZRUOG", words);
  assert.equal(rows.length, 25);
  assert.equal(rows[0].shift, 3);
  assert.equal(rows[0].plain, "HELLO WORLD");
});

test("the Caesar and Bacon pages show the official readings", async () => {
  const caesarDoc = docFor("/caesar-cipher/");
  mountCaesar(caesarDoc);
  await caesarDoc.getElementById("btn-example").click();
  assert.equal(caesarDoc.getElementById("caesar-input").value, "HELLO");
  assert.equal(caesarDoc.getElementById("caesar-shift").value, "3");
  assert.equal(caesarDoc.getElementById("caesar-output").value, "KHOOR");
  caesarDoc.getElementById("caesar-input").value = "KHOOR ZRUOG";
  await caesarDoc.getElementById("mode-break").click();
  const first = caesarDoc.querySelector("#caesar-breaks li");
  assert.equal(first.getAttribute("data-shift"), "3");
  assert.match(first.textContent, /HELLO WORLD/);
  const ranked = caesarDoc.querySelectorAll("#caesar-breaks li");
  assert.equal(ranked.length, 25);

  const baconDoc = docFor("/bacon-cipher/");
  mountBacon(baconDoc);
  await baconDoc.getElementById("btn-example").click();
  assert.equal(baconDoc.getElementById("bacon-output").value, "aabbb aabaa ababa ababa abbab");
  assert.match(baconDoc.getElementById("bacon-note").textContent, /HELLO/);
  baconDoc.getElementById("bacon-input").value = "aabbb aabaa ababa ababa abbab";
  await baconDoc.getElementById("bacon-decode").click();
  assert.equal(baconDoc.getElementById("bacon-output").value, "HELLO");
  baconDoc.getElementById("bacon-input").value = "HELLO";
  await baconDoc.getElementById("bacon-encode").click();
  await baconDoc.getElementById("bacon-26").click();
  assert.equal(baconDoc.getElementById("bacon-output").value, "aabbb aabaa ababb ababb abbba");

  const identifier = docFor("/cipher-identifier/");
  await mountCipher(identifier);
  identifier.getElementById("cipher-input").value = "KHOOR ZRUOG";
  await identifier.getElementById("cipher-input").dispatchEvent({ type: "input" });
  const links = identifier.querySelectorAll("#cipher-results a");
  let caesarLink = null;
  for (let i = 0; i < links.length; i++) {
    if (links[i].textContent === "Open Caesar Cipher") caesarLink = links[i];
  }
  assert.ok(caesarLink);
  assert.ok(caesarLink.getAttribute("href").startsWith("/caesar-cipher/"));
  assert.match(caesarLink.getAttribute("href"), /mode=break/);
});

test("Caesar and Bacon metadata, sitemap, and privacy", () => {
  const specs = [
    {
      path: "/caesar-cipher/",
      title: "Caesar Cipher \u2013 Encode, Decode and Auto-Break",
      h1: "Caesar Cipher",
      description:
        "Caesar cipher: encode or decode with a shift from 0 to 25, or list every shift and rank the readable ones first. Everything runs in your browser.",
      og: "https://puzzleandcipher.com/og/caesar-cipher.png",
      descriptionLength: 145,
    },
    {
      path: "/bacon-cipher/",
      title: "Bacon Cipher \u2013 Encode Letters as A and B Groups",
      h1: "Bacon Cipher",
      description:
        "Bacon cipher: encode letters as groups of A and B, with the traditional 24-letter table or the 26-letter modern one. Everything runs in your browser.",
      og: "https://puzzleandcipher.com/og/bacon-cipher.png",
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
  const xml = sitemapXml(config);
  assert.equal(xml.match(/<loc>/g).length, 41);
  for (const url of previous) assert.ok(xml.includes(`<loc>${url}</loc>`), url);
  assert.ok(xml.includes("<loc>https://puzzleandcipher.com/caesar-cipher/</loc>"));
  assert.ok(xml.includes("<loc>https://puzzleandcipher.com/bacon-cipher/</loc>"));
  for (const banned of deferred) assert.equal(xml.includes(banned), false);
  const dir = mkdtempSync(join(tmpdir(), "pct-batch15-"));
  build({ distDir: dir, noindex: false, config });
  const headers = readFileSync(join(dir, "_headers"), "utf8");
  assert.match(headers, /worker-src 'self'/);
  assert.match(headers, /form-action 'none'/);
  assert.match(headers, /microphone=\(\)/);
  assert.equal(readFileSync(join(dir, "sitemap.xml"), "utf8").match(/<loc>/g).length, 41);
  assert.match(readFileSync(join(dir, "robots.txt"), "utf8"), /Allow: \//);
  assert.match(headersFile(false), /worker-src 'self'/);
  assert.equal(byPath["/cipher-identifier/"].includes('href="/tap-code/'), false);
});
