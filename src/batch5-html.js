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

export function pigpenBody() {
  return `<p class="lede">Draw letters as pigpen symbols, or tap the symbols to read the letters back.</p>
${WHERE}
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="Pigpen Cipher">
    <div class="field">
      <label for="pigpen-input">Your message</label>
      <textarea id="pigpen-input" rows="3" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="Type letters, or tap a symbol below."></textarea>
    </div>
    <p id="pigpen-note" class="note" role="status"></p>
    <div id="pigpen-output" class="pigpen-row" aria-live="polite"></div>
    <p id="pigpen-ids" class="hint"></p>
    <p id="pigpen-letters" class="guess-plain"></p>
    <p class="field-label">Tap a symbol</p>
    <div id="pigpen-palette" class="pigpen-palette"></div>
    <div class="actions">
      ${button("btn-example", "Try example", "pencil")}
      ${button("btn-copy", "Copy", "copy", "primary")}
      ${button("btn-share", "Share link", "link")}
      ${button("btn-clear", "Clear", "clear")}
    </div>
    <p id="pigpen-status" class="status" role="status"></p>
    <p class="limits">Up to 10,000 characters at a time.</p>
  </section>
</div>
${howTo([
  'Type letters into "Your message" to see the pigpen symbols, or tap symbols to build letters.',
  'Press "Try example" to load SOS. S is an X wedge open at the top, O is a box edge with a dot, and S is that same X wedge again.',
  'Press "Copy" to copy the letters or the symbol ids.',
])}
<section class="example"><h2>Example</h2>
<p>Mina wanted to draw SOS in pigpen and also tap those symbols back into letters, without using a font file.</p>
<table><thead><tr><th>Before</th><th>After</th></tr></thead>
<tbody><tr><td><pre>SOS</pre></td><td><pre>S: X wedge open at the top
O: box edge with a dot
S: X wedge open at the top
SOS</pre></td></tr></tbody></table>
</section>
${faq([
  [
    "Where do the symbols come from?",
    "They are drawn on this page as simple lines: tic-tac-toe boxes and X wedges, some with a dot. No font file is downloaded.",
  ],
  [
    "Can I photograph a symbol and have it read?",
    "No. This page does not read symbols from a photograph. Tap the matching symbol in the palette, and the letter appears.",
  ],
  [
    "What do the shapes look like?",
    "A is a corner shape open at the top-left. E is a square in the middle of a tic-tac-toe box. S is an X wedge open at the top. Z is an X wedge open at the left with a dot. The first letters use the tic-tac-toe box. Later letters add a dot, then four X wedges, then those wedges with a dot.",
  ],
  [
    "Does this leave my browser?",
    "No. The letters and symbols stay on this page. Nothing you type is uploaded.",
  ],
])}
${more("/pigpen-cipher/")}`;
}

export function atbashBody() {
  return `<p class="lede">A becomes Z and B becomes Y. The same step encodes and decodes.</p>
${WHERE}
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="Atbash Cipher">
    <div class="pair">
      <div class="field">
        <label for="atbash-input">Your message</label>
        <textarea id="atbash-input" rows="4" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="Type a message."></textarea>
      </div>
      <div class="field">
        <label for="atbash-output">Result</label>
        <textarea id="atbash-output" rows="4" readonly spellcheck="false"></textarea>
      </div>
    </div>
    <p id="atbash-note" class="note" role="status"></p>
    <div class="actions">
      ${button("btn-example", "Try example", "pencil")}
      ${button("btn-copy", "Copy", "copy", "primary")}
      ${button("btn-share", "Share link", "link")}
      ${button("btn-clear", "Clear", "clear")}
    </div>
    <p id="atbash-status" class="status" role="status"></p>
    <p class="limits">Up to 10,000 characters at a time.</p>
  </section>
</div>
${howTo([
  'Type or paste a message into "Your message". The swapped letters appear as you type.',
  'Press "Try example" to load HELLO, which becomes SVOOL. Type SVOOL to get HELLO back.',
  'Press "Copy" to copy the result.',
])}
<section class="example"><h2>Example</h2>
<p>Arun found the word SVOOL on a puzzle and wanted A swapped with Z without thinking about a key.</p>
<table><thead><tr><th>Before</th><th>After</th></tr></thead>
<tbody><tr><td><pre>HELLO</pre></td><td><pre>SVOOL</pre></td></tr>
<tr><td><pre>SVOOL</pre></td><td><pre>HELLO</pre></td></tr></tbody></table>
</section>
${faq([
  [
    "What does Atbash do?",
    "A becomes Z and B becomes Y. The alphabet is folded in half, so the first letter swaps with the last.",
  ],
  [
    "Is encoding different from decoding?",
    "No. The same step encodes and decodes. HELLO becomes SVOOL, and SVOOL becomes HELLO.",
  ],
  [
    "What happens if I run it twice?",
    "Doing it twice on uppercase letters returns the original. HELLO becomes SVOOL, then HELLO again.",
  ],
  [
    "What about punctuation and small letters?",
    "Punctuation stays in place. Letters come out in capitals, so Hello, World! becomes SVOOL, DLIOW!. The work stays in your browser and nothing you type is uploaded.",
  ],
])}
${more("/atbash-cipher/")}`;
}
