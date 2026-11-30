import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { build } from "../scripts/build.js";
import { loadConfig } from "../scripts/build.js";
import { mount } from "../src/client/cipher-page.js";
import {
  TOO_LONG,
  a1z26Decode,
  a1z26Encode,
  atbash,
  baconDecode,
  baconEncode,
  breakCaesar,
  caesar,
  identify,
  pigpenIds,
  polybiusDecode,
  polybiusEncode,
  railFenceDecode,
  railFenceEncode,
  rot13,
} from "../src/lib/ciphers.js";
import { headersFile, renderSite, sitemapXml } from "../src/render.js";
import { menuGroups, tools } from "../src/registry.js";
import { installBrowserGlobals, parseDocument } from "./helpers/dom.js";

const config = loadConfig();
const fixture = JSON.parse(readFileSync(new URL("./fixtures/batch1-expected.json", import.meta.url), "utf8"));
const words = new Set();
for (const line of readFileSync(new URL("../data/enable1.txt", import.meta.url), "utf8").split("\n")) {
  const word = line.replace(/^\uFEFF/, "").trim().toLowerCase();
  if (word) words.add(word);
}
const pages = renderSite(config, { noindex: false });
const byPath = Object.fromEntries(pages.map((page) => [page.path, page.html]));
const deferred = ["/vigenere-cipher/", "/playfair-cipher/", "/tap-code/", "/affine-cipher/"];
const originalUrls = [
  "https://puzzleandcipher.com/",
  "https://puzzleandcipher.com/anagram-solver/",
  "https://puzzleandcipher.com/unscramble-words/",
  "https://puzzleandcipher.com/sudoku-solver/",
  "https://puzzleandcipher.com/maze-generator/",
  "https://puzzleandcipher.com/wingdings-translator/",
  "https://puzzleandcipher.com/word-search-generator/",
  "https://puzzleandcipher.com/cryptogram-solver/",
  "https://puzzleandcipher.com/crossword-solver/",
  "https://puzzleandcipher.com/about/",
  "https://puzzleandcipher.com/privacy/",
  "https://puzzleandcipher.com/credits/",
];

function runCase(item) {
  if (item.op === "caesar") return caesar(item.input, item.shift);
  if (item.op === "rot13") return rot13(item.input);
  if (item.op === "rot13-twice") return rot13(rot13(item.input));
  if (item.op === "atbash") return atbash(item.input);
  if (item.op === "atbash-twice") return atbash(atbash(item.input));
  if (item.op === "rail-encode") return railFenceEncode(item.input, item.rails).output;
  if (item.op === "rail-decode") return railFenceDecode(item.input, item.rails).output;
  if (item.op === "bacon-encode") return baconEncode(item.input, item.alphabet).output;
  if (item.op === "bacon-decode") return baconDecode(item.input, item.alphabet).output;
  if (item.op === "polybius-encode") return polybiusEncode(item.input).output;
  if (item.op === "polybius-decode") return polybiusDecode(item.input).output;
  if (item.op === "a1z26-encode") return a1z26Encode(item.input).output;
  if (item.op === "a1z26-decode") return a1z26Decode(item.input).output;
  if (item.op === "pigpen") return pigpenIds(item.input);
  if (item.op === "break") return breakCaesar(item.input, words, { includeZero: item.includeZero !== false });
  if (item.op === "identify") return identify(item.input, words);
  if (item.op === "limit") return identify("A".repeat(item.length), words);
  throw new Error("unknown op " + item.op);
}

