import { button, icon } from "./icons.js";
import { patternCrossLink } from "./missing-letter-html.js";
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

export function hangmanBody() {
  return `<p class="lede">Find words that fit a pattern such as c_t, after the letters you already tried. Classroom wording; there is no hanging-person picture.</p>
${WHERE}
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="Hangman Solver">
    <div class="field">
      <label for="hangman-pattern">Pattern</label>
      <input id="hangman-pattern" type="text" spellcheck="false" autocomplete="off" placeholder="c_t">
    </div>
    <div class="choices">
      <label for="hangman-wrong">Wrong letters <input id="hangman-wrong" type="text" spellcheck="false" autocomplete="off" placeholder="o"></label>
      <label for="hangman-guesses">Guesses at the start <input id="hangman-guesses" type="number" min="0" max="26" value="6"></label>
    </div>
    <p id="hangman-left" class="status" role="status">Guesses left: 6</p>
    <ul id="hangman-results" class="words"></ul>
    <div class="actions">
      ${button("btn-example", "Try example", "pencil")}
      ${button("btn-copy", "Copy", "copy", "primary")}
      ${button("btn-share", "Share link", "link")}
      ${button("btn-clear", "Clear", "clear")}
    </div>
    <p id="hangman-status" class="status" role="status"></p>
    <p class="limits">Up to 28 letters. _ and ? are blanks. Common words come first. Offensive words are already left out.</p>
    ${patternCrossLink("/hangman-solver/")}
  </section>
</div>
${howTo([
  "Type a pattern such as c_t, and the letters you already tried that do not fit.",
  'Press "Try example" to load c_t with wrong letter o, which leaves cat and cut.',
  'Press "Copy" to copy the words that still fit. The page keeps a remaining-guess count and does not show a hanging-person picture.',
])}
<section class="example"><h2>Example</h2>
<p>Priya wanted the classroom words that still fit c_t after o had already been tried.</p>
<table><thead><tr><th>Before</th><th>After</th></tr></thead>
<tbody><tr><td><pre>c_t
wrong o</pre></td><td><pre>cat
cut</pre></td></tr></tbody></table>
</section>
${faq([
  [
    "What do the blanks mean?",
    "_ and ? are the same blank. The answer has the same number of letters as the pattern.",
  ],
  [
    "What do wrong letters do?",
    "A wrong letter is left out of every blank. A letter that is already written in the pattern is not used again in a blank.",
  ],
  [
    "Where do the words come from?",
    "They come from the ENABLE word list. Offensive words are already removed. More common words are listed first.",
  ],
  [
    "Is there a picture of a person?",
    "No. This page uses classroom wording and a remaining-guess count. There is no hanging-person picture. It is a word-pattern helper, not a way to cheat at a trademarked game. The work stays in your browser.",
  ],
])}
${more("/hangman-solver/")}`;
}

export function wordLadderBody() {
  return `<p class="lede">Find a shortest path from one word to another of the same length, changing one letter at a time.</p>
${WHERE}
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="Word Ladder Solver">
    <div class="choices">
      <label for="ladder-start">Start <input id="ladder-start" type="text" spellcheck="false" autocomplete="off" placeholder="COLD"></label>
      <label for="ladder-end">End <input id="ladder-end" type="text" spellcheck="false" autocomplete="off" placeholder="WARM"></label>
    </div>
    <p id="ladder-path" class="status" role="status"></p>
    <div class="actions">
      ${button("btn-example", "Try example", "pencil")}
      ${button("btn-copy", "Copy", "copy", "primary")}
      ${button("btn-share", "Share link", "link")}
      ${button("btn-clear", "Clear", "clear")}
    </div>
    <p id="ladder-status" class="status" role="status"></p>
    <p class="limits">Both words must be the same length, up to 15 letters, and in the word list. Each step changes one letter.</p>
  </section>
</div>
${howTo([
  "Type two English words of the same length, such as COLD and WARM.",
  'Press "Try example" to load COLD to WARM, which has a shortest path of 4 steps.',
  'Press "Copy" to copy the path. Each step changes one letter.',
])}
<section class="example"><h2>Example</h2>
<p>Sam wanted a shortest word ladder from COLD to WARM, changing one letter at a time.</p>
<table><thead><tr><th>Before</th><th>After</th></tr></thead>
<tbody><tr><td><pre>COLD to WARM</pre></td><td><pre>cold \u2192 wold \u2192 word \u2192 ward \u2192 warm</pre></td></tr></tbody></table>
</section>
${faq([
  [
    "What counts as one step?",
    "Each step changes exactly one letter. cold to wold changes C to W. The other letters stay put.",
  ],
  [
    "Is this the only path?",
    "It is a shortest path. Another route can be just as short. A longer route is not shown.",
  ],
  [
    "What if the words are different lengths?",
    "They have to match. COLD has 4 letters, so the other word needs 4 letters too. Both words also have to be in the word list.",
  ],
  [
    "Which words are allowed?",
    "The list is ENABLE, with offensive words removed. If a word is missing, check the spelling or try another pair. The work stays in your browser.",
  ],
])}
${more("/word-ladder-solver/")}`;
}
