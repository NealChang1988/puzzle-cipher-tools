/**
 * Flexible missing-letter search over ENABLE.
 * _ ? . are one letter. * is any run of letters. Offensive matches are counted and left out.
 */

export const MAX_LENGTH = 28;
export const PAGE_SIZE = 300;

export const TOO_LONG = "The word list has no words longer than 28 letters.";
export const LENGTH_RANGE = "Word length must be from 2 to 28 letters.";
export const NEED_LETTER =
  "Add at least one letter you know in the pattern, Starts with, or Ends with. A pattern of only blanks is allowed for 2 or 3 letters.";
export const NO_MATCH =
  "No words found. Change a letter, loosen the pattern, or clear a filter and press Find words again.";

export function normalizePattern(raw) {
  let text = String(raw ?? "")
    .replace(/[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g, " ")
    .normalize("NFKC")
    .toLowerCase()
    .trim();
  let kept = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text.charAt(i);
    if ((ch >= "a" && ch <= "z") || ch === "_" || ch === "?" || ch === "." || ch === "*" || isGap(ch)) kept += ch;
  }
  let spaced = kept;
  let prev = "";
  while (spaced !== prev) {
    prev = spaced;
    let next = "";
    for (let i = 0; i < spaced.length; i++) {
      const ch = spaced.charAt(i);
      if (!isGap(ch)) {
        next += ch;
        continue;
      }
      const left = i > 0 ? spaced.charAt(i - 1) : "";
      const right = i + 1 < spaced.length ? spaced.charAt(i + 1) : "";
      if (isWild(left) || isWild(right)) continue;
      next += ch;
    }
    spaced = next;
  }
  const bridged = bridgeGaps(spaced);
  let pattern = "";
  for (let i = 0; i < bridged.length; i++) {
    const ch = bridged.charAt(i);
    pattern += ch === "?" || ch === "." ? "_" : ch;
  }
  let collapsed = "";
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern.charAt(i);
    if (ch === "*" && collapsed.charAt(collapsed.length - 1) === "*") continue;
    collapsed += ch;
  }
  return collapsed;
}

export function normalizeLetters(raw) {
  const text = String(raw ?? "")
    .replace(/[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g, " ")
    .normalize("NFKC")
    .toLowerCase();
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text.charAt(i);
    if (ch >= "a" && ch <= "z") out += ch;
  }
  return out;
}

export function normalizeLength(raw) {
  if (raw == null || raw === "") return null;
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  const text = String(raw).trim();
  if (!text || !/^\d+$/.test(text)) return null;
  return Number(text);
}

export function displayPattern(pattern) {
  let out = "";
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern.charAt(i);
    out += ch >= "a" && ch <= "z" ? ch.toUpperCase() : ch;
  }
  return out;
}

export function ignoredNote(input = {}) {
  const pattern = normalizePattern(input.pattern);
  const ignored = [
    ...strippedChars(input.pattern, true),
    ...strippedChars(input.exclude, false),
    ...strippedChars(input.starts, false),
    ...strippedChars(input.ends, false),
  ];
  if (!ignored.length) return "";
  const shown = displayPattern(pattern);
  const body = ignored.join(" ");
  if (!shown) return `Searched for: (ignored: ${body})`;
  return `Searched for: ${shown} (ignored: ${body})`;
}

export function conflictNote(input = {}) {
  const pattern = normalizePattern(input.pattern);
  const exclude = uniqueLetters(normalizeLetters(input.exclude));
  const prefix = normalizeLetters(input.starts);
  const suffix = normalizeLetters(input.ends);
  const start = affixClash(pattern, prefix, false);
  if (start) return start;
  const end = affixClash(pattern, suffix, true);
  if (end) return end;
  for (let i = 0; i < exclude.length; i++) {
    const ch = exclude.charAt(i);
    if (pattern.indexOf(ch) !== -1) return `Exclude letters has ${ch}, which is already in your pattern.`;
    if (prefix.indexOf(ch) !== -1) return `Exclude letters has ${ch}, which is already in Starts with.`;
    if (suffix.indexOf(ch) !== -1) return `Exclude letters has ${ch}, which is already in Ends with.`;
  }
  return "";
}

export function lengthMismatch(patternLength, selected) {
  return `This pattern is already ${letterCount(patternLength)} long, which does not match your selected length of ${selected}.`;
}

