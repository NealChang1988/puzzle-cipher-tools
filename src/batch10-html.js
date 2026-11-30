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

function square() {
  const rows = ["ABCDE", "FGHIJ", "LMNOP", "QRSTU", "VWXYZ"];
  let body = "";
  for (let r = 0; r < rows.length; r++) {
    body += `<tr><th>${r + 1}</th>`;
    for (let c = 0; c < 5; c++) {
      const letter = rows[r].charAt(c);
      body += `<td>${letter === "I" ? "I/J" : letter}</td>`;
    }
    body += "</tr>";
  }
  return `<table class="poly-square" aria-label="5 by 5 Polybius square">
<caption>A 5 by 5 grid of letters. I and J share a cell, and 24 reads as I.</caption>
<thead><tr><th></th><th>1</th><th>2</th><th>3</th><th>4</th><th>5</th></tr></thead>
<tbody>${body}</tbody>
</table>`;
}

export function polybiusBody() {
  return `<p class="lede">Write letters as number pairs on a 5 by 5 grid. I and J share a cell, and 24 reads as I.</p>
${WHERE}
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="Polybius Square">
    <p class="hint">A Polybius square is a 5 by 5 grid. Each letter is a pair of digits from 1 to 5. I and J share a cell, and 24 reads as I.</p>
    <div class="modes" role="group" aria-label="Direction">
      <button type="button" class="btn" id="mode-encode" aria-pressed="true">Letters to numbers</button>
      <button type="button" class="btn" id="mode-decode" aria-pressed="false">Numbers to letters</button>
    </div>
    <div class="field">
      <label for="poly-input">Your text</label>
      <textarea id="poly-input" rows="3" spellcheck="false" autocomplete="off" placeholder="HELLO or 23 15 31 31 34"></textarea>
    </div>
    <div class="field">
      <label for="poly-output">Result</label>
      <textarea id="poly-output" rows="3" readonly spellcheck="false"></textarea>
    </div>
    <p id="poly-note" class="note" role="status"></p>
    ${square()}
    <div class="actions">
      ${button("btn-example", "Try example", "pencil")}
      ${button("btn-copy", "Copy", "copy", "primary")}
      ${button("btn-share", "Share link", "link")}
      ${button("btn-clear", "Clear", "clear")}
    </div>
    <p id="poly-status" class="status" role="status"></p>
    <p class="limits">Up to 10,000 characters. A longer message asks you to split it.</p>
  </section>
</div>
${howTo([
  "Type English letters, or paste number pairs such as 23 15 31 31 34.",
  'Press "Try example" to load HELLO, which becomes 23 15 31 31 34.',
  'Press "Copy" to copy the result. I and J share a cell, and 24 reads as I.',
])}
<section class="example"><h2>Example</h2>
<p>Leah wanted to write HELLO as Polybius number pairs, and to see that I and J share a cell.</p>
<table><thead><tr><th>Before</th><th>After</th></tr></thead>
<tbody><tr><td><pre>HELLO</pre></td><td><pre>23 15 31 31 34</pre></td></tr></tbody></table>
</section>
${faq([
  [
    "What is a Polybius square?",
    "It is a 5 by 5 grid of letters. You read a letter as its row and then its column, so each letter becomes two digits.",
  ],
  [
    "Why do I and J share a cell?",
    "A 5 by 5 grid has 25 cells and the alphabet has 26 letters. I and J share cell 24. Encoding J uses 24, the same pair as I. Decoding 24 writes I.",
  ],
  [
    "What counts as a pair?",
    "A pair is two digits, and each digit is from 1 to 5. 23 is row 2, column 3. A single digit is not a pair.",
  ],
  [
    "Does this leave the browser?",
    "No. The work stays in your browser. Nothing you type is uploaded.",
  ],
])}
${more("/polybius-square/")}`;
}

export function a1z26Body() {
  return `<p class="lede">A is 1 and Z is 26. Encode letters as numbers, or turn numbers back into letters.</p>
${WHERE}
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="A1Z26 Cipher">
    <p class="hint">A is 1, B is 2, and so on through Z is 26. Spaces, hyphens, and commas separate numbers. A slash is a word break.</p>
    <div class="modes" role="group" aria-label="Direction">
      <button type="button" class="btn" id="mode-encode" aria-pressed="true">Letters to numbers</button>
      <button type="button" class="btn" id="mode-decode" aria-pressed="false">Numbers to letters</button>
    </div>
    <div class="field">
      <label for="a1z26-input">Your text</label>
      <textarea id="a1z26-input" rows="3" spellcheck="false" autocomplete="off" placeholder="HELLO or 8 5 12 12 15"></textarea>
    </div>
    <div class="field">
      <label for="a1z26-output">Result</label>
      <textarea id="a1z26-output" rows="3" readonly spellcheck="false"></textarea>
    </div>
    <p id="a1z26-note" class="note" role="status"></p>
    <div class="actions">
      ${button("btn-example", "Try example", "pencil")}
      ${button("btn-copy", "Copy", "copy", "primary")}
      ${button("btn-share", "Share link", "link")}
      ${button("btn-clear", "Clear", "clear")}
    </div>
    <p id="a1z26-status" class="status" role="status"></p>
    <p class="limits">Up to 10,000 characters. A longer message asks you to split it.</p>
  </section>
</div>
${howTo([
  "Type English letters, or paste numbers such as 8 5 12 12 15 or 8-5-12-12-15.",
  'Press "Try example" to load HELLO, which becomes 8 5 12 12 15.',
  'Press "Copy" to copy the result. A slash between numbers is a word break.',
])}
<section class="example"><h2>Example</h2>
<p>Omar wanted to turn HELLO into A=1 \u2026 Z=26 numbers, and to read a message that used slashes between words.</p>
<table><thead><tr><th>Before</th><th>After</th></tr></thead>
<tbody><tr><td><pre>HELLO</pre></td><td><pre>8 5 12 12 15</pre></td></tr></tbody></table>
</section>
${faq([
  [
    "What do the numbers mean?",
    "A is 1 and Z is 26. B is 2, C is 3, and each later letter is the next number.",
  ],
  [
    "Which marks separate numbers?",
    "Spaces, hyphens, and commas are separators. 8 5 12 12 15 and 8-5-12-12-15 are the same letters.",
  ],
  [
    "What does a slash mean?",
    "A slash is a word break. 1 20 20 1 3 11 / 1 20 / 4 1 23 14 reads as ATTACK AT DAWN.",
  ],
  [
    "Does this leave the browser?",
    "No. The work stays in your browser. Nothing you type is uploaded.",
  ],
])}
${more("/a1z26/")}`;
}
