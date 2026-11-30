import { button, icon } from "./icons.js";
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

export function cryptogramPuzzlesBody() {
  return `<p class="lede">Make a letter-substitution puzzle, or solve today's public-domain quote. No letter stands for itself.</p>
${WHERE}
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="Cryptogram Puzzles">
    <div class="modes" role="group" aria-label="Puzzle source">
      <button type="button" class="btn" id="mode-make" aria-pressed="true">Your sentence</button>
      <button type="button" class="btn" id="mode-daily" aria-pressed="false">Today's quote</button>
    </div>
    <div class="field">
      <label for="crypto-puzzle-input">Your sentence</label>
      <textarea id="crypto-puzzle-input" rows="3" spellcheck="false" autocomplete="off" placeholder="Type a short English sentence."></textarea>
    </div>
    <div class="choices">
      <label for="crypto-puzzle-seed">Seed <input id="crypto-puzzle-seed" type="text" inputmode="numeric" autocomplete="off" placeholder="Optional"></label>
    </div>
    <div class="field">
      <label for="crypto-puzzle-cipher">Ciphertext</label>
      <textarea id="crypto-puzzle-cipher" rows="3" readonly spellcheck="false"></textarea>
    </div>
    <p id="crypto-puzzle-source" class="hint"></p>
    <p class="hint">Each letter stands for one other letter, and no letter stands for itself. Fill a box with the real letter.</p>
    <div id="crypto-puzzle-grid" class="crypto-grid" aria-label="Answer grid"></div>
    <p id="crypto-puzzle-reading" class="status" role="status"></p>
    <div class="actions">
      ${button("btn-example", "Try example", "pencil")}
      ${button("btn-daily", "Today's quote", "refresh")}
      ${button("btn-hint", "Hint letter", "bulb")}
      ${button("btn-answer", "Show the answer", "check")}
      ${button("btn-copy", "Copy", "copy", "primary")}
      ${button("btn-share", "Share link", "link")}
      ${button("btn-clear", "Clear", "clear")}
    </div>
    <p id="crypto-puzzle-status" class="status" role="status"></p>
    <p class="hint"><a id="open-solver" href="/cryptogram-solver/">Open the Cryptogram Solver</a></p>
    <p class="limits">Up to 1,000 characters. A longer sentence asks you to use fewer than 1,000 characters.</p>
  </section>
</div>
${howTo([
  'Type a short English sentence, or press "Today\'s quote". No letter stands for itself.',
  'Press "Try example" to load FOUR SCORE AND SEVEN YEARS AGO, which becomes YGXK LEGKT QFR LTCTF NTQKL QUG.',
  'Fill the answer grid, press "Hint letter" if you want, or open the Cryptogram Solver.',
])}
<section class="example"><h2>Example</h2>
<p>Maya wanted a letter-substitution puzzle for her class, with a public-domain quote and no letter standing for itself.</p>
<table><thead><tr><th>Before</th><th>After</th></tr></thead>
<tbody><tr><td><pre>FOUR SCORE AND SEVEN YEARS AGO</pre></td><td><pre>YGXK LEGKT QFR LTCTF NTQKL QUG</pre></td></tr></tbody></table>
</section>
${faq([
  [
    "What kind of puzzle is this?",
    "It is a 1-to-1 substitution. Each letter stands for exactly one other letter, and that other letter is not used again.",
  ],
  [
    "Can a letter stand for itself?",
    "No. The key is a derangement: A does not stand for A, B does not stand for B, and the same is true for the rest of the alphabet.",
  ],
  [
    "Why is today's quote the same everywhere?",
    "Today's quote uses the UTC date, so the same calendar day is the same puzzle worldwide. The next UTC day picks another line.",
  ],
  [
    "Where do the quotes come from?",
    "They are public domain. The example is Abraham Lincoln, Gettysburg Address, 1863. The line under the ciphertext names the source of the quote on the page. The Cryptogram Solver can also read the ciphertext. The work stays in your browser.",
  ],
])}
${more("/cryptogram-puzzles/")}`;
}

export function runesBody() {
  return `<p class="lede">Write English letters as Elder Futhark runes, or read runes back as letters. This is a transliteration, not a translation.</p>
${WHERE}
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="Runes Translator">
    <p class="notice">This is a letter-by-letter transliteration of the Elder Futhark runes. It is not a translation of meaning, and it is not historical Old Norse spelling.</p>
    <p class="hint">Writing c and q as k, y as i, and x as ks is a modern habit, not historical spelling. v uses the u rune, because this alphabet has no separate v.</p>
    <div class="modes" role="group" aria-label="Direction">
      <button type="button" class="btn" id="mode-encode" aria-pressed="true">Letters to runes</button>
      <button type="button" class="btn" id="mode-decode" aria-pressed="false">Runes to letters</button>
    </div>
    <div class="field">
      <label for="runes-input">Your text</label>
      <textarea id="runes-input" rows="3" spellcheck="false" autocomplete="off" placeholder="Type English letters or paste runes."></textarea>
    </div>
    <div class="field">
      <label for="runes-output">Result</label>
      <textarea id="runes-output" class="runes-out" rows="3" readonly spellcheck="false"></textarea>
    </div>
    <p id="runes-note" class="note" role="status"></p>
    <div class="actions">
      ${button("btn-example", "Try example", "pencil")}
      ${button("btn-copy", "Copy", "copy", "primary")}
      ${button("btn-share", "Share link", "link")}
      ${button("btn-clear", "Clear", "clear")}
    </div>
    <p id="runes-status" class="status" role="status"></p>
    <p class="limits">Elder Futhark has 24 runes. th and ng are one rune each. Spaces and punctuation stay as they are.</p>
  </section>
</div>
${howTo([
  "Type English letters or paste Elder Futhark runes. The page says this is a transliteration, not a translation.",
  'Press "Try example" to load HELLO, which becomes \u16BA\u16D6\u16DA\u16DA\u16DF.',
  'Press "Copy" to copy the result. th and ng use one rune each; c and k share a rune.',
])}
<section class="example"><h2>Example</h2>
<p>Owen wanted to write HELLO in Elder Futhark runes, and to be told this was a letter-by-letter transliteration, not a translation.</p>
<table><thead><tr><th>Before</th><th>After</th></tr></thead>
<tbody><tr><td><pre>HELLO</pre></td><td><pre class="runes-out">\u16BA\u16D6\u16DA\u16DA\u16DF</pre></td></tr></tbody></table>
</section>
${faq([
  [
    "Is this a translation?",
    "No. This is not a translation of meaning, and it is not historical Old Norse spelling. It swaps English letters for Elder Futhark rune shapes.",
  ],
  [
    "What happens to th and ng?",
    "th is one rune, \u16A6, not t followed by h. ng is one rune, \u16DC, not n followed by g. Reading those runes writes the two letters back.",
  ],
  [
    "Why do c and k look the same?",
    "They share the k rune. CAT and KAT are written the same way. Reading that rune writes k.",
  ],
  [
    "How is x written?",
    "x is written as ks, which is the k rune and then the s rune. The alphabet on this page is Elder Futhark only. The work stays in your browser.",
  ],
])}
${more("/runes-translator/")}`;
}
