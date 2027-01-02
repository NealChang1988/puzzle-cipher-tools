import { button, icon } from "./icons.js";
import { chartRows } from "./lib/morse.js";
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

function chartList() {
  const rows = chartRows();
  let html = "";
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const common = row.standard.startsWith("Common") ? " common" : "";
    html += `<li data-char="${esc(row.char)}"><span class="glyph">${esc(row.char)}</span><code>${esc(row.code)}</code><span class="tag${common}">${esc(row.standard)}</span></li>`;
  }
  return `<ul class="chart" id="alphabet-chart">${html}</ul>`;
}

const WHERE = `<p class="where">Everything runs in your browser; nothing you type is uploaded.</p>`;

export function morseChartBody() {
  return `<p class="lede">See how every letter, number and usual mark is written in Morse code, then translate a short phrase under the chart.</p>
<div class="chart-page">
${WHERE}
<section class="reference" id="chart-block">
  <p>ITU-R M.1677-1 is the international Morse alphabet. A tag that says “Common, not an ITU standard” is a mark people use that is not part of that standard.</p>
  ${chartList()}
</section>
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="Small Morse translator">
    <div class="field">
      <label for="chart-input">Your message</label>
      <textarea id="chart-input" rows="3" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="Type a short phrase or some Morse code."></textarea>
    </div>
    <div class="field">
      <label for="chart-output">Result</label>
      <textarea id="chart-output" rows="3" readonly spellcheck="false"></textarea>
    </div>
    <p id="chart-unknown" class="note" role="status"></p>
    <div class="actions">
      ${button("btn-example", "Try example", "pencil")}
      ${button("btn-copy", "Copy", "copy", "primary")}
      ${button("btn-share", "Share link", "link")}
      ${button("btn-clear", "Clear", "clear")}
    </div>
    <p id="chart-status" class="status" role="status"></p>
    <p class="limits">Up to 10,000 characters at a time.</p>
    <p class="hint"><a href="/">Open the Morse Code Translator</a> on the home page for sound, downloads, and the full toolbox. Flag poses for letters are on the <a href="/semaphore-flag/">Semaphore Flag</a> page.</p>
  </section>
</div>
</div>
${howTo([
  "Read the Morse Code Alphabet Chart for the letter, number or mark you need.",
  "Type a short phrase into the translator under the chart if you want Morse or text.",
  'Press "Try example" to load SOS, or "Copy" to copy a result. Open the Morse Code Translator on the home page for the full toolbox.',
])}
${example(
  "Leah wanted the Morse for each letter in SOS, and then the Morse for the whole word, without hunting through a long translator page first.",
  "S  ...\nO  ---\nSOS",
  "...\n---\n... --- ...",
)}
${faq([
  [
    "Is this the international Morse alphabet?",
    "Yes. The table is the international Morse alphabet for letters, numbers, and the usual punctuation, from ITU-R M.1677-1. A few extra marks are tagged “Common, not an ITU standard” because people use them, but they are not part of that standard.",
  ],
  [
    "Does the box under the chart use a different set of rules?",
    "No. It uses the same translator as the home page, including the same spacing and the same 10,000-character limit.",
  ],
  [
    "Does what I type leave the browser?",
    "No. The chart and the translator run on this page. Nothing you type is uploaded.",
  ],
  [
    "Where is the full translator?",
    'The <a href="/">Morse Code Translator</a> on the home page has sound, downloads, and the rest of the toolbox. Flag poses for letters are on the <a href="/semaphore-flag/">Semaphore Flag</a> page.',
  ],
])}
${more("/morse-code-alphabet-chart/")}`;
}

export function rot13Body() {
  return `<p class="lede">Shift each letter by 13 places. Doing it twice returns the original letters in uppercase.</p>
${WHERE}
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="ROT13 Decoder">
    <div class="pair">
      <div class="field">
        <label for="rot13-input">Your message</label>
        <textarea id="rot13-input" rows="4" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="Type a message."></textarea>
      </div>
      <div class="field">
        <label for="rot13-output">Result</label>
        <textarea id="rot13-output" rows="4" readonly spellcheck="false"></textarea>
      </div>
    </div>
    <p id="rot13-note" class="note" role="status"></p>
    <div class="actions">
      ${button("btn-example", "Try example", "pencil")}
      ${button("btn-copy", "Copy", "copy", "primary")}
      ${button("btn-share", "Share link", "link")}
      ${button("btn-clear", "Clear", "clear")}
    </div>
    <p id="rot13-status" class="status" role="status"></p>
    <p class="limits">Up to 10,000 characters at a time.</p>
  </section>
</div>
${howTo([
  'Type or paste into "Your message". The shifted text appears as you type.',
  'Press "Try example" to load HELLO, which becomes URYYB. Doing ROT13 again on URYYB returns HELLO.',
  'Press "Copy" to copy the result, or "Clear" to start again.',
])}
<section class="example"><h2>Example</h2>
<p>Omar found a clue written as URYYB and wanted it in plain letters.</p>
<table><thead><tr><th>Before</th><th>After</th></tr></thead>
<tbody><tr><td><pre>URYYB</pre></td><td><pre>HELLO</pre></td></tr>
<tr><td><pre>Attack at dawn!</pre></td><td><pre>ATTACK AT DAWN!</pre></td></tr></tbody></table>
<p>Putting Attack at dawn! through ROT13 twice returns ATTACK AT DAWN!.</p>
</section>
${faq([
  [
    "What is ROT13?",
    "ROT13 is a Caesar cipher that always shifts by 13 letters. A becomes N, B becomes O, and so on. N shifts back to A.",
  ],
  [
    "Which characters change?",
    "Only letters change, and the result is uppercase. Spaces, punctuation, and digits stay where they are.",
  ],
  [
    "What happens if I run it twice?",
    "Doing it twice returns the original letters in capitals. HELLO becomes URYYB, and URYYB becomes HELLO. Attack at dawn! becomes ATTACK AT DAWN! after two passes.",
  ],
  [
    "Does this leave my browser?",
    'No. The shift is done on this page. Nothing you type is uploaded. For any other shift, open the <a href="/caesar-cipher/">Caesar Cipher</a>. This page always uses 13.',
  ],
])}
${more("/rot13/")}`;
}
