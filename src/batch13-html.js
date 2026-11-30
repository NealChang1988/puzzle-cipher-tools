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

export function wordScrambleBody() {
  return `<p class="lede">Type your own words, or use a list of common English words, to make a printable letter-scramble worksheet with a separate answer page.</p>
${WHERE}
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="Word Scramble Maker">
    <div class="controls">
      <label for="scramble-words">Your words</label>
      <textarea id="scramble-words" rows="3" spellcheck="false" autocomplete="off" placeholder="One word per line"></textarea>
      <div class="choices">
        <label>Common words <input id="scramble-count" type="number" min="1" max="20" value="8"></label>
        <label>Seed <input id="scramble-seed" type="number" value="1"></label>
        <label><input type="checkbox" id="scramble-hint"> First-letter hint</label>
      </div>
      <p class="fine">The sheet updates as you type. Press "Fill from common words" to use the word list instead. The same seed makes the same sheet again.</p>
    </div>
    <div class="actions">
      ${button("btn-example", "Try example", "pencil")}
      ${button("btn-common", "Fill from common words", "refresh", "primary")}
      ${button("btn-print", "Print", "print")}
      ${button("btn-pdf", "Download PDF", "download")}
      ${button("btn-answers", "Show answers", "check")}
      ${button("btn-share", "Share link", "link")}
      ${button("btn-clear", "Clear", "clear")}
    </div>
    <p id="scramble-status" class="status" role="status"></p>
    <div id="scramble-puzzle" class="sheet"><p>Your worksheet will show up here.</p></div>
    <div id="scramble-answers" class="print-answer answer-only"></div>
    <p class="fine">Common words come from the ENABLE word list. Not an official tournament word list. Offensive words are left out of that list.</p>
    <p class="limits">Up to 40 words you type, each up to 20 letters. A common-word sheet uses 1 to 20 words. A word that cannot be rearranged, such as AAA, stays as it is and is labelled.</p>
  </section>
</div>
${howTo([
  "Type one word per line, or fill a sheet from the common-word list.",
  'Press "Try example" to load APPLE, BANANA, and ORANGE, which become PELPA, NANABA, and EGARON.',
  'Press "Print" or "Download PDF". The puzzle page has no answers. The answer page is separate, and there are no ads on the print pages.',
])}
<section class="example"><h2>Example</h2>
<p>A teacher wanted a printable letter-scramble worksheet for APPLE, BANANA, and ORANGE, with a separate answer page.</p>
<table><thead><tr><th>Before</th><th>After</th></tr></thead>
<tbody><tr><td><pre>APPLE
BANANA
ORANGE</pre></td><td><pre>PELPA
NANABA
EGARON</pre></td></tr></tbody></table>
</section>
${faq([
  [
    "Do the letters stay the same?",
    "Yes. Each scramble uses exactly the letters of its source word. Nothing is added or dropped.",
  ],
  [
    "Can a word be left unscrambled?",
    "Not when a different order is possible. The scramble is a different arrangement of the same letters.",
  ],
  [
    "What about a word like AAA?",
    "AAA cannot be written another way. It stays AAA, and the sheet says this word could not be scrambled.",
  ],
  [
    "Where are the answers?",
    "On a separate page. Press Show answers to read them here. Print and Download PDF put the puzzle first and the answers on the next page. There are no ads.",
  ],
  [
    "Does this leave the browser?",
    "No. The work stays in your browser. Nothing you type is uploaded.",
  ],
])}
${more("/word-scramble-maker/")}`;
}
