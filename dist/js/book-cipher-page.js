import { DEFAULT_BOOK, MAX_MESSAGE, MAX_TEXT, decodeBook, encodeBook, indexBook } from "../lib/book-cipher.js";
import { copyResult, pageCleared, setDisabled } from "./ext-ui.js";

export function mount(doc) {
  const textEl = doc.getElementById("book-text");
  const messageEl = doc.getElementById("book-message");
  const output = doc.getElementById("book-output");
  const status = doc.getElementById("book-status");
  const count = doc.getElementById("book-count");
  const preview = doc.getElementById("book-preview");
  let mode = "encode";
  let last = "";
  let hits = [];

  function options() {
    return {
      numbering: doc.getElementById("book-whole")?.checked ? "whole" : "line",
      repeat: doc.getElementById("book-rotate")?.checked ? "rotate" : "first",
      spell: !!doc.getElementById("book-spell")?.checked,
    };
  }

  function paintPreview(book) {
    preview.textContent = "";
    for (let i = 0; i < book.entries.length; i++) {
      const span = doc.createElement("span");
      span.textContent = book.entries[i].raw + " ";
      span.setAttribute("data-line", String(book.entries[i].line));
      span.setAttribute("data-word", String(book.entries[i].word));
      preview.append(span);
    }
  }

  function fail(message) {
    output.value = "";
    last = "";
    status.textContent = message;
    setDisabled(doc, ["btn-copy"], true);
  }

  function clearPreview() {
    preview.textContent = "";
    count.textContent = "0 lines, 0 words";
  }

  function render() {
    const text = textEl.value;
    const message = messageEl.value;
    if ([...text].length > MAX_TEXT) return fail("Use 50,000 characters or fewer in the shared text.");
    if ([...message].length > MAX_MESSAGE) return fail("Use 1,000 characters or fewer in the message.");
    const book = indexBook(text);
    count.textContent = `${book.lineCount} lines, ${book.wordCount} words`;
    paintPreview(book);
    if (!text.trim()) {
      clearPreview();
      return fail("Paste a shared text.");
    }
    if (!message.trim()) return fail(mode === "encode" ? "Type a message to encode." : "Type encoded numbers to decode.");
    const made = mode === "encode" ? encodeBook(message, text, options()) : decodeBook(message, text, options());
    hits = made.hits || [];
    if (!made.ok) {
      output.value = made.output || "";
      last = "";
      status.textContent = made.error;
      setDisabled(doc, ["btn-copy"], true);
      return;
    }
    output.value = made.output;
    last = made.output;
    status.textContent = "";
    setDisabled(doc, ["btn-copy"], false);
  }

  function setMode(next) {
    mode = next;
    doc.getElementById("mode-encode").setAttribute("aria-pressed", mode === "encode" ? "true" : "false");
    doc.getElementById("mode-decode").setAttribute("aria-pressed", mode === "decode" ? "true" : "false");
    render();
  }

  textEl.addEventListener("input", render);
  messageEl.addEventListener("input", render);
  for (const id of ["book-line", "book-whole", "book-first", "book-rotate", "book-spell"]) {
    doc.getElementById(id)?.addEventListener("change", render);
  }
  doc.getElementById("mode-encode").addEventListener("click", () => setMode("encode"));
  doc.getElementById("mode-decode").addEventListener("click", () => setMode("decode"));
  doc.getElementById("book-file")?.addEventListener("change", async (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const raw = await file.text();
    if ([...raw].length > MAX_TEXT) return fail("Use 50,000 characters or fewer in the shared text.");
    textEl.value = raw;
    render();
  });
  output.addEventListener("click", () => {
    /* tokens are in the textarea; highlight uses hits after encode */
  });
  preview.addEventListener("click", (event) => {
    const line = event.target.getAttribute?.("data-line");
    const word = event.target.getAttribute?.("data-word");
    if (!line) return;
    status.textContent = `Line ${line}, word ${word}.`;
  });
  doc.getElementById("btn-example")?.addEventListener("click", () => {
    textEl.value = DEFAULT_BOOK;
    messageEl.value = "The fox meets";
    setMode("encode");
  });
  doc.getElementById("btn-copy")?.addEventListener("click", () => copyResult(doc, last, status));
  doc.getElementById("btn-clear")?.addEventListener("click", () => {
    textEl.value = "";
    messageEl.value = "";
    clearPreview();
    fail("Paste a shared text and a message.");
  });
  void hits;
  if (pageCleared(doc)) {
    textEl.value = "";
    messageEl.value = "";
    clearPreview();
    fail("Paste a shared text and a message.");
  } else render();
}

if (typeof document !== "undefined" && document.getElementById("book-text")) mount(document);
