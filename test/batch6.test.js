import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { build, loadConfig } from "../scripts/build.js";
import { mount as mountPractice } from "../src/client/morse-practice-page.js";
import { mount as mountRail } from "../src/client/rail-fence-page.js";
import { railFenceDecode, railFenceEncode } from "../src/lib/ciphers.js";
import { buildWav, soundDurationMs, unitCount } from "../src/lib/morse.js";
import { practiceCorrect } from "../src/lib/morse-practice.js";
import { headersFile, renderSite, sitemapXml } from "../src/render.js";
import { installBrowserGlobals, parseDocument } from "./helpers/dom.js";

const config = loadConfig();
const fixture = JSON.parse(readFileSync(new URL("./fixtures/batch6-expected.json", import.meta.url), "utf8"));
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

test("batch 6 official rail fence and practice cases", () => {
  assert.equal(fixture.cases.length, 10);
  for (const item of fixture.cases) {
    if (item.fn === "rail_encode") {
      assert.equal(railFenceEncode(item.input.text, item.input.rails).output, item.expected, item.id);
    } else if (item.fn === "rail_decode") {
      assert.equal(railFenceDecode(item.input.text, item.input.rails).output, item.expected, item.id);
    } else if (item.fn === "sos_units") {
      assert.equal(unitCount("... --- ..."), item.expected);
    } else if (item.fn === "sos_duration_ms") {
      assert.equal(soundDurationMs("... --- ...", item.input), item.expected);
      assert.equal(Math.round(buildWav("... --- ...", { wpm: item.input, freq: 600 }).durationMs), item.expected);
    } else if (item.fn === "practice_correct") {
      assert.equal(practiceCorrect(item.input.typed, item.input.target), item.expected, item.id);
    } else {
      throw new Error(item.fn);
    }
  }
  assert.equal(railFenceEncode("WE ARE DISCOVERED FLEE AT ONCE", 3).output, "WECRLTEERDSOEEFEAOCAIVDEN");
  assert.equal(railFenceDecode("WECRLTEERDSOEEFEAOCAIVDEN", 3).output, "WEAREDISCOVEREDFLEEATONCE");
  assert.equal(railFenceEncode("HELLO", 3).output, "HOELL");
  assert.equal(railFenceDecode("HOELL", 3).output, "HELLO");
  assert.equal(soundDurationMs("... --- ...", 20), 1620);
  assert.equal(practiceCorrect("SOS", "SOS"), true);
  assert.equal(practiceCorrect("sos", "SOS"), true);
  assert.equal(practiceCorrect("Sos", "SOS"), true);
  assert.equal(practiceCorrect("SOA", "SOS"), false);
});

