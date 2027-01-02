import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { encodeLevels, parseLevelTsv, splitWords } from "../src/lib/wordlist.js";
import { cuneiformCss, headersFile, hieroglyphsCss, renderSite, robotsTxt, sitemapXml, symbolsCss } from "../src/render.js";

const root = fileURLToPath(new URL("..", import.meta.url));

export function loadConfig() {
  const config = JSON.parse(readFileSync(join(root, "site.config.json"), "utf8"));
  const siteUrl = (process.env.SITE_URL || "").trim().replace(/\/+$/, "");
  if (siteUrl) config.canonicalOrigin = siteUrl;
  return config;
}

function png(size, maskable) {
  const scale = maskable ? 0.62 : 0.78;
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const nx = (x + 0.5) / size - 0.5;
      const ny = (y + 0.5) / size - 0.5;
      const ax = Math.abs(nx);
      const ay = Math.abs(ny);
      let r = 0xef;
      let g = 0xe6;
      let b = 0xd6;
      const box = Math.max(ax, ay) < 0.36 * scale;
      const dot = (cx) => (nx - cx) ** 2 + ny ** 2 < (0.045 * scale) ** 2;
      if (box) {
        r = 0x1c;
        g = 0x19;
        b = 0x15;
      }
      if (dot(-0.16 * scale) || dot(0) || dot(0.16 * scale)) {
        r = 0xef;
        g = 0xe6;
        b = 0xd6;
      }
      if (nx > 0.22 * scale && nx < 0.34 * scale && Math.abs(ny) < 0.035 * scale) {
        r = 0x9a;
        g = 0x34;
        b = 0x12;
      }
      const i = y * (size * 3 + 1) + 1 + x * 3;
      raw[i] = r;
      raw[i + 1] = g;
      raw[i + 2] = b;
    }
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const len = Buffer.alloc(4);
    len.writeUInt32BE(body.length - 4);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body) >>> 0);
    return Buffer.concat([len, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return c ^ 0xffffffff;
}

export function build({ distDir, noindex = false, config = loadConfig(), ga4Id = process.env.GA4_ID || "" } = {}) {
  const dist = distDir || join(root, "dist");
  rmSync(dist, { recursive: true, force: true });
  mkdirSync(join(dist, "css"), { recursive: true });
  mkdirSync(join(dist, "js"), { recursive: true });
  mkdirSync(join(dist, "lib"), { recursive: true });
  mkdirSync(join(dist, "data"), { recursive: true });
  mkdirSync(join(dist, "fonts"), { recursive: true });
  mkdirSync(join(dist, "og"), { recursive: true });

  for (const page of renderSite(config, { noindex, ga4Id })) {
    const target = join(dist, page.file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, page.html);
  }
  writeFileSync(join(dist, "robots.txt"), robotsTxt(config, noindex));
  writeFileSync(join(dist, "sitemap.xml"), sitemapXml(config));
  writeFileSync(join(dist, "_headers"), headersFile(noindex));
  writeFileSync(join(dist, "css", "site.css"), readFileSync(join(root, "src", "site.css")));
  writeFileSync(join(dist, "css", "symbols.css"), symbolsCss());
  writeFileSync(join(dist, "css", "hieroglyphs.css"), hieroglyphsCss());
  writeFileSync(join(dist, "css", "cuneiform.css"), cuneiformCss());

  cpSync(join(root, "src", "client"), join(dist, "js"), { recursive: true });
  if (ga4Id) {
    writeFileSync(join(dist, "js", "ga4.js"), readFileSync(join(root, "src", "client", "ga4.js"), "utf8").replaceAll("__GA4_ID__", ga4Id));
  } else {
    rmSync(join(dist, "js", "ga4.js"), { force: true });
  }
  mkdirSync(join(dist, "icons"), { recursive: true });
  writeFileSync(join(dist, "icons", "icon-192.png"), png(192, false));
  writeFileSync(join(dist, "icons", "icon-512.png"), png(512, false));
  writeFileSync(join(dist, "icons", "icon-192-maskable.png"), png(192, true));
  writeFileSync(join(dist, "icons", "icon-512-maskable.png"), png(512, true));
  writeFileSync(
    join(dist, "manifest.webmanifest"),
    JSON.stringify(
      {
        name: "Puzzle & Cipher Tools",
        short_name: "Puzzle & Cipher",
        start_url: "/",
        display: "standalone",
        background_color: "#efe6d6",
        theme_color: "#1c1915",
        icons: [
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "/icons/icon-192-maskable.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
          { src: "/icons/icon-512-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      null,
      2,
    ) + "\n",
  );
  cpSync(join(root, "src", "lib"), join(dist, "lib"), { recursive: true });
  cpSync(join(root, "fonts", "puzzle-cipher-symbols.woff2"), join(dist, "fonts", "puzzle-cipher-symbols.woff2"));
  cpSync(join(root, "fonts", "puzzle-cipher-symbols-2.woff2"), join(dist, "fonts", "puzzle-cipher-symbols-2.woff2"));
  cpSync(join(root, "fonts", "puzzle-cipher-hieroglyphs.woff2"), join(dist, "fonts", "puzzle-cipher-hieroglyphs.woff2"));
  cpSync(join(root, "fonts", "puzzle-cipher-cuneiform.woff2"), join(dist, "fonts", "puzzle-cipher-cuneiform.woff2"));
  cpSync(join(root, "data", "OFL-NotoSansSymbols.txt"), join(dist, "fonts", "OFL.txt"));
  cpSync(join(root, "data", "OFL-NotoSansEgyptianHieroglyphs.txt"), join(dist, "fonts", "OFL-hieroglyphs.txt"));
  cpSync(join(root, "data", "OFL-NotoSansCuneiform.txt"), join(dist, "fonts", "OFL-cuneiform.txt"));
  cpSync(join(root, "assets", "favicon.svg"), join(dist, "favicon.svg"));
  cpSync(join(root, "assets", "favicon.ico"), join(dist, "favicon.ico"));
  cpSync(join(root, "assets", "apple-touch-icon.png"), join(dist, "apple-touch-icon.png"));
  for (const name of [
    "og-morse.png",
    "og-anagram.png",
    "og-unscramble.png",
    "og-sudoku.png",
    "og-wingdings.png",
    "og-maze.png",
    "og-word-search.png",
    "og-cryptogram.png",
    "og-crossword.png",
    "og-cipher-decoder.png",
    "og-cipher-identifier.png",
    "og-nonogram-solver.png",
    "og-morse-code-alphabet-chart.png",
    "og-rot13.png",
    "og-morse-code-decoder.png",
    "og-morse-code-audio-translator.png",
    "og-pigpen-cipher.png",
    "og-atbash-cipher.png",
    "og-rail-fence-cipher.png",
    "og-morse-code-practice.png",
    "og-printable-sudoku.png",
    "og-sudoku-generator.png",
    "og-cryptogram-puzzles.png",
    "og-runes-translator.png",
    "og-hangman-solver.png",
    "og-missing-letter-word-finder.png",
    "og-word-ladder-solver.png",
    "og-polybius-square.png",
    "og-a1z26.png",
    "og-word-search-solver.png",
    "og-hieroglyphics-translator.png",
    "og-anagram-generator.png",
    "og-sos-morse-code.png",
    "og-word-scramble-maker.png",
    "og-killer-sudoku-solver.png",
    "og-caesar-cipher.png",
    "og-bacon-cipher.png",
    "og-crossword-maker.png",
    "og-scytale-cipher.png",
    "og-zebra-puzzle.png",
    "og-semaphore-flag.png",
    "og-book-cipher.png",
    "og-cipher-wheel.png",
    "og-cuneiform-translator.png",
    "og-math-cage-solver.png",
    "og-nonogram-maker.png",
    "og-about.png",
    "og-privacy.png",
    "og-credits.png",
    "og-site.png",
  ]) {
    const base = name.replace(/^og-/, "").replace(/\.png$/, "");
    cpSync(join(root, "assets", name), join(dist, "og", `${base === "site" ? "site" : base}.png`));
  }

  const words = splitWords(readFileSync(join(root, "data", "enable1.txt"), "utf8"));
  const levels = parseLevelTsv(readFileSync(join(root, "data", "scowl-levels-le70.tsv"), "utf8"));
  writeFileSync(join(dist, "data", "enable1.txt"), words.join("\n") + "\n");
  writeFileSync(join(dist, "data", "levels.bin"), encodeLevels(words, levels));
  cpSync(join(root, "data", "offensive-single.txt"), join(dist, "data", "offensive.txt"));
  return dist;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const dist = build({
    distDir: process.env.DIST_DIR || join(root, "dist"),
    noindex: process.env.NOINDEX === "1",
  });
  console.log(`Built ${dist} (${process.env.NOINDEX === "1" ? "preview, noindex" : "production"})`);
}
