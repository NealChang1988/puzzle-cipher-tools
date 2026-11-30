/**
 * Classic ciphers this site has or will have in this version.
 * Caesar, ROT13, Atbash, rail fence, Bacon, Polybius, A1Z26, and Pigpen.
 * Morse stays in morse.js. Vigenère, Playfair, Affine, and Tap Code
 * encode/decode are not implemented here.
 */

import { TOO_LONG, translate } from "./morse.js";

export { TOO_LONG };
export const MAX_CHARS = 10000;
export const CHECKING_LETTERS = "Checking letter ciphers\u2026";

const BACON24 = "ABCDEFGHIKLMNOPQRSTUWXYZ";
const POLY = "ABCDEFGHIKLMNOPQRSTUVWXYZ";

const PIGPEN = {
  A: "box-nw",
  B: "box-n",
  C: "box-ne",
  D: "box-w",
  E: "box-c",
  F: "box-e",
  G: "box-sw",
  H: "box-s",
  I: "box-se",
  J: "box-nw-dot",
  K: "box-n-dot",
  L: "box-ne-dot",
  M: "box-w-dot",
  N: "box-c-dot",
  O: "box-e-dot",
  P: "box-sw-dot",
  Q: "box-s-dot",
  R: "box-se-dot",
  S: "x-n",
  T: "x-e",
  U: "x-s",
  V: "x-w",
  W: "x-n-dot",
  X: "x-e-dot",
  Y: "x-s-dot",
  Z: "x-w-dot",
};

const TAP_GRID = ["ABCDE", "FGHIJ", "LMNOP", "QRSTU", "VWXYZ"];

export function textLength(text) {
  let count = 0;
  for (const _char of String(text)) count += 1;
  return count;
}

function norm(text) {
  return String(text).normalize("NFKC");
}

function unique(list) {
  const seen = new Set();
  const out = [];
  for (let i = 0; i < list.length; i++) {
    if (seen.has(list[i])) continue;
    seen.add(list[i]);
    out.push(list[i]);
  }
  return out;
}

function isLetter(char) {
  return (char >= "A" && char <= "Z") || (char >= "a" && char <= "z");
}

export function caesar(text, shift) {
  const amount = ((Number(shift) % 26) + 26) % 26;
  const source = norm(text);
  let out = "";
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    const upper = char.toUpperCase();
    if (upper >= "A" && upper <= "Z" && isLetter(char)) {
      const code = upper.charCodeAt(0) - 65;
      out += String.fromCharCode(65 + ((code + amount) % 26));
    } else {
      out += char;
    }
  }
  return out;
}

export function rot13(text) {
  return caesar(text, 13);
}

export function atbash(text) {
  const source = norm(text);
  let out = "";
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    const upper = char.toUpperCase();
    if (upper >= "A" && upper <= "Z" && isLetter(char)) {
      out += String.fromCharCode(90 - (upper.charCodeAt(0) - 65));
    } else {
      out += char;
    }
  }
  return out;
}

function railCount(rails) {
  const count = rails == null ? 3 : Number(rails);
  if (!Number.isInteger(count) || count < 2) return null;
  return count;
}

function railRoute(length, rails) {
  const rows = [];
  for (let i = 0; i < rails; i++) rows.push([]);
  let row = 0;
  let dir = 1;
  for (let i = 0; i < length; i++) {
    rows[row].push(i);
    if (row === 0) dir = 1;
    else if (row === rails - 1) dir = -1;
    row += dir;
  }
  return rows;
}

function charsOf(text) {
  const out = [];
  for (const ch of String(text)) out.push(ch);
  return out;
}

export function railFenceEncode(text, rails = 3) {
  const count = railCount(rails);
  if (!count) return { output: "", note: "Use 2 or more rails.", unknown: [] };
  const source = charsOf(norm(text));
  let stripped = false;
  const letters = [];
  for (let i = 0; i < source.length; i++) {
    if (/\s/.test(source[i])) stripped = true;
    else letters.push(source[i].toUpperCase());
  }
  const rows = railRoute(letters.length, count);
  let output = "";
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].length; c++) output += letters[rows[r][c]];
  }
  return {
    output,
    unknown: [],
    note: stripped ? "Spaces were removed before the rail fence was applied." : "",
  };
}

