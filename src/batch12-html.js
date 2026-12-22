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

export function anagramGeneratorBody() {
  return `<p class="lede">Rearrange a name or phrase into real English words, using every letter. This is a different tool from the Anagram Solver. It works as an anagram maker for names, phrases and word games.</p>
${WHERE}
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="Anagram Generator">
    <div class="field">
      <label for="anagram-input">Name or phrase</label>
      <textarea id="anagram-input" rows="2" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="CLINT EASTWOOD"></textarea>
    </div>
    <label class="choice">Words in the phrase
      <select id="anagram-count">
        <option value="2-3" selected>2 to 3 words</option>
        <option value="2">2 words</option>
        <option value="3">3 words</option>
        <option value="4">4 words</option>
        <option value="2-4">2 to 4 words</option>
      </select>
    </label>
    <p class="hint">Press "Find phrases". The list does not update on every keystroke. Common words are listed first, and every letter is used.</p>
    <div class="actions primary-actions">
      ${button("btn-find", "Find phrases", "search", "primary")}
    </div>
    <p id="anagram-status" class="status" role="status"></p>
    <div id="anagram-results" class="results"></div>
    <div class="actions">
      ${button("btn-example", "Try example", "pencil")}
      ${button("btn-copy", "Copy", "copy")}
      ${button("btn-share", "Share link", "link")}
      ${button("btn-clear", "Clear", "clear")}
    </div>
    <p class="fine">Words from the ENABLE word list. Not an official tournament word list.</p>
    <p class="cross">The <a href="/anagram-solver/">Anagram Solver</a> finds single words you can spell from a pile of letters, including leftovers and wildcards.</p>
    <p class="limits">Up to 22 letters. Each word is at least 3 letters. The search stops after about 6 seconds and shows the phrases found so far.</p>
  </section>
</div>
${howTo([
  "Type a name or phrase. Every letter will be used.",
  'Press "Try example" to load CLINT EASTWOOD, which includes OLD WEST ACTION in the results.',
  'Press "Copy" to copy a phrase. The words come from the ENABLE word list, which is not an official tournament list.',
])}
<section class="example"><h2>Example</h2>
<p>Priya wanted to turn the name CLINT EASTWOOD into a real English phrase, and to see OLD WEST ACTION in the list.</p>
<table><thead><tr><th>Before</th><th>After</th></tr></thead>
<tbody><tr><td><pre>CLINT EASTWOOD</pre></td><td><pre>OLD WEST ACTION</pre></td></tr></tbody></table>
</section>
${faq([
  [
    "Does a phrase use every letter?",
    "Yes. Spaces in the name are ignored, and every letter is used in the phrase. Nothing is left over.",
  ],
  [
    "Is this the Anagram Solver?",
    'No. The Anagram Solver finds one word, and it can leave letters unused. This page builds a phrase of 2 to 4 words. Open the <a href="/anagram-solver/">Anagram Solver</a> for a single word.',
  ],
  [
    "Where do the words come from?",
    "Words from the ENABLE word list. Not an official tournament word list. Offensive words are left out. Common words are listed first.",
  ],
  [
    "Does this leave the browser?",
    "No. The word list is the same file for every visitor. The name you type is not uploaded.",
  ],
])}
${more("/anagram-generator/")}`;
}

export function sosMorseBody() {
  return `<p class="lede">SOS is the international distress signal in Morse: three short, three long, three short. Play it, download a WAV, or try another word.</p>
${WHERE}
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="SOS Morse Code">
    <div class="field">
      <label for="sos-input">Your message</label>
      <textarea id="sos-input" rows="2" spellcheck="false" autocomplete="off" autocapitalize="off">SOS</textarea>
    </div>
    <div class="field">
      <label for="sos-output">Result</label>
      <textarea id="sos-output" rows="2" readonly spellcheck="false"></textarea>
    </div>
    <p id="sos-note" class="note" role="status"></p>
    <p id="sos-timing" class="hint"></p>
    <p class="hint">This is the Morse spelling of the international distress signal: three short, three long, three short. The sound is 20 words per minute. A dot is 60 ms and a dash is 180 ms. The SOS signal is 27 units, which is 1,620 ms, with no extra pause after the last tone.</p>
    <div class="actions">
      ${button("btn-example", "Try example", "pencil")}
      ${button("btn-play", "Play", "play", "primary")}
      ${button("btn-wav", "Download WAV", "download")}
      ${button("btn-copy", "Copy", "copy")}
      ${button("btn-share", "Share link", "link")}
      ${button("btn-clear", "Clear", "clear")}
    </div>
    <p id="sos-status" class="status" role="status"></p>
    <p class="limits">Up to 10,000 characters. Sound is limited to 10 minutes.</p>
  </section>
</div>
${howTo([
  "The page opens with SOS already filled, written as ... --- ...",
  'Press Play to hear three short, three long, three short, or press Download WAV to keep the sound.',
  "Type another word in the box if you want a different message. Messy dots and dashes still read as letters.",
])}
<section class="example"><h2>Example</h2>
<p>Sam wanted to see how SOS is written in Morse, hear the sound, and download a WAV.</p>
<table><thead><tr><th>Before</th><th>After</th></tr></thead>
<tbody><tr><td><pre>SOS</pre></td><td><pre>... --- ...</pre></td></tr></tbody></table>
</section>
${faq([
  [
    "How is SOS written?",
    "Three short, three long, three short. In dots and dashes that is ... --- ...",
  ],
  [
    "Is SOS a distress signal?",
    "Yes. SOS is the international distress signal in Morse. This page shows that Morse spelling. It is not a substitute for calling for help.",
  ],
  [
    "Can I try another word?",
    "Yes. Type it in Your message. Another word uses the same Morse engine as the rest of this site, including messy bullets and minus signs.",
  ],
  [
    "Does this leave the browser?",
    "No. The work stays in your browser. Nothing you type is uploaded.",
  ],
])}
${more("/sos-morse-code/")}`;
}
