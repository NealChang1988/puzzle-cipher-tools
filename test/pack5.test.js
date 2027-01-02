import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { build, loadConfig } from "../scripts/build.js";
import { headersFile, renderSite } from "../src/render.js";
import { menuGroups, tools } from "../src/registry.js";
import { prepare, applyFields, DEFAULTS, canonicalPageUrl, filterMenu, resetTool } from "../src/client/boot.js";
import { mount as mountCrossword } from "../src/client/crossword-page.js";
import { mount as mountPuzzles } from "../src/client/cryptogram-puzzles-page.js";
import { mount as mountWordSearch } from "../src/client/wordsearch-page.js";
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

const NEW_PATHS = new Set([
  "/scytale-cipher/",
  "/zebra-puzzle/",
  "/semaphore-flag/",
  "/book-cipher/",
  "/cipher-wheel/",
  "/cuneiform-translator/",
  "/math-cage-solver/",
  "/nonogram-maker/",
]);

test("every tool page has take-away and recommend groups with a plain tool URL", () => {
  for (const tool of tools) {
    const html = byPath[tool.path];
    if (NEW_PATHS.has(tool.path)) {
      assert.match(html, /<h2>Take it with you<\/h2>/, tool.path);
      assert.match(html, /<h2>Share this tool<\/h2>/, tool.path);
      assert.match(html, /Copy tool URL/, tool.path);
      assert.match(html, /Clear and start over/, tool.path);
      if (tool.path === "/book-cipher/") assert.match(html, /stay on this page only/, tool.path);
      else assert.match(html, /Your settings are saved on this device\./, tool.path);
    } else {
      assert.match(html, /<h2>Take this puzzle<\/h2>/, tool.path);
      assert.match(html, /<h2>Recommend this tool<\/h2>/, tool.path);
      assert.match(html, /Copy puzzle link/, tool.path);
      assert.match(html, /Clear &amp; start over/, tool.path);
      assert.match(html, /Saved on this device automatically, so you don't have to retype next time\./, tool.path);
    }
    assert.match(html, /Reset defaults/, tool.path);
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
    assert.equal(crumbs.itemListElement[0].name, "Home");
    if (tool.path === "/") assert.equal(crumbs.itemListElement[1].name, "Morse Code Translator");
    else assert.equal(crumbs.itemListElement[1].name, tool.h1);
    assert.equal(crumbs.itemListElement[0].item, "https://puzzleandcipher.com/");
    assert.equal(types.includes("FAQPage"), false, tool.path);
    assert.equal(types.includes("HowTo"), false, tool.path);
    if (html.includes('<section class="faq">')) {
      assert.match(html, /<section class="faq"><h2>FAQ<\/h2>/, tool.path);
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
  assert.match(tagged, /src="https:\/\/www\.googletagmanager\.com\/gtag\/js"/);
  assert.equal(tagged.includes("gtag/js?id="), false);
  assert.equal(tagged.includes("gtag("), false);
  const headers = headersFile(false);
  assert.match(headers, /Referrer-Policy: strict-origin/);
  assert.equal(headers.includes("unsafe-inline"), false);
  assert.match(headers, /script-src 'self' https:\/\/www\.googletagmanager\.com/);
  assert.match(headers, /https:\/\/www\.google-analytics\.com/);
  assert.match(headers, /https:\/\/\*\.analytics\.google\.com/);
  const ga = readFileSync(new URL("../src/client/ga4.js", import.meta.url), "utf8");
  assert.match(ga, /gtag\("set"/);
  assert.match(ga, /allow_google_signals: false/);
  assert.match(ga, /allow_ad_personalization_signals: false/);
  assert.match(ga, /send_page_view: true/);
  assert.equal(ga.includes('gtag("event", "page_view"'), false);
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
  assert.match(ga, /send_page_view: true/);
  assert.equal(ga.includes('gtag("event", "page_view"'), false);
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

  memory.setItem("pct:morse-practice", JSON.stringify({ cleared: true }));
  const practice = parseDocument(byPath["/morse-code-practice/"]);
  installBrowserGlobals(practice, {
    origin: "https://puzzleandcipher.com",
    pathname: "/morse-code-practice/",
    search: "",
    hash: "",
  });
  practice.getElementById("practice-wpm").value = "";
  prepare(practice, "morse-practice");
  assert.equal(practice.getElementById("practice-wpm").value, "20");

  memory.setItem("pct:cryptogram", JSON.stringify({ cleared: true }));
  const crypto = parseDocument(byPath["/cryptogram-solver/"]);
  installBrowserGlobals(crypto, {
    origin: "https://puzzleandcipher.com",
    pathname: "/cryptogram-solver/",
    search: "",
    hash: "",
  });
  crypto.getElementById("crypto-self").checked = false;
  prepare(crypto, "cryptogram");
  assert.equal(crypto.getElementById("crypto-self").checked, true);
});

test("results sit above the share groups and info pages have JSON-LD", () => {
  for (const path of ["/anagram-generator/", "/anagram-solver/", "/unscramble-words/", "/crossword-solver/"]) {
    const html = byPath[path];
    const findAt = html.indexOf('id="btn-find"');
    const resultAt = html.search(/id="(?:anagram-results|letters-results|cross-results)"/);
    const takeAt = html.indexOf("Take this puzzle");
    assert.ok(findAt > 0 && resultAt > findAt && takeAt > resultAt, path);
  }
  for (const path of ["/about/", "/privacy/", "/credits/"]) {
    const html = byPath[path];
    const data = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const types = data["@graph"].map((node) => node["@type"]);
    assert.ok(types.includes("WebPage"), path);
    assert.ok(types.includes("BreadcrumbList"), path);
  }
  const credits = JSON.parse(byPath["/credits/"].match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const creditsApp = credits["@graph"].find((node) => node["@type"] === "WebApplication");
  const creditsPage = credits["@graph"].find((node) => node["@type"] === "WebPage");
  assert.equal(creditsApp["@id"], "https://puzzleandcipher.com/#app");
  assert.equal(creditsApp.name, "Puzzle & Cipher Tools");
  assert.equal(creditsApp.url, "https://puzzleandcipher.com/");
  assert.equal(creditsApp.applicationCategory, "GameApplication");
  assert.equal(creditsApp.operatingSystem, "Any");
  assert.deepEqual(creditsPage.about, { "@id": "https://puzzleandcipher.com/#app" });
  const css = readFileSync(new URL("../src/site.css", import.meta.url), "utf8");
  assert.match(css, /#killer-solution,\s*\.fine \{[^}]*word-break: break-all/);
  const home = JSON.parse(byPath["/"].match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const names = home["@graph"].find((node) => node["@type"] === "BreadcrumbList").itemListElement.map((item) => item.name);
  assert.deepEqual(names, ["Home", "Morse Code Translator"]);
  assert.match(css, /\.example pre \{[^}]*font: 16px/);
  assert.match(css, /\.legal \{[^}]*overflow-wrap: anywhere/);
  assert.match(css, /\.nums \.btn \{[^}]*min-height: 44px/);
});

test("recommend actions use the canonical origin and menu search hides misses", () => {
  const doc = parseDocument(byPath["/rot13/"]);
  installBrowserGlobals(doc, {
    origin: "https://puzzle-cipher-tools-preview.nealchang1988.workers.dev",
    pathname: "/rot13/",
    search: "",
    hash: "",
  });
  assert.equal(canonicalPageUrl(doc), "https://puzzleandcipher.com/rot13/");
  const list = JSON.parse(doc.getElementById("tool-index").textContent);
  filterMenu(doc, list, "caesar");
  const visible = [...doc.querySelectorAll(".tool-menu .menu-group a")].filter((link) => !link.hidden).map((link) => link.textContent);
  assert.ok(visible.includes("Caesar Cipher"));
  assert.equal(visible.includes("Morse Code Translator"), false);
  const hiddenGroups = [...doc.querySelectorAll(".tool-menu .menu-group")].filter((group) => group.hidden);
  assert.ok(hiddenGroups.length >= 4);
  filterMenu(doc, list, "zzzz-not-a-tool");
  assert.equal(doc.getElementById("menu-search-empty").hidden, false);
  filterMenu(doc, list, "");
  const restored = [...doc.querySelectorAll(".tool-menu .menu-group a")].filter((link) => !link.hidden);
  assert.equal(restored.length, 46);
});

test("reset defaults clears derived fields on word search, crossword, and cryptogram puzzles", async () => {
  globalThis.localStorage = {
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
  const search = parseDocument(byPath["/word-search-generator/"]);
  installBrowserGlobals(search, {
    origin: "https://puzzleandcipher.com",
    pathname: "/word-search-generator/",
    search: "",
    hash: "",
  });
  mountWordSearch(search);
  search.getElementById("ws-title").value = "zebra";
  resetTool(search, "wordsearch");
  assert.equal(search.getElementById("ws-title").value, "");
  assert.match(search.getElementById("ws-words").value, /cat/);

  const cross = parseDocument(byPath["/crossword-solver/"]);
  installBrowserGlobals(cross, {
    origin: "https://puzzleandcipher.com",
    pathname: "/crossword-solver/",
    search: "",
    hash: "",
  });
  mountCrossword(cross);
  cross.getElementById("cross-pattern").value = "S__E";
  await cross.getElementById("cross-pattern").dispatchEvent({ type: "input" });
  assert.equal(cross.getElementById("cross-boxes").querySelectorAll("input")[0].value, "S");
  resetTool(cross, "crossword");
  const boxes = [...cross.getElementById("cross-boxes").querySelectorAll("input")].map((input) => input.value);
  assert.equal(cross.getElementById("cross-pattern").value, "C?T");
  assert.deepEqual(boxes, ["C", "", "T"]);

  const puzzles = parseDocument(byPath["/cryptogram-puzzles/"]);
  installBrowserGlobals(puzzles, {
    origin: "https://puzzleandcipher.com",
    pathname: "/cryptogram-puzzles/",
    search: "",
    hash: "",
  });
  mountPuzzles(puzzles);
  puzzles.getElementById("crypto-puzzle-input").value = "zebra";
  puzzles.getElementById("crypto-puzzle-seed").value = "73579";
  await puzzles.getElementById("crypto-puzzle-input").dispatchEvent({ type: "input" });
  const zebraCipher = puzzles.getElementById("crypto-puzzle-cipher").value;
  assert.ok(zebraCipher);
  resetTool(puzzles, "crypto-puzzles");
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(puzzles.getElementById("crypto-puzzle-seed").value, "");
  assert.equal(puzzles.getElementById("crypto-puzzle-input").value, "FOUR SCORE AND SEVEN YEARS AGO");
  assert.notEqual(puzzles.getElementById("crypto-puzzle-cipher").value, zebraCipher);
  assert.ok(puzzles.getElementById("crypto-puzzle-cipher").value);
});

function jsonLdBlocks(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((match) =>
    JSON.parse(match[1]),
  );
}

function collectJsonLdTypes(node, types = []) {
  if (!node || typeof node !== "object") return types;
  if (Array.isArray(node)) {
    for (const item of node) collectJsonLdTypes(item, types);
    return types;
  }
  const value = node["@type"];
  if (Array.isArray(value)) types.push(...value);
  else if (value) types.push(value);
  for (const child of Object.values(node)) collectJsonLdTypes(child, types);
  return types;
}

function assertNoDeprecatedJsonLd(html, label) {
  for (const data of jsonLdBlocks(html)) {
    const types = collectJsonLdTypes(data);
    assert.equal(types.includes("FAQPage"), false, label);
    assert.equal(types.includes("HowTo"), false, label);
  }
}

test("built and rendered HTML omit FAQPage and HowTo JSON-LD", () => {
  const rendered = renderSite(config, { noindex: false, ga4Id: "" });
  for (const page of rendered) {
    assertNoDeprecatedJsonLd(page.html, page.path);
    if (page.html.includes('<section class="faq">')) {
      assert.match(page.html, /<section class="faq"><h2>FAQ<\/h2>/, page.path);
    }
    const tool = tools.find((item) => item.path === page.path);
    if (tool) {
      const types = jsonLdBlocks(page.html).flatMap((data) => collectJsonLdTypes(data));
      assert.ok(types.includes("WebApplication"), page.path);
      assert.ok(types.includes("BreadcrumbList"), page.path);
    }
  }

  const distDir = join("/tmp", `pct-pack5-jsonld-${process.pid}`);
  build({
    distDir,
    noindex: false,
    config,
    ga4Id: "G-M1T2K264E0",
  });
  const htmlFiles = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (name.endsWith(".html")) htmlFiles.push(path);
    }
  };
  walk(distDir);
  assert.ok(htmlFiles.length > 0);
  for (const file of htmlFiles) {
    const html = readFileSync(file, "utf8");
    assertNoDeprecatedJsonLd(html, file);
    if (html.includes('<section class="faq">')) {
      assert.match(html, /<section class="faq"><h2>FAQ<\/h2>/, file);
    }
  }
  for (const tool of tools) {
    const file = tool.path === "/" ? join(distDir, "index.html") : join(distDir, tool.path.slice(1), "index.html");
    const types = jsonLdBlocks(readFileSync(file, "utf8")).flatMap((data) => collectJsonLdTypes(data));
    assert.ok(types.includes("WebApplication"), tool.path);
    assert.ok(types.includes("BreadcrumbList"), tool.path);
  }
});