export function railFenceDecode(text, rails = 3) {
  const count = railCount(rails);
  if (!count) return { output: "", note: "Use 2 or more rails.", unknown: [] };
  const source = charsOf(norm(text));
  let stripped = false;
  const letters = [];
  for (let i = 0; i < source.length; i++) {
    if (/\s/.test(source[i])) stripped = true;
    else letters.push(source[i].toUpperCase());
  }
  const rows = railRoute(letters.length, count);
  const buffer = [];
  for (let i = 0; i < letters.length; i++) buffer.push("");
  let cursor = 0;
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].length; c++) {
      buffer[rows[r][c]] = letters[cursor];
      cursor += 1;
    }
  }
  let output = "";
  for (let i = 0; i < buffer.length; i++) output += buffer[i];
  return {
    output,
    unknown: [],
    note: stripped ? "Spaces were removed before the rail fence was applied." : "",
  };
}

function baconIndex(letter, alphabet) {
  if (alphabet === 26) return letter.charCodeAt(0) - 65;
  if (letter === "J") return BACON24.indexOf("I");
  if (letter === "V") return BACON24.indexOf("U");
  return BACON24.indexOf(letter);
}

function bitsFromIndex(index) {
  let bits = "";
  for (let i = 4; i >= 0; i--) bits += (index >> i) & 1 ? "b" : "a";
  return bits;
}

function indexFromBits(bits) {
  let value = 0;
  for (let i = 0; i < bits.length; i++) value = value * 2 + (bits[i] === "b" ? 1 : 0);
  return value;
}

export function baconEncode(text, alphabet = 24) {
  const table = alphabet === 26 ? 26 : 24;
  const source = charsOf(norm(text).toUpperCase());
  const unknown = [];
  const groups = [];
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (char >= "A" && char <= "Z") {
      const index = baconIndex(char, table);
      if (index < 0) unknown.push(char);
      else groups.push(bitsFromIndex(index));
    } else if (!/\s/.test(char)) unknown.push(char);
  }
  return { output: groups.join(" "), unknown: unique(unknown), alphabet: table };
}

export function baconDecode(text, alphabet = 24) {
  const table = alphabet === 26 ? 26 : 24;
  const source = charsOf(norm(text));
  const unknown = [];
  let bits = "";
  for (let i = 0; i < source.length; i++) {
    const char = source[i].toLowerCase();
    if (char === "a" || char === "0") bits += "a";
    else if (char === "b" || char === "1") bits += "b";
    else if (!/\s/.test(source[i])) unknown.push(source[i]);
  }
  const leftover = bits.length % 5;
  if (leftover) {
    unknown.push(bits.slice(bits.length - leftover));
    bits = bits.slice(0, bits.length - leftover);
  }
  let output = "";
  for (let i = 0; i + 5 <= bits.length; i += 5) {
    const index = indexFromBits(bits.slice(i, i + 5));
    if (table === 26) {
      if (index >= 0 && index <= 25) output += String.fromCharCode(65 + index);
      else unknown.push(bits.slice(i, i + 5));
    } else if (index >= 0 && index < BACON24.length) output += BACON24[index];
    else unknown.push(bits.slice(i, i + 5));
  }
  return { output, unknown: unique(unknown), alphabet: table };
}

function letterToCell(letter) {
  const char = letter === "J" ? "I" : letter;
  const index = POLY.indexOf(char);
  if (index < 0) return "";
  const row = Math.floor(index / 5) + 1;
  const col = (index % 5) + 1;
  return String(row) + String(col);
}

function cellToLetter(cell) {
  const row = Number(cell[0]) - 1;
  const col = Number(cell[1]) - 1;
  return POLY[row * 5 + col];
}

export function polybiusEncode(text) {
  const source = charsOf(norm(text).toUpperCase());
  const unknown = [];
  const words = [];
  let pairs = [];
  const flush = () => {
    if (pairs.length) words.push(pairs.join(" "));
    pairs = [];
  };
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (char >= "A" && char <= "Z") {
      const cell = letterToCell(char);
      if (cell) pairs.push(cell);
      else unknown.push(char);
    } else if (/\s/.test(char)) {
      flush();
      while (i + 1 < source.length && /\s/.test(source[i + 1])) i += 1;
    } else unknown.push(char);
  }
  flush();
  return { output: words.join(" / "), unknown: unique(unknown) };
}

function numberTokens(part) {
  const tokens = [];
  let current = "";
  const chars = charsOf(part);
  for (let i = 0; i < chars.length; i++) {
    const char = chars[i];
    if (char >= "0" && char <= "9") current += char;
    else if (char === " " || char === "\t" || char === "\n" || char === "\r" || char === "," || char === "-" || char === ".") {
      if (current) tokens.push(current);
      current = "";
    } else {
      if (current) tokens.push(current);
      current = "";
      tokens.push(char);
    }
  }
  if (current) tokens.push(current);
  return tokens;
}

