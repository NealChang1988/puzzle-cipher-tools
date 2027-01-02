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

function example(intro, before, after) {
  return `<section class="example"><h2>Example</h2><p>${esc(intro)}</p>
<table><thead><tr><th>Before</th><th>After</th></tr></thead>
<tbody><tr><td><pre>${esc(before)}</pre></td><td><pre>${esc(after)}</pre></td></tr></tbody></table></section>`;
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

const CLUES = "1 1\n5\n3\n5\n1 1";

export function nonogramBody() {
  return `<p class="lede">Fill a nonogram from the row and column number clues. When the puzzle has one solution, the grid is drawn in black and white.</p>
<div class="tool-wrap" id="tool">
  <p class="where">Everything runs in your browser; nothing you type is uploaded.</p>
  <section class="tool" aria-label="Nonogram Solver">
    <div class="pair">
      <div class="field">
        <label for="row-clues">Row clues</label>
        <textarea id="row-clues" rows="3" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="One line per row, top to bottom."></textarea>
      </div>
      <div class="field">
        <label for="col-clues">Column clues</label>
        <textarea id="col-clues" rows="3" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="One line per column, left to right."></textarea>
      </div>
    </div>
    <p id="nonogram-status" class="status" role="status"></p>
    <div id="nonogram-board" class="nonogram-board" aria-live="polite"></div>
    <pre id="nonogram-text" class="nonogram-text" hidden></pre>
    <div class="actions">
      ${button("btn-example", "Try example", "pencil")}
      ${button("btn-copy", "Copy", "copy", "primary")}
      ${button("btn-share", "Share link", "link")}
      ${button("btn-clear", "Clear", "clear")}
    </div>
    <p class="limits">To paint a picture and make clues, open the <a href="/nonogram-maker/">Nonogram Maker</a>. </p>
    <p class="limits">Up to 20 by 20 in this version. A 5 by 5 finishes at once. Larger than 20 by 20 is not solved here.</p>
  </section>
</div>
${howTo([
  'Type the row numbers into "Row clues", one line per row, in the usual way (for example 1 1 or 5).',
  'Type the column numbers into "Column clues" the same way, one line per column, left to right.',
  'The grid fills as you type when the puzzle has one solution. Press "Try example" to load a 5\u00d75 puzzle, or "Copy" to copy the grid.',
])}
${example(
  "Sam has a 5\u00d75 nonogram with the same clues on the rows and the columns \u2014 1 1, 5, 3, 5, and 1 1 \u2014 and wants the unique picture filled in.",
  CLUES,
  ".#.#.\n#####\n.###.\n#####\n.#.#.",
)}
${faq([
  [
    "What do the numbers mean?",
    "A nonogram is a grid puzzle. Each number is how long a run of black cells is, and the runs are listed in order. Two runs on the same line have at least one white cell between them. A line of 1 1 is two separate black cells. A line of 5 is five black cells in a row. 0, or a blank line between other lines, means that line is all white.",
  ],
  [
    "What if more than one picture fits, or none does?",
    "When the clues have one solution, the grid is drawn in black and white. When several grids fit, the page says so and does not pretend one of them is the answer. Add a clue or check the numbers. When no grid fits, the page says so and asks you to check the clues.",
  ],
  [
    "Does this leave my browser?",
    "No. The clues and the picture stay on this page. The solver runs here, and nothing you type is uploaded. Share link keeps the clues after a # in the address, which the browser does not send.",
  ],
  [
    "How big a puzzle can this solve?",
    "This version solves at least a 20 by 20 grid. A 5 by 5 finishes at once. A larger puzzle inside that size can take longer, and the page says it is solving. If the clues are bigger than 20 by 20, shorten them and try again.",
  ],
])}
${more("/nonogram-solver/")}`;
}
