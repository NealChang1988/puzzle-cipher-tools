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

const WHERE = `<p class="where">Everything runs in your browser; nothing you type is uploaded.</p>`;

function toolBlock(mode, exampleText) {
  const label = mode === "decoder" ? "Cipher Decoder" : "Cipher Identifier";
  return `<div class="tool-wrap" id="tool" data-mode="${mode}" data-example="${esc(exampleText)}">
  ${WHERE}
  <section class="tool" aria-label="${label}">
    <div class="field">
      <label for="cipher-input">Your message</label>
      <textarea id="cipher-input" rows="4" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="Paste a coded message."></textarea>
    </div>
    <p id="cipher-note" class="note" role="status"></p>
    ${
      mode === "decoder"
        ? '<div id="cipher-results" class="results decode-list" aria-live="polite"></div>'
        : '<ul id="cipher-results" class="results guess-list" aria-live="polite"></ul>'
    }
    <div class="actions">
      ${button("btn-example", "Try example", "pencil")}
      ${button("btn-copy", "Copy", "copy", "primary")}
      ${button("btn-share", "Share link", "link")}
      ${button("btn-clear", "Clear", "clear")}
    </div>
    <p id="cipher-status" class="status" role="status"></p>
    <p class="limits">Up to 10,000 characters at a time.</p>
    <p class="hint"><a id="open-pigpen" href="/pigpen-cipher/">Open Pigpen Cipher</a></p>
  </section>
</div>`;
}

export function cipherIdentifierBody() {
  return `<p class="lede">Paste a coded message to see which classic cipher on this site it might be, then read a possible decoding.</p>
${toolBlock("identifier", "KHOOR ZRUOG")}
${howTo([
  'Type or paste into "Your message". Possible types appear as you type.',
  "Read the possible types and the decoded text under each one.",
  'Press "Copy" to copy a result, or "Open Morse Code Translator" when the type is Morse.',
])}
${example(
  "Alex found a classroom slip that only says KHOOR ZRUOG and does not know which cipher it used.",
  "KHOOR ZRUOG",
  "Caesar, shift 3 \u2192 HELLO WORLD",
)}
${faq([
  [
    "Which ciphers can this page guess?",
    "It tries only classic ciphers this site has or will have in this version: Morse code, a Caesar shift, ROT13 (a Caesar cipher that always shifts by 13 letters), Atbash (A swaps with Z), Bacon\u2019s groups of a and b, and letter-to-number codes (A is 1, Z is 26, and the Polybius square, where I and J share a cell). It does not guess ciphers this version does not cover.",
  ],
  [
    "Can it break every cipher, including modern encryption?",
    "No. It cannot break every cipher, and it does not try modern encryption. If none of these classic ciphers fit, the page says so instead of inventing a reading.",
  ],
  [
    "Does my message leave the browser?",
    "No. The guess is computed on this page. The word list is a static file that is the same for every visitor, and the request does not include what you typed. Share link copies an address whose message sits after the #.",
  ],
  [
    "Why can 8-5-12-12-15 list both A1Z26 and Polybius?",
    "Those numbers are a letter-to-number line: 8 is H, 5 is E, and 12 is L, so the line reads HELLO. Some of the same groups are also Polybius cells (a cell is two digits from 1 to 5): 12 is B and 15 is E, so that reading is BBE. A shorter line such as 8 5 is only letter-to-number, because 8 and 5 are not two-digit cells and this page does not glue them into one.",
  ],
  [
    "What if the message looks like tap code?",
    "Tap code is named in words when the marks look like pairs of knocks. This site has no tap code page yet, so the name is only a hint and is not a link.",
  ],
])}
${more("/cipher-identifier/")}`;
}

export function cipherDecoderBody() {
  return `<p class="lede">Try the classic ciphers on this site on a coded message, and see the decoded text for each one that fits.</p>
${toolBlock("decoder", "... --- ...")}
${howTo([
  'Type or paste into "Your message". A reading appears under each classic cipher that fits.',
  "Read the cipher name and the decoded text. The first row is the best match.",
  'Press "Copy" to copy the readings, or "Open Morse Code Translator" when the cipher is Morse.',
])}
${example(
  "Bea copied a string of dots and dashes from a clue and wanted the words, without first choosing a cipher.",
  "... --- ...",
  "Morse \u2192 SOS",
)}
${faq([
  [
    "Which ciphers does this decoder try?",
    "It tries the classic ciphers on this site: Caesar, ROT13, Atbash, Morse, Bacon, and letter-to-number (A1Z26 and the Polybius square). ROT13 is a Caesar cipher that always shifts by 13 letters. Atbash swaps A with Z and B with Y.",
  ],
  [
    "Will this decrypt any secret, or a modern cipher?",
    "No. The decoder only tries those classic ciphers. It does not attack modern encryption, and it leaves a message alone when none of them fit.",
  ],
  [
    "Is anything I type sent anywhere?",
    "No. The work stays in your browser. Nothing you type is added to a request. Copy and Share link stay on your device, and the shared address keeps the message after the #.",
  ],
  [
    "Why does one message sometimes show two readings?",
    "A row of numbers can be letter-to-number and also a Polybius square. The decoder lists each reading that fits, with the plaintext under that cipher, instead of keeping one and hiding the other.",
  ],
  [
    "What if it is a letter puzzle but not a simple shift?",
    "When Caesar, ROT13, and Atbash do not score well, open the Cryptogram Solver for a general letter substitution. This decoder does not pretend that every substitution is a Caesar shift.",
  ],
])}
${more("/cipher-decoder/")}`;
}
