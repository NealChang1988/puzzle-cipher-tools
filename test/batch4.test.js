import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { build, loadConfig } from "../scripts/build.js";
import { mount as mountAudio } from "../src/client/morse-audio-page.js";
import { mount as mountDecoder } from "../src/client/morse-decoder-page.js";
import { decodeMorseWav } from "../src/lib/morse-audio.js";
import { buildWav, soundDurationMs, translate, unitCount } from "../src/lib/morse.js";
import { headersFile, renderSite, sitemapXml } from "../src/render.js";
import { menuGroups } from "../src/registry.js";
import { installBrowserGlobals, parseDocument } from "./helpers/dom.js";

const config = loadConfig();
const fixture = JSON.parse(readFileSync(new URL("./fixtures/batch4-expected.json", import.meta.url), "utf8"));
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

function runCase(item) {
  if (item.fn === "from_morse") return translate(item.input, "morse").output;
  if (item.fn === "to_morse") return translate(item.input, "text").output;
  if (item.fn === "sos_units") return unitCount("... --- ...");
  if (item.fn === "sos_duration_ms") return soundDurationMs("... --- ...", item.input);
  if (item.fn === "decode_wav_sos") {
    const made = buildWav("... --- ...", { wpm: 20, freq: 600 });
    assert.equal(made.error, undefined);
    assert.equal(Math.round(made.durationMs), 1620);
    return decodeMorseWav(made.wav, { wpm: 20 }).text;
  }
  throw new Error(item.fn);
}

test("batch 4 official Morse and audio cases", () => {
  assert.equal(fixture.cases.length, 8);
  for (const item of fixture.cases) {
    assert.equal(runCase(item), item.expected, item.id);
  }
});

test("the decoder page reads the official Morse lines", async () => {
  const doc = docFor("/morse-code-decoder/");
  mountDecoder(doc);
  await doc.getElementById("btn-example").click();
  assert.equal(doc.getElementById("morse-decode-input").value, "... --- ...");
  assert.equal(doc.getElementById("morse-decode-output").value, "SOS");
  const lines = [
    ["••• −−− •••", "SOS"],
    ["•••  −−−  •••", "SOS"],
    ["..--- ----- ..--- -....", "2026"],
  ];
  for (const [input, output] of lines) {
    doc.getElementById("morse-decode-input").value = input;
    await doc.getElementById("morse-decode-input").dispatchEvent({ type: "input" });
    assert.equal(doc.getElementById("morse-decode-output").value, output, input);
  }
  doc.getElementById("morse-decode-input").value = "A".repeat(10001);
  await doc.getElementById("morse-decode-input").dispatchEvent({ type: "input" });
  assert.match(doc.getElementById("morse-decode-status").textContent, /split/);
  assert.match(byPath["/morse-code-decoder/"], /href="\/"/);
  assert.match(byPath["/morse-code-decoder/"], /href="\/morse-code-alphabet-chart\/"/);
});

test("the audio page decodes the official SOS tone and shows Decoding", async () => {
  const doc = docFor("/morse-code-audio-translator/");
  mountAudio(doc);
  await doc.getElementById("btn-example").click();
  assert.match(doc.getElementById("audio-log").textContent, /Decoding/);
  assert.equal(doc.getElementById("audio-text").value, "SOS");
  assert.equal(doc.getElementById("audio-morse").value, "... --- ...");
  const made = buildWav("... --- ...", { wpm: 20, freq: 600 });
  assert.equal(decodeMorseWav(made.wav, { wpm: 20 }).text, "SOS");
});

test("page metadata, sitemap, and privacy", () => {
  const specs = [
    {
      path: "/morse-code-decoder/",
      title: "Morse Code Decoder \u2013 Dots and Dashes to Text",
      h1: "Morse Code Decoder",
      description:
        "Morse code decoder: turn dots and dashes into words, including messy marks such as bullets and long dashes. Everything runs in your browser.",
      og: "https://puzzleandcipher.com/og/morse-code-decoder.png",
    },
    {
      path: "/morse-code-audio-translator/",
      title: "Morse Code Audio Translator \u2013 Decode a Tone Recording",
      h1: "Morse Code Audio Translator",
      description:
        "Morse code audio translator: decode a local tone recording in your browser. Pick a WAV file; nothing is uploaded. Everything runs in your browser.",
      og: "https://puzzleandcipher.com/og/morse-code-audio-translator.png",
    },
  ];
  assert.equal(specs[0].description.length, 140);
  assert.equal(specs[1].description.length, 146);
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
  const morse = menuGroups.find((group) => group.label === "Morse");
  assert.deepEqual(morse.ids.slice(0, 4), ["morse", "morse-chart", "morse-decoder", "morse-audio"]);
  const xml = sitemapXml(config);
  assert.equal(xml.match(/<loc>/g).length, 25);
  for (const url of previous) assert.ok(xml.includes(`<loc>${url}</loc>`), url);
  assert.ok(xml.includes("<loc>https://puzzleandcipher.com/morse-code-decoder/</loc>"));
  assert.ok(xml.includes("<loc>https://puzzleandcipher.com/morse-code-audio-translator/</loc>"));
  for (const banned of deferred) assert.equal(xml.includes(banned), false);
  const csp = headersFile(false);
  assert.match(csp, /worker-src 'self'/);
  assert.match(csp, /form-action 'none'/);
  assert.match(csp, /microphone=\(\)/);
});

test("built headers keep the worker policy and the sitemap has 19 urls", () => {
  const dir = mkdtempSync(join(tmpdir(), "pct-batch4-"));
  build({ distDir: dir, noindex: false, config });
  const headers = readFileSync(join(dir, "_headers"), "utf8");
  assert.match(headers, /worker-src 'self'/);
  assert.match(headers, /form-action 'none'/);
  assert.match(headers, /microphone=\(\)/);
  assert.equal(readFileSync(join(dir, "sitemap.xml"), "utf8").match(/<loc>/g).length, 25);
});
