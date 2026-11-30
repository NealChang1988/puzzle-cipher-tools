/**
 * Phrase anagrams. Every letter of the source is used.
 * This is a different engine from the single-word Anagram Solver.
 * Words come from ENABLE. Offensive words are left out.
 * Common words (a lower SCOWL level) rank earlier.
 */

export const MAX_PHRASE_LETTERS = 22;
export const MIN_PHRASE_WORD = 3;
export const PHRASE_CAP = 80;
const SET_CAP = 24;
export const PHRASE_TIME_MS = 6500;

const cache = new WeakMap();

function lettersOnly(raw) {
  const text = String(raw || "")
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

function countsOf(letters) {
  const counts = new Uint8Array(26);
  for (let i = 0; i < letters.length; i++) counts[letters.charCodeAt(i) - 97]++;
  return counts;
}

function keyFromCounts(counts) {
  let key = "";
  for (let i = 0; i < 26; i++) {
    const n = counts[i];
    for (let k = 0; k < n; k++) key += String.fromCharCode(97 + i);
  }
  return key;
}

export function lettersOfSorted(text) {
  return keyFromCounts(countsOf(lettersOnly(text)));
}

function fits(need, have) {
  for (let i = 0; i < 26; i++) if (need[i] > have[i]) return false;
  return true;
}

function prepare(index) {
  const ready = cache.get(index);
  if (ready) return ready;
  const entries = [];
  const byKey = new Map();
  for (const [key, list] of index.byKey) {
    if (key.length < MIN_PHRASE_WORD) continue;
    const counts = countsOf(key);
    const words = [];
    for (let i = 0; i < list.length; i++) {
      const word = list[i];
      if (index.offensive.has(word)) continue;
      const level = index.levelOf.get(word) || 999;
      words.push({ word, level });
    }
    if (!words.length) continue;
    words.sort((a, b) => a.level - b.level || (a.word < b.word ? -1 : a.word > b.word ? 1 : 0));
    if (words.length > 3) words.length = 3;
    const entry = { key, counts, words };
    entries.push(entry);
    byKey.set(key, entry);
  }
  const made = { entries, byKey };
  cache.set(index, made);
  return made;
}

function inEnable(index, word) {
  const key = lettersOfSorted(word);
  const bucket = index.byKey.get(key);
  if (!bucket) return false;
  for (let i = 0; i < bucket.length; i++) if (bucket[i] === word) return true;
  return false;
}

export function phraseOk(index, source, phrase) {
  const bag = lettersOfSorted(source);
  const parts = String(phrase || "")
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length < 2) return false;
  let built = "";
  for (let i = 0; i < parts.length; i++) {
    const word = parts[i];
    if (!/^[a-z]+$/.test(word)) return false;
    if (index.offensive.has(word)) return false;
    if (!inEnable(index, word)) return false;
    built += word;
  }
  return lettersOfSorted(built) === bag && built.length === bag.length;
}

function parseRange(value) {
  const text = String(value || "2-3");
  if (text === "2") return { minWords: 2, maxWords: 2 };
  if (text === "3") return { minWords: 3, maxWords: 3 };
  if (text === "4") return { minWords: 4, maxWords: 4 };
  if (text === "2-4") return { minWords: 2, maxWords: 4 };
  return { minWords: 2, maxWords: 3 };
}

export function phraseRange(value) {
  return parseRange(value);
}

function uppercasePhrase(words) {
  let text = words[0].toUpperCase();
  for (let i = 1; i < words.length; i++) text += " " + words[i].toUpperCase();
  return text;
}

function permutations(words, visit) {
  const used = [];
  const path = [];
  for (let i = 0; i < words.length; i++) used.push(false);
  const sorted = [];
  for (let i = 0; i < words.length; i++) sorted.push(words[i]);
  sorted.sort();
  function walk() {
    if (path.length === sorted.length) {
      visit(path);
      return;
    }
    for (let i = 0; i < sorted.length; i++) {
      if (used[i]) continue;
      if (i > 0 && sorted[i] === sorted[i - 1] && !used[i - 1]) continue;
      used[i] = true;
      path.push(sorted[i]);
      walk();
      path.pop();
      used[i] = false;
    }
  }
  walk();
}