test("batch 1 cipher fixture covers every case", () => {
  assert.equal(fixture.cases.length, 51);
  for (const item of fixture.cases) {
    const result = runCase(item);
    if (item.op === "pigpen") {
      assert.deepEqual(result, item.ids, item.name);
    } else if (item.op === "break") {
      assert.equal(result.shift, item.shift, item.name);
      assert.equal(result.score, item.score, item.name);
      if (item.plain) assert.equal(result.plain, item.plain, item.name);
    } else if (item.op === "limit") {
      assert.equal(result.ok, item.ok, item.name);
      if (!item.ok) {
        assert.equal(result.error, TOO_LONG);
        assert.deepEqual(result.types, []);
      } else {
        assert.equal(result.error, null);
      }
    } else if (item.op === "identify") {
      assert.deepEqual(result.types, item.types, item.name);
      assert.deepEqual(result.plain_by_type, item.plain_by_type, item.name);
      if ("first" in item) assert.equal(result.first, item.first, item.name);
      if (item.links) {
        for (const type of Object.keys(item.links)) {
          assert.equal(result.links[type], item.links[type], item.name + " " + type);
        }
      }
      for (const type of item.forbidden || []) {
        assert.equal(result.types.includes(type), false, item.name + " forbids " + type);
      }
      for (const type of result.types) {
        const link = result.links[type];
        if (type === "morse") assert.equal(link, "/");
        else if (type === "rot13") assert.equal(link, "/rot13/");
        else if (type === "atbash") assert.equal(link, "/atbash-cipher/");
        else assert.equal(link, null, type);
        if (link) {
          for (const banned of deferred) assert.equal(String(link).includes(banned), false);
        }
      }
      if (item.shift != null) {
        const guess = result.guesses.find((entry) => entry.type === "caesar" || entry.type === "rot13");
        assert.equal(guess.shift, item.shift, item.name);
        assert.equal(guess.score, item.score, item.name);
      }
    } else {
      assert.equal(result, item.output, item.name);
    }
  }
});

test("the library does not implement the deferred ciphers", async () => {
  const lib = await import("../src/lib/ciphers.js");
  for (const name of ["vigenere", "playfair", "affine", "tapCodeEncode", "tapCodeDecode"]) {
    assert.equal(lib[name], undefined, name);
  }
});

function section(html, className) {
  const start = html.indexOf(`class="${className}"`);
  assert.ok(start > 0, className);
  const end = html.indexOf("</section>", start);
  return html.slice(start, end);
}

function meta(html, key) {
  const match = html.match(new RegExp(`<meta ${key} content="([^"]*)"`));
  assert.ok(match, key);
  return match[1];
}

function pageDoc(path, hash = "") {
  const doc = parseDocument(byPath[path]);
  installBrowserGlobals(doc, {
    origin: config.canonicalOrigin,
    pathname: path,
    search: "",
    hash,
  });
  globalThis.fetch = async (url) => {
    assert.equal(url, "/data/enable1.txt");
    assert.equal(String(url).includes("?"), false);
    const lines = [];
    for (const word of words) lines.push(word);
    return { ok: true, text: async () => lines.join("\n") };
  };
  return doc;
}

const official = [
  ["KHOOR ZRUOG", ["Caesar", "HELLO WORLD", "shift 3"]],
  ["URYYB", ["ROT13", "HELLO"]],
  ["SVOOL", ["Atbash", "HELLO"]],
  ["8-5-12-12-15", ["A1Z26", "HELLO", "Polybius", "BBE"]],
  ["... --- ...", ["Morse", "SOS", "Open Morse Code Translator"]],
  ["aabbb aabaa ababa ababa abbab", ["Bacon", "HELLO"]],
];

test("cipher pages show the six official readings", async () => {
  for (const path of ["/cipher-identifier/", "/cipher-decoder/"]) {
    const doc = pageDoc(path);
    await mount(doc);
    for (const [input, parts] of official) {
      doc.getElementById("cipher-input").value = input;
      await doc.getElementById("cipher-input").dispatchEvent({ type: "input" });
      const text = doc.getElementById("cipher-results").textContent;
      for (const part of parts) assert.ok(text.includes(part), `${path} ${input} missing ${part}`);
      if (input === "... --- ...") {
        const link = doc.querySelector("#cipher-results a");
        assert.equal(link.textContent, "Open Morse Code Translator");
        assert.ok(link.getAttribute("href").startsWith("/#m="));
        assert.equal(link.getAttribute("href").includes("?"), false);
      }
    }
    for (const banned of deferred) {
      assert.equal(doc.getElementById("cipher-results").textContent.includes(banned), false);
      const anchors = doc.querySelectorAll("a");
      for (const anchor of anchors) assert.equal((anchor.getAttribute("href") || "").includes(banned), false);
    }
  }
});