export function findMissing(words, offensive, input = {}) {
  const pattern = normalizePattern(input.pattern);
  const exclude = uniqueLetters(normalizeLetters(input.exclude));
  const prefix = normalizeLetters(input.starts);
  const suffix = normalizeLetters(input.ends);
  const length = normalizeLength(input.length);
  const fixed = pattern.indexOf("*") === -1;
  const minimum = minLetters(pattern);

  if (length != null && length > MAX_LENGTH) return fail(TOO_LONG);
  if (length != null && length < 2) return fail(LENGTH_RANGE);
  if (minimum > MAX_LENGTH || (fixed && pattern.length > MAX_LENGTH)) return fail(TOO_LONG);
  if (prefix.length > MAX_LENGTH || suffix.length > MAX_LENGTH) return fail(TOO_LONG);
  if (fixed && pattern && length != null && pattern.length !== length) return fail(lengthMismatch(pattern.length, length));
  if (!fixed && pattern && length != null && minimum > length) {
    return fail(`This pattern needs at least ${letterCount(minimum)}, which does not match your selected length of ${length}.`);
  }
  if (length != null && prefix.length > length) {
    return fail(`Starts with is already ${letterCount(prefix.length)} long, which does not match your selected length of ${length}.`);
  }
  if (length != null && suffix.length > length) {
    return fail(`Ends with is already ${letterCount(suffix.length)} long, which does not match your selected length of ${length}.`);
  }
  if (fixed && pattern.length === 1) return fail("Type at least 2 letters. This word list has no 1-letter words.");

  const known = knownLetters(pattern) + prefix.length + suffix.length;
  const blanksOnly = fixed && pattern.length >= 2 && pattern.length <= 3 && knownLetters(pattern) === 0;
  if (!known && !blanksOnly) return fail(NEED_LETTER);

  const test = pattern ? compile(pattern) : null;
  const blocked = offensive instanceof Set ? offensive : new Set(offensive);
  const shown = [];
  let hidden = 0;
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    if (length != null && word.length !== length) continue;
    if (fixed && pattern && word.length !== pattern.length) continue;
    if (prefix && word.slice(0, prefix.length) !== prefix) continue;
    if (suffix && word.slice(word.length - suffix.length) !== suffix) continue;
    if (exclude && hasExcluded(word, exclude)) continue;
    if (test && !test(word)) continue;
    if (blocked.has(word)) {
      hidden += 1;
      continue;
    }
    shown.push(word);
  }
  shown.sort(byLength);
  return { ok: true, pattern, words: shown, hidden };
}

function fail(error) {
  return { ok: false, error, pattern: "", words: [], hidden: 0 };
}

function preparedText(raw) {
  return String(raw ?? "")
    .replace(/[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g, " ")
    .normalize("NFKC")
    .toLowerCase()
    .trim();
}

function strippedChars(raw, patternMode) {
  const text = preparedText(raw);
  const out = [];
  for (let i = 0; i < text.length; i++) {
    const ch = text.charAt(i);
    if (isGap(ch)) continue;
    if (ch >= "a" && ch <= "z") continue;
    if (patternMode && (ch === "_" || ch === "?" || ch === "." || ch === "*")) continue;
    out.push(ch);
  }
  return out;
}

function affixClash(pattern, affix, fromEnd) {
  if (!pattern || !affix) return "";
  const star = fromEnd ? pattern.lastIndexOf("*") : pattern.indexOf("*");
  const fixed = star === -1 ? pattern : fromEnd ? pattern.slice(star + 1) : pattern.slice(0, star);
  const limit = Math.min(fixed.length, affix.length);
  for (let i = 0; i < limit; i++) {
    const pCh = fromEnd ? fixed.charAt(fixed.length - 1 - i) : fixed.charAt(i);
    const aCh = fromEnd ? affix.charAt(affix.length - 1 - i) : affix.charAt(i);
    if (pCh === "_" || pCh === aCh) continue;
    if (fromEnd) {
      if (i === 0) return `Ends with "${aCh}" conflicts with your pattern ending with "${pCh}".`;
      return `Ends with "${aCh}" conflicts with the letter "${pCh}" in your pattern.`;
    }
    if (i === 0) return `Starts with "${aCh}" conflicts with your pattern starting with "${pCh}".`;
    return `Starts with "${aCh}" conflicts with the letter "${pCh}" in your pattern.`;
  }
  if (star === -1 && affix.length > pattern.length) {
    const shown = displayPattern(pattern);
    if (fromEnd) return `Ends with "${affix}" conflicts with your pattern "${shown}".`;
    return `Starts with "${affix}" conflicts with your pattern "${shown}".`;
  }
  return "";
}

function letterCount(n) {
  return n === 1 ? "1 letter" : `${n} letters`;
}

function knownLetters(pattern) {
  let n = 0;
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern.charAt(i);
    if (ch >= "a" && ch <= "z") n += 1;
  }
  return n;
}

function minLetters(pattern) {
  let n = 0;
  for (let i = 0; i < pattern.length; i++) if (pattern.charAt(i) !== "*") n += 1;
  return n;
}

function uniqueLetters(text) {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text.charAt(i);
    if (out.indexOf(ch) === -1) out += ch;
  }
  return out;
}

function hasExcluded(word, exclude) {
  for (let i = 0; i < exclude.length; i++) {
    if (word.indexOf(exclude.charAt(i)) !== -1) return true;
  }
  return false;
}

function compile(pattern) {
  let source = "^";
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern.charAt(i);
    if (ch === "_") source += "[a-z]";
    else if (ch === "*") source += "[a-z]*";
    else source += ch;
  }
  const re = new RegExp(source + "$");
  return (word) => re.test(word);
}

function byLength(a, b) {
  if (a.length !== b.length) return a.length - b.length;
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function isWild(ch) {
  return ch === "_" || ch === "?" || ch === "." || ch === "*";
}

function isGap(ch) {
  return /\s/.test(ch);
}

function bridgeGaps(text) {
  let start = 0;
  let end = text.length;
  while (start < end && isGap(text.charAt(start))) start += 1;
  while (end > start && isGap(text.charAt(end - 1))) end -= 1;
  let out = "";
  let gap = false;
  for (let i = start; i < end; i++) {
    const ch = text.charAt(i);
    if (isGap(ch)) {
      gap = true;
      continue;
    }
    if (gap) {
      out += "_";
      gap = false;
    }
    out += ch;
  }
  return out;
}
