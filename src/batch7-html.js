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

const COUNTS = `Easy gives about 46 numbers on a 9 by 9, and about 180 on a 16 by 16. Medium gives about 34, and about 150. Hard gives about 26, and about 128. Easy leaves more numbers filled in than hard.`;

function tool(primary, limits) {
  return `<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="Sudoku maker">
    <div class="modes" role="group" aria-label="Size">
      <button type="button" class="btn" id="size-9" aria-pressed="true">9 by 9</button>
      <button type="button" class="btn" id="size-16" aria-pressed="false">16 by 16</button>
    </div>
    <div class="choices">
      <label for="difficulty">Difficulty
        <select id="difficulty">
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>
      </label>
      <label for="puzzle-count">How many <input id="puzzle-count" type="number" min="1" max="10" value="1"></label>
      <label for="seed">Seed <input id="seed" type="text" inputmode="numeric" autocomplete="off" placeholder="Optional"></label>
    </div>
    <div class="actions">
      ${button("btn-example", "Try example", "pencil")}
      ${button("btn-generate", "Generate", "refresh", primary === "generate" ? "primary" : "")}
      ${button("btn-print", "Print", "print", primary === "print" ? "primary" : "")}
      ${button("btn-pdf", "Download PDF", "download")}
      ${button("btn-answers", "Show answers", "check")}
      ${button("btn-share", "Share link", "link")}
      ${button("btn-clear", "Clear", "clear")}
    </div>
    <p id="gen-status" class="status" role="status"></p>
    <p class="limits">${limits}</p>
    <div id="puzzles"></div>
    <div id="answers" class="print-answer answer-only"></div>
  </section>
</div>`;
}

export function printableSudokuBody() {
  return `<p class="lede">Print a class set of 9 by 9 or 16 by 16 sudoku sheets. The puzzle page has empty cells. The answers are on the next page.</p>
${WHERE}
${tool("print", "Print 1 to 10 sheets. The puzzle page has no filled-in answers and no ads. Easy leaves more numbers than hard.")}
${howTo([
  'Choose "9 by 9" or "16 by 16", a difficulty, and "How many" puzzles to print (1 to 10).',
  'Press "Try example" to load the example 9 by 9, or press "Generate" for a new set of sheets. The page says about how many numbers are given at each difficulty.',
  'Press "Print" or "Download PDF". The answers are on a separate page, and there are no ads.',
])}
<section class="example"><h2>Example</h2>
<p>A teacher wanted a few clean sudoku sheets for the class, with the answers on a separate page and no ads on the printout.</p>
<table><thead><tr><th>Before</th><th>After</th></tr></thead>
<tbody><tr><td><pre>530070000600195000098000060800060003400803001700020006060000280000419005000080079</pre></td><td><pre>Printable sheet
534678912672195348198342567859761423426853791713924856961537284287419635345286179</pre></td></tr></tbody></table>
</section>
${faq([
  [
    "Are there ads on the printout?",
    "No. Print and PDF have no ads. The buttons and the site footer stay off the page.",
  ],
  [
    "Where are the answers?",
    "On a separate page. Press Show answers to read them here, or print them on the following page. They are not mixed into the puzzle grid.",
  ],
  [
    "Does every puzzle have one answer?",
    "Yes. Every puzzle on this page has exactly one solution. A grid with more than one answer is not shown.",
  ],
  [
    "How many numbers are filled in?",
    "Easy gives about 46 numbers on a 9 by 9 and about 180 on a 16 by 16. Medium gives about 34 and about 150. Hard gives about 26 and about 128. Easy gives more numbers than hard.",
  ],
  [
    "Can I open a 9 by 9 in the solver?",
    "Yes. A 9 by 9 has an Open in Sudoku Solver link. A 16 by 16 uses 1\u20139 then A\u2013G and is solved on this page. The work stays in your browser.",
  ],
])}
${more("/printable-sudoku/")}`;
}

export function sudokuGeneratorBody() {
  return `<p class="lede">Build one sudoku you can solve on this page. Pick a size, a difficulty, and a seed so the same puzzle comes back later.</p>
${WHERE}
${tool("generate", "The seed repeats the same puzzle. A 9 by 9 can open in the Sudoku Solver. A 16 by 16 is solved here, with digits 1 to 9 and then A to G.")}
${howTo([
  'Choose "9 by 9" or "16 by 16" and a difficulty. You may type a seed if you want the same set again later.',
  'Press "Try example" to load the example 9 by 9, or press "Generate" for a new puzzle. Type a seed if you want that same puzzle again.',
  'Read the unique answer on this page, press "Print" or "Download PDF" if you want, or open a 9 by 9 in the Sudoku Solver.',
])}
<section class="example"><h2>Example</h2>
<p>Sam wanted a 16 by 16 sudoku, or a 9 by 9 with its unique answer, and a seed so the same puzzle could be made again later.</p>
<table><thead><tr><th>Before</th><th>After</th></tr></thead>
<tbody><tr><td><pre>Size, difficulty, and an optional seed</pre></td><td><pre>A unique puzzle and its answer
A 9 by 9 also opens in the Sudoku Solver</pre></td></tr></tbody></table>
</section>
${faq([
  [
    "Does every puzzle have one answer?",
    "Yes. Every generated puzzle has exactly one solution. The page does not keep a grid that could be finished in more than one way.",
  ],
  [
    "Are the given numbers kept?",
    "Yes. Every number that starts on the puzzle also appears in the answer. The generator does not overwrite a given.",
  ],
  [
    "What does the seed do?",
    "The same seed, size, difficulty, and count make the same puzzles again. Leave the seed blank and the page picks one, then shows it so you can reuse it.",
  ],
  [
    "How many numbers are filled in?",
    "Easy gives about 46 numbers on a 9 by 9 and about 180 on a 16 by 16. Medium gives about 34 and about 150. Hard gives about 26 and about 128. Easy gives more numbers than hard. A 16 by 16 uses 1\u20139 then A\u2013G and is solved on this page. The work stays in your browser.",
  ],
])}
${more("/sudoku-generator/")}`;
}
