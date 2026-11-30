import { CHECKING_LETTERS, identify } from "../lib/ciphers.js";
import { COPY_FAILED, copyText, withBusy } from "./ui.js";

const LABELS = {
  morse: "Morse",
  "tap-code": "Tap code",
  a1z26: "A1Z26",
  polybius: "Polybius",
  bacon: "Bacon",
  caesar: "Caesar",
  rot13: "ROT13",
  atbash: "Atbash",
  "plain-or-other": "Plain text",
};

let wordSet = null;
let loading = null;

function loadWords() {
  if (!loading) {
    loading = fetch("/data/enable1.txt").then(async (res) => {
      if (!res.ok) throw new Error("word list");
      const text = await res.text();
      const set = new Set();
      const lines = text.split("\n");
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].replace(/^\uFEFF/, "").trim().toLowerCase();
        if (line) set.add(line);
      }
      wordSet = set;
      return set;
    });
  }
  return loading;
}

function readHash() {
  const hash = globalThis.location?.hash || "";
  if (!hash || hash === "#") return "";
  const body = hash.startsWith("#m=") ? hash.slice(3) : hash.slice(1);
  try {
    return decodeURIComponent(body);
  } catch {
    return body;
  }
}

function heading(guess) {
  const name = guess.label || LABELS[guess.type] || guess.type;
  if (guess.type === "caesar") return `${name}, shift ${guess.shift}`;
  if (guess.type === "rot13") return "ROT13";
  return name;
}

function plainReason(guess) {
  if (guess.type === "caesar") {
    return `A Caesar cipher shifts every letter by a fixed number. ${guess.reason}`;
  }
  if (guess.type === "rot13") return guess.reason;
  if (guess.type === "atbash") {
    return `Atbash swaps the alphabet end to end. ${guess.reason}`;
  }
  if (guess.type === "morse") return "Morse code here is only dots, dashes, and gaps.";
  if (guess.type === "a1z26") return "A1Z26 is letter-to-number: A is 1 and Z is 26.";
  if (guess.type === "polybius") {
    return "Polybius uses a 5 by 5 square. Each cell is two digits from 1 to 5, and I and J share a cell.";
  }
  if (guess.type === "bacon") return guess.reason;
  if (guess.type === "tap-code") return guess.reason;
  if (guess.type === "plain-or-other") {
    return "This already looks like English, so it is not labeled as a Caesar cipher.";
  }
  return guess.reason || "";
}

function copyBlock(result) {
  const lines = [];
  for (let i = 0; i < result.guesses.length; i++) {
    const guess = result.guesses[i];
    lines.push(`${heading(guess)}\n${guess.plain}`);
  }
  return lines.join("\n\n");
}

