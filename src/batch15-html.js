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

export function caesarBody() {
  return `<p class="lede">Encode or decode a message with a shift from 0 to 25, or list every shift and see which reading scores highest.</p>
${WHERE}
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="Caesar Cipher">
    <div class="field">
      <label for="caesar-input">Your message</label>
      <textarea id="caesar-input" rows="3" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="Type a message."></textarea>
    </div>
    <label>Shift <input id="caesar-shift" type="number" min="0" max="25" value="3"></label>
    <p class="hint">A shift moves each letter that many places along the alphabet. 0 leaves letters as they are. 3 is the usual example, so A becomes D. The result uses capital letters. Spaces and punctuation stay put.</p>
    <div class="modes" role="group" aria-label="What to do">
      <button type="button" class="btn" id="mode-encode" aria-pressed="true">Encode</button>
      <button type="button" class="btn" id="mode-decode" aria-pressed="false">Decode</button>
      <button type="button" class="btn" id="mode-break" aria-pressed="false">Auto-break</button>
    </div>
    <div class="field">
      <label for="caesar-output">Result</label>
      <textarea id="caesar-output" rows="3" readonly spellcheck="false"></textarea>
    </div>
    <ol id="caesar-breaks" class="guess-list"></ol>
    <div class="actions">
      ${button("btn-example", "Try example", "pencil")}
      ${button("btn-copy", "Copy", "copy", "primary")}
      ${button("btn-share", "Share link", "link")}
      ${button("btn-clear", "Clear", "clear")}
    </div>
    <p id="caesar-status" class="status" role="status"></p>
    <p class="limits">Shift is 0 to 25. Up to 10,000 characters. Auto-break lists the 25 shifts other than 0 and ranks them. It does not claim to read every cipher. <a href="/rot13/">ROT13</a> is the same idea with the shift locked at 13. To turn the same shift on two rings, open the <a href="/cipher-wheel/">Cipher Wheel</a>.</p>
  </section>
</div>
${howTo([
  "Type a message, choose a shift from 0 to 25 (default 3), and press Encode or Decode.",
  'Press "Try example" to turn HELLO into KHOOR with shift 3.',
  'Press "Auto-break" and type KHOOR ZRUOG to see shift 3 and HELLO WORLD first.',
])}
<section class="example"><h2>Example</h2>
<p>A solver had the ciphertext KHOOR and wanted the shift-3 reading, or a ranked list of every shift.</p>
<table><thead><tr><th>Before</th><th>After</th></tr></thead>
<tbody><tr><td><pre>HELLO</pre></td><td><pre>KHOOR</pre></td></tr>
<tr><td><pre>KHOOR ZRUOG</pre></td><td><pre>shift 3
HELLO WORLD</pre></td></tr></tbody></table>
</section>
${faq([
  [
    "What shift does the page start with?",
    "The default shift is 3. A becomes D, and HELLO becomes KHOOR.",
  ],
  [
    "Which shifts are allowed?",
    "Shifts run from 0 to 25. 0 does not move the letters. 26 is the same as 0, so it is out of range. Use 0 to 25 and try again.",
  ],
  [
    "Does auto-break read every cipher?",
    "No. Auto-break lists the 25 non-zero shifts and ranks them by how many whole ENABLE words they make. The highest score is first. On a tie, the smaller shift comes first. It does not claim to read every cipher.",
  ],
  [
    "Does this leave the browser?",
    "No. The work stays in your browser. Nothing you type is uploaded. To turn the same shift on two rings, open the <a href=\"/cipher-wheel/\">Cipher Wheel</a>.",
  ],
])}
${more("/caesar-cipher/")}`;
}

export function baconBody() {
  return `<p class="lede">Encode letters as groups of A and B, using the traditional 24-letter table or the 26-letter modern one.</p>
${WHERE}
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="Bacon Cipher">
    <div class="field">
      <label for="bacon-input">Your message</label>
      <textarea id="bacon-input" rows="3" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="HELLO"></textarea>
    </div>
    <p class="hint">Each letter becomes a group of five marks. A stands for 0 and B stands for 1. The default table is the traditional 24-letter one: I and J share a group, and U and V share a group. The 26-letter table gives every letter its own group.</p>
    <div class="modes" role="group" aria-label="Letter table">
      <button type="button" class="btn" id="bacon-24" aria-pressed="true">24 letters</button>
      <button type="button" class="btn" id="bacon-26" aria-pressed="false">26 letters</button>
    </div>
    <div class="modes" role="group" aria-label="What to do">
      <button type="button" class="btn" id="bacon-encode" aria-pressed="true">Encode</button>
      <button type="button" class="btn" id="bacon-decode" aria-pressed="false">Decode</button>
    </div>
    <div class="field">
      <label for="bacon-output">Result</label>
      <textarea id="bacon-output" rows="3" readonly spellcheck="false"></textarea>
    </div>
    <p id="bacon-note" class="note" role="status"></p>
    <div class="actions">
      ${button("btn-example", "Try example", "pencil")}
      ${button("btn-copy", "Copy", "copy", "primary")}
      ${button("btn-share", "Share link", "link")}
      ${button("btn-clear", "Clear", "clear")}
    </div>
    <p id="bacon-status" class="status" role="status"></p>
    <p class="limits">Up to 10,000 characters. Groups may be written with a and b, or with 0 and 1. On the 24-letter table, I and J both encode as abaaa, and decoding that group shows I.</p>
  </section>
</div>
${howTo([
  "Type a message. The default table is the traditional 24-letter one (I and J share a group, U and V share a group). You can switch to 26 letters.",
  'Press "Try example" to turn HELLO into aabbb aabaa ababa ababa abbab, and back again.',
  "Groups may be written with a/b or 0/1.",
])}
<section class="example"><h2>Example</h2>
<p>A puzzle setter wanted to write HELLO as groups of A and B, in the traditional 24-letter table, and read the groups back.</p>
<table><thead><tr><th>Before</th><th>After</th></tr></thead>
<tbody><tr><td><pre>HELLO</pre></td><td><pre>aabbb aabaa ababa ababa abbab</pre></td></tr></tbody></table>
</section>
${faq([
  [
    "Which table does the page start with?",
    "The default is the 24-letter table. I and J share a group, and U and V share a group.",
  ],
  [
    "Do I and J share a group?",
    "On the 24-letter table, yes. I and J both become abaaa, and U and V both become baabb. Reading abaaa back shows I.",
  ],
  [
    "How is the 26-letter table different?",
    "The 26-letter table gives I, J, U, and V their own groups. HELLO is then aabbb aabaa ababb ababb abbba, not the 24-letter groups.",
  ],
  [
    "Can I type 0 and 1?",
    "Yes. 0 is read as A and 1 is read as B. a and b work the same way.",
  ],
  [
    "Does this leave the browser?",
    "No. The work stays in your browser. Nothing you type is uploaded.",
  ],
])}
${more("/bacon-cipher/")}`;
}
