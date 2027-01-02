/**
 * Book cipher: turn words into line:word or whole-text numbers.
 * Shared text stays on the page; this module does not store it.
 */

export const MAX_TEXT = 50000;
export const MAX_MESSAGE = 1000;

export function splitLines(text) {
  return String(text || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
}

export function wordsIn(line) {
  return String(line || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

export function indexBook(text) {
  const lines = splitLines(text);
  const entries = [];
  let wordCount = 0;
  for (let li = 0; li < lines.length; li++) {
    const words = wordsIn(lines[li]);
    for (let wi = 0; wi < words.length; wi++) {
      wordCount += 1;
      entries.push({
        line: li + 1,
        word: wi + 1,
        n: wordCount,
        raw: words[wi],
        key: words[wi].toLowerCase().replace(/[^a-z0-9']/g, ""),
      });
    }
  }
  return { lines, entries, lineCount: lines.length, wordCount };
}

function normalizeWord(word) {
  return String(word || "")
    .toLowerCase()
    .replace(/[^a-z0-9']/g, "");
}

export function encodeBook(message, text, options = {}) {
  const numbering = options.numbering === "whole" ? "whole" : "line";
  const rotate = options.repeat === "rotate";
  const spell = !!options.spell;
  const book = indexBook(text);
  if (!book.wordCount) return { ok: false, error: "Paste a shared text with at least one word." };
  const tokens = String(message || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!tokens.length) return { ok: false, error: "Type a message with at least one word." };
  const used = {};
  const out = [];
  const missing = [];
  const hits = [];
  for (let t = 0; t < tokens.length; t++) {
    const key = normalizeWord(tokens[t]);
    if (!key) {
      missing.push(tokens[t]);
      continue;
    }
    const matches = book.entries.filter((entry) => entry.key === key);
    if (!matches.length) {
      if (spell) {
        const letters = [];
        let okSpell = true;
        for (let i = 0; i < key.length; i++) {
          const letter = key.charAt(i);
          const found = book.entries.find((entry) => entry.key === letter || entry.raw.toLowerCase().startsWith(letter));
          const letterHits = book.entries.filter((entry) => entry.raw.toLowerCase().includes(letter));
          const pick = found || letterHits[0];
          if (!pick) {
            okSpell = false;
            break;
          }
          const pos = pick.raw.toLowerCase().indexOf(letter) + 1;
          letters.push(`${pick.line}:${pick.word}:${pos}`);
        }
        if (okSpell && letters.length) {
          out.push(`[${letters.join(" ")}]`);
          continue;
        }
      }
      missing.push(tokens[t]);
      continue;
    }
    const count = used[key] || 0;
    const pick = rotate ? matches[count % matches.length] : matches[0];
    used[key] = count + 1;
    const token = numbering === "whole" ? String(pick.n) : `${pick.line}:${pick.word}`;
    out.push(token);
    hits.push({ token, line: pick.line, word: pick.word, n: pick.n, raw: pick.raw });
  }
  return {
    ok: missing.length === 0,
    output: out.join(" "),
    missing,
    hits,
    lineCount: book.lineCount,
    wordCount: book.wordCount,
    error: missing.length ? `These words are not in the shared text: ${missing.join(", ")}.` : "",
  };
}

export function decodeBook(cipher, text, options = {}) {
  const numbering = options.numbering === "whole" ? "whole" : "line";
  const book = indexBook(text);
  if (!book.wordCount) return { ok: false, error: "Paste a shared text with at least one word." };
  const raw = String(cipher || "").trim();
  if (!raw) return { ok: false, error: "Type the encoded numbers." };
  const parts = raw.split(/\s+/).filter(Boolean);
  const words = [];
  const bad = [];
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (part.startsWith("[") && part.endsWith("]")) {
      const inner = part.slice(1, -1).trim().split(/\s+/).filter(Boolean);
      let spelled = "";
      let failed = false;
      for (let k = 0; k < inner.length; k++) {
        const m = inner[k].match(/^(\d+):(\d+):(\d+)$/);
        if (!m) {
          failed = true;
          break;
        }
        const line = Number(m[1]);
        const word = Number(m[2]);
        const letter = Number(m[3]);
        const entry = book.entries.find((item) => item.line === line && item.word === word);
        if (!entry || letter < 1 || letter > entry.raw.length) {
          bad.push(inner[k]);
          failed = true;
          break;
        }
        spelled += entry.raw.charAt(letter - 1);
      }
      if (failed) continue;
      words.push(spelled);
      continue;
    }
    if (numbering === "whole") {
      if (!/^\d+$/.test(part)) {
        bad.push(part);
        continue;
      }
      const n = Number(part);
      const entry = book.entries.find((item) => item.n === n);
      if (!entry) {
        bad.push(part);
        continue;
      }
      words.push(entry.raw);
      continue;
    }
    const m = part.match(/^(\d+):(\d+)$/);
    if (!m) {
      bad.push(part);
      continue;
    }
    const line = Number(m[1]);
    const word = Number(m[2]);
    const entry = book.entries.find((item) => item.line === line && item.word === word);
    if (!entry) {
      bad.push(part);
      continue;
    }
    words.push(entry.raw);
  }
  if (bad.length) {
    return {
      ok: false,
      output: words.join(" "),
      bad,
      error: `These coordinates are out of range or not valid: ${bad.join(", ")}.`,
      lineCount: book.lineCount,
      wordCount: book.wordCount,
    };
  }
  return { ok: true, output: words.join(" "), bad: [], lineCount: book.lineCount, wordCount: book.wordCount };
}

export const DEFAULT_BOOK = "The red fox runs\npast the blue gate\nand meets a fox";
