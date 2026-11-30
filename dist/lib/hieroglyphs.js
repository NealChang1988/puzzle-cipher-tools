/**
 * A modern A–Z convention using Unicode Egyptian Hieroglyphs.
 * Gardiner numbers are catalog numbers, not Egyptian words.
 * C and K, E and I, U and W, and F and V share signs.
 */

const SIGNS = {
  A: ["G1", 0x1313f],
  B: ["D58", 0x130c0],
  C: ["V31", 0x133a1],
  D: ["D46", 0x130a7],
  E: ["M17", 0x131cb],
  F: ["I9", 0x13191],
  G: ["W11", 0x133bc],
  H: ["O4", 0x13254],
  I: ["M17", 0x131cb],
  J: ["I10", 0x13193],
  K: ["V31", 0x133a1],
  L: ["E23", 0x13121],
  M: ["G17", 0x13153],
  N: ["N35", 0x13216],
  O: ["Z7", 0x133f2],
  P: ["Q3", 0x132aa],
  Q: ["N29", 0x1320e],
  R: ["D21", 0x1308b],
  S: ["S29", 0x132f4],
  T: ["X1", 0x133cf],
  U: ["G43", 0x13171],
  V: ["I9", 0x13191],
  W: ["G43", 0x13171],
  X: ["Aa1", 0x1340d],
  Y: ["M17A", 0x131cc],
  Z: ["O34", 0x13283],
};

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export const HIERO_NOTICE =
  "This is a modern English-letter convention that maps A\u2013Z to Unicode Egyptian Hieroglyphs (Gardiner signs). It is not a translation into the Egyptian language, and it is not a scholarly transliteration.";

export function hieroLetterMap() {
  const map = {};
  for (let i = 0; i < LETTERS.length; i++) {
    const letter = LETTERS.charAt(i);
    map[letter] = SIGNS[letter][0];
  }
  return map;
}

export function hieroCodePointList() {
  const points = [];
  for (let i = 0; i < LETTERS.length; i++) {
    const point = SIGNS[LETTERS.charAt(i)][1];
    if (points.indexOf(point) === -1) points.push(point);
  }
  return points;
}

export function hieroCodes(text) {
  const codes = [];
  const source = String(text || "");
  for (let i = 0; i < source.length; i++) {
    const letter = source.charAt(i).toUpperCase();
    if (SIGNS[letter]) codes.push(SIGNS[letter][0]);
  }
  return codes;
}

export function hieroCodepoints(text) {
  const points = [];
  const source = String(text || "");
  for (let i = 0; i < source.length; i++) {
    const letter = source.charAt(i).toUpperCase();
    if (!SIGNS[letter]) continue;
    points.push("U+" + SIGNS[letter][1].toString(16).toUpperCase());
  }
  return points;
}

export function hieroEncode(text) {
  const source = String(text || "");
  let output = "";
  const unknown = [];
  for (let i = 0; i < source.length; i++) {
    const ch = source.charAt(i);
    const letter = ch.toUpperCase();
    if (SIGNS[letter]) output += String.fromCodePoint(SIGNS[letter][1]);
    else {
      output += ch;
      if (ch.trim() && unknown.indexOf(ch) === -1) unknown.push(ch);
    }
  }
  return { output, unknown, codes: hieroCodes(source) };
}

export function hieroDecode(text) {
  const bySign = new Map();
  for (let i = 0; i < LETTERS.length; i++) {
    const letter = LETTERS.charAt(i);
    const sign = String.fromCodePoint(SIGNS[letter][1]);
    let bucket = bySign.get(sign);
    if (!bucket) {
      bucket = [];
      bySign.set(sign, bucket);
    }
    if (bucket.indexOf(letter) === -1) bucket.push(letter);
  }
  const source = String(text || "");
  const parts = [];
  const shared = [];
  for (let i = 0; i < source.length; ) {
    const point = source.codePointAt(i);
    const ch = String.fromCodePoint(point);
    i += ch.length;
    const letters = bySign.get(ch);
    if (!letters) {
      parts.push(ch);
      continue;
    }
    if (letters.length === 1) parts.push(letters[0]);
    else {
      let label = letters[0];
      for (let n = 1; n < letters.length; n++) label += " or " + letters[n];
      parts.push(label);
      if (shared.indexOf(label) === -1) shared.push(label);
    }
  }
  let output = "";
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (!part.trim()) {
      output += part;
      continue;
    }
    if (output && !/\s$/.test(output)) output += " ";
    output += part;
  }
  return { output, shared };
}
