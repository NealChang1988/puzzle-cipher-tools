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

export function crosswordMakerBody() {
  return `<p class="lede">Type your own words, add optional clues, and get a printable crossword and a separate answer page. Auto-fill stays off unless you turn it on.</p>
${WHERE}
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="Crossword Maker">
    <div class="controls">
      <label for="crossword-words">Your words</label>
      <textarea id="crossword-words" rows="3" spellcheck="false" autocomplete="off" placeholder="One word per line. Optional clue after a |"></textarea>
      <div class="choices">
        <label>Maximum size <input id="crossword-size" type="number" min="5" max="21" value="15"></label>
        <label><input type="checkbox" id="crossword-autofill"> Fill with common words</label>
      </div>
      <p class="fine">Add a clue with word | clue, for example APPLE | A fruit. If you leave the clue out, the puzzle shows the length, like (5). There is no stored clue list. Auto-fill starts off, so only your words are placed until you turn it on.</p>
    </div>
    <div class="actions">
      ${button("btn-example", "Try example", "pencil")}
      ${button("btn-make", "Make crossword", "refresh", "primary")}
      ${button("btn-print", "Print", "print")}
      ${button("btn-pdf", "Download PDF", "download")}
      ${button("btn-answers", "Show answers", "check")}
      ${button("btn-share", "Share link", "link")}
      ${button("btn-clear", "Clear", "clear")}
    </div>
    <p id="crossword-status" class="status" role="status"></p>
    <div id="crossword-puzzle" class="sheet"><p>Your crossword will show up here.</p></div>
    <div id="crossword-answers" class="print-answer answer-only"></div>
    <p id="crossword-left" class="note"></p>
    <p class="limits">Up to 30 words. The maximum grid side is 5 to 21. A word that will not fit is listed. Raise the size, shorten the list, or change the word, then press Make crossword again. <a href="/crossword-solver/">Crossword Solver</a> looks up a pattern; it does not build this grid.</p>
  </section>
</div>
${howTo([
  "Type one word per line. You may add a clue for each word and, if you want, a maximum grid size.",
  'Press "Try example" to place APPLE across the middle of a 5 by 5 and APPLE down the same central column.',
  'Press "Print" or "Download PDF". The puzzle page has no answers and no ads. The answer page is separate and has no ads. Words that will not fit are listed.',
])}
<section class="example"><h2>Example</h2>
<p>A teacher had the word APPLE and wanted a small printable crossword where APPLE runs across and down.</p>
<table><thead><tr><th>Before</th><th>After</th></tr></thead>
<tbody><tr><td><pre>APPLE</pre></td><td><pre>#A###
#P###
APPLE
#L###
#E###</pre></td></tr></tbody></table>
</section>
${faq([
  [
    "Where do the words come from?",
    "You supply the words. The page does not start from a stored puzzle or a newspaper grid.",
  ],
  [
    "Does auto-fill add words?",
    "No, not unless you turn it on. Fill with common words starts unchecked. While it is off, only the words you typed are placed.",
  ],
  [
    "Is there a clue database?",
    "No. A clue is only the text you typed after a word, and you can leave it out.",
  ],
  [
    "What if a word does not fit?",
    "It is listed under the grid. The page does not hang. Raise Maximum size, drop the word, or change it, then press Make crossword again.",
  ],
  [
    "Where are the answers?",
    "On a separate page. The puzzle page has empty white squares and no ads. Press Show answers to read the letters here. Print and Download PDF put the answers on the next page.",
  ],
  [
    "Does this leave the browser?",
    "No. The work stays in your browser. Nothing you type is uploaded.",
  ],
])}
${more("/crossword-maker/")}`;
}
