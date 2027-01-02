import { button } from "./icons.js";
import { CUNEIFORM_SIGNS } from "./lib/cuneiform-signs.js";
import { DEFAULT_BOOK } from "./lib/book-cipher.js";
import { DEFAULT_CAGES, cageLabel } from "./lib/math-cage.js";
import { DEFAULT_HEART, cluesFromGrid, formatClues } from "./lib/nonogram-maker.js";
import { chartRows } from "./lib/semaphore.js";
import { DEFAULT_PUZZLE } from "./lib/zebra.js";

function esc(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const WHERE = `<p class="where">Files and text stay in your browser. Nothing you type is uploaded.</p>`;

function qa(items) {
  return `<section class="faq"><h2>FAQ</h2>${items
    .map(([q, a]) => `<h3>${esc(q)}</h3><p>${a}</p>`)
    .join("")}</section>`;
}

function example(intro, before, after) {
  return `<section class="example"><h2>Worked example</h2><p>${esc(intro)}</p>
<table><thead><tr><th>Before</th><th>After</th></tr></thead>
<tbody><tr><td><pre>${esc(before)}</pre></td><td><pre>${esc(after)}</pre></td></tr></tbody></table></section>`;
}

function mistakes(items) {
  return `<section class="mistakes"><h2>Common mistakes and reading results</h2>${items.map((p) => `<p>${p}</p>`).join("")}</section>`;
}

function uses(items) {
  return `<section class="uses"><h2>Use cases</h2>${items.map((p) => `<p>${p}</p>`).join("")}<p>These pages are for adult puzzles and learning. They are not secure encryption and they are not a substitute for modern cryptography.</p></section>`;
}

function extra(paragraphs) {
  return paragraphs.map((p) => `<p>${p}</p>`).join("");
}

export function scytaleBody() {
  return `<p class="lede">Wrap a message on a letter grid, then read the columns to encode it, or reverse the wrap to decode it.</p>
${WHERE}
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="Scytale Cipher">
    <div class="pair">
      <div class="field">
        <label for="scytale-input">Your message</label>
        <textarea id="scytale-input" rows="4" spellcheck="false" autocomplete="off">ATTACKATDAWN</textarea>
      </div>
      <div class="field">
        <label for="scytale-output">Result</label>
        <textarea id="scytale-output" rows="4" readonly spellcheck="false"></textarea>
      </div>
    </div>
    <div class="modes" role="group" aria-label="Direction">
      <button type="button" class="btn" id="mode-encode" aria-pressed="true">Encode</button>
      <button type="button" class="btn" id="mode-decode" aria-pressed="false">Decode</button>
    </div>
    <div class="choices">
      <label for="scytale-cols">Letters per row <input id="scytale-cols" type="number" min="2" max="20" value="4"></label>
      <label for="scytale-pad">Pad letter <input id="scytale-pad" type="text" maxlength="1" value="X"></label>
    </div>
    <div id="scytale-grid" class="letter-grid-wrap" aria-live="polite"></div>
    <p class="hint">The grid writes the message row by row. Encode reads it column by column. Playback walks those steps in order.</p>
    <div class="actions">
      ${button("btn-example", "Load example", "pencil")}
      ${button("btn-play", "Play steps", "play")}
      ${button("btn-swap", "Swap input and output", "refresh")}
      ${button("btn-all", "Try all sizes", "search")}
      ${button("btn-copy", "Copy result", "copy", "primary")}
      ${button("btn-clear", "Clear and start over", "clear")}
    </div>
    <p id="scytale-note" class="note" role="status"></p>
    <p id="scytale-status" class="status" role="status"></p>
    <div id="scytale-all" class="results" hidden></div>
    <p class="limits">Up to 1,000 characters. Letters per row run from 2 to 20. Your settings are saved on this device.</p>
  </section>
</div>
<section class="reference"><h2>How the wrap works</h2>
<p>A scytale is a staff of a chosen thickness. The writer winds a strip around the staff and writes along the length. When the strip is unwound, the letters sit in a scrambled order. This page models that wrap as a grid. You choose how many letters fit in one turn, which is the number of columns. The message is written left to right, then the next row, until every letter is placed. If the last row is short, the pad letter fills the empty cells so the rectangle is complete. Encoding then reads down each column, from the first column to the last. Decoding rebuilds the same rectangle from the column stream and reads the rows back out.</p>
<p>The default staff holds 4 letters per row. ATTACKATDAWN fills three rows of four with no leftover cells: ATTA, CKAT, and DAWN. Reading down the columns gives ACDTKATAWATN. A 10-letter line such as ABCDEFGHIJ needs two pad letters, so the grid becomes 12 cells and the pad letters travel with the encoded text.</p>
<table><thead><tr><th>Step</th><th>What you see</th></tr></thead>
<tbody>
<tr><td>Clean the line</td><td>Spaces and punctuation are removed. Only A to Z stay.</td></tr>
<tr><td>Write rows</td><td>Fill each row with the chosen number of letters.</td></tr>
<tr><td>Pad if needed</td><td>The pad letter, X by default, fills a short last row.</td></tr>
<tr><td>Read columns</td><td>Encode by reading top to bottom, column after column.</td></tr>
</tbody></table>
</section>
${example(
  "A night watch writes ATTACK AT DAWN on a staff that holds 4 letters per turn.",
  "ATTACK AT DAWN\n4 letters per row",
  "Rows: ATTA / CKAT / DAWN\nEncoded: ACDTKATAWATN\nDecoded with 4: ATTACKATDAWN",
)}
${mistakes([
  "If you leave the spaces in ATTACK AT DAWN, the page still removes them and says so. The encoded line is ACDTKATAWATN, the same as ATTACKATDAWN.",
  "Decode needs the same letters-per-row count that was used to encode. A wrong count either fails the length check or produces a different reading. Try all sizes lists every count from 2 to 20 whose length divides the message.",
  "Pad letters stay in the decoded line. If the original message did not end with X, remove a trailing pad yourself after you read the note.",
  "An empty box, a pad that is not one letter, or a column count outside 2 to 20 shows a plain error. The result is cleared and Copy result stays off until the input is valid.",
])}
${uses([
  "Teachers use a scytale to show transposition: the letters stay the same, but their places change. A classroom can encode a short order, pass the strip, and decode it with the same staff size.",
  "Puzzle hunts often hide a line on a paper strip. This page lets you test a guessed width, play the wrap step by step, and compare Try all sizes when the width is unknown.",
  "The tool is a teaching model of an ancient staff cipher. Anyone who knows the width can read the message, so it is a puzzle, not a lock.",
])}
${extra([
  "The visual grid is the same rectangle the algorithm uses. During playback, each cell lights in write order and then in read order so you can match a paper wrap to the on-screen result. Swap input and output moves the result into the message box so you can reverse direction without retyping. Load example restores ATTACKATDAWN, 4 letters per row, pad X, and Encode. Clear and start over empties the message and the result. Reset defaults restores the starting example.",
  "A longer message simply adds rows. The column count stays the staff size. If you type more than 1,000 characters, the page asks you to shorten the line. Mixed case is treated as capital letters, because a paper strip usually ignores case. Digits and marks are dropped with the spaces, and the note lists that cleaning step so a missing comma is not a silent change.",
  "When you decode, the column stream is written down each column of a rectangle whose height is the message length divided by the column count. If that division is not whole, the page refuses to invent pad letters and tells you to try another size. That is why Try all sizes is useful after a hunt: it shows every legal unwrap from 2 through 20.",
])}
${qa([
  ["Why were my spaces removed?", "A scytale wrap uses letters only. Spaces and punctuation are removed first, and the note under the result says so."],
  ["What does the pad letter do?", "If the letter count is not a multiple of the row width, the pad letter fills the last row. Ten letters at width 4 pad two X letters to 12."],
  ["How do I decode if I do not know the width?", "Switch to Decode and press Try all sizes. The page lists every width from 2 to 20 that divides the letter count."],
  ["Does decoding hide the pad letters?", "No. Pad letters stay in the decoded line, and a note tells you they were kept."],
])}
`;
}

export function zebraBody() {
  const clues = DEFAULT_PUZZLE.clues.map((clue, i) => `<li>${esc(clue.text)}</li>`).join("");
  return `<p class="lede">Play a small logic-grid puzzle, mark yes and no, or build your own clues.</p>
${WHERE}
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="Zebra Puzzle">
    <div class="choices">
      <label for="zebra-size">Houses <select id="zebra-size"><option value="3" selected>3</option><option value="4">4</option><option value="5">5</option><option value="custom">Build your own</option></select></label>
    </div>
    <div class="actions zebra-actions">
      ${button("btn-check-marks", "Check marks", "check")}
      ${button("btn-check", "Check answer", "check")}
      ${button("btn-solve", "Solve", "bulb", "primary")}
      ${button("btn-undo", "Undo", "refresh")}
    </div>
    <p id="zebra-status" class="status" role="status"></p>
    <ol id="zebra-clues" class="clue-list">${clues}</ol>
    <div id="zebra-builder" hidden>
      <label for="zebra-custom">Categories and clues</label>
      <textarea id="zebra-custom" rows="6" spellcheck="false" placeholder="Name: Alex, Blair, Casey"></textarea>
      <p class="hint">Write one category per line as Name: item, item. Then write clues such as Blair at 2, Coffee same Dog, Juice left Milk, or Bird next Frog. Up to 5 categories, 5 items, and 30 clues.</p>
    </div>
    <div id="zebra-grid" class="zebra-board" role="grid" aria-label="Logic grid"></div>
    <div class="actions">
      ${button("btn-example", "Load example", "pencil")}
      ${button("btn-pdf", "Download blank puzzle PDF", "download")}
      ${button("btn-answer-pdf", "Download answer PDF", "download")}
      ${button("btn-copy", "Copy result", "copy")}
      ${button("btn-clear", "Clear and start over", "clear")}
    </div>
    <pre id="zebra-output" class="result-block"></pre>
    <p class="limits">Built-in puzzles use 3 to 5 houses. Your settings are saved on this device. The blank PDF never includes the answer.</p>
  </section>
</div>
<section class="reference"><h2>Logic-grid rules</h2>
<p>Each house holds one item from every category. No item is shared by two houses. A clue either pins an item to a house, joins two items in the same house, keeps two items apart, places one item immediately left of another, or says two items stand next to each other in either order. The grid is a set of pair tables. A blank cell is unknown. One tap marks No with a cross. A second tap marks Yes with a tick. A third tap clears the cell. Marking Yes also marks the rest of that row and column as No, because a yes uses up both items. Undo steps back through those marks.</p>
<table><thead><tr><th>Clue type</th><th>Meaning</th></tr></thead>
<tbody>
<tr><td>Item at position</td><td>That item belongs to the named house.</td></tr>
<tr><td>Same position</td><td>The two items share a house.</td></tr>
<tr><td>Different position</td><td>The two items do not share a house.</td></tr>
<tr><td>Immediately left of</td><td>The first item sits in the house just left of the second.</td></tr>
<tr><td>Next to</td><td>The houses touch, left or right.</td></tr>
</tbody></table>
<p>The starting puzzle uses three houses. Blair lives in house 2. Tea is in house 1. The coffee drinker owns a dog. Casey owns a fish. House 1 owns a cat. Those five clues leave one arrangement: house 1 Alex, tea, cat; house 2 Blair, coffee, dog; house 3 Casey, juice, fish.</p>
</section>
${example(
  "A reader starts with the three-house puzzle and asks the solver to confirm the unique arrangement.",
  "Blair in house 2; Tea in house 1; Coffee with Dog; Casey with Fish; Cat in house 1",
  "1 Alex / Tea / Cat\n2 Blair / Coffee / Dog\n3 Casey / Juice / Fish",
)}
${mistakes([
  "A Yes mark is a claim that two items share a house. If you tick the wrong pair, Check marks reports the clash. Clear the cell or press Undo.",
  "Solve looks for a unique arrangement. If two full arrangements fit, the page says Multiple solutions and shows two of them. If the clues fight, it says No solution.",
  "Download blank puzzle PDF prints the current clues and a blank logic grid only. The answer stays on the separate answer PDF.",
  "Build your own needs one item per house in every category. A short list or a clue that names an unknown item shows an error instead of a silent skip.",
])}
${uses([
  "Logic-grid puzzles train careful reading. You mark what cannot be true, then what must be true, and only then ask Solve to confirm.",
  "A teacher can print the blank PDF for a group and keep the answer PDF aside. The 4-house and 5-house boards add more pairs without changing the mark cycle.",
  "This is a paper-style puzzle, not a security tool. The clues are public, and the solver simply searches the small set of arrangements.",
])}
${extra([
  "The built-in boards are original classroom puzzles. The three-house board is the default. The four-house board adds Drew, milk, and a bird. The five-house board adds Eden, water, and a frog. Each board is checked for a unique solution before it is shown. When you switch house counts, the grid rebuilds and the marks start blank.",
  "Check answer compares a completed set of Yes marks with the unique solution. If the puzzle is not unique, the page says so and does not pretend there is one answer. Copy result copies the house-by-house reading, or the No solution line, or the two sample arrangements when more than one fit.",
  "Keyboard users can move through the grid with arrow keys and cycle a cell with Enter or Space. The same cycle works with a tap. Wide boards scroll inside the grid box so the page itself stays within a phone width. Load example restores the three-house board. Clear and start over empties marks and the result. Reset defaults restores the starting puzzle.",
  "When you build your own puzzle, keep names short and unique. Two items with the same spelling would collapse into one. Clue lines are read in order, and a line the page cannot parse is listed as an error. The solver stops after two solutions, which is enough to tell unique from multiple without listing every arrangement of a five-house board.",
])}
${qa([
  ["How do the grid cells work?", "Each cell starts blank. The first tap marks No, the second marks Yes, and the third clears it. Yes also marks the rest of that row and column as No."],
  ["What does Solve report?", "Solve reports a unique house list, Multiple solutions with two examples, or No solution when the clues contradict."],
  ["Does the puzzle PDF include the answer?", "No. Download blank puzzle PDF has the current clues and a blank logic grid only. Use Download answer PDF for the solution."],
])}
`;
}

export function semaphoreBody() {
  const rows = chartRows()
    .map(
      (row) =>
        `<tr><td>${esc(row.letter)}</td><td>${esc(row.left)}</td><td>${esc(row.right)}</td></tr>`,
    )
    .join("");
  return `<p class="lede">Turn text into semaphore flag positions, or tap the chart to read flags back as text.</p>
${WHERE}
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="Semaphore Flag">
    <div class="modes" role="group" aria-label="Direction">
      <button type="button" class="btn" id="mode-encode" aria-pressed="true">Text to flags</button>
      <button type="button" class="btn" id="mode-decode" aria-pressed="false">Flags to text</button>
    </div>
    <div class="pair">
      <div class="field">
        <label for="sema-input">Your message</label>
        <textarea id="sema-input" rows="3" spellcheck="false" autocomplete="off">HELP ME</textarea>
      </div>
      <div class="field">
        <label for="sema-output">Result</label>
        <textarea id="sema-output" rows="3" readonly spellcheck="false"></textarea>
      </div>
    </div>
    <p class="caption">Shown as you see the signaler</p>
    <div id="sema-stage" class="sema-stage" aria-live="polite"></div>
    <div id="sema-decode" hidden>
      <p>Left flag <span id="sema-left-label">down</span> · Right flag <span id="sema-right-label">down</span></p>
      <div class="actions">
        ${button("btn-left-rot", "Rotate left flag", "refresh")}
        ${button("btn-right-rot", "Rotate right flag", "refresh")}
        ${button("btn-append", "Add this pose", "check", "primary")}
        ${button("btn-space", "Insert space", "pencil")}
        ${button("btn-undo", "Undo", "clear")}
      </div>
    </div>
    <div class="actions">
      ${button("btn-example", "Load example", "pencil")}
      ${button("btn-copy", "Copy result", "copy", "primary")}
      ${button("btn-png", "Download PNG", "image")}
      ${button("btn-clear", "Clear and start over", "clear")}
    </div>
    <p id="sema-status" class="status" role="status"></p>
    <p class="limits">Up to 200 characters. Your settings are saved on this device.</p>
  </section>
</div>
<section class="reference"><h2>Semaphore chart</h2>
<p>Each letter is a pair of flag directions as you face the signaler. Numbers 1 to 9 use the same poses as A to I. Zero uses the pose for K. A number run starts with Numbers follow and ends with Letters follow when letters return. The chart below is ordinary HTML, so it stays visible even if scripts are off.</p>
<table class="sema-chart"><thead><tr><th>Sign</th><th>Left flag as you see it</th><th>Right flag as you see it</th></tr></thead>
<tbody>${rows}</tbody></table>
</section>
${example(
  "A shore party sends HELP ME, then checks the mixed line A12B.",
  "HELP ME\nA12B",
  "HELP ME as letter poses\nA12B → A, Numbers follow, A, B, Letters follow, B",
)}
${mistakes([
  "The diagrams are drawn from the viewer's side, facing the signaler. If you copy a chart drawn from the signaler's own view, left and right swap.",
  "A12B is not four letter poses. After A, the page inserts Numbers follow, sends A and B for 1 and 2, then Letters follow, then B.",
  "Unsupported marks such as ! are listed with their positions. They are not dropped in silence.",
  "In Flags to text, tap a chart letter or rotate the two flags through the eight directions, then add the pose. Undo removes the last pose. Insert space adds a word gap.",
])}
${uses([
  "Scouts and maritime students use semaphore to send short daylight messages. This page lets you preview each pose before you stand up with flags.",
  "Puzzle hunts sometimes print a row of stick figures. Flags to text lets you tap the matching chart letters and read the line.",
  "Semaphore is a visual code for people who can see the flags. It is not encryption.",
])}
${extra([
  "The eight directions are down, down-left, left, up-left, up, up-right, right, and down-right. Both flags never share a direction except in the rest pose used for a space. The page draws a simple figure and two flags, then writes the caption Shown as you see the signaler under the stage so a printed screenshot still says which way the figure faces.",
  "Download PNG saves the current strip of poses. Copy result copies the letter or the decoded text. Load example restores HELP ME in Text to flags. Clear and start over empties the message, the pose list, and the result. Reset defaults restores HELP ME.",
  "When a message mixes letters and numbers, the control signs matter as much as the letter poses. If you forget Numbers follow, a reader will treat the next pose as a letter. If you forget Letters follow, later letters will be read as digits. The encoder inserts those control signs for you and names them in the result list.",
  "The reference chart includes A to Z, 0 to 9, Numbers follow, and Letters follow. Clicking a chart row in decode mode appends that sign. Keyboard users can focus a row and press Enter. The rotate buttons move one flag by one of the eight steps, which is the same set of directions used in the drawings.",
])}
${qa([
  ["Which way is the figure facing?", "The drawings show the signaler as you see them. The caption says Shown as you see the signaler."],
  ["How are numbers sent?", "Numbers 1 to 9 use A to I, and 0 uses K. The run starts with Numbers follow and ends with Letters follow when letters return."],
  ["What happens to a mark such as !?", "The page lists the unsupported character and its position. It does not drop the mark in silence."],
])}
`;
}

export function bookBody() {
  return `<p class="lede">Encode words as line and word numbers from a shared text, or decode those numbers back into words.</p>
${WHERE}
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="Book Cipher">
    <div class="modes" role="group" aria-label="Direction">
      <button type="button" class="btn" id="mode-encode" aria-pressed="true">Encode</button>
      <button type="button" class="btn" id="mode-decode" aria-pressed="false">Decode</button>
    </div>
    <label for="book-text">Shared text</label>
    <textarea id="book-text" rows="4" spellcheck="false">${esc(DEFAULT_BOOK)}</textarea>
    <label for="book-file">Open a local UTF-8 text file</label>
    <input id="book-file" type="file" accept=".txt,text/plain">
    <p id="book-count" class="note">3 lines, 12 words</p>
    <label for="book-message">Message or encoded numbers</label>
    <textarea id="book-message" rows="3" spellcheck="false">The fox meets</textarea>
    <div class="choices">
      <label><input type="radio" name="book-num" id="book-line" value="line" checked> Line:word</label>
      <label><input type="radio" name="book-num" id="book-whole" value="whole"> Whole-text word number</label>
      <label><input type="radio" name="book-rep" id="book-first" value="first" checked> First occurrence</label>
      <label><input type="radio" name="book-rep" id="book-rotate" value="rotate"> Rotate occurrences</label>
      <label><input type="checkbox" id="book-spell"> Letter-by-letter spelling for missing words</label>
    </div>
    <div class="field">
      <label for="book-output">Result</label>
      <textarea id="book-output" rows="3" readonly></textarea>
    </div>
    <div id="book-preview" class="book-preview"></div>
    <div class="actions">
      ${button("btn-example", "Load example", "pencil")}
      ${button("btn-copy", "Copy result", "copy", "primary")}
      ${button("btn-clear", "Clear and start over", "clear")}
    </div>
    <p id="book-status" class="status" role="status"></p>
    <p class="limits">Shared text up to 50,000 characters. Message up to 1,000 characters. The shared text and the message stay on this page only. Mode and options are saved on this device; the words you paste are not.</p>
  </section>
</div>
<section class="reference"><h2>Numbering rules</h2>
<p>The default shared text is three short lines: The red fox runs / past the blue gate / and meets a fox. Line:word numbering writes 2:3 for the third word on line 2. Whole-text numbering counts words from the start of the passage. If a word appears more than once, the default uses the first occurrence. Rotate occurrences walks through the later copies in order, then wraps. Clicking an encoded token highlights the matching word in the shared text.</p>
<table><thead><tr><th>Choice</th><th>Example</th></tr></thead>
<tbody>
<tr><td>Line:word</td><td>The fox meets → 1:1 1:3 3:2</td></tr>
<tr><td>Rotate</td><td>the the fox fox → 1:1 2:2 1:3 3:4</td></tr>
<tr><td>Decode</td><td>2:3 3:4 → blue fox</td></tr>
<tr><td>Missing word</td><td>cat is listed as missing</td></tr>
</tbody></table>
</section>
${example(
  "Two readers share the three-line fox passage and encode The fox meets.",
  "The fox meets",
  "1:1 1:3 3:2",
)}
${mistakes([
  "A missing word is listed by name. You can rewrite the message, add the word to the shared text, or turn on letter-by-letter spelling, which writes tokens such as [1:1:1 1:2:1].",
  "Decode flags an out-of-range coordinate instead of skipping it. 9:1 on a three-line text is an error, not a silent gap.",
  "Whole-text numbers and line:word pairs are different. If the encoder used 2:3, decode with Line:word selected.",
  "The shared text and the message are not written to local storage. Reloading the page restores the default fox passage, not a private paragraph you pasted.",
])}
${uses([
  "A book cipher is a classroom way to hide a short note in a public paragraph. Both readers need the same text and the same numbering.",
  "Puzzle makers can rotate repeated words so a line such as the the fox fox does not reuse the first the and the first fox.",
  "This is a paper puzzle. Anyone with the shared text can read the numbers, so it is not secure encryption.",
])}
${extra([
  "You may paste your own passage or open a local UTF-8 text file. The file is read in the browser and is not uploaded. The page counts lines and words after every change so you can see whether a coordinate can exist. Words are split on spaces. Matching ignores case and most punctuation, so Fox and fox meet the same entry.",
  "When you click a token in the result, the preview highlights that word in the shared text. That check is useful when a repeated word could have come from more than one line. First occurrence always picks the earliest match. Rotate uses the next unused match and then starts over.",
  "Load example restores the three-line fox text and the message The fox meets. Clear and start over empties the shared text, the message, and the result. Reset defaults restores the fox example. Because private text is not saved, a new tab starts from the default passage unless you paste again.",
  "Letter-by-letter spelling is a fallback, not the usual path. It looks for each letter inside the shared text and writes line, word, and letter index. If a letter cannot be found, the word stays on the missing list. Decode understands both ordinary tokens and the bracketed spelling groups.",
])}
${qa([
  ["Where does my shared text go?", "It stays on this page. The shared text and the message are not saved in local storage. Only mode and options are saved."],
  ["What does 2:3 mean?", "It is the third word on line 2. In the default passage that word is blue."],
  ["What if a word is missing?", "The page lists each missing word. You can rewrite the message or turn on letter-by-letter spelling."],
])}
`;
}

export function wheelBody() {
  return `<p class="lede">Turn the inner alphabet ring, then encode or decode a message with the aligned letters.</p>
${WHERE}
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="Cipher Wheel">
    <div class="wheel-wrap">
      <div id="wheel-stage" class="wheel-stage" tabindex="0" role="img" aria-label="Cipher wheel"></div>
      <p id="wheel-arrow" class="hint">Encode: outer letter to inner letter. Shift 3 lines inner D up with outer A.</p>
    </div>
    <div class="choices">
      <label for="wheel-shift">Shift <input id="wheel-shift" type="number" min="0" max="25" value="3"></label>
      <label for="wheel-keyword">Keyword ring <input id="wheel-keyword" type="text" value="" maxlength="26" autocomplete="off"></label>
    </div>
    <div class="actions">
      ${button("btn-left", "Rotate left", "refresh")}
      ${button("btn-right", "Rotate right", "refresh")}
    </div>
    <div class="modes" role="group" aria-label="Direction">
      <button type="button" class="btn" id="mode-encode" aria-pressed="true">Encode</button>
      <button type="button" class="btn" id="mode-decode" aria-pressed="false">Decode</button>
    </div>
    <div class="pair">
      <div class="field">
        <label for="wheel-input">Your message</label>
        <textarea id="wheel-input" rows="3" spellcheck="false">HELLO WORLD</textarea>
      </div>
      <div class="field">
        <label for="wheel-output">Result</label>
        <textarea id="wheel-output" rows="3" readonly></textarea>
      </div>
    </div>
    <div id="wheel-table" class="map-table"></div>
    <div class="actions">
      ${button("btn-example", "Load example", "pencil")}
      ${button("btn-copy", "Copy result", "copy", "primary")}
      ${button("btn-png", "Download wheel PNG", "image")}
      ${button("btn-clear", "Clear and start over", "clear")}
    </div>
    <p id="wheel-status" class="status" role="status"></p>
    <p class="limits">Up to 2,000 characters. Shift runs from 0 to 25. Your settings are saved on this device.</p>
  </section>
</div>
<section class="reference"><h2>Ring rules</h2>
<p>The outer ring stays fixed as A to Z. The inner ring starts as A to Z and then turns by the shift. At shift 3, inner D sits under outer A, inner E under outer B, and so on. Encode reads from the outer letter to the inner letter. Decode reads from the inner letter back to the outer letter. Spaces, punctuation, and capital or small letters stay as they are. A keyword ring writes the keyword first, drops repeated letters, then fills the rest of the alphabet. ZEBRA at shift 0 becomes ZEBRACDFGHIJKLMNOPQSTUVWXY.</p>
<table><thead><tr><th>Outer</th><th>Inner at shift 3</th></tr></thead>
<tbody>
<tr><td>A</td><td>D</td></tr>
<tr><td>B</td><td>E</td></tr>
<tr><td>H</td><td>K</td></tr>
<tr><td>Z</td><td>C</td></tr>
</tbody></table>
</section>
${example(
  "A reader sets the wheel to shift 3 and encodes HELLO WORLD.",
  "HELLO WORLD\nshift 3",
  "KHOOR ZRUOG\nDecode at shift 3 returns HELLO WORLD",
)}
${mistakes([
  "Shift 3 is a Caesar turn. HELLO WORLD becomes KHOOR ZRUOG. Decoding that line at the same shift returns HELLO WORLD.",
  "A shift outside 0 to 25 is an error. The result is cleared until the shift is valid.",
  "Decode uses the inner ring as the cipher letters. If you leave Encode on, KHOOR ZRUOG will be shifted again instead of restored.",
  "A keyword with digits is ignored for those marks. Only letters A to Z enter the ring, and repeats are dropped.",
])}
${uses([
  "A cipher wheel is a hands-on Caesar cipher. Students can turn the ring, read the mapping table, and see why shift 13 is ROT13.",
  "Keyword rings show mixed alphabets without changing the rest of the page. ZEBRA is a short classroom keyword.",
  "The wheel is a teaching model. Anyone who sees the shift can reverse it, so it is not secure encryption.",
])}
${extra([
  "You can drag the inner ring, press Rotate left or Rotate right, or type a shift. The ring snaps to whole letter steps. The mapping table lists all 26 pairs for the current ring. Download wheel PNG saves a picture of the two rings. Copy result copies the full output line, including spaces.",
  "Load example restores HELLO WORLD, shift 3, Encode, and an empty keyword. Clear and start over empties the message and the result. Reset defaults restores the starting wheel. The arrow text changes with the mode so you can see whether the reading runs outer to inner or inner to outer.",
  "Case is preserved: hello world at shift 3 becomes khoor zruog. A comma or a dash stays in place. That makes the wheel easy to check against a paper ring, where only letters move.",
  "The same shift used twice in Encode does not decode. Decoding is the reverse turn. If a friend sends KHOOR ZRUOG and says the shift is 3, switch to Decode before you read the wheel.",
])}
${qa([
  ["What does shift 3 do?", "It lines inner D up with outer A. HELLO WORLD becomes KHOOR ZRUOG."],
  ["How do I decode?", "Switch to Decode, keep the same shift, and paste the cipher line. KHOOR ZRUOG returns HELLO WORLD."],
  ["What does a keyword ring do?", "It builds a mixed inner alphabet. ZEBRA at shift 0 becomes ZEBRACDFGHIJKLMNOPQSTUVWXY."],
])}
`;
}

export function cuneiformBody() {
  const chart = CUNEIFORM_SIGNS.map(
    (row) =>
      `<li><button type="button" class="sign-btn" data-syllable="${esc(row.syllable)}"><span class="cune-sign">${row.char}</span> ${esc(row.syllable)} <span class="tag">${esc(row.hex)}</span></button></li>`,
  ).join("");
  return `<p class="lede">Match syllables to Unicode cuneiform signs, or read signs back as hyphen-separated syllables.</p>
${WHERE}
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="Cuneiform Translator">
    <div class="modes" role="group" aria-label="Direction">
      <button type="button" class="btn" id="mode-encode" aria-pressed="true">Syllables to signs</button>
      <button type="button" class="btn" id="mode-decode" aria-pressed="false">Signs to syllables</button>
    </div>
    <div class="pair">
      <div class="field">
        <label for="cune-input">Syllables or signs</label>
        <textarea id="cune-input" class="cune-out" rows="3" spellcheck="false">a-ba-an</textarea>
      </div>
      <div class="field">
        <label for="cune-output">Result</label>
        <textarea id="cune-output" class="cune-out" rows="3" readonly></textarea>
      </div>
    </div>
    <label for="cune-search">Search the sign chart</label>
    <input id="cune-search" type="search" autocomplete="off" placeholder="a, ba, an">
    <div class="actions">
      ${button("btn-example", "Load example", "pencil")}
      ${button("btn-copy", "Copy result", "copy", "primary")}
      ${button("btn-png", "Download labeled PNG", "image")}
      ${button("btn-clear", "Clear and start over", "clear")}
    </div>
    <p id="cune-status" class="status" role="status"></p>
    <p class="limits">Up to 500 characters. Separate syllables with hyphens or spaces. Your settings are saved on this device.</p>
    <p class="fine">This page is a Unicode sign-name lookup. It is not a scholarly translation of Sumerian or Akkadian. The signs use Noto Sans Cuneiform, SIL Open Font License 1.1. See <a href="/credits/">Credits</a>.</p>
  </section>
</div>
<section class="reference"><h2>Sign chart</h2>
<p>The chart lists single-syllable sign names from the Unicode Sumero-Akkadian Cuneiform block, U+12000 to U+12399. a is 𒀀 U+12000, ba is 𒁀 U+12040, and an is 𒀭 U+1202D. Click a sign to insert it. The chart is raw HTML.</p>
<ul class="cune-chart" id="cune-chart">${chart}</ul>
</section>
${example(
  "A reader looks up the three syllables a-ba-an.",
  "a-ba-an",
  "𒀀𒁀𒀭\nReverse: a-ba-an",
)}
${mistakes([
  "hello is not a sign name on this chart. The page keeps hello in the result and reports Unknown syllable at position 1.",
  "This lookup uses Unicode character names such as CUNEIFORM SIGN A. It does not choose a reading from a lexicon, and it does not translate a sentence.",
  "Signs to syllables writes hyphens between names. a-ba-an is the reverse of the three signs for a, ba, and an.",
  "If the font has not loaded, the page still copies the Unicode characters. The self-hosted font keeps the signs from showing as empty boxes.",
])}
${uses([
  "Students of writing systems can match a short syllable list to Unicode signs and copy the result into notes.",
  "Puzzle makers can hide a syllable string as signs and use Signs to syllables to check the reverse.",
  "The page is a sign-name table. It is not a translation service and not a scholarly edition.",
])}
${extra([
  "Type syllables with hyphens or spaces. A-BA-AN and a ba an both match a, ba, and an. The result is the three signs in a row. Reverse mode reads those signs and writes a-ba-an. Unknown signs stay in place and are listed with their positions.",
  "The search box filters the chart by syllable or code point. The full chart remains in the page HTML. Download labeled PNG draws the signs with their syllable names under them. Copy result copies the sign string or the hyphenated syllables.",
  "Load example restores a-ba-an. Clear and start over empties the boxes. Reset defaults restores a-ba-an. The font file is stored on this site under the SIL Open Font License 1.1, the same license family used for the other self-hosted Noto subsets.",
  "Unicode assigns one code point to each named sign in this table. Some historical readings share a sign, and some syllables have more than one historical sign. This page follows the Unicode sign name only, which is why it can stay a lookup rather than a translation.",
])}
${qa([
  ["Is this a translation of Sumerian?", "No. This is a Unicode sign-name lookup. It is not a scholarly translation of Sumerian or Akkadian."],
  ["What is a-ba-an?", "a is 𒀀 U+12000, ba is 𒁀 U+12040, and an is 𒀭 U+1202D. Together they are the default example."],
  ["What happens to hello?", "hello is not in the sign table. It stays in the result and is flagged with its position."],
])}
`;
}

export function mathCageBody() {
  const labels = DEFAULT_CAGES.map((cage) => `${cage.cells.map((i) => `R${((i / 4) | 0) + 1}C${(i % 4) + 1}`).join("+")}=${cageLabel(cage)}`).join(", ");
  return `<p class="lede">Draw arithmetic cages on a Latin square, then solve for the unique grid or see why it is not unique.</p>
${WHERE}
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="Math Cage Solver">
    <div class="choices">
      <label for="cage-size">Grid size <select id="cage-size"><option>3</option><option selected>4</option><option>5</option><option>6</option><option>7</option></select></label>
      <label for="cage-target">Target <input id="cage-target" type="number" min="0" max="99" value="3"></label>
      <label for="cage-op">Operation <select id="cage-op"><option value="+">+</option><option value="-">-</option><option value="x">×</option><option value="/">÷</option><option value="=">fixed</option></select></label>
    </div>
    <div id="cage-grid" class="cage-board" role="grid" aria-label="Math cage grid"></div>
    <p class="hint">Select adjacent cells, set a target and an operation, then add the cage. Minus and divide use two cells. Repeats are allowed inside a cage when the row and column rules still hold.</p>
    <ul id="cage-list" class="clue-list"></ul>
    <div class="actions">
      ${button("btn-add-cage", "Add cage", "check")}
      ${button("btn-del-cage", "Delete cage", "clear")}
      ${button("btn-example", "Load example", "pencil")}
      ${button("btn-solve", "Solve", "bulb", "primary")}
      ${button("btn-stop", "Stop", "stop")}
      ${button("btn-copy", "Copy result", "copy")}
      ${button("btn-clear", "Clear and start over", "clear")}
    </div>
    <p id="cage-status" class="status" role="status"></p>
    <pre id="cage-output" class="result-block"></pre>
    <p class="limits">Grids run from 3 by 3 to 7 by 7. Your settings are saved on this device. Default cages: ${esc(labels)}.</p>
  </section>
</div>
<section class="reference"><h2>Cage rules</h2>
<p>Each row and each column holds 1 through N once, like a Latin square. A cage is a group of cells that share sides. The cells in a cage combine with +, −, ×, or ÷ to make the target. A one-cell cage is a fixed value. Minus and divide use exactly two cells: the larger value minus or divided by the smaller. Digits may repeat inside a cage if they do not repeat in a row or column. Every cell must belong to exactly one cage.</p>
<table><thead><tr><th>Default 4 by 4 cage</th><th>Target</th></tr></thead>
<tbody>
<tr><td>R1C1 and R2C1</td><td>3+</td></tr>
<tr><td>R1C2 and R1C3</td><td>6×</td></tr>
<tr><td>R1C4, R2C4, R3C4</td><td>24×</td></tr>
<tr><td>R2C2 and R3C2</td><td>5+</td></tr>
<tr><td>R2C3</td><td>4</td></tr>
<tr><td>R3C1 and R4C1</td><td>7+</td></tr>
<tr><td>R3C3, R4C3, R4C4</td><td>2×</td></tr>
<tr><td>R4C2</td><td>3</td></tr>
</tbody></table>
</section>
${example(
  "The default 4 by 4 board is solved.",
  "3+, 6×, 24×, 5+, 4, 7+, 2×, 3",
  "1 2 3 4\n2 1 4 3\n3 4 1 2\n4 3 2 1",
)}
${mistakes([
  "If a cell is left out of every cage, Solve highlights the open cells and asks you to cover the grid.",
  "A 2× cage of three cells can use 1, 2, and 1 because 1 × 2 × 1 = 2. The repeated 1s sit in different rows and columns.",
  "Solve looks for up to two solutions. One solution is unique. Two solutions means the cages are not tight enough. A clash reports No solution.",
  "Minus and divide reject a cage that is not exactly two cells. A three-cell minus cage is an error, not a silent sum.",
])}
${uses([
  "Math cage puzzles practice arithmetic and Latin-square placement together. The default 4 by 4 board is small enough to check by hand.",
  "A teacher can change the size, draw new cages, and ask whether the board is unique before printing a paper copy.",
  "This is a number puzzle. It is not a security tool.",
])}
${extra([
  "Click or tap cells to select them, or move with the arrow keys and press Space to select. Add cage reads the target and operation. Delete cage removes the cage under the selected cell. Load example restores the default 4 by 4 board. Clear and start over empties cages and the result. Stop ends a search that is still running.",
  "The solver fills cells in order and drops a value as soon as a full cage misses its target. That keeps a 4 by 4 search short. Larger boards can take longer, which is why Stop is on the page. Copy result copies the grid or the Multiple solutions note with two grids. When the cages clash, the page says No solution and Copy result stays off.",
  "Unpartitioned cells are listed in the error so you can see which squares still need a cage. Overlapping cages are rejected. A cage whose cells do not share sides is rejected, because a paper cage is one connected outline.",
  "The default solution is 1 2 3 4 / 2 1 4 3 / 3 4 1 2 / 4 3 2 1. You can check each cage: 1+2=3, 2×3=6, 4×3×2=24, 1+4=5, the single 4, 3+4=7, 1×2×1=2, and the single 3.",
])}
${qa([
  ["Can a digit repeat inside a cage?", "Yes, if the row and column still hold 1 through N once. The default 2× cage uses 1, 2, and 1."],
  ["What if some cells have no cage?", "Solve stops and highlights the cells that are not in a cage."],
  ["What does Solve report?", "It reports a unique grid, Multiple solutions with two grids, or No solution."],
])}
`;
}

export function nonogramMakerBody() {
  const clues = cluesFromGrid(DEFAULT_HEART);
  return `<p class="lede">Paint a small picture, read the row and column clues, and download a blank puzzle.</p>
${WHERE}
<div class="tool-wrap" id="tool">
  <section class="tool" aria-label="Nonogram Maker">
    <div class="choices">
      <label for="maker-width">Width <input id="maker-width" type="number" min="5" max="15" value="5"></label>
      <label for="maker-height">Height <input id="maker-height" type="number" min="5" max="15" value="5"></label>
    </div>
    <div class="actions">
      ${button("btn-erase", "Erase", "clear")}
      ${button("btn-undo", "Undo", "refresh")}
    </div>
    <div id="maker-grid" class="maker-board" role="grid" aria-label="Drawing grid"></div>
    <p id="maker-clues" class="note">Row clues ${esc(formatClues(clues.rowClues))}. Column clues ${esc(formatClues(clues.colClues))}.</p>
    <p id="maker-unique" class="status" role="status"></p>
    <div class="actions">
      ${button("btn-example", "Load example", "pencil")}
      ${button("btn-pdf", "Download puzzle PDF", "download")}
      ${button("btn-png", "Download puzzle PNG", "image")}
      ${button("btn-answer-pdf", "Download answer PDF", "download")}
      ${button("btn-answer-png", "Download answer PNG", "image")}
      ${button("btn-print", "Print", "print")}
      ${button("btn-copy", "Copy result", "copy", "primary")}
      ${button("btn-clear", "Clear and start over", "clear")}
    </div>
    <p id="maker-status" class="status" role="status"></p>
    <p class="limits">Width and height run from 5 to 15. Your settings are saved on this device. Puzzle downloads never include the answer. Print is the puzzle only.</p>
  </section>
</div>
<section class="reference"><h2>Clue rules</h2>
<p>A nonogram clue is a list of black-run lengths. An empty line is written as 0. The default 5 by 5 heart is .#.#. / ##### / ##### / .###. / ..#... Its row clues are 1 1 / 5 / 5 / 3 / 1. Its column clues are 2 / 4 / 4 / 4 / 2. After you paint, the page rebuilds those clues and asks the solver whether the clues have one picture. A unique picture is marked unique. If two pictures fit, the page says Multiple solutions and still lets you print the clues.</p>
<table><thead><tr><th>Heart row</th><th>Clue</th></tr></thead>
<tbody>
<tr><td>.#.#.</td><td>1 1</td></tr>
<tr><td>#####</td><td>5</td></tr>
<tr><td>#####</td><td>5</td></tr>
<tr><td>.###.</td><td>3</td></tr>
<tr><td>..#..</td><td>1</td></tr>
</tbody></table>
</section>
${example(
  "A maker paints the default heart and reads the clues.",
  ".#.#.\n#####\n#####\n.###.\n..#..",
  "Row clues 1 1 / 5 / 5 / 3 / 1\nColumn clues 2 / 4 / 4 / 4 / 2",
)}
${mistakes([
  "Download puzzle PDF and Download puzzle PNG contain clues and a blank grid only. They never include the painted answer.",
  "Print is the puzzle only. The answer files are separate.",
  "A picture can make clues that fit more than one grid. Multiple solutions is a warning, not a block. You can still print.",
  "Width or height outside 5 to 15 is an error. The page does not invent a size.",
])}
${uses([
  "Teachers can draw a simple picture, print the blank puzzle, and keep the answer PNG for later.",
  "Puzzle makers can test whether a drawing yields unique clues before they share the sheet.",
  "The Nonogram Solver on this site fills a grid from clues. This maker is the reverse: picture first, clues second.",
])}
${extra([
  "Click, tap, or drag to paint. Right-click or Erase clears a cell. Arrow keys move, and Space paints or clears. Undo steps back through strokes. Clear and start over empties the grid. Load example restores the 5 by 5 heart. Reset defaults restores that heart and the 5 by 5 size.",
  "Copy result copies the full formatted clues, both rows and columns. The uniqueness check uses the same solver as the Nonogram Solver, stopping after two pictures. A blank grid has empty clues and is reported as not unique, because many empty-looking boards can share those clues.",
  "The drawing grid scrolls inside its own box on a phone, so a 15 by 15 board does not widen the page. Cells stay large enough to tap. The clue line updates as you paint, so you can watch a run grow from 1 to 5 as a row fills.",
  "If you need to solve someone else's clues, open the Nonogram Solver. If you need a printable crossword or word search, those makers are linked below. This page stays focused on painting a picture and exporting a blank nonogram.",
])}
${qa([
  ["What are the default heart clues?", "Rows: 1 1 / 5 / 5 / 3 / 1. Columns: 2 / 4 / 4 / 4 / 2."],
  ["Does the puzzle PDF show the picture?", "No. Download puzzle PDF has clues and a blank grid only."],
  ["What if the clues are not unique?", "The page says Multiple solutions. You can still print or download the blank puzzle."],
])}
`;
}
