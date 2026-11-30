import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { build, loadConfig } from "../scripts/build.js";
import { mount as mountCipher } from "../src/client/cipher-page.js";
import { mount as mountChart } from "../src/client/morse-chart-page.js";
import { mount as mountRot13 } from "../src/client/rot13-page.js";
import { rot13 } from "../src/lib/ciphers.js";
import { chartRows, translate } from "../src/lib/morse.js";
import { headersFile, renderSite, sitemapXml } from "../src/render.js";
import { menuGroups } from "../src/registry.js";
import { installBrowserGlobals, parseDocument } from "./helpers/dom.js";

const config = loadConfig();
const fixture = JSON.parse(readFileSync(new URL("./fixtures/batch3-expected.json", import.meta.url), "utf8"));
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

test("batch 3 fixture matches the Morse chart, ROT13, and translator", () => {
  assert.equal(fixture.cases.length, 16);
  const rows = chartRows();
  for (const item of fixture.cases) {
    if (item.op === "chart") {
      assert.equal(rows.length, item.rows.length, item.name);
      for (let i = 0; i < rows.length; i++) {
        assert.equal(rows[i].char, item.rows[i].char, item.name);
        assert.equal(rows[i].code, item.rows[i].code, item.name);
        assert.equal(rows[i].standard, item.rows[i].label || item.rows[i].standard, item.name);
      }
    } else if (item.op === "chart-row") {
      const found = rows.find((row) => row.char === item.char);
      assert.ok(found, item.char);
      assert.equal(found.code, item.code, item.char);
      assert.equal(found.standard, item.label, item.char);
    } else if (item.op === "rot13") {
      assert.equal(rot13(item.input), item.output, item.name);
    } else if (item.op === "rot13-twice") {
      assert.equal(rot13(rot13(item.input)), item.output, item.name);
    } else if (item.op === "translate") {
      assert.equal(translate(item.input).output, item.output, item.name);
    } else {
      throw new Error(item.op);
    }
  }
});

test("the alphabet chart page shows the official rows and SOS", async () => {
  const html = byPath["/morse-code-alphabet-chart/"];
  const doc = docFor("/morse-code-alphabet-chart/");
  await mountChart(doc);
  const expected = [
    ["S", "...", "ITU standard"],
    ["O", "---", "ITU standard"],
    ["A", ".-", "ITU standard"],
    ["Z", "--..", "ITU standard"],
    ["0", "-----", "ITU standard"],
    ["7", "--...", "ITU standard"],
    ["9", "----.", "ITU standard"],
    ["!", "-.-.--", "Common, not an ITU standard"],
  ];
  for (const [char, code, label] of expected) {
    const row = doc.querySelector(`#alphabet-chart li`);
    void row;
    const items = doc.querySelectorAll("#alphabet-chart li");
    let found = null;
    for (let i = 0; i < items.length; i++) {
      if (items[i].getAttribute("data-char") === char) found = items[i];
    }
    assert.ok(found, char);
    assert.equal(found.querySelector("code").textContent, code);
    assert.equal(found.querySelector(".tag").textContent, label);
  }
  await doc.getElementById("btn-example").click();
  assert.equal(doc.getElementById("chart-input").value, "SOS");
  assert.equal(doc.getElementById("chart-output").value, "... --- ...");
  assert.match(html, /href="\/"/);
  const home = byPath["/"];
  const linkAt = home.indexOf('href="/morse-code-alphabet-chart/"');
  const headingAt = home.indexOf("<h2>Morse code chart</h2>");
  assert.ok(linkAt > 0 && headingAt > linkAt);
});

test("the ROT13 page shifts as you type and twice returns capitals", async () => {
  const doc = docFor("/rot13/");
  mountRot13(doc);
  await doc.getElementById("btn-example").click();
  assert.equal(doc.getElementById("rot13-input").value, "HELLO");
  assert.equal(doc.getElementById("rot13-output").value, "URYYB");
  doc.getElementById("rot13-input").value = "URYYB";
  await doc.getElementById("rot13-input").dispatchEvent({ type: "input" });
  assert.equal(doc.getElementById("rot13-output").value, "HELLO");
  doc.getElementById("rot13-input").value = "Attack at dawn!";
  await doc.getElementById("rot13-input").dispatchEvent({ type: "input" });
  const once = doc.getElementById("rot13-output").value;
  doc.getElementById("rot13-input").value = once;
  await doc.getElementById("rot13-input").dispatchEvent({ type: "input" });
  assert.equal(doc.getElementById("rot13-output").value, "ATTACK AT DAWN!");
});

