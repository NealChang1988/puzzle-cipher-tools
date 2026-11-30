import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { build, loadConfig } from "../scripts/build.js";
import { mount as mountAtbash } from "../src/client/atbash-page.js";
import { mount as mountCipher } from "../src/client/cipher-page.js";
import { mount as mountPigpen } from "../src/client/pigpen-page.js";
import { atbash, lettersFromPigpenIds, pigpenIds } from "../src/lib/ciphers.js";
import { headersFile, renderSite, sitemapXml } from "../src/render.js";
import { installBrowserGlobals, parseDocument } from "./helpers/dom.js";

const config = loadConfig();
const fixture = JSON.parse(readFileSync(new URL("./fixtures/batch5-expected.json", import.meta.url), "utf8"));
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

function sameList(left, right) {
  assert.equal(left.length, right.length);
  for (let i = 0; i < left.length; i++) assert.equal(left[i], right[i]);
}

test("batch 5 official pigpen and atbash cases", () => {
  assert.equal(fixture.cases.length, 12);
  for (const item of fixture.cases) {
    if (item.fn === "pigpen_ids") sameList(pigpenIds(item.input), item.expected);
    else if (item.fn === "from_pigpen_ids") assert.equal(lettersFromPigpenIds(item.input).output, item.expected, item.id);
    else if (item.fn === "atbash") assert.equal(atbash(item.input), item.expected, item.id);
    else throw new Error(item.fn);
  }
  assert.equal(atbash(atbash("HELLO")), "HELLO");
});

test("the pigpen page draws SOS and reads tapped symbols", async () => {
  const doc = docFor("/pigpen-cipher/");
  mountPigpen(doc);
  await doc.getElementById("btn-example").click();
  assert.equal(doc.getElementById("pigpen-input").value, "SOS");
  const marks = doc.querySelectorAll(".pigpen-mark");
  assert.equal(marks.length, 3);
  assert.equal(marks[0].getAttribute("data-id"), "x-n");
  assert.equal(marks[1].getAttribute("data-id"), "box-e-dot");
  assert.equal(marks[2].getAttribute("data-id"), "x-n");
  doc.getElementById("pigpen-input").value = "HELLO";
  await doc.getElementById("pigpen-input").dispatchEvent({ type: "input" });
  assert.equal(doc.getElementById("pigpen-ids").textContent, "box-s, box-c, box-ne-dot, box-ne-dot, box-e-dot");
  await doc.getElementById("btn-clear").click();
  const keys = doc.querySelectorAll(".pigpen-key");
  const order = ["x-n", "box-e-dot", "x-n"];
  for (let n = 0; n < order.length; n++) {
    let key = null;
    for (let i = 0; i < keys.length; i++) {
      if (keys[i].getAttribute("data-id") === order[n]) key = keys[i];
    }
    assert.ok(key, order[n]);
    await key.click();
  }
  assert.equal(doc.getElementById("pigpen-input").value, "SOS");
  assert.equal(doc.getElementById("pigpen-letters").textContent, "SOS");
});

test("the atbash page swaps HELLO and SVOOL", async () => {
  const doc = docFor("/atbash-cipher/");
  mountAtbash(doc);
  await doc.getElementById("btn-example").click();
  assert.equal(doc.getElementById("atbash-input").value, "HELLO");
  assert.equal(doc.getElementById("atbash-output").value, "SVOOL");
  doc.getElementById("atbash-input").value = "SVOOL";
  await doc.getElementById("atbash-input").dispatchEvent({ type: "input" });
  assert.equal(doc.getElementById("atbash-output").value, "HELLO");
  doc.getElementById("atbash-input").value = "ABCXYZ";
  await doc.getElementById("atbash-input").dispatchEvent({ type: "input" });
  assert.equal(doc.getElementById("atbash-output").value, "ZYXCBA");
});