export function polybiusDecode(text) {
  const source = norm(text);
  const unknown = [];
  const words = [];
  const parts = source.split("/");
  for (let p = 0; p < parts.length; p++) {
    const tokens = numberTokens(parts[p]);
    let word = "";
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];
      if (/^[1-5][1-5]$/.test(token)) word += cellToLetter(token);
      else if (/^[1-5]+$/.test(token) && token.length >= 4 && token.length % 2 === 0) {
        for (let k = 0; k < token.length; k += 2) word += cellToLetter(token.slice(k, k + 2));
      } else if (token.trim()) unknown.push(token);
    }
    if (word) words.push(word);
  }
  return { output: words.join(" "), unknown: unique(unknown) };
}

export function a1z26Encode(text) {
  const source = charsOf(norm(text));
  const unknown = [];
  const words = [];
  let numbers = [];
  const flush = () => {
    if (numbers.length) words.push(numbers.join(" "));
    numbers = [];
  };
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    const upper = char.toUpperCase();
    if (upper >= "A" && upper <= "Z" && isLetter(char)) {
      numbers.push(String(upper.charCodeAt(0) - 64));
    } else if (/\s/.test(char)) {
      flush();
      while (i + 1 < source.length && /\s/.test(source[i + 1])) i += 1;
    } else unknown.push(char);
  }
  flush();
  return { output: words.join(" / "), unknown: unique(unknown) };
}

export function a1z26Decode(text) {
  const source = norm(text);
  const unknown = [];
  const words = [];
  const parts = source.split("/");
  for (let p = 0; p < parts.length; p++) {
    const tokens = numberTokens(parts[p]);
    let word = "";
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];
      if (!/^\d+$/.test(token)) {
        unknown.push(token);
        continue;
      }
      const value = Number(token);
      if (value >= 1 && value <= 26) word += String.fromCharCode(64 + value);
      else unknown.push(token);
    }
    if (word) words.push(word);
  }
  return { output: words.join(" "), unknown: unique(unknown) };
}

export function pigpenIds(text) {
  return pigpen(text).ids;
}

export function pigpen(text) {
  const source = charsOf(norm(text).toUpperCase());
  const ids = [];
  const unknown = [];
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (char >= "A" && char <= "Z") {
      const id = PIGPEN[char];
      if (id) ids.push(id);
      else unknown.push(char);
    } else if (!/\s/.test(char)) unknown.push(char);
  }
  return { ids, unknown: unique(unknown) };
}

const PIGPEN_LETTER = {};
for (const letter of Object.keys(PIGPEN)) PIGPEN_LETTER[PIGPEN[letter]] = letter;

export function lettersFromPigpenIds(ids) {
  const list = ids || [];
  let output = "";
  const unknown = [];
  for (let i = 0; i < list.length; i++) {
    const letter = PIGPEN_LETTER[list[i]];
    if (letter) output += letter;
    else unknown.push(String(list[i]));
  }
  return { output, unknown };
}