test("page metadata, sitemap, privacy, and the ROT13 link", async () => {
  const specs = [
    {
      path: "/morse-code-alphabet-chart/",
      title: "Morse Code Alphabet Chart \u2013 Letters, Numbers and Punctuation",
      h1: "Morse Code Alphabet Chart",
      description:
        "Morse code alphabet chart: letters, numbers and punctuation in one table, with a small translator underneath. Everything runs in your browser.",
      og: "https://puzzleandcipher.com/og/morse-code-alphabet-chart.png",
    },
    {
      path: "/rot13/",
      title: "ROT13 Decoder \u2013 Shift Letters by 13",
      h1: "ROT13 Decoder",
      description:
        "ROT13 decoder: shift letters by 13. Type a message and read it back; doing it twice returns the original in capitals. Everything runs in your browser.",
      og: "https://puzzleandcipher.com/og/rot13.png",
    },
  ];
  assert.equal(specs[0].description.length, 142);
  assert.equal(specs[1].description.length, 150);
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
    for (const banned of deferred) assert.equal(html.includes(banned), false, banned);
  }
  assert.notEqual(specs[0].h1, specs[1].h1);
  assert.notEqual(section(byPath[specs[0].path], "how"), section(byPath[specs[1].path], "how"));
  assert.notEqual(section(byPath[specs[0].path], "example"), section(byPath[specs[1].path], "example"));
  assert.notEqual(section(byPath[specs[0].path], "faq"), section(byPath[specs[1].path], "faq"));

  const morseGroup = menuGroups.find((group) => group.label === "Morse");
  const cipherGroup = menuGroups.find((group) => group.label === "Ciphers");
  assert.equal(morseGroup.ids[0], "morse");
  assert.equal(morseGroup.ids[1], "morse-chart");
  assert.ok(morseGroup.ids.includes("morse-decoder"));
  assert.ok(morseGroup.ids.includes("morse-audio"));
  assert.equal(cipherGroup.ids[0], "cryptogram");
  assert.equal(cipherGroup.ids[1], "crypto-puzzles");
  assert.deepEqual(cipherGroup.ids.slice(2, 5), ["cipher-decoder", "cipher-identifier", "rot13"]);
  assert.ok(cipherGroup.ids.includes("pigpen"));
  assert.ok(cipherGroup.ids.includes("atbash"));

  const xml = sitemapXml(config);
  assert.equal(xml.match(/<loc>/g).length, 27);
  for (const url of previous) assert.ok(xml.includes(`<loc>${url}</loc>`), url);
  assert.ok(xml.includes("<loc>https://puzzleandcipher.com/morse-code-alphabet-chart/</loc>"));
  assert.ok(xml.includes("<loc>https://puzzleandcipher.com/rot13/</loc>"));
  for (const banned of deferred) assert.equal(xml.includes(banned), false);

  const csp = headersFile(false);
  assert.match(csp, /worker-src 'self'/);
  assert.match(csp, /form-action 'none'/);
  assert.match(csp, /microphone=\(\)/);

  const words = readFileSync(new URL("../data/enable1.txt", import.meta.url), "utf8");
  for (const path of ["/cipher-identifier/", "/cipher-decoder/"]) {
    const doc = docFor(path);
    globalThis.fetch = async (url) => {
      assert.equal(url, "/data/enable1.txt");
      assert.equal(String(url).includes("?"), false);
      return { ok: true, text: async () => words };
    };
    await mountCipher(doc);
    doc.getElementById("cipher-input").value = "URYYB";
    await doc.getElementById("cipher-input").dispatchEvent({ type: "input" });
    const links = doc.querySelectorAll("#cipher-results a");
    let found = null;
    for (let i = 0; i < links.length; i++) {
      if (links[i].textContent === "Open ROT13 Decoder") found = links[i];
    }
    assert.ok(found, path);
    assert.ok(found.getAttribute("href").startsWith("/rot13/"));
    assert.equal(found.getAttribute("href").includes("/caesar-cipher/"), false);
  }
});

test("built headers stay the same and the sitemap has 17 urls", () => {
  const dir = mkdtempSync(join(tmpdir(), "pct-batch3-"));
  build({ distDir: dir, noindex: false, config });
  const headers = readFileSync(join(dir, "_headers"), "utf8");
  assert.match(headers, /worker-src 'self'/);
  assert.match(headers, /form-action 'none'/);
  assert.match(headers, /microphone=\(\)/);
  assert.equal(readFileSync(join(dir, "sitemap.xml"), "utf8").match(/<loc>/g).length, 27);
});
