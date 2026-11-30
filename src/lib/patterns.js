/**
 * Hangman patterns and word ladders over the shared ENABLE index.
 * Ranking uses the same SCOWL levels as the crossword helper:
 * a lower level is more common, then A to Z. Words with no level come last.
 */

export const MAX_PATTERN = 28;
export const MAX_LADDER = 15;

export function hangmanMatches(words, levelOf, offensive, patternRaw, wrongRaw) {
  const pattern = normalizeHangman(patternRaw);
  if (!pattern) {
    return { ok: false, error: "Type a pattern such as c_t. Use _ or ? for a blank." };
  }
  if (pattern.length > MAX_PATTERN) {
    return { ok: false, error: "Use 28 letters or fewer. A longer pattern is not in this word list." };
  }
  if (pattern.length < 2) {
    return { ok: false, error: "Type at least 2 letters. A single box is too short for this list." };
  }
  const wrong = wrongLetters(wrongRaw);
  const shown = [];
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern.charAt(i);
    if (ch !== "?" && shown.indexOf(ch) === -1) shown.push(ch);
  }
  for (let i = 0; i < wrong.length; i++) {
    if (shown.indexOf(wrong.charAt(i)) !== -1) {
      return {
        ok: false,
        error: `${wrong.charAt(i)} is in the pattern and also listed as wrong. Remove it from one of those boxes.`,
      };
    }
  }
  const blocked = [];
  for (let i = 0; i < shown.length; i++) blocked.push(shown[i]);
  for (let i = 0; i < wrong.length; i++) {
    if (blocked.indexOf(wrong.charAt(i)) === -1) blocked.push(wrong.charAt(i));
  }
  const set = offensive instanceof Set ? offensive : new Set(offensive);
  const matches = [];
  let hidden = 0;
  for (let w = 0; w < words.length; w++) {
    const word = words[w];
    if (word.length !== pattern.length) continue;
    let ok = true;
    for (let i = 0; i < pattern.length; i++) {
      const need = pattern.charAt(i);
      const letter = word.charAt(i);
      if (need === "?") {
        if (blocked.indexOf(letter) !== -1) {
          ok = false;
          break;
        }
      } else if (letter !== need) {
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    if (set.has(word)) {
      hidden += 1;
      continue;
    }
    matches.push(word);
  }
  matches.sort((a, b) => {
    const left = levelOf.get(a) || 999;
    const right = levelOf.get(b) || 999;
    if (left !== right) return left - right;
    if (a < b) return -1;
    if (a > b) return 1;
    return 0;
  });
  return { ok: true, pattern, words: matches, hidden };
}

export function wordLadder(words, offensive, startRaw, endRaw) {
  const start = lettersOnly(startRaw);
  const end = lettersOnly(endRaw);
  if (!start || !end) {
    return { ok: false, error: "Type two words, such as COLD and WARM." };
  }
  if (start.length > MAX_LADDER || end.length > MAX_LADDER) {
    return { ok: false, error: "Use 15 letters or fewer. Try a shorter pair." };
  }
  if (start.length !== end.length) {
    return {
      ok: false,
      error: `${start.toUpperCase()} and ${end.toUpperCase()} are different lengths. Use two words with the same number of letters.`,
    };
  }
  const set = new Set();
  const blocked = offensive instanceof Set ? offensive : new Set(offensive);
  for (let i = 0; i < words.length; i++) {
    if (words[i].length === start.length && !blocked.has(words[i])) set.add(words[i]);
  }
  if (!set.has(start)) {
    return {
      ok: false,
      error: `${start.toUpperCase()} is not in the word list. Check the spelling, or try another word.`,
    };
  }
  if (!set.has(end)) {
    return {
      ok: false,
      error: `${end.toUpperCase()} is not in the word list. Check the spelling, or try another word.`,
    };
  }
  if (start === end) {
    return { ok: true, path: [start], steps: 0 };
  }
  const queue = [start];
  const prev = new Map();
  prev.set(start, "");
  let found = false;
  for (let q = 0; q < queue.length; q++) {
    const word = queue[q];
    if (word === end) {
      found = true;
      break;
    }
    for (let i = 0; i < word.length; i++) {
      const original = word.charAt(i);
      for (let code = 97; code <= 122; code++) {
        const letter = String.fromCharCode(code);
        if (letter === original) continue;
        let next = "";
        for (let j = 0; j < word.length; j++) next += j === i ? letter : word.charAt(j);
        if (!set.has(next) || prev.has(next)) continue;
        prev.set(next, word);
        queue.push(next);
      }
    }
  }
  if (!found) {
    return {
      ok: false,
      error: `There is no path from ${start.toUpperCase()} to ${end.toUpperCase()}. Check the spelling, or try another pair.`,
    };
  }
  const path = [];
  let cursor = end;
  while (cursor) {
    path.push(cursor);
    cursor = prev.get(cursor);
  }
  const ordered = [];
  for (let i = path.length - 1; i >= 0; i--) ordered.push(path[i]);
  return { ok: true, path: ordered, steps: ordered.length - 1 };
}

export function isValidShortestLadder(words, offensive, startRaw, endRaw, path) {
  const made = wordLadder(words, offensive, startRaw, endRaw);
  if (!made.ok || !path || !path.length) return false;
  if (path.length - 1 !== made.steps) return false;
  const start = lettersOnly(startRaw);
  const end = lettersOnly(endRaw);
  if (lettersOnly(path[0]) !== start || lettersOnly(path[path.length - 1]) !== end) return false;
  const allowed = new Set();
  const blocked = offensive instanceof Set ? offensive : new Set(offensive);
  for (let i = 0; i < words.length; i++) {
    if (!blocked.has(words[i])) allowed.add(words[i]);
  }
  for (let i = 0; i < path.length; i++) {
    const word = lettersOnly(path[i]);
    if (!allowed.has(word)) return false;
    if (i === 0) continue;
    const prev = lettersOnly(path[i - 1]);
    if (prev.length !== word.length) return false;
    let changes = 0;
    for (let c = 0; c < word.length; c++) if (prev.charAt(c) !== word.charAt(c)) changes += 1;
    if (changes !== 1) return false;
  }
  return true;
}

function normalizeHangman(raw) {
  const text = String(raw || "")
    .replace(/[\u00A0\u3000]/g, " ")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\s+/g, "");
  let pattern = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text.charAt(i);
    if (ch >= "a" && ch <= "z") pattern += ch;
    else if (ch === "_" || ch === "?" || ch === "." || ch === "*") pattern += "?";
  }
  return pattern;
}

function lettersOnly(raw) {
  const text = String(raw || "")
    .replace(/[\u00A0\u3000]/g, " ")
    .normalize("NFKC")
    .toLowerCase();
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text.charAt(i);
    if (ch >= "a" && ch <= "z") out += ch;
  }
  return out;
}

export function wrongLetters(raw) {
  const text = String(raw || "")
    .replace(/[\u00A0\u3000]/g, " ")
    .normalize("NFKC")
    .toLowerCase();
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text.charAt(i);
    if (ch < "a" || ch > "z") continue;
    if (out.indexOf(ch) !== -1) continue;
    out += ch;
  }
  return out;
}
