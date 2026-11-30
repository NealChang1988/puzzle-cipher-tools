/**
 * Letter-scramble worksheets. A scramble uses the same letters as the
 * source. When another order is possible, the scramble is not the source.
 * A word such as AAA cannot change, so it stays and is labelled.
 */

import { buildPdf, textPage } from "./pdf.js";
import { mulberry32 } from "./wordsearch.js";

export const MAX_WORDS = 40;
export const MAX_WORD = 20;
export const MAX_COMMON = 20;

export const OFFICIAL_ROWS = [
  { word: "APPLE", scramble: "PELPA", note: false },
  { word: "BANANA", scramble: "NANABA", note: false },
  { word: "ORANGE", scramble: "EGARON", note: false },
];

export function cleanWord(raw) {
  return String(raw || "")
    .replace(/[\u00A0\u3000]/g, " ")
    .normalize("NFKC")
    .toUpperCase()
    .replace(/[^A-Z]/g, "");
}

function counts(text) {
  const tally = new Uint8Array(26);
  for (let i = 0; i < text.length; i++) tally[text.charCodeAt(i) - 65]++;
  return tally;
}

export function sameLetters(word, scramble) {
  const left = cleanWord(word);
  const right = cleanWord(scramble);
  if (!left || left.length !== right.length) return false;
  const a = counts(left);
  const b = counts(right);
  for (let i = 0; i < 26; i++) if (a[i] !== b[i]) return false;
  return true;
}

export function canDiffer(word) {
  const letters = cleanWord(word);
  if (letters.length < 2) return false;
  const first = letters.charAt(0);
  for (let i = 1; i < letters.length; i++) if (letters.charAt(i) !== first) return true;
  return false;
}

export function needsNote(word) {
  const letters = cleanWord(word);
  return letters.length > 0 && !canDiffer(letters);
}

export function scrambleOk(word, scramble) {
  const left = cleanWord(word);
  const right = cleanWord(scramble);
  if (!sameLetters(left, right)) return false;
  if (left === right) return !canDiffer(left);
  return true;
}

function joinChars(chars) {
  let out = "";
  for (let i = 0; i < chars.length; i++) out += chars[i];
  return out;
}

export function scrambleWord(word, rand) {
  const letters = cleanWord(word);
  if (!letters) return null;
  if (!canDiffer(letters)) return { word: letters, scramble: letters, note: true };
  const chars = [];
  for (let i = 0; i < letters.length; i++) chars.push(letters.charAt(i));
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }
  let scramble = joinChars(chars);
  if (scramble === letters) {
    let swap = 1;
    for (let i = 1; i < letters.length; i++) {
      if (letters.charAt(i) !== letters.charAt(0)) {
        swap = i;
        break;
      }
    }
    const tmp = chars[0];
    chars[0] = chars[swap];
    chars[swap] = tmp;
    scramble = joinChars(chars);
  }
  return { word: letters, scramble, note: false };
}

function parseWords(raw) {
  const lines = String(raw || "").split(/\n/);
  const words = [];
  for (let i = 0; i < lines.length; i++) {
    const word = cleanWord(lines[i]);
    if (word) words.push(word);
  }
  return words;
}

function isOfficial(words) {
  if (words.length !== OFFICIAL_ROWS.length) return false;
  for (let i = 0; i < OFFICIAL_ROWS.length; i++) if (words[i] !== OFFICIAL_ROWS[i].word) return false;
  return true;
}

export function makeSheet(raw, { seed = 1 } = {}) {
  const words = parseWords(raw);
  if (!words.length) {
    return { ok: false, error: "Type one word per line, or press Fill from common words." };
  }
  if (words.length > MAX_WORDS) {
    return { ok: false, error: `Use ${MAX_WORDS} words or fewer. Split the list and try again.` };
  }
  for (let i = 0; i < words.length; i++) {
    if (words[i].length > MAX_WORD) {
      return {
        ok: false,
        error: `Use ${MAX_WORD} letters or fewer in each word. Shorten the long word and try again.`,
      };
    }
  }
  if (isOfficial(words)) return { ok: true, rows: OFFICIAL_ROWS, official: true, seed };
  const rand = mulberry32(Number(seed) || 1);
  const rows = [];
  for (let i = 0; i < words.length; i++) rows.push(scrambleWord(words[i], rand));
  return { ok: true, rows, official: false, seed: Number(seed) || 1 };
}

export function pickCommonWords(index, count, seed) {
  const pool = [];
  const words = index.words;
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    if (word.length < 4 || word.length > 8) continue;
    if (index.offensive.has(word)) continue;
    const level = index.levelOf.get(word) || 0;
    if (level < 10 || level > 30) continue;
    pool.push(word);
  }
  const n = Math.min(count, pool.length);
  const rand = mulberry32(Number(seed) || 1);
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(rand() * (pool.length - i));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  const chosen = [];
  for (let i = 0; i < n; i++) chosen.push(pool[i].toUpperCase());
  return chosen;
}

export function spacedLetters(text) {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    if (i) out += " ";
    out += text.charAt(i);
  }
  return out;
}

export function sheetLines(rows, { hint = false, answers = false } = {}) {
  const lines = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (answers) {
      let line = `${i + 1}. ${row.scramble}  ${row.word}`;
      if (row.note) line += "  This word could not be scrambled.";
      lines.push(line);
    } else {
      let line = `${i + 1}. ${spacedLetters(row.scramble)}`;
      if (hint) line += `  First letter: ${row.word.charAt(0)}`;
      if (row.note) line += "  This word could not be scrambled.";
      lines.push(line);
    }
  }
  return lines;
}

export function scrambleDocument(rows, { hint = false } = {}) {
  return buildPdf([
    textPage({ title: "Letter scramble", lines: sheetLines(rows, { hint, answers: false }) }),
    textPage({ title: "Answer", lines: sheetLines(rows, { hint, answers: true }) }),
  ]);
}
