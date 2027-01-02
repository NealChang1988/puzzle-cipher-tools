import { button, icon } from "./icons.js";
import { HIERO_NOTICE, hieroEncode, hieroLetterMap } from "./lib/hieroglyphs.js";
import { tools } from "./registry.js";

function esc(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function howTo(steps) {
  const icons = ["pencil", "bulb", "copy"];
  return `<section class="how"><h2>How to use</h2><ol>${steps
    .map((step, index) => `<li><span class="step-icon">${icon(icons[index])}</span><p>${esc(step)}</p></li>`)
    .join("")}</ol></section>`;
}

function faq(items) {
  return `<section class="faq"><h2>FAQ</h2>${items
    .map(([question, answer]) => `<details><summary>${esc(question)}</summary><p>${answer}</p></details>`)
    .join("")}</section>`;
}

function more(current) {
  const cards = tools
    .filter((tool) => tool.path !== current)
    .map((tool) => `<li class="card"><a href="${tool.path}">${esc(tool.name)}</a><p>${esc(tool.blurb)}</p></li>`)
    .join("");
  return `<section class="more"><h2>More puzzle tools</h2><ul class="cards">${cards}</ul></section>`;
}

const WHERE = `<p class="where">Everything runs in your browser; nothing you type is uploaded.</p>`;

function chart() {
  const map = hieroLetterMap();
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let items = "";
  for (let i = 0; i < letters.length; i++) {
    const letter = letters.charAt(i);
    items += `<li><span class="hiero-sign">${hieroEncode(letter).output}</span><span>${letter} ${esc(map[letter])}</span></li>`;
  }
  return `<ul class="hiero-chart" aria-label="A to Z sign chart">${items}</ul>`;
}

export function wordSearchSolverBody() {
  return `<p class="lede">Paste a letter grid and a list of words. The solver marks every word in eight directions and lists any word it cannot find.</p>
${WHERE}
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="Word Search Solver">
    <div class="field">
      <label for="ws-solve-grid">Letter grid</label>
      <textarea id="ws-solve-grid" rows="6" spellcheck="false" autocomplete="off" placeholder="One row per line"></textarea>
    </div>
    <div class="field">
      <label for="ws-solve-words">Words to find</label>
      <textarea id="ws-solve-words" rows="4" spellcheck="false" autocomplete="off" placeholder="One word per line"></textarea>
    </div>
    <p class="hint">The list updates as you type. Words are sought right, left, up, down, and on both diagonals.</p>
    <div id="ws-solve-results"></div>
    <div class="actions">
      ${button("btn-example", "Try example", "pencil")}
      ${button("btn-copy", "Copy", "copy", "primary")}
      ${button("btn-share", "Share link", "link")}
      ${button("btn-clear", "Clear", "clear")}
    </div>
    <p id="ws-solve-status" class="status" role="status"></p>
    <p class="limits">Up to 40 rows and 40 columns, and up to 80 words. A larger puzzle asks you to split it.</p>
  </section>
</div>
${howTo([
  "Paste the letter grid, one row per line, and the words to find, one word per line.",
  'Press "Try example" to load the example 7\u00d77 puzzle, which finds CAT, DOG, and the other listed words, and lists ZEBRA as not found.',
  'Press "Copy" to copy the result. Words are sought in all eight directions.',
])}
<section class="example"><h2>Example</h2>
<p>Maya wanted to mark CAT, DOG, and the other listed words on a 7\u00d77 grid, and to be told that ZEBRA was not there.</p>
<table><thead><tr><th>Before</th><th>After</th></tr></thead>
<tbody><tr><td><pre>The example grid
and word list</pre></td><td><pre>Ten paths marked
ZEBRA not found</pre></td></tr></tbody></table>
</section>
${faq([
  [
    "Which ways can a word run?",
    "Eight directions: right, left, up, down, and the four diagonals. Left and up are the backward ways.",
  ],
  [
    "What if a word is not in the grid?",
    "It is listed as not found. The solver does not guess a word that is not there.",
  ],
  [
    "Can I use a photo of a puzzle?",
    "No. This first version does not read a grid from a photograph. Paste the letters instead.",
  ],
  [
    "Does this leave the browser?",
    "No. The work stays in your browser. Nothing you type is uploaded.",
  ],
])}
${more("/word-search-solver/")}`;
}

export function hieroglyphicsBody() {
  return `<p class="lede">Write English letters as Unicode Egyptian signs. This is a modern letter convention, not a translation into the Egyptian language.</p>
${WHERE}
<p class="notice" id="hiero-notice">${HIERO_NOTICE}</p>
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="Hieroglyphics Translator">
    <div class="field">
      <label for="hiero-input">Your text</label>
      <textarea id="hiero-input" rows="2" spellcheck="false" autocomplete="off" placeholder="HELLO"></textarea>
    </div>
    <div class="modes" role="group" aria-label="Direction">
      <button type="button" class="btn" id="mode-encode" aria-pressed="true">Letters to signs</button>
      <button type="button" class="btn" id="mode-decode" aria-pressed="false">Signs to letters</button>
    </div>
    <div class="field">
      <label for="hiero-output">Result</label>
      <textarea id="hiero-output" class="hiero-out" rows="3" readonly spellcheck="false"></textarea>
    </div>
    <p id="hiero-codes" class="hint"></p>
    <p id="hiero-note" class="note" role="status"></p>
    <p class="hint">A Gardiner sign is a catalog number for an Egyptian hieroglyph, such as O4. C and K share a sign, E and I share a sign, U and W share a sign, and F and V share a sign. A shared sign is not one unique letter when you read it back.</p>
    <div class="actions">
      ${button("btn-example", "Try example", "pencil")}
      ${button("btn-copy", "Copy", "copy", "primary")}
      ${button("btn-share", "Share link", "link")}
      ${button("btn-clear", "Clear", "clear")}
    </div>
    <p id="hiero-status" class="status" role="status"></p>
    <h2 class="subtitle">A to Z</h2>
    <p class="hint">The signs are Unicode Egyptian Hieroglyphs. The short code beside each letter is its Gardiner catalog number. The page includes its own font for these signs, a subset of Noto Sans Egyptian Hieroglyphs under the SIL Open Font License. See Credits. Syllable signs from another ancient script are on the <a href="/cuneiform-translator/">Cuneiform Translator</a>.</p>
    ${chart()}
    <p class="limits">Up to 2,000 characters. A longer message asks you to split it.</p>
  </section>
</div>
${howTo([
  "Type English letters. The page says this is a letter convention, not a translation into Egyptian.",
  'Press "Try example" to load HELLO, which becomes the example five signs.',
  'Press "Copy" to copy the result. C and K, E and I, U and W, and F and V share signs.',
])}
<section class="example"><h2>Example</h2>
<p>Owen wanted to write HELLO as Unicode Egyptian signs, and to be told this was a modern letter convention, not a translation.</p>
<table><thead><tr><th>Before</th><th>After</th></tr></thead>
<tbody><tr><td><pre>HELLO</pre></td><td><pre class="hiero-out">${hieroEncode("HELLO").output}</pre></td></tr></tbody></table>
</section>
${faq([
  [
    "Is this a translation?",
    "No. This is not a translation into the Egyptian language, and it is not a scholarly transliteration. It maps modern English letters onto catalog signs.",
  ],
  [
    "Which letters share a sign?",
    "C and K share a sign, E and I share a sign, U and W share a sign, and F and V share a sign. Reading a shared sign back lists every letter it can be.",
  ],
  [
    "What kind of signs are these?",
    "They are Unicode Egyptian Hieroglyphs, in the range U+13000 to U+1342F. A Gardiner sign is a catalog number for one of those hieroglyphs. The page includes a small font so the signs are not empty boxes. Syllable signs from another ancient script are on the <a href=\"/cuneiform-translator/\">Cuneiform Translator</a>.",
  ],
  [
    "Does this leave the browser?",
    "No. The work stays in your browser. Nothing you type is uploaded.",
  ],
])}
${more("/hieroglyphics-translator/")}`;
}
