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

function example(intro, before, after) {
  return `<section class="example"><h2>Example</h2><p>${esc(intro)}</p>
<table><thead><tr><th>Before</th><th>After</th></tr></thead>
<tbody><tr><td><pre>${esc(before)}</pre></td><td><pre>${esc(after)}</pre></td></tr></tbody></table></section>`;
}

const RELATED = [
  "/crossword-solver/",
  "/hangman-solver/",
  "/word-ladder-solver/",
  "/anagram-solver/",
  "/unscramble-words/",
];

function more(current) {
  const cards = RELATED.map((path) => tools.find((tool) => tool.path === path))
    .filter((tool) => tool && tool.path !== current)
    .map((tool) => `<li class="card"><a href="${tool.path}">${esc(tool.name)}</a><p>${esc(tool.blurb)}</p></li>`)
    .join("");
  return `<section class="more"><h2>More puzzle tools</h2><ul class="cards">${cards}</ul></section>`;
}

function lengthOptions() {
  let html = `<option value="">Any</option>`;
  for (let n = 2; n <= 28; n++) html += `<option value="${n}">${n}</option>`;
  return html;
}

function pressed(id, label, iconName, on) {
  return button(id, label, iconName, "ml-extra").replace(
    `id="${id}"`,
    `id="${id}" aria-pressed="${on ? "true" : "false"}"`,
  );
}

export function patternCrossLink(current) {
  const parts = [
    ["/crossword-solver/", "Crossword Solver", "is for a fixed-length grid where * is 1 letter"],
    ["/hangman-solver/", "Hangman Solver", "is for known positions plus guessed wrong letters"],
    [
      "/missing-letter-word-finder/",
      "Missing Letter Word Finder",
      "is for a flexible pattern where _, ?, and . are 1 letter, * is 0 or more letters, plus length, exclude, starts-with, and ends-with filters",
    ],
  ];
  const line = (path, name, rest) => {
    const label = path === current ? name : `<a href="${path}">${name}</a>`;
    return `${label} ${rest}`;
  };
  if (current === "/missing-letter-word-finder/") {
    const copy = parts.map(([path, name, rest]) => {
      const detail =
        path === current
          ? "is for a flexible pattern where _, ?, and . are 1 letter, * is 0 or more letters, plus length, exclude, Starts with, and Ends with filters"
          : rest;
      return `<p class="limits ml-cross">${line(path, name, detail)}.</p>`;
    });
    return copy.join("");
  }
  const text = parts.map(([path, name, rest]) => line(path, name, rest)).join("; ");
  return `<p class="limits">${text}.</p>`;
}

const WHERE = `<p class="where">Everything runs in your browser; nothing you type is uploaded.</p>`;

export function missingLetterBody() {
  return `<p class="lede">Find English words that fit a pattern. _, ?, or . stands for one missing letter, and * stands for any run of letters.</p>
<div class="tool-wrap" id="tool">
  ${WHERE}
  <section class="tool ml-tool" aria-label="Missing Letter Word Finder">
    <label for="ml-pattern">Pattern</label>
    <input id="ml-pattern" type="text" spellcheck="false" autocomplete="off" autocapitalize="off" enterkeyhint="search" placeholder="A_P_E">
    <p class="hint">_, ?, or . stands for one missing letter. * is any run of letters, including none.</p>
    <label for="ml-length">Word length</label>
    <select id="ml-length">${lengthOptions()}</select>
    <div class="ml-advanced">
      <button type="button" class="btn ml-filters-toggle" id="ml-filters-toggle" aria-expanded="false" aria-controls="ml-advanced-fields">More filters</button>
      <div id="ml-advanced-fields">
        <label for="ml-exclude">Exclude letters</label>
        <input id="ml-exclude" type="text" spellcheck="false" autocomplete="off" autocapitalize="off" enterkeyhint="search" placeholder="o">
        <label for="ml-starts">Starts with</label>
        <input id="ml-starts" type="text" spellcheck="false" autocomplete="off" autocapitalize="off" enterkeyhint="search" placeholder="st">
        <label for="ml-ends">Ends with</label>
        <input id="ml-ends" type="text" spellcheck="false" autocomplete="off" autocapitalize="off" enterkeyhint="search" placeholder="y">
      </div>
    </div>
    <div class="ml-work">
      <div class="actions ml-primary">
        ${button("btn-example", "Try example", "pencil")}
        ${button("btn-find", "Find words", "search", "primary")}
      </div>
      <div class="actions ml-secondary">
        ${pressed("btn-by-length", "By length", "lengths", true)}
        ${pressed("btn-az", "A\u2013Z", "az", false)}
        ${button("btn-copy", "Copy all", "copy")}
        ${button("btn-link", "Copy link", "link")}
        ${button("btn-more", "Show more", "chevron").replace('id="btn-more"', 'id="btn-more" hidden')}
        ${button("btn-clear", "Clear", "clear")}
      </div>
      <div id="ml-results" class="results" aria-live="polite">Matching words will show up here.</div>
    </div>
    <p id="ml-status" class="status" role="status"></p>
    <p class="fine">Words from ENABLE (a free English word list). Not an official tournament word list.</p>
    <p class="limits">2 to 28 letters. At least one known letter is required, except a blank pattern of 2 or 3 letters. The list shows 300 words at a time. Offensive words are hidden.</p>
    ${patternCrossLink("/missing-letter-word-finder/")}
  </section>
</div>
${howTo([
  'Type a pattern into "Pattern", or press "Try example". _, ?, or . stands for one missing letter, and * stands for any run of letters.',
  'Set "Word length", "Exclude letters", "Starts with", or "Ends with" if you need them, then press "Find words".',
  'Press "Copy all" to copy every match, or "Copy link" to copy a link that opens this search again. Press "Show more" for the next words, "A\u2013Z" to sort alphabetically, or "By length" to group by word length.',
])}
${example(
  "Jordan knows the first, third, and fifth letters and types A_P_E.",
  "A_P_E",
  "ample, apple",
)}
${faq([
  [
    "What do _, ?, ., and * mean?",
    "_, ?, or . stands for one missing letter. * stands for any run of letters, including none. A_P_E, a?p?e, A . P . E, and a p e all search for the same words.",
  ],
  [
    "What if the length does not match the pattern?",
    "A pattern with no * already has a length. If you pick a different Word length, the page explains the mismatch instead of showing an empty list. This word list has no words longer than 28 letters.",
  ],
  [
    "Why is a word missing?",
    "Offensive words are hidden, and the count says how many. Words that use an excluded letter are left out. The list is ENABLE (a free English word list), not an official tournament word list.",
  ],
  [
    "Which tool should I open?",
    "Use this page for a flexible pattern. Crossword Solver keeps every blank as one letter, including *. Hangman Solver also sets aside letters you already guessed wrong.",
  ],
])}
${more("/missing-letter-word-finder/")}`;
}