test("try example, share link, and the length limit", async () => {
  const identifier = pageDoc("/cipher-identifier/");
  await mount(identifier);
  await identifier.getElementById("btn-example").click();
  const idText = identifier.getElementById("cipher-results").textContent;
  assert.ok(idText.includes("Caesar"));
  assert.ok(idText.includes("shift 3"));
  assert.ok(idText.includes("HELLO WORLD"));
  assert.equal(identifier.getElementById("btn-example").querySelector(".btn-label").textContent, "Try example");
  await identifier.getElementById("btn-copy").click();
  assert.match(globalThis.navigator.clipboard.written, /HELLO WORLD/);
  await identifier.getElementById("btn-share").click();
  const shared = globalThis.navigator.clipboard.written;
  assert.ok(shared.startsWith("https://puzzleandcipher.com/cipher-identifier/#m="));
  assert.equal(shared.includes("?"), false);
  assert.ok(decodeURIComponent(shared.split("#m=")[1]).includes("KHOOR ZRUOG"));

  const decoder = pageDoc("/cipher-decoder/");
  await mount(decoder);
  await decoder.getElementById("btn-example").click();
  const decText = decoder.getElementById("cipher-results").textContent;
  assert.ok(decText.includes("Morse"));
  assert.ok(decText.includes("SOS"));
  assert.ok(decText.includes("Open Morse Code Translator"));
  assert.ok(decText.includes("Best match"));

  const hashed = pageDoc("/cipher-decoder/", "#m=" + encodeURIComponent("URYYB"));
  await mount(hashed);
  assert.equal(hashed.getElementById("cipher-input").value, "URYYB");
  assert.ok(hashed.getElementById("cipher-results").textContent.includes("HELLO"));

  for (const path of ["/cipher-identifier/", "/cipher-decoder/"]) {
    const doc = pageDoc(path);
    await mount(doc);
    doc.getElementById("cipher-input").value = "A".repeat(10001);
    await doc.getElementById("cipher-input").dispatchEvent({ type: "input" });
    assert.match(doc.getElementById("cipher-results").textContent, /split into parts under 10,000/);
    doc.getElementById("cipher-input").value = "A".repeat(10000);
    await doc.getElementById("cipher-input").dispatchEvent({ type: "input" });
    assert.equal(/split into parts/.test(doc.getElementById("cipher-results").textContent), false);
  }
});