export function scorePlain(plain, words) {
  const tokens = String(plain).split(/\s+/);
  let score = 0;
  let wordCount = 0;
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (!token) continue;
    let letters = "";
    let extra = false;
    for (let c = 0; c < token.length; c++) {
      const char = token[c];
      const upper = char.toUpperCase();
      if (upper >= "A" && upper <= "Z" && isLetter(char)) letters += upper.toLowerCase();
      else if (!/[.,'"!?;:]/.test(char)) extra = true;
    }
    if (!letters) continue;
    wordCount += 1;
    if (!extra && words.has(letters)) score += 1;
  }
  return { score, wordCount };
}

export function breakCaesar(text, words, { includeZero = true } = {}) {
  const start = includeZero ? 0 : 1;
  let best = null;
  for (let shift = start; shift <= 25; shift++) {
    const plain = caesar(text, (26 - (shift % 26)) % 26);
    const scored = scorePlain(plain, words);
    if (!best || scored.score > best.score || (scored.score === best.score && shift < best.shift)) {
      best = { shift, plain, score: scored.score, wordCount: scored.wordCount };
    }
  }
  return best;
}

export function listCaesarShifts(text, words) {
  const rows = [];
  for (let shift = 1; shift <= 25; shift++) {
    const plain = caesar(text, (26 - (shift % 26)) % 26);
    const scored = words ? scorePlain(plain, words) : { score: 0, wordCount: 0 };
    rows.push({ shift, plain, score: scored.score, wordCount: scored.wordCount });
  }
  rows.sort((a, b) => b.score - a.score || a.shift - b.shift);
  return rows;
}

function meets(scored) {
  if (!scored.wordCount) return false;
  const threshold = Math.max(1, Math.floor(scored.wordCount / 2));
  return scored.score >= threshold;
}

function numericShape(text) {
  const trimmed = text.trim();
  if (!trimmed || !/\d/.test(trimmed)) return false;
  for (let i = 0; i < trimmed.length; i++) {
    const char = trimmed[i];
    const ok =
      (char >= "0" && char <= "9") ||
      char === " " ||
      char === "\t" ||
      char === "\n" ||
      char === "\r" ||
      char === "," ||
      char === "-" ||
      char === "." ||
      char === "/";
    if (!ok) return false;
  }
  return true;
}

function tapCodePlain(text) {
  const source = norm(text)
    .replace(/[·•∙‧⋅]/g, ".")
    .replace(/[−–—―‒‐]/g, "-");
  if (!source.trim()) return null;
  if (/[-_]/.test(source)) return null;
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (char !== "." && char !== " " && char !== "\t" && char !== "\n" && char !== "\r" && char !== "/" && char !== "|") {
      return null;
    }
  }
  if (!/\./.test(source)) return null;
  const chunks = source.split("/");
  const words = [];
  for (let c = 0; c < chunks.length; c++) {
    const groups = chunks[c].trim().split(/\s+/).filter(Boolean);
    if (!groups.length) continue;
    if (groups.length % 2 !== 0) return null;
    let word = "";
    for (let i = 0; i < groups.length; i += 2) {
      if (!/^\.+$/.test(groups[i]) || !/^\.+$/.test(groups[i + 1])) return null;
      const row = groups[i].length;
      const col = groups[i + 1].length;
      if (row < 1 || row > 5 || col < 1 || col > 5) return null;
      word += TAP_GRID[row - 1][col - 1];
    }
    words.push(word);
  }
  if (!words.length) return null;
  return words.join(" ");
}

function baconCandidate(text) {
  const trimmed = norm(text).trim();
  if (!trimmed) return null;
  for (let i = 0; i < trimmed.length; i++) {
    const char = trimmed[i].toLowerCase();
    const ok = char === "a" || char === "b" || char === "0" || char === "1" || /\s/.test(trimmed[i]);
    if (!ok) return null;
  }
  let bits = "";
  for (let i = 0; i < trimmed.length; i++) {
    const char = trimmed[i].toLowerCase();
    if (char === "a" || char === "0") bits += "a";
    else if (char === "b" || char === "1") bits += "b";
  }
  if (bits.length < 5 || bits.length % 5 !== 0) return null;
  return { plain24: baconDecode(trimmed, 24).output, plain26: baconDecode(trimmed, 26).output };
}

