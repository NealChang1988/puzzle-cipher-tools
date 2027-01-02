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

function cells() {
  let html = "";
  for (let i = 0; i < 81; i++) {
    const row = (i / 9) | 0;
    const col = i % 9;
    const cls = ["cell"];
    if (col % 3 === 2) cls.push("b3");
    if (row % 3 === 2) cls.push("r3");
    html += `<button type="button" class="${cls.join(" ")}" id="kcell-${i}" aria-label="Row ${row + 1} column ${col + 1}"></button>`;
  }
  return html;
}

function numbers() {
  let html = "";
  for (let n = 1; n <= 9; n++) html += `<button type="button" class="btn num" id="knum-${n}"><span class="btn-label">${n}</span></button>`;
  html += button("knum-0", "Erase", "clear");
  return html;
}

const WHERE = `<p class="where">Everything runs in your browser; nothing you type is uploaded.</p>`;

export function killerSudokuBody() {
  return `<p class="lede">Enter cage sums on a 9 by 9 grid to find the unique solution, or see if there are many solutions or none.</p>
${WHERE}
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="Killer Sudoku Solver">
    <div class="field">
      <label for="killer-cages">Cage sums</label>
      <textarea id="killer-cages" rows="3" spellcheck="false" autocomplete="off" placeholder="10: 2 3"></textarea>
    </div>
    <p class="hint">A cage is a group of cells that add up to a sum. Digits in one cage cannot repeat. Write one cage per line: the sum, a colon, then cell numbers from 0 to 80 (left to right, top to bottom) or r1c1. This version is 9 by 9 only.</p>
    <div id="killer-grid" class="grid" role="grid" aria-label="Killer sudoku grid">${cells()}</div>
    <div class="modes" role="group" aria-label="How to use the grid">
      <button type="button" class="btn" id="mode-draw" aria-pressed="true">Draw cage</button>
      <button type="button" class="btn" id="mode-digit" aria-pressed="false">Enter digits</button>
    </div>
    <div class="choices">
      <label>Cage sum <input id="killer-sum" type="number" min="1" max="45" value="10"></label>
      ${button("btn-add", "Add cage", "pencil")}
    </div>
    <div class="nums" aria-label="Numbers">${numbers()}</div>
    <label for="killer-givens">Known digits, optional</label>
    <textarea id="killer-givens" rows="2" spellcheck="false" autocomplete="off" placeholder="81 digits. Use 0 for an empty cell."></textarea>
    <div class="actions">
      ${button("btn-example", "Try example", "pencil")}
      ${button("btn-solve", "Solve", "check", "primary")}
      ${button("btn-hint", "Hint", "bulb")}
      ${button("btn-share", "Share link", "link")}
      ${button("btn-clear", "Clear", "clear")}
    </div>
    <p id="killer-status" class="status" role="status"></p>
    <p id="killer-solution" class="fine"></p>
    <p class="limits">9 by 9 only. Solving stops after 2 seconds. Cages must cover every cell once. Digits in one cage cannot repeat, and they must add up to the cage sum. A smaller Latin square with arithmetic cages is on the <a href="/math-cage-solver/">Math Cage Solver</a>.</p>
  </section>
</div>
${howTo([
  "Enter the cage sums, or draw the cages on the 9 by 9 grid. You may also fill in known digits.",
  'Press "Try example" to load the example cages, which have the unique solution starting 534678912.',
  'Press "Solve". If there are many solutions or none, the page says so. Press "Hint" and it names one safe next digit when the solution is unique.',
])}
<section class="example"><h2>Example</h2>
<p>A solver had a 9 by 9 killer sudoku of cage sums and wanted the unique answer, or a clear report if the cages had many solutions or none.</p>
<table><thead><tr><th>Before</th><th>After</th></tr></thead>
<tbody><tr><td><pre>Example 57 cages
Empty grid</pre></td><td><pre>534678912672195348198342567859761423426853791713924856961537284287419635345286179</pre></td></tr></tbody></table>
</section>
${faq([
  [
    "Do the cages have to cover the whole grid?",
    "Yes. The cages must cover every cell once. Two cages cannot share a cell, and no cell can be left out.",
  ],
  [
    "What is a cage?",
    "A cage is a group of cells that add up to a sum. Digits in one cage cannot repeat, and they must add to that sum. They also follow the usual sudoku rule: 1 to 9 once in each row, column, and 3 by 3 box.",
  ],
  [
    "Is there a 16 by 16 version?",
    "No. The first version is 9 by 9 only. A 16 by 16 killer is not on this page.",
  ],
  [
    "What if there are many solutions, or none?",
    "The page says so. Many solutions means the cages do not pin down one grid. No solution means the cages and the known digits disagree. A smaller Latin square with arithmetic cages is on the <a href=\"/math-cage-solver/\">Math Cage Solver</a>.",
  ],
  [
    "Does this leave the browser?",
    "No. The work stays in your browser. Nothing you type is uploaded.",
  ],
])}
${more("/killer-sudoku-solver/")}`;
}
