/**
 * Elder Futhark, 24 runes, as a letter-by-letter transliteration.
 * th and ng are one rune each. c and q are written as k, y as i,
 * and x as ks. That is a modern habit, not Old Norse spelling.
 * v uses the u rune because this alphabet has no separate v.
 */

const RUNE = {
  f: "\u16A0",
  u: "\u16A2",
  th: "\u16A6",
  a: "\u16A8",
  r: "\u16B1",
  k: "\u16B2",
  g: "\u16B7",
  w: "\u16B9",
  h: "\u16BA",
  n: "\u16BE",
  i: "\u16C1",
  j: "\u16C3",
  ei: "\u16C7",
  p: "\u16C8",
  z: "\u16C9",
  s: "\u16CA",
  t: "\u16CF",
  b: "\u16D2",
  e: "\u16D6",
  m: "\u16D7",
  l: "\u16DA",
  ng: "\u16DC",
  d: "\u16DE",
  o: "\u16DF",
};

const FROM_RUNE = new Map();
for (const name of Object.keys(RUNE)) FROM_RUNE.set(RUNE[name], name);

const SINGLE = {
  a: "a",
  b: "b",
  c: "k",
  d: "d",
  e: "e",
  f: "f",
  g: "g",
  h: "h",
  i: "i",
  j: "j",
  k: "k",
  l: "l",
  m: "m",
  n: "n",
  o: "o",
  p: "p",
  q: "k",
  r: "r",
  s: "s",
  t: "t",
  u: "u",
  v: "u",
  w: "w",
  x: "ks",
  y: "i",
  z: "z",
};

export const NOTICE =
  "This is a letter-by-letter transliteration of the Elder Futhark runes. It is not a translation of meaning, and it is not historical Old Norse spelling.";

export function runesEncode(text) {
  const source = [];
  for (const ch of String(text)) source.push(ch);
  let output = "";
  const unknown = [];
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    const lower = ch.toLowerCase();
    const next = i + 1 < source.length ? source[i + 1].toLowerCase() : "";
    if (lower === "t" && next === "h") {
      output += RUNE.th;
      i += 1;
      continue;
    }
    if (lower === "n" && next === "g") {
      output += RUNE.ng;
      i += 1;
      continue;
    }
    if (lower >= "a" && lower <= "z") {
      const sounds = SINGLE[lower];
      for (let s = 0; s < sounds.length; s++) output += RUNE[sounds.charAt(s)];
      continue;
    }
    if (FROM_RUNE.has(ch)) {
      output += ch;
      continue;
    }
    const code = ch.codePointAt(0);
    if (code > 127 && !/\s/.test(ch)) {
      if (unknown.indexOf(ch) === -1) unknown.push(ch);
    }
    output += ch;
  }
  return { output, unknown };
}

export function runesDecode(text) {
  const source = [];
  for (const ch of String(text)) source.push(ch);
  let output = "";
  const unknown = [];
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (FROM_RUNE.has(ch)) {
      output += FROM_RUNE.get(ch);
      continue;
    }
    if (ch >= "A" && ch <= "Z") {
      output += ch.toLowerCase();
      continue;
    }
    if (ch >= "a" && ch <= "z") {
      output += ch;
      continue;
    }
    const code = ch.codePointAt(0);
    if (code > 127 && !/\s/.test(ch)) {
      if (unknown.indexOf(ch) === -1) unknown.push(ch);
    }
    output += ch;
  }
  return { output, unknown };
}

export function unknownNote(unknown) {
  if (!unknown.length) return "";
  let shown = "";
  for (let i = 0; i < unknown.length; i++) {
    if (i) shown += ", ";
    shown += unknown[i];
  }
  return `These marks are not in the Elder Futhark chart used here: ${shown}`;
}
