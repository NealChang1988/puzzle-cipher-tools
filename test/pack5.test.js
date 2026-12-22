import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { build, loadConfig } from "../scripts/build.js";
import { headersFile, renderSite } from "../src/render.js";
import { menuGroups, tools } from "../src/registry.js";
import { prepare, applyFields, DEFAULTS } from "../src/client/boot.js";
import { installBrowserGlobals, parseDocument } from "./helpers/dom.js";

const config = loadConfig();
const pages = renderSite(config, { noindex: false, ga4Id: "" });
const byPath = Object.fromEntries(pages.map((page) => [page.path, page.html]));
const ANAGRAM_TITLE = "Anagram Generator & Maker – Turn a Name or Phrase Into Real Words";
const ANAGRAM_DESCRIPTION =
  "Free anagram generator and anagram maker: rearrange a name or phrase into real English words using every letter. Find 2- or 3-word anagram phrases instantly in your browser.";
const CRYPTO_TITLE = "Cryptogram Solver – Crack Cryptoquotes & Cryptoquips Free";
const CRYPTO_DESCRIPTION =
  "Free cryptogram solver for cryptoquotes, cryptoquips and letter-substitution puzzles. Paste the coded text, add any letters you know, and solve it in your browser.";

function meta(html, key) {
  const match = html.match(new RegExp(`<meta ${key} content="([^"]*)"`));
  assert.ok(match, key);
  return match[1].replace(/&amp;/g, "&");
}

test("every tool page has take-away and recommend groups with a plain tool URL", () => {
  for (const tool of tools) {
    const html = byPath[tool.path];
    assert.match(html, /<h2>Take this puzzle<\/h2>/, tool.path);
    assert.match(html, /<h2>Recommend this tool<\/h2>/, tool.path);
    assert.match(html, /Copy puzzle link/, tool.path);
    assert.match(html, /Clear &amp; start over/, tool.path);
    assert.match(html, /Reset defaults/, tool.path);
    assert.match(html, /Saved on this device automatically, so you don't have to retype next time\./, tool.path);
    const wa = html.match(/id="share-whatsapp" href="([^"]+)"/);
    const x = html.match(/id="share-x" href="([^"]+)"/);
    assert.ok(wa && x, tool.path);
    const page = "https://puzzleandcipher.com" + tool.path;
    const waText = new URL(wa[1].replace(/&amp;/g, "&")).searchParams.get("text");
    const tweet = new URL(x[1].replace(/&amp;/g, "&"));
    assert.equal(tweet.searchParams.get("url"), page, tool.path);
    assert.ok(waText.startsWith(page), tool.path);
    assert.equal(waText.includes("#"), false, tool.path);
    assert.equal(tweet.searchParams.get("url").includes("#"), false, tool.path);
    assert.equal(tweet.searchParams.get("url").includes("?"), false, tool.path);
    assert.match(html, /id="share-discord"/, tool.path);
    assert.match(html, /id="share-copy-tool"/, tool.path);
    assert.match(html, /id="share-native" hidden/, tool.path);
    assert.match(html, new RegExp(`property="og:image" content="https://puzzleandcipher.com${tool.og}"`));
  }
});