export function mount(doc) {
  const root = doc.getElementById("tool");
  const input = doc.getElementById("cipher-input");
  const results = doc.getElementById("cipher-results");
  const note = doc.getElementById("cipher-note");
  const status = doc.getElementById("cipher-status");
  const mode = root?.getAttribute("data-mode") === "decoder" ? "decoder" : "identifier";
  const example = root?.getAttribute("data-example") || "";
  const busy = ["btn-example", "btn-copy", "btn-share", "btn-clear"].map((id) => doc.getElementById(id));
  let latest = "";

  function paint(result, checking) {
    results.textContent = "";
    note.textContent = "";
    if (result.error) {
      const error = doc.createElement("p");
      error.setAttribute("class", "error");
      error.textContent = result.error;
      results.append(error);
      return;
    }
    const notes = [];
    if (!result.guesses.length && !checking) {
      const empty = doc.createElement("p");
      empty.setAttribute("class", "hint");
      empty.textContent = input.value.trim()
        ? mode === "decoder"
          ? "No decoding on this site fits this text."
          : "No classic cipher on this site fits this text."
        : mode === "decoder"
          ? "Decoded text shows up here as you type."
          : "Possible types show up here as you type.";
      results.append(empty);
    } else if (result.guesses.length) {
      const intro = doc.createElement("p");
      intro.setAttribute("class", "hint");
      intro.textContent =
        mode === "decoder"
          ? "Decoded text, best match first."
          : "Likely ciphers, ranked. The reading is under each name.";
      results.append(intro);
    }
    for (let i = 0; i < result.guesses.length; i++) {
      const guess = result.guesses[i];
      const item = doc.createElement(mode === "decoder" ? "div" : "li");
      const classes = ["guess"];
      if (mode === "decoder" && i === 0) classes.push("best");
      item.setAttribute("class", classes.join(" "));
      item.setAttribute("data-type", guess.type);
      if (mode === "decoder" && i === 0) {
        const badge = doc.createElement("p");
        badge.setAttribute("class", "subtitle");
        badge.textContent = "Best match";
        item.append(badge);
      }
      const title = doc.createElement("h3");
      title.textContent = mode === "identifier" ? `Rank ${i + 1}: ${heading(guess)}` : heading(guess);
      item.append(title);
      const reason = doc.createElement("p");
      reason.setAttribute("class", "hint");
      reason.textContent = plainReason(guess);
      item.append(reason);
      const plain = doc.createElement("p");
      plain.setAttribute("class", "guess-plain");
      plain.textContent = guess.plain;
      item.append(plain);
      if (guess.note) {
        const extra = doc.createElement("p");
        extra.setAttribute("class", "fine");
        extra.textContent = guess.note;
        item.append(extra);
        notes.push(guess.note);
      }
      if (guess.type === "morse") {
        const link = doc.createElement("a");
        link.setAttribute("href", `/#m=${encodeURIComponent(input.value)}`);
        link.textContent = "Open Morse Code Translator";
        item.append(link);
      }
      if (guess.type === "rot13") {
        const link = doc.createElement("a");
        link.setAttribute("href", `/rot13/#m=${encodeURIComponent(input.value)}`);
        link.textContent = "Open ROT13 Decoder";
        item.append(link);
      }
      if (guess.type === "atbash") {
        const link = doc.createElement("a");
        link.setAttribute("href", `/atbash-cipher/#m=${encodeURIComponent(input.value)}`);
        link.textContent = "Open Atbash Cipher";
        item.append(link);
      }
      if (guess.type === "a1z26") {
        const link = doc.createElement("a");
        link.setAttribute("href", `/a1z26/#m=${encodeURIComponent(input.value)}`);
        link.textContent = "Open A1Z26 Cipher";
        item.append(link);
      }
      if (guess.type === "polybius") {
        const link = doc.createElement("a");
        link.setAttribute("href", `/polybius-square/#m=${encodeURIComponent(input.value)}`);
        link.textContent = "Open Polybius Square";
        item.append(link);
      }
      if (guess.type === "caesar") {
        const link = doc.createElement("a");
        link.setAttribute("href", `/caesar-cipher/#m=${encodeURIComponent(input.value)}&s=${guess.shift}&mode=break`);
        link.textContent = "Open Caesar Cipher";
        item.append(link);
      }
      if (guess.type === "bacon") {
        const link = doc.createElement("a");
        const variant = guess.alphabet === 26 ? 26 : 24;
        link.setAttribute("href", `/bacon-cipher/#m=${encodeURIComponent(input.value)}&v=${variant}&mode=decode`);
        link.textContent = "Open Bacon Cipher";
        item.append(link);
      }
      results.append(item);
    }
    if (result.hint) {
      const hint = doc.createElement("p");
      hint.setAttribute("class", "hint");
      hint.append(result.hint.text + " Open the ");
      const link = doc.createElement("a");
      link.setAttribute("href", result.hint.href);
      link.textContent = result.hint.label;
      hint.append(link, ".");
      results.append(hint);
    }
    if (notes.length) note.textContent = notes.join(" ");
    const pigpenLink = doc.getElementById("open-pigpen");
    if (pigpenLink) {
      const text = input.value;
      pigpenLink.setAttribute("href", text ? `/pigpen-cipher/#m=${encodeURIComponent(text)}` : "/pigpen-cipher/");
    }
  }

  async function render() {
    const text = input.value;
    latest = text;
    const early = identify(text, wordSet);
    const waiting = !wordSet && early.pendingLetters && !early.error;
    paint(early, waiting);
    if (early.error || !text.trim()) {
      if (!text.trim()) status.textContent = "";
      return;
    }
    if (!wordSet) {
      status.textContent = CHECKING_LETTERS;
      try {
        await loadWords();
      } catch {
        if (latest === text) {
          status.textContent = "The word list did not load. Morse, numbers, and Bacon can still be read.";
        }
        return;
      }
      if (latest !== text) return;
    }
    paint(identify(text, wordSet), false);
    if (status.textContent === CHECKING_LETTERS) status.textContent = "";
  }

  input.addEventListener("input", () => {
    status.textContent = "";
    return render();
  });

  doc.getElementById("btn-example").addEventListener("click", () =>
    withBusy(busy, async () => {
      input.value = example;
      await render();
      status.textContent = "Example loaded.";
    }),
  );

  doc.getElementById("btn-copy").addEventListener("click", () =>
    withBusy(busy, async () => {
      const result = identify(input.value, wordSet);
      if (result.error) {
        status.textContent = result.error;
        return;
      }
      const block = copyBlock(result);
      if (!block) {
        status.textContent = "There is nothing to copy yet. Type a message first.";
        return;
      }
      const ok = await copyText(block);
      status.textContent = ok ? "Copied." : COPY_FAILED;
    }),
  );

  doc.getElementById("btn-share").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-share"), async () => {
      const text = input.value;
      if (!text.trim()) {
        status.textContent = "Type a message first, then press Share link.";
        return;
      }
      const loc = globalThis.location;
      const url = `${loc.origin}${loc.pathname}#m=${encodeURIComponent(text)}`;
      const ok = await copyText(url);
      status.textContent = ok
        ? "Copied a link. The message is only in the # part, which is not uploaded."
        : COPY_FAILED;
    }),
  );

  doc.getElementById("btn-clear").addEventListener("click", () =>
    withBusy(doc.getElementById("btn-clear"), async () => {
      input.value = "";
      note.textContent = "";
      status.textContent = "Cleared.";
      const loc = globalThis.location;
      if (loc && loc.hash && globalThis.history?.replaceState) {
        history.replaceState(null, "", loc.pathname + loc.search);
      }
      await render();
      status.textContent = "Cleared.";
    }),
  );

  const hashed = readHash();
  if (hashed) input.value = hashed;
  return render();
}

if (typeof document !== "undefined" && document.getElementById?.("cipher-input")) {
  mount(document);
}