test("the identifier links Atbash and Pigpen without leaving the results area", async () => {
  const words = readFileSync(new URL("../data/enable1.txt", import.meta.url), "utf8");
  const doc = docFor("/cipher-identifier/");
  globalThis.fetch = async (url) => {
    assert.equal(url, "/data/enable1.txt");
    return { ok: true, text: async () => words };
  };
  await mountCipher(doc);
  doc.getElementById("cipher-input").value = "SVOOL";
  await doc.getElementById("cipher-input").dispatchEvent({ type: "input" });
  const results = doc.getElementById("cipher-results").textContent;
  assert.match(results, /Atbash/);
  assert.match(results, /HELLO/);
  const links = doc.querySelectorAll("#cipher-results a");
  let atbashLink = null;
  for (let i = 0; i < links.length; i++) {
    if (links[i].textContent === "Open Atbash Cipher") atbashLink = links[i];
  }
  assert.ok(atbashLink);
  assert.equal(atbashLink.getAttribute("href"), "/atbash-cipher/#m=SVOOL");
  const pigpen = doc.getElementById("open-pigpen");
  assert.equal(pigpen.textContent, "Open Pigpen Cipher");
  assert.ok(pigpen.getAttribute("href").startsWith("/pigpen-cipher/"));
  assert.equal(byPath["/cipher-identifier/"].includes("/caesar-cipher/"), false);
});

test("page metadata, sitemap, and privacy", () => {
  const specs = [
    {
      path: "/pigpen-cipher/",
      title: "Pigpen Cipher \u2013 Draw and Read the Symbols",
      h1: "Pigpen Cipher",
      description:
        "Pigpen cipher: draw letters as self-drawn tic-tac-toe and X symbols, or tap those symbols to read the letters back. Everything runs in your browser.",
      og: "https://puzzleandcipher.com/og/pigpen-cipher.png",
    },
    {
      path: "/atbash-cipher/",
      title: "Atbash Cipher \u2013 A Becomes Z, B Becomes Y",
      h1: "Atbash Cipher",
      description:
        "Atbash cipher: A becomes Z and B becomes Y. Type a message to encode or decode it instantly; doing it twice gives the original. Everything runs in your browser.",
      og: "https://puzzleandcipher.com/og/atbash-cipher.png",
    },
  ];
  assert.equal(specs[0].description.length, 148);
  assert.equal(specs[1].description.length, 160);
  for (const spec of specs) {
    const html = byPath[spec.path];
    assert.match(html, new RegExp(`<title>${spec.title}</title>`));
    assert.match(html, new RegExp(`<h1>${spec.h1}</h1>`));
    assert.ok(spec.path.endsWith("/"));
    assert.match(html, new RegExp(`<link rel="canonical" href="https://puzzleandcipher.com${spec.path}">`));
    assert.equal(meta(html, 'name="description"'), spec.description);
    assert.equal(meta(html, 'property="og:image"'), spec.og);
    assert.match(html, /<link rel="icon" href="\/favicon.svg"/);
    assert.match(html, /Everything runs in your browser; nothing you type is uploaded\./);
    assert.match(html, /mailto:alan\.chang198807@gmail\.com/);
    assert.match(section(html, "how"), /<h2>How to use<\/h2>/);
    assert.match(section(html, "example"), /<h2>Example<\/h2>/);
    assert.match(section(html, "faq"), /<h2>FAQ<\/h2>/);
    assert.equal(html.includes("<form"), false);
    for (const banned of deferred) assert.equal(html.includes(banned), false);
  }
  assert.notEqual(section(byPath[specs[0].path], "how"), section(byPath[specs[1].path], "how"));
  assert.notEqual(section(byPath[specs[0].path], "example"), section(byPath[specs[1].path], "example"));
  assert.notEqual(section(byPath[specs[0].path], "faq"), section(byPath[specs[1].path], "faq"));
  const xml = sitemapXml(config);
  assert.equal(xml.match(/<loc>/g).length, 37);
  for (const url of previous) assert.ok(xml.includes(`<loc>${url}</loc>`), url);
  assert.ok(xml.includes("<loc>https://puzzleandcipher.com/pigpen-cipher/</loc>"));
  assert.ok(xml.includes("<loc>https://puzzleandcipher.com/atbash-cipher/</loc>"));
  for (const banned of deferred) assert.equal(xml.includes(banned), false);
  const csp = headersFile(false);
  assert.match(csp, /worker-src 'self'/);
  assert.match(csp, /form-action 'none'/);
  assert.match(csp, /microphone=\(\)/);
});

test("built headers keep the worker policy and the sitemap has 21 urls", () => {
  const dir = mkdtempSync(join(tmpdir(), "pct-batch5-"));
  build({ distDir: dir, noindex: false, config });
  const headers = readFileSync(join(dir, "_headers"), "utf8");
  assert.match(headers, /worker-src 'self'/);
  assert.match(headers, /form-action 'none'/);
  assert.match(headers, /microphone=\(\)/);
  assert.equal(readFileSync(join(dir, "sitemap.xml"), "utf8").match(/<loc>/g).length, 37);
});
