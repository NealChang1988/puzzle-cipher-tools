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

export function morseDecoderBody() {
  return `<p class="lede">Turn dots and dashes into words. Messy marks such as bullets and long dashes are fine.</p>
${WHERE}
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="Morse Code Decoder">
    <div class="field">
      <label for="morse-decode-input">Your message</label>
      <textarea id="morse-decode-input" rows="4" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="Paste dots and dashes."></textarea>
    </div>
    <div class="field">
      <label for="morse-decode-output">Result</label>
      <textarea id="morse-decode-output" rows="3" readonly spellcheck="false"></textarea>
    </div>
    <p id="morse-decode-unknown" class="note" role="status"></p>
    <div class="actions">
      ${button("btn-example", "Try example", "pencil")}
      ${button("btn-copy", "Copy", "copy", "primary")}
      ${button("btn-share", "Share link", "link")}
      ${button("btn-clear", "Clear", "clear")}
    </div>
    <p id="morse-decode-status" class="status" role="status"></p>
    <p class="limits">Up to 10,000 characters at a time.</p>
    <p class="hint">This page reads Morse into words. <a href="/">Open the Morse Code Translator</a> for text-to-Morse and sound, or the <a href="/morse-code-alphabet-chart/">Morse Code Alphabet Chart</a> for one letter at a time. A tone file belongs on the <a href="/morse-code-audio-translator/">Morse Code Audio Translator</a>.</p>
  </section>
</div>
${howTo([
  'Type or paste dots and dashes into "Your message". The words appear as you type.',
  'Press "Try example" to load ... --- ..., which becomes SOS.',
  'Press "Copy" to copy the result, or open the Morse Code Translator on the home page for text-to-Morse and sound.',
])}
<section class="example"><h2>Example</h2>
<p>Priya copied a string of dots and dashes from a clue, some of them written as bullets, and wanted the letters.</p>
<table><thead><tr><th>Before</th><th>After</th></tr></thead>
<tbody><tr><td><pre>... --- ...</pre></td><td><pre>SOS</pre></td></tr>
<tr><td><pre>\u2022\u2022\u2022 \u2212\u2212\u2212 \u2022\u2022\u2022</pre></td><td><pre>SOS</pre></td></tr></tbody></table>
</section>
${faq([
  [
    "What if the clue uses bullets or long dashes?",
    "Those messy marks are read as dots and dashes. A bullet stands in for a dot, and a long dash stands in for a Morse dash.",
  ],
  [
    "What if the spaces are uneven?",
    "When every gap is two spaces or more, and there is no slash or new line, those gaps sit between letters of one word. The double-space bullet line in the example still reads SOS.",
  ],
  [
    "Is this a different Morse engine from the home page?",
    "No. It uses the same translator as the home Morse Code Translator, including the same spacing and the same 10,000-character limit.",
  ],
  [
    "Does what I type leave the browser?",
    "No. The words are worked out on this page. Nothing you type is uploaded.",
  ],
])}
${more("/morse-code-decoder/")}`;
}

export function morseAudioBody() {
  return `<p class="lede">Decode a Morse tone recording in your browser. Choose a local WAV; the file is not uploaded.</p>
${WHERE}
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="Morse Code Audio Translator">
    <div class="field">
      <label for="audio-file">Choose a WAV</label>
      <input id="audio-file" class="file-input" type="file" accept="audio/wav,.wav">
    </div>
    <div class="field">
      <label for="audio-wpm">Speed (WPM)</label>
      <input id="audio-wpm" type="number" min="5" max="40" value="20">
    </div>
    <p class="hint">Speed (WPM) is words per minute. 20 is a usual speed. One dot lasts 1,200 divided by that number, in milliseconds. Decoding listens for loud and quiet stretches, not for a picture of the sound.</p>
    <p id="audio-status" class="status" role="status"></p>
    <p id="audio-log" hidden></p>
    <div class="field">
      <label for="audio-morse">Morse</label>
      <textarea id="audio-morse" rows="2" readonly spellcheck="false"></textarea>
    </div>
    <div class="field">
      <label for="audio-text">Text</label>
      <textarea id="audio-text" rows="2" readonly spellcheck="false"></textarea>
    </div>
    <div class="actions">
      ${button("btn-example", "Try example", "pencil")}
      ${button("btn-copy", "Copy", "copy", "primary")}
      ${button("btn-share", "Share link", "link")}
      ${button("btn-clear", "Clear", "clear")}
    </div>
    <p class="limits">Up to 10 minutes. A longer recording is not decoded.</p>
    <p class="hint">If a recording will not decode, open the <a href="/morse-code-decoder/">Morse Code Decoder</a> and type the dots and dashes.</p>
  </section>
</div>
${howTo([
  'Choose a local WAV, or press "Try example" to decode a 20 WPM SOS tone made on this page.',
  "Read the Morse and the text when decoding finishes. Nothing is uploaded.",
  'If the recording will not decode, try the Morse Code Decoder and type the dots and dashes.',
])}
<section class="example"><h2>Example</h2>
<p>Miles downloaded a Morse tone of SOS and wanted the letters, without sending the file anywhere.</p>
<table><thead><tr><th>Before</th><th>After</th></tr></thead>
<tbody><tr><td><pre>20 WPM SOS tone</pre></td><td><pre>SOS
... --- ...</pre></td></tr></tbody></table>
</section>
${faq([
  [
    "How does this read a recording?",
    "It listens for volume: a loud stretch is a tone (a dot or a dash) and a quiet stretch is a gap. That work happens in your browser.",
  ],
  [
    "Is the file uploaded?",
    "No. The WAV stays on this page. The request for the page does not include the recording.",
  ],
  [
    "How long can the recording be?",
    "Up to 10 minutes. A longer file is refused. Shorten it, or type the dots and dashes in the Morse Code Decoder.",
  ],
  [
    "What if it cannot decode?",
    "The speed may be uneven, or the recording may be noisy. Try the Morse Code Decoder and type the dots and dashes. This page does not use a microphone.",
  ],
])}
${more("/morse-code-audio-translator/")}`;
}