test("homepage lists featured tools and every tool, and each tool page links 3 to 5 related tools", () => {
  const home = byPath["/"];
  const popular = home.slice(home.indexOf('class="cards popular-tools"'), home.indexOf("<h2>All tools</h2>"));
  const featured = [...popular.matchAll(/<a href="[^"]+">([^<]+)<\/a>/g)].map((match) => match[1]);
  assert.ok(featured.length >= 4 && featured.length <= 6, featured.join(","));
  for (const group of menuGroups) {
    assert.match(home, new RegExp(`<h3>${group.label}</h3>`));
    for (const id of group.ids) {
      const tool = tools.find((item) => item.id === id);
      assert.match(home, new RegExp(`<a href="${tool.path.replace(/[?]/g, "\\?")}"`));
    }
  }
  assert.match(home, /placeholder="Search tools"/);
  assert.match(home, /id="header-search"/);
  assert.match(home, /id="menu-search"/);
  for (const tool of tools) {
    const html = byPath[tool.path];
    const block = html.slice(html.indexOf('<section class="related">'), html.indexOf("</section>", html.indexOf('<section class="related">')) + 10);
    const links = [...block.matchAll(/<a href="([^"]+)">/g)].map((match) => match[1]);
    assert.ok(links.length >= 3 && links.length <= 5, `${tool.path} ${links.length}`);
    assert.equal(links.includes(tool.path), false, tool.path);
  }
});

test("anagram generator and cryptogram solver use the requested wording", () => {
  const anagram = byPath["/anagram-generator/"];
  assert.equal(anagram.match(/<title>([^<]*)<\/title>/)[1].replace(/&amp;/g, "&"), ANAGRAM_TITLE);
  assert.equal(meta(anagram, 'name="description"'), ANAGRAM_DESCRIPTION);
  assert.equal(meta(anagram, 'property="og:description"'), ANAGRAM_DESCRIPTION);
  assert.equal(meta(anagram, 'name="twitter:description"'), ANAGRAM_DESCRIPTION);
  assert.equal(anagram.match(/<h1>([^<]*)<\/h1>/)[1], "Anagram Generator");
  assert.match(anagram, /<p class="lede">[^<]*anagram maker[^<]*<\/p>/);

  const crypto = byPath["/cryptogram-solver/"];
  assert.equal(crypto.match(/<title>([^<]*)<\/title>/)[1].replace(/&amp;/g, "&"), CRYPTO_TITLE);
  assert.equal(meta(crypto, 'name="description"'), CRYPTO_DESCRIPTION);
  assert.equal(meta(crypto, 'property="og:description"'), CRYPTO_DESCRIPTION);
  assert.match(crypto, /<summary>How do you solve a cryptogram\?<\/summary>/);
  assert.match(crypto, /<summary>How can I solve a cryptoquote puzzle\?<\/summary>/);
  assert.match(crypto, /The text stays in your browser\./);
  assert.match(crypto, /paste it into this page and solve it here\./);
});

test("JSON-LD matches the visible page and privacy mentions analytics cookies", () => {
  for (const tool of tools) {
    const html = byPath[tool.path];
    const raw = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert.ok(raw, tool.path);
    const data = JSON.parse(raw[1]);
    const types = data["@graph"].map((node) => node["@type"]);
    assert.ok(types.includes("WebApplication"), tool.path);
    assert.ok(types.includes("BreadcrumbList"), tool.path);
    const app = data["@graph"].find((node) => node["@type"] === "WebApplication");
    assert.equal(app.name, tool.h1);
    assert.equal(app.offers.price, "0");
    assert.equal(app.applicationCategory, "UtilitiesApplication");
    const crumbs = data["@graph"].find((node) => node["@type"] === "BreadcrumbList");
    assert.equal(crumbs.itemListElement[0].name, "Morse Code Translator");
    assert.equal(crumbs.itemListElement[0].item, "https://puzzleandcipher.com/");
    if (html.includes('<section class="faq">')) {
      const faq = data["@graph"].find((node) => node["@type"] === "FAQPage");
      assert.ok(faq, tool.path);
      const visible = html.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
      for (const entity of faq.mainEntity) {
        assert.ok(visible.includes(`<summary>${entity.name}</summary>`), tool.path + " " + entity.name);
        assert.ok(visible.includes(entity.acceptedAnswer.text.slice(0, 40)), tool.path + " " + entity.name);
      }
    }
  }
  const privacy = byPath["/privacy/"];
  assert.match(privacy, /Google Analytics 4/);
  assert.match(privacy, /cookies/);
  assert.match(privacy, /local storage/);
  assert.match(privacy, /alan\.chang198807@gmail\.com/);
  assert.equal(privacy.includes("no analytics"), false);
});

test("GA4 is external, optional, and the headers allow it without unsafe-inline", () => {
  const plain = renderSite(config, { noindex: false, ga4Id: "" })[0].html;
  assert.equal(plain.includes("googletagmanager"), false);
  assert.equal(plain.includes("/js/ga4.js"), false);
  const tagged = renderSite(config, { noindex: false, ga4Id: "G-M1T2K264E0" }).find((page) => page.path === "/").html;
  assert.match(tagged, /<script src="\/js\/ga4\.js"><\/script>/);
  assert.match(tagged, /src="https:\/\/www\.googletagmanager\.com\/gtag\/js\?id=G-M1T2K264E0"/);
  assert.equal(tagged.includes("gtag("), false);
  const headers = headersFile(false);
  assert.match(headers, /Referrer-Policy: strict-origin/);
  assert.equal(headers.includes("unsafe-inline"), false);
  assert.match(headers, /script-src 'self' https:\/\/www\.googletagmanager\.com/);
  assert.match(headers, /https:\/\/www\.google-analytics\.com/);
  assert.match(headers, /https:\/\/\*\.analytics\.google\.com/);
  const ga = readFileSync(new URL("../src/client/ga4.js", import.meta.url), "utf8");
  assert.match(ga, /allow_google_signals: false/);
  assert.match(ga, /allow_ad_personalization_signals: false/);
  assert.match(ga, /page_location/);
  assert.match(ga, /page_referrer/);
  assert.equal(ga.includes("unsafe-inline"), false);
});

test("manifest is linked and the source does not prompt to install", () => {
  for (const page of pages) assert.match(page.html, /<link rel="manifest" href="\/manifest\.webmanifest">/);
  function walk(dir, hit) {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path, hit);
      else if (/\.(js|mjs|css)$/.test(name)) hit.push(path);
    }
  }
  const root = new URL("..", import.meta.url).pathname;
  const files = [];
  walk(join(root, "src"), files);
  walk(join(root, "scripts"), files);
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    assert.equal(text.includes("beforeinstallprompt"), false, file);
  }
});

