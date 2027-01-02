# Puzzle & Cipher Tools

Free puzzle tools that run entirely in the browser.

- `/` Morse Code Translator
- `/anagram-solver/` and `/unscramble-words/`
- `/sudoku-solver/`
- `/maze-generator/`
- `/wingdings-translator/`
- `/word-search-generator/`
- `/cryptogram-solver/`
- `/crossword-solver/`
- `/cipher-decoder/` and `/cipher-identifier/`
- `/nonogram-solver/`
- `/morse-code-alphabet-chart/` and `/rot13/`
- `/morse-code-decoder/` and `/morse-code-audio-translator/`
- `/pigpen-cipher/` and `/atbash-cipher/`
- `/rail-fence-cipher/` and `/morse-code-practice/`
- `/printable-sudoku/` and `/sudoku-generator/`
- `/cryptogram-puzzles/` and `/runes-translator/`
- `/hangman-solver/` and `/word-ladder-solver/`
- `/missing-letter-word-finder/`
- `/polybius-square/` and `/a1z26/`
- `/word-search-solver/` and `/hieroglyphics-translator/`
- `/anagram-generator/` and `/sos-morse-code/`
- `/word-scramble-maker/`
- `/killer-sudoku-solver/`
- `/caesar-cipher/` and `/bacon-cipher/`
- `/crossword-maker/`
- `/scytale-cipher/`, `/book-cipher/`, and `/cipher-wheel/`
- `/semaphore-flag/` and `/cuneiform-translator/`
- `/math-cage-solver/`, `/nonogram-maker/`, and `/zebra-puzzle/`
- `/about/`, `/privacy/`, `/credits/`

Letter tools, the cryptogram solver, and the crossword helper share `src/lib/wordlist.js`. ENABLE has no `a` or `i`. The cryptogram solver adds those two single-letter words. The crossword helper does not read clues.

The site name and canonical origin live only in `site.config.json`. The working name is **Puzzle & Cipher Tools**. The origin is a placeholder until a domain is chosen.

## Build

Requires Node.js 20 or newer. There are no npm dependencies.

Production build (writes `dist/`, safe to commit, allows indexing):

```bash
npm run build
```

Preview build (same `dist/` folder, but `robots.txt` is `Disallow: /`, every page gets `<meta name="robots" content="noindex">`, and `_headers` sends `X-Robots-Tag: noindex`):

```bash
npm run build:preview
```

That is `NOINDEX=1 node scripts/build.js`. It overwrites `dist/`. Run `npm run build` again before committing if you generated a preview. To keep the committed production files in place, send the preview somewhere else:

```bash
NOINDEX=1 DIST_DIR=dist-preview npm run build
```

`dist/` in git is the production build. Deploy that directory yourself as a Cloudflare Worker static-asset site. `wrangler.jsonc` points `assets.directory` at `./dist`. This repo does not deploy.

Change `canonicalOrigin` in `site.config.json`, then rebuild, when the domain is chosen. Sitemap and canonical links read that value.

## Tests

```bash
npm test
```

`npm test` runs the unit tests, then `node scripts/check-nav.mjs`. That script opens headless Chrome against the built site. The grouped Tools menu starts closed. After it is opened, all 46 tool names have a real box on screen at 1024, 1280, and 1440, and at 375. Clicks also open Caesar Cipher, Bacon Cipher, and Crossword Maker. Chrome must be on `PATH` (`google-chrome`). Set `CHROME_PATH` if it lives somewhere else.

Cipher library cases live in `test/ciphers.test.js` and `test/fixtures/batch1-expected.json`. Nonogram cases live in `test/nonogram.test.js` and `test/fixtures/batch2-expected.json`. Run them with the rest of the suite, or on their own:

```bash
node --test test/ciphers.test.js
node --test test/nonogram.test.js
node --test test/batch3.test.js
node --test test/batch4.test.js
node --test test/batch5.test.js
node --test test/batch6.test.js
node --test test/batch7.test.js
node --test test/batch8.test.js
node --test test/batch9.test.js
node --test test/batch10.test.js
node --test test/batch11.test.js
node --test test/batch12.test.js
node --test test/batch13.test.js
node --test test/batch14.test.js
node --test test/batch15.test.js
node --test test/batch16.test.js
node --test test/batch-ext.test.js
```

Rebuilding the symbol-font subsets needs Python `fonttools` and `brotli` (`pip install fonttools brotli`). The coverage test reads the committed `.woff2` files with fontTools.

## Data and fonts

- `data/enable1.txt` — ENABLE, public domain, md5 `33f2b09e2d9dfb732fa16b5f05a5a8d1`
- `data/scowl-levels-le70.tsv` — SCOWL 2020.12.07 levels 10–70 (111,596 words)
- `data/ldnoobw-en.txt` — LDNOOBW English list at commit `5faf2ba`, sha256 `af851ecef1d5f212caba17339b12ac39cc2fef7d78c74876f67237644fcee8bd`
- `data/offensive-single.txt` — that list modified to single `a–z` words only (145 of them also appear in ENABLE)
- `fonts/puzzle-cipher-symbols.woff2` and `fonts/puzzle-cipher-symbols-2.woff2` — subsets of Noto Sans Symbols and Noto Sans Symbols 2 (SIL OFL 1.1). The license is `data/OFL-NotoSansSymbols.txt` and is copied to `dist/fonts/OFL.txt`.
- `fonts/puzzle-cipher-hieroglyphs.woff2` — a subset of Noto Sans Egyptian Hieroglyphs (SIL OFL 1.1) used only by the Hieroglyphics translator. The license is `data/OFL-NotoSansEgyptianHieroglyphs.txt` and is copied to `dist/fonts/OFL-hieroglyphs.txt`.
- `fonts/puzzle-cipher-cuneiform.woff2` — a subset of Noto Sans Cuneiform (SIL OFL 1.1) used only by the Cuneiform translator. The license is `data/OFL-NotoSansCuneiform.txt` and is copied to `dist/fonts/OFL-cuneiform.txt`.

Word lists are fetched only by the letter tools, from `/data/` on this site. Nothing the visitor types is added to those requests. Share links keep the message in the URL hash.

No Microsoft font files are included. Wingdings is used only as the descriptive name of one tool. The footer states that Wingdings is a trademark of Microsoft and that this site is not affiliated with Microsoft.
