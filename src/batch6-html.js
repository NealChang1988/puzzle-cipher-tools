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

export function railFenceBody() {
  return `<p class="lede">Zigzag a message over two or more rails. Spaces are removed first.</p>
${WHERE}
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="Rail Fence Cipher">
    <div class="field">
      <label for="rail-input">Your message</label>
      <textarea id="rail-input" rows="4" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="Type a message."></textarea>
    </div>
    <div class="choices">
      <label for="rail-rails">Rails <input id="rail-rails" type="number" min="2" max="40" value="3"></label>
    </div>
    <div class="modes" role="group" aria-label="Direction">
      <button type="button" class="btn" id="mode-encode" aria-pressed="true">Encode</button>
      <button type="button" class="btn" id="mode-decode" aria-pressed="false">Decode</button>
    </div>
    <p class="hint">Spaces are removed first. Then the letters are written down and up across the rails, and read off one rail at a time. The default is 3 rails. Use 2 or more.</p>
    <div class="field">
      <label for="rail-output">Result</label>
      <textarea id="rail-output" rows="3" readonly spellcheck="false"></textarea>
    </div>
    <p id="rail-note" class="note" role="status"></p>
    <div class="actions">
      ${button("btn-example", "Try example", "pencil")}
      ${button("btn-copy", "Copy", "copy", "primary")}
      ${button("btn-share", "Share link", "link")}
      ${button("btn-clear", "Clear", "clear")}
    </div>
    <p id="rail-status" class="status" role="status"></p>
    <p class="limits">Up to 10,000 characters at a time. A staff wrap that reads columns instead of a zigzag is on the <a href="/scytale-cipher/">Scytale Cipher</a> page.</p>
  </section>
</div>
${howTo([
  'Type a message into "Your message" and set the number of rails (2 or more; the default is 3).',
  'Choose encode or decode. Spaces are removed first. Press "Try example" to load the classic 3-rail line.',
  'Press "Copy" to copy the result.',
])}
<section class="example"><h2>Example</h2>
<p>Owen had the textbook line WE ARE DISCOVERED FLEE AT ONCE and needed it written across three rails, after being told the spaces come off first.</p>
<table><thead><tr><th>Before</th><th>After</th></tr></thead>
<tbody><tr><td><pre>WE ARE DISCOVERED FLEE AT ONCE
3 rails, encode</pre></td><td><pre>WECRLTEERDSOEEFEAOCAIVDEN</pre></td></tr></tbody></table>
</section>
${faq([
  [
    "What is a rail fence?",
    "A rail fence is a zigzag. You write the letters down and up across a few rows, called rails, then read each row in turn.",
  ],
  [
    "What happens to spaces?",
    "Spaces are removed first. The note under the result says so when your message had spaces.",
  ],
  [
    "How many rails can I use?",
    "The default is 3. The smallest number is 2. A smaller number is not a rail fence, so the page asks you to use 2 or more and does not invent an output.",
  ],
  [
    "Why does the decoded line have no spaces?",
    "The spaces were already removed before the zigzag was written. Decoding WECRLTEERDSOEEFEAOCAIVDEN at 3 rails returns WEAREDISCOVEREDFLEEATONCE. The work stays in your browser.",
  ],
])}
${more("/rail-fence-cipher/")}`;
}

export function morsePracticeBody() {
  return `<p class="lede">Hear a short Morse message and type it back, or look at the letters and type the Morse.</p>
${WHERE}
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="Morse Code Practice">
    <div class="modes" role="group" aria-label="Drill">
      <button type="button" class="btn" id="mode-hear" aria-pressed="true">Hear it</button>
      <button type="button" class="btn" id="mode-read" aria-pressed="false">See the letters</button>
    </div>
    <div class="choices">
      <label for="practice-wpm">Speed (WPM) <input id="practice-wpm" type="number" min="5" max="40" value="20"></label>
    </div>
    <p id="practice-prompt" class="hint">Press Try example to hear a short signal at 20 WPM.</p>
    <div class="field">
      <label for="practice-answer">Your answer</label>
      <textarea id="practice-answer" rows="2" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="Type what you heard."></textarea>
    </div>
    <p id="practice-verdict" class="status" role="status"></p>
    <p id="practice-reveal" class="hint" hidden></p>
    <div class="actions">
      ${button("btn-example", "Try example", "pencil")}
      ${button("btn-play", "Play", "play")}
      ${button("btn-again", "Play again", "play")}
      ${button("btn-wav", "Download WAV", "download")}
      ${button("btn-new", "New word", "refresh")}
      ${button("btn-reveal", "Show answer", "check").replace('id="btn-reveal"', 'id="btn-reveal" hidden')}
      ${button("btn-share", "Share link", "link")}
      ${button("btn-clear", "Clear", "clear")}
    </div>
    <p id="practice-status" class="status" role="status"></p>
    <p class="limits">Speed is 5 to 40 words per minute. 20 is the usual speed. A three-letter signal at 20 WPM lasts 1,620 ms. Sound stays within the 10 minute limit.</p>
    <p class="hint">There is no microphone. <a href="/">Open the Morse Code Translator</a> for the full toolbox.</p>
  </section>
</div>
${howTo([
  'Press "Try example" (or Play) to hear a short signal at 20 WPM.',
  "Type what you heard. Capital letters and small letters count as the same answer.",
  'Press "Play again" if you want another listen, or press "Download WAV".',
])}
<section class="example"><h2>Example</h2>
<p>Priya wanted to practise hearing a short signal and typing it back, and to know whether she was right, without sending anything away.</p>
<table><thead><tr><th>Before</th><th>After</th></tr></thead>
<tbody><tr><td><pre>20 WPM tone
1,620 ms</pre></td><td><pre>Correct.</pre></td></tr></tbody></table>
</section>
${faq([
  [
    "Which sound is this?",
    "It uses the same sound engine as the home Morse Code Translator. A dot, a dash, and the gaps follow the same timing.",
  ],
  [
    "How long is the example tone at 20 WPM?",
    "The example tone is 27 units, which is 1,620 ms at 20 words per minute. There is no extra pause after the last tone.",
  ],
  [
    "Does capitalisation matter?",
    "No. Capital letters and small letters count as the same answer. A different letter is not correct.",
  ],
  [
    "Is there a microphone?",
    "No. This page only plays tones. Nothing you type is uploaded, and the work stays in your browser.",
  ],
])}
${more("/morse-code-practice/")}`;
}