test("a built preview omits GA and a production id writes the external config", () => {
  const preview = build({
    distDir: join("/tmp", `pct-pack5-preview-${process.pid}`),
    noindex: true,
    config,
    ga4Id: "",
  });
  const home = readFileSync(join(preview, "index.html"), "utf8");
  assert.match(home, /noindex/);
  assert.equal(home.includes("/js/ga4.js"), false);
  assert.match(readFileSync(join(preview, "robots.txt"), "utf8"), /Disallow: \//);
  const prod = build({
    distDir: join("/tmp", `pct-pack5-prod-${process.pid}`),
    noindex: false,
    config,
    ga4Id: "G-M1T2K264E0",
  });
  const ga = readFileSync(join(prod, "js", "ga4.js"), "utf8");
  assert.match(ga, /G-M1T2K264E0/);
  assert.equal(ga.includes("__GA4_ID__"), false);
  assert.match(ga, /allow_google_signals: false/);
  const manifest = JSON.parse(readFileSync(join(prod, "manifest.webmanifest"), "utf8"));
  assert.equal(manifest.name, "Puzzle & Cipher Tools");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.start_url, "/");
  assert.equal(statSync(join(prod, "icons", "icon-192.png")).size > 32, true);
  assert.equal(statSync(join(prod, "icons", "icon-512.png")).size > 32, true);
  assert.equal(statSync(join(prod, "icons", "icon-512-maskable.png")).size > 32, true);
  assert.match(readFileSync(join(prod, "robots.txt"), "utf8"), /Allow: \//);
  assert.equal(readFileSync(join(prod, "_headers"), "utf8").includes("X-Robots-Tag"), false);
});

test("saved inputs come back, a cleared visit stays empty, and reset restores the example", () => {
  const memory = {
    map: new Map(),
    getItem(key) {
      return this.map.has(key) ? this.map.get(key) : null;
    },
    setItem(key, value) {
      this.map.set(key, String(value));
    },
    removeItem(key) {
      this.map.delete(key);
    },
  };
  globalThis.localStorage = memory;
  const doc = parseDocument(byPath["/"]);
  installBrowserGlobals(doc, { origin: "https://puzzleandcipher.com", pathname: "/", search: "", hash: "" });
  doc.body.dataset.tool = "morse";
  doc.body.dataset.share = "native";
  prepare(doc, "morse");
  assert.equal(doc.getElementById("morse-input").value, "SOS");
  doc.getElementById("morse-input").value = "HELLO";
  memory.setItem("pct:morse", JSON.stringify({ values: { "morse-input": "HELLO" } }));
  const again = parseDocument(byPath["/"]);
  installBrowserGlobals(again, { origin: "https://puzzleandcipher.com", pathname: "/", search: "", hash: "" });
  prepare(again, "morse");
  assert.equal(again.getElementById("morse-input").value, "HELLO");
  memory.setItem("pct:morse", JSON.stringify({ cleared: true }));
  const cleared = parseDocument(byPath["/"]);
  installBrowserGlobals(cleared, { origin: "https://puzzleandcipher.com", pathname: "/", search: "", hash: "" });
  prepare(cleared, "morse");
  assert.equal(cleared.getElementById("morse-input").value, "");
  applyFields(cleared, DEFAULTS.morse);
  assert.equal(cleared.getElementById("morse-input").value, "SOS");
  const hashed = parseDocument(byPath["/"]);
  installBrowserGlobals(hashed, {
    origin: "https://puzzleandcipher.com",
    pathname: "/",
    search: "",
    hash: "#m=NO",
  });
  prepare(hashed, "morse");
  assert.equal(hashed.documentElement.dataset.pctState, "hash");
  assert.notEqual(hashed.getElementById("morse-input").value, "HELLO");
});