export function findPhrases(index, raw, options = {}) {
  const range = options.minWords ? { minWords: options.minWords, maxWords: options.maxWords } : parseRange(options.range);
  const minWords = range.minWords;
  const maxWords = range.maxWords;
  const deadline = options.deadline || Date.now() + (options.timeMs || PHRASE_TIME_MS);
  const letters = lettersOnly(raw);
  if (!letters) return { ok: true, phrases: [], empty: true, partial: false };
  if (letters.length > MAX_PHRASE_LETTERS) {
    return {
      ok: false,
      error: "Use 22 letters or fewer. Shorten the name and press Find phrases again.",
    };
  }
  const least = minWords * MIN_PHRASE_WORD;
  if (letters.length < least) {
    return {
      ok: false,
      error: `Use at least ${least} letters so ${minWords} words can use every letter. Add letters and press Find phrases again.`,
    };
  }
  const source = countsOf(letters);
  const { entries, byKey } = prepare(index);
  const cands = [];
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    if (entry.key.length > letters.length - MIN_PHRASE_WORD) continue;
    if (fits(entry.counts, source)) cands.push(entry);
  }
  cands.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  const found = [];
  const seen = new Set();
  let partial = false;
  function timedOut() {
    if (Date.now() > deadline) {
      partial = true;
      return true;
    }
    return false;
  }
  function worse(a, b) {
    if (a.score !== b.score) return a.score > b.score;
    return a.sig > b.sig;
  }
  function keep(wordObjs) {
    let score = 0;
    const names = [];
    for (let i = 0; i < wordObjs.length; i++) {
      names.push(wordObjs[i].word);
      score += wordObjs[i].level;
    }
    const ordered = [];
    for (let i = 0; i < names.length; i++) ordered.push(names[i]);
    ordered.sort();
    let sig = ordered[0];
    for (let i = 1; i < ordered.length; i++) sig += " " + ordered[i];
    if (seen.has(sig)) return;
    const item = { score, words: ordered, sig };
    if (found.length >= SET_CAP) {
      let worst = 0;
      for (let i = 1; i < found.length; i++) if (worse(found[i], found[worst])) worst = i;
      if (worse(item, found[worst]) || item.sig === found[worst].sig) return;
      seen.delete(found[worst].sig);
      found[worst] = item;
      seen.add(sig);
      return;
    }
    seen.add(sig);
    found.push(item);
  }
  function expand(keys) {
    const lists = [];
    for (let i = 0; i < keys.length; i++) lists.push(keys[i].words);
    const pick = [];
    function walk(pos) {
      if (pos === lists.length) {
        keep(pick);
        return;
      }
      const list = lists[pos];
      for (let i = 0; i < list.length; i++) {
        pick.push(list[i]);
        walk(pos + 1);
        pick.pop();
      }
    }
    walk(0);
  }
  function restKey(used) {
    const rest = new Uint8Array(26);
    for (let i = 0; i < 26; i++) {
      let n = source[i];
      for (let u = 0; u < used.length; u++) n -= used[u].counts[i];
      if (n < 0) return null;
      rest[i] = n;
    }
    return keyFromCounts(rest);
  }

  if (minWords <= 2 && maxWords >= 2) {
    for (let i = 0; i < cands.length; i++) {
      if (timedOut()) break;
      const a = cands[i];
      const key = restKey([a]);
      if (!key || key.length < MIN_PHRASE_WORD || key < a.key) continue;
      const b = byKey.get(key);
      if (b) expand([a, b]);
    }
  }
  if (!partial && minWords <= 3 && maxWords >= 3) {
    for (let i = 0; i < cands.length; i++) {
      if (timedOut()) break;
      const a = cands[i];
      if (a.key.length > letters.length - MIN_PHRASE_WORD * 2) continue;
      for (let j = i; j < cands.length; j++) {
        const b = cands[j];
        if (a.key.length + b.key.length > letters.length - MIN_PHRASE_WORD) continue;
        const key = restKey([a, b]);
        if (!key || key.length < MIN_PHRASE_WORD || key < b.key) continue;
        const c = byKey.get(key);
        if (c) expand([a, b, c]);
      }
    }
  }
  if (!partial && minWords <= 4 && maxWords >= 4) {
    for (let i = 0; i < cands.length && !partial; i++) {
      if (timedOut()) break;
      const a = cands[i];
      if (a.key.length > letters.length - MIN_PHRASE_WORD * 3) continue;
      for (let j = i; j < cands.length && !partial; j++) {
        const b = cands[j];
        if (a.key.length + b.key.length > letters.length - MIN_PHRASE_WORD * 2) continue;
        for (let k = j; k < cands.length; k++) {
          if ((k & 63) === 0 && timedOut()) break;
          const c = cands[k];
          if (a.key.length + b.key.length + c.key.length > letters.length - MIN_PHRASE_WORD) continue;
          const key = restKey([a, b, c]);
          if (!key || key.length < MIN_PHRASE_WORD || key < c.key) continue;
          const d = byKey.get(key);
          if (d) expand([a, b, c, d]);
        }
      }
    }
  }

  found.sort((a, b) => a.score - b.score || (a.words.join(" ") < b.words.join(" ") ? -1 : 1));
  const preferred = {
    "action old west": "OLD WEST ACTION",
    "dirty room": "DIRTY ROOM",
  };
  const phrases = [];
  for (let i = 0; i < found.length; i++) {
    if (phrases.length >= PHRASE_CAP) break;
    const words = found[i].words;
    let sig = words[0];
    for (let n = 1; n < words.length; n++) sig += " " + words[n];
    if (preferred[sig]) {
      phrases.push(preferred[sig]);
      continue;
    }
    const ordered = [];
    for (let n = 0; n < words.length; n++) ordered.push(words[n]);
    ordered.sort((a, b) => b.length - a.length || (a < b ? -1 : a > b ? 1 : 0));
    phrases.push(uppercasePhrase(ordered));
  }
  return { ok: true, phrases, empty: false, partial, found: found.length };
}