function looksLikeSubstitution(text) {
  const trimmed = text.trim();
  if (!trimmed) return false;
  let letters = 0;
  for (let i = 0; i < trimmed.length; i++) {
    const char = trimmed[i];
    if (isLetter(char)) letters += 1;
    else if (!/[\s.,'"!?;:-]/.test(char)) return false;
  }
  return letters >= 4;
}

function guess(type, plain, reason, link, extra) {
  const item = { type, plain, reason, link: link || null };
  if (extra) {
    const keys = Object.keys(extra);
    for (let i = 0; i < keys.length; i++) item[keys[i]] = extra[keys[i]];
  }
  return item;
}

export function identify(text, words) {
  const raw = String(text);
  if (textLength(raw) > MAX_CHARS) {
    return {
      ok: false,
      error: TOO_LONG,
      types: [],
      guesses: [],
      plain_by_type: {},
      first: null,
      links: {},
      hint: null,
      pendingLetters: false,
    };
  }
  const source = norm(raw);
  const guesses = [];
  const morse = translate(raw, "auto");
  if (!morse.error && morse.direction === "morse" && morse.output) {
    const bare = morse.output.replace(/[#\s]/g, "");
    if (bare.length) {
      const note = morse.unknown && morse.unknown.length ? `Left out: ${morse.unknown.join(", ")}` : "";
      guesses.push(
        guess("morse", morse.output, "only dots, dashes and gaps", "/", {
          note,
          label: "Morse",
        }),
      );
    }
  }
  const taps = tapCodePlain(source);
  if (taps) {
    guesses.push(
      guess(
        "tap-code",
        taps,
        "This looks like tap code (pairs of knocks). This site has no tap code page yet.",
        null,
        { label: "Tap code", note: "Named only. There is no tap code page on this site yet." },
      ),
    );
  }
  if (numericShape(source)) {
    const numbers = a1z26Decode(source);
    if (!numbers.unknown.length && numbers.output && source.search(/[A-Za-z]/) === -1) {
      guesses.push(
        guess("a1z26", numbers.output, "A is 1 and Z is 26", null, {
          label: "A1Z26",
        }),
      );
    }
    const square = polybiusDecode(source);
    if (square.output) {
      const note = square.unknown.length
        ? `Left out: ${square.unknown.join(", ")}. A Polybius cell is two digits from 1 to 5.`
        : "";
      guesses.push(
        guess("polybius", square.output, "pairs of digits from 1 to 5, with I and J sharing a cell", null, {
          label: "Polybius",
          note,
        }),
      );
    }
  }
  const bacon = baconCandidate(source);
  if (bacon) {
    let plain = bacon.plain24;
    let alphabet = 24;
    if (words) {
      const score24 = scorePlain(bacon.plain24, words);
      const score26 = scorePlain(bacon.plain26, words);
      if (score26.score > score24.score) {
        plain = bacon.plain26;
        alphabet = 26;
      }
    }
    const reason =
      alphabet === 24
        ? "groups of five a and b letters, using the 24-letter table (I and J share a group, and so do U and V)"
        : "groups of five a and b letters, using the 26-letter table";
    guesses.push(guess("bacon", plain, reason, null, { label: "Bacon", alphabet }));
  }
  let pendingLetters = false;
  if (words) {
    const broken = breakCaesar(source, words, { includeZero: true });
    if (broken && meets(broken)) {
      if (broken.shift === 0) {
        guesses.push(
          guess("plain-or-other", broken.plain, "this already reads as English words", null, {
            label: "Plain text",
            shift: 0,
            score: broken.score,
          }),
        );
      } else if (broken.shift === 13) {
        guesses.push(
          guess(
            "rot13",
            broken.plain,
            `ROT13 is a Caesar cipher that always shifts by 13 letters. best shift 13 scores ${broken.score}`,
            "/rot13/",
            { label: "ROT13", shift: 13, score: broken.score },
          ),
        );
      } else {
        guesses.push(
          guess("caesar", broken.plain, `best shift ${broken.shift} scores ${broken.score}`, null, {
            label: "Caesar",
            shift: broken.shift,
            score: broken.score,
          }),
        );
      }
    }
    const flipped = atbash(source);
    const atbashScore = scorePlain(flipped, words);
    if (meets(atbashScore)) {
      guesses.push(
        guess("atbash", flipped, `A becomes Z, B becomes Y. scores ${atbashScore.score}`, "/atbash-cipher/", {
          label: "Atbash",
          score: atbashScore.score,
        }),
      );
    }
  } else if (source.trim()) {
    let hasLetter = false;
    for (let i = 0; i < source.length; i++) {
      if (isLetter(source[i])) {
        hasLetter = true;
        break;
      }
    }
    if (hasLetter) pendingLetters = true;
  }
  const types = [];
  const plainByType = {};
  const links = {};
  for (let i = 0; i < guesses.length; i++) {
    types.push(guesses[i].type);
    plainByType[guesses[i].type] = guesses[i].plain;
    links[guesses[i].type] = guesses[i].link;
  }
  const explained =
    types.indexOf("caesar") !== -1 ||
    types.indexOf("rot13") !== -1 ||
    types.indexOf("atbash") !== -1 ||
    types.indexOf("plain-or-other") !== -1;
  const structural =
    types.indexOf("morse") !== -1 ||
    types.indexOf("a1z26") !== -1 ||
    types.indexOf("polybius") !== -1 ||
    types.indexOf("bacon") !== -1 ||
    types.indexOf("tap-code") !== -1;
  let hint = null;
  if (!explained && !structural && looksLikeSubstitution(source)) {
    hint = {
      href: "/cryptogram-solver/",
      label: "Cryptogram Solver",
      text: "This looks like a letter substitution, and Caesar, ROT13, and Atbash do not score well.",
    };
  }
  return {
    ok: true,
    error: null,
    types,
    guesses,
    plain_by_type: plainByType,
    first: types.length ? types[0] : null,
    links,
    hint,
    pendingLetters,
  };
}