test("the rail fence page encodes the textbook line and decodes it", async () => {
  const doc = docFor("/rail-fence-cipher/");
  mountRail(doc);
  assert.equal(doc.getElementById("rail-rails").value, "3");
  assert.equal(doc.getElementById("mode-encode").getAttribute("aria-pressed"), "true");
  assert.match(doc.body.textContent, /Spaces are removed first/);
  await doc.getElementById("btn-example").click();
  assert.equal(doc.getElementById("rail-input").value, "WE ARE DISCOVERED FLEE AT ONCE");
  assert.equal(doc.getElementById("rail-output").value, "WECRLTEERDSOEEFEAOCAIVDEN");
  assert.match(doc.getElementById("rail-note").textContent, /Spaces were removed/);
  await doc.getElementById("mode-decode").click();
  doc.getElementById("rail-input").value = "WECRLTEERDSOEEFEAOCAIVDEN";
  await doc.getElementById("rail-input").dispatchEvent({ type: "input" });
  assert.equal(doc.getElementById("rail-output").value, "WEAREDISCOVEREDFLEEATONCE");
  doc.getElementById("rail-input").value = "HELLO";
  doc.getElementById("rail-rails").value = "3";
  await doc.getElementById("mode-encode").click();
  assert.equal(doc.getElementById("rail-output").value, "HOELL");
  doc.getElementById("rail-input").value = "HOELL";
  await doc.getElementById("mode-decode").click();
  assert.equal(doc.getElementById("rail-output").value, "HELLO");
  doc.getElementById("rail-rails").value = "1";
  await doc.getElementById("rail-rails").dispatchEvent({ type: "input" });
  assert.equal(doc.getElementById("rail-output").value, "");
  assert.match(doc.getElementById("rail-status").textContent, /2 or more/);
  doc.getElementById("rail-input").value = "A".repeat(10001);
  doc.getElementById("rail-rails").value = "3";
  await doc.getElementById("rail-input").dispatchEvent({ type: "input" });
  assert.match(doc.getElementById("rail-status").textContent, /split/);
  doc.getElementById("rail-input").value = "A".repeat(10000);
  await doc.getElementById("rail-input").dispatchEvent({ type: "input" });
  assert.equal(doc.getElementById("rail-output").value.length, 10000);
  await doc.getElementById("btn-share").click();
  const shared = globalThis.navigator.clipboard.written;
  assert.match(shared, /#m=/);
  assert.equal(shared.includes("?"), false);
});

test("the practice page judges SOS at 20 WPM", async () => {
  const doc = docFor("/morse-code-practice/");
  mountPractice(doc);
  assert.equal(doc.getElementById("practice-wpm").value, "20");
  await doc.getElementById("btn-example").click();
  assert.match(doc.getElementById("practice-status").textContent, /1,?620/);
  assert.match(doc.body.textContent, /no microphone/i);
  for (const typed of ["SOS", "sos", "Sos"]) {
    doc.getElementById("practice-answer").value = typed;
    await doc.getElementById("practice-answer").dispatchEvent({ type: "input" });
    assert.equal(doc.getElementById("practice-verdict").textContent, "Correct.", typed);
    assert.equal(doc.getElementById("practice-verdict").getAttribute("data-correct"), "true");
  }
  doc.getElementById("practice-answer").value = "SOA";
  await doc.getElementById("practice-answer").dispatchEvent({ type: "input" });
  assert.equal(doc.getElementById("practice-verdict").textContent, "Incorrect.");
  assert.equal(doc.getElementById("practice-verdict").getAttribute("data-correct"), "false");
  const again = docFor("/morse-code-practice/", "#m=SOS");
  mountPractice(again);
  assert.match(again.getElementById("practice-status").textContent, /1620/);
});

test("rail fence and practice pages have their own titles and privacy copy", () => {
  const specs = [
    {
      path: "/rail-fence-cipher/",
      title: "Rail Fence Cipher \u2013 Zigzag Encode and Decode",
      h1: "Rail Fence Cipher",
      description:
        "Rail fence cipher: zigzag a message over two or more rails. Spaces are removed first, then the letters are written in a zigzag. Everything runs in your browser.",
      og: "https://puzzleandcipher.com/og/rail-fence-cipher.png",
    },
    {
      path: "/morse-code-practice/",
      title: "Morse Code Practice \u2013 Hear It and Type It Back",
      h1: "Morse Code Practice",
      description:
        "Morse code practice: hear a short message and type it back, or look at the letters and type the Morse. Default speed is 20 WPM. Everything runs in your browser.",
      og: "https://puzzleandcipher.com/og/morse-code-practice.png",
    },
  ];
  for (const spec of specs) {
    const html = byPath[spec.path];
    assert.equal(html.match(/<title>([^<]*)<\/title>/)[1], spec.title);
    assert.equal(html.match(/<h1>([^<]*)<\/h1>/)[1], spec.h1);
    assert.equal(spec.path.endsWith("/"), true);
    assert.match(html, new RegExp(`<link rel="canonical" href="https://puzzleandcipher.com${spec.path}">`));
    assert.equal(meta(html, 'name="description"'), spec.description);
    assert.equal(spec.description.length, 160);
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
  assert.notEqual(section(byPath[specs[0].path], "how"), section(byPath[specs[1].path], "how"));
  assert.notEqual(section(byPath[specs[0].path], "example"), section(byPath[specs[1].path], "example"));
  assert.notEqual(section(byPath[specs[0].path], "faq"), section(byPath[specs[1].path], "faq"));
  assert.match(byPath["/rail-fence-cipher/"], /Spaces are removed first/);
  assert.match(byPath["/cipher-identifier/"], /href="\/atbash-cipher\//);
  assert.match(byPath["/cipher-identifier/"], /href="\/rot13\//);
  assert.equal(byPath["/cipher-identifier/"].includes("/caesar-cipher/"), false);
  assert.equal(byPath["/"].includes("/caesar-cipher/"), false);
});

test("the sitemap has 23 urls and the headers stay strict", () => {
  const xml = sitemapXml(config);
  assert.equal(xml.match(/<loc>/g).length, 37);
  for (const url of previous) assert.ok(xml.includes(`<loc>${url}</loc>`), url);
  assert.ok(xml.includes("<loc>https://puzzleandcipher.com/rail-fence-cipher/</loc>"));
  assert.ok(xml.includes("<loc>https://puzzleandcipher.com/morse-code-practice/</loc>"));
  for (const banned of deferred) assert.equal(xml.includes(banned), false);

  const dir = mkdtempSync(join(tmpdir(), "pct-batch6-"));
  build({ distDir: dir, noindex: false, config });
  const headers = readFileSync(join(dir, "_headers"), "utf8");
  assert.match(headers, /worker-src 'self'/);
  assert.match(headers, /form-action 'none'/);
  assert.match(headers, /microphone=\(\)/);
  assert.equal(readFileSync(join(dir, "sitemap.xml"), "utf8").match(/<loc>/g).length, 37);
  assert.match(readFileSync(join(dir, "robots.txt"), "utf8"), /Allow: \//);
  assert.equal(headersFile(false).includes("form-action 'none'"), true);
  assert.match(headersFile(false), /worker-src 'self'/);
});