test("cipher page metadata, sitemap, and privacy copy", () => {
  const specs = [
    {
      path: "/cipher-identifier/",
      title: "Cipher Identifier \u2013 Guess Which Cipher It Might Be",
      h1: "Cipher Identifier",
      description:
        "Cipher identifier: guess whether a message is Morse, Caesar, ROT13, Atbash, Bacon, or letter-to-number, then read it. Everything runs in your browser.",
      og: "https://puzzleandcipher.com/og/cipher-identifier.png",
    },
    {
      path: "/cipher-decoder/",
      title: "Cipher Decoder \u2013 Try the Classic Ciphers on This Site",
      h1: "Cipher Decoder",
      description:
        "Cipher decoder: try the classic ciphers on this site (Caesar, ROT13, Atbash, Morse, Bacon, and letter-to-number) on a message. Everything runs in your browser.",
      og: "https://puzzleandcipher.com/og/cipher-decoder.png",
    },
  ];
  assert.equal(specs[0].description.length, 150);
  assert.equal(specs[1].description.length, 159);
  for (const spec of specs) {
    const html = byPath[spec.path];
    assert.match(html, new RegExp(`<title>${spec.title}</title>`));
    assert.match(html, new RegExp(`<h1>${spec.h1}</h1>`));
    assert.ok(spec.path.endsWith("/"));
    assert.match(html, new RegExp(`<link rel="canonical" href="https://puzzleandcipher.com${spec.path}">`));
    assert.equal(meta(html, 'name="description"'), spec.description);
    assert.equal(meta(html, 'property="og:title"'), spec.title);
    assert.equal(meta(html, 'property="og:description"'), spec.description);
    assert.equal(meta(html, 'property="og:image"'), spec.og);
    assert.match(html, /<link rel="icon" href="\/favicon.svg"/);
    assert.match(html, /Everything runs in your browser; nothing you type is uploaded\./);
    assert.match(html, /mailto:alan\.chang198807@gmail\.com/);
    assert.match(html, /Up to 10,000 characters at a time\./);
    const how = section(html, "how");
    assert.equal(how.split("<li>").length - 1, 3);
    assert.match(how, /Your message/);
    assert.match(how, /Copy/);
    assert.match(how, /Open Morse Code Translator/);
    assert.match(section(html, "example"), /<h2>Example<\/h2>/);
    assert.match(section(html, "faq"), /<h2>FAQ<\/h2>/);
    assert.equal(html.includes("<form"), false);
    for (const banned of deferred) assert.equal(html.includes(banned), false, banned);
  }
  const idHtml = byPath["/cipher-identifier/"];
  const decHtml = byPath["/cipher-decoder/"];
  assert.notEqual(idHtml.match(/<h1>[^<]+<\/h1>/)[0], decHtml.match(/<h1>[^<]+<\/h1>/)[0]);
  assert.notEqual(idHtml.match(/<title>[^<]+<\/title>/)[0], decHtml.match(/<title>[^<]+<\/title>/)[0]);
  const idLede = idHtml.slice(idHtml.indexOf('<p class="lede">'), idHtml.indexOf("</p>", idHtml.indexOf('<p class="lede">')));
  const decLede = decHtml.slice(decHtml.indexOf('<p class="lede">'), decHtml.indexOf("</p>", decHtml.indexOf('<p class="lede">')));
  assert.notEqual(idLede, decLede);
  assert.notEqual(section(idHtml, "how"), section(decHtml, "how"));
  assert.notEqual(section(idHtml, "example"), section(decHtml, "example"));
  assert.notEqual(section(idHtml, "faq"), section(decHtml, "faq"));
  assert.match(section(idHtml, "example"), /KHOOR ZRUOG/);
  assert.match(section(decHtml, "example"), /Morse/);
  assert.match(idHtml, /href="\/cipher-decoder\/"/);
  assert.match(idHtml, /href="\/"/);
  assert.match(idHtml, /href="\/cryptogram-solver\/"/);
  assert.match(decHtml, /href="\/cipher-identifier\/"/);

  const xml = sitemapXml(config);
  const locs = xml.match(/<loc>[^<]+<\/loc>/g);
  assert.equal(locs.length, 35);
  for (const url of originalUrls) assert.ok(xml.includes(`<loc>${url}</loc>`), url);
  assert.ok(xml.includes("<loc>https://puzzleandcipher.com/cipher-decoder/</loc>"));
  assert.ok(xml.includes("<loc>https://puzzleandcipher.com/cipher-identifier/</loc>"));
  for (const banned of deferred) assert.equal(xml.includes(banned), false);

  const grouped = new Set();
  for (const group of menuGroups) {
    for (const id of group.ids) {
      assert.equal(grouped.has(id), false, id);
      grouped.add(id);
    }
  }
  for (const tool of tools) assert.equal(grouped.has(tool.id), true, tool.id);

  const csp = headersFile(false);
  assert.match(csp, /worker-src 'self'/);
  assert.equal(csp.includes("worker-src 'none'"), false);
  assert.match(csp, /form-action 'none'/);
  assert.match(csp, /microphone=\(\)/);
});

test("built _headers allows a same-origin worker and still blocks forms", () => {
  const dir = mkdtempSync(join(tmpdir(), "pct-ciphers-"));
  build({ distDir: dir, noindex: false, config });
  const headers = readFileSync(join(dir, "_headers"), "utf8");
  assert.match(headers, /worker-src 'self'/);
  assert.equal(headers.includes("worker-src 'none'"), false);
  assert.match(headers, /form-action 'none'/);
  assert.match(headers, /microphone=\(\)/);
  assert.equal(headers.includes("X-Robots-Tag"), false);
  const sitemap = readFileSync(join(dir, "sitemap.xml"), "utf8");
  assert.equal(sitemap.match(/<loc>/g).length, 35);
});
