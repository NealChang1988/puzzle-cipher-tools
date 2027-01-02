import { CUNEIFORM_SIGNS } from "./cuneiform-signs.js";

const BY_SYLLABLE = new Map();
const BY_CHAR = new Map();
for (let i = 0; i < CUNEIFORM_SIGNS.length; i++) {
  const row = CUNEIFORM_SIGNS[i];
  BY_SYLLABLE.set(row.syllable, row);
  BY_CHAR.set(row.char, row);
}

export { CUNEIFORM_SIGNS };

export function cuneiformChart() {
  return CUNEIFORM_SIGNS.slice();
}

export function syllablesToSigns(text) {
  const raw = String(text || "").trim();
  if (!raw) return { ok: false, error: "Type one or more syllables, separated by hyphens or spaces." };
  const parts = raw.split(/[-\s]+/).filter(Boolean);
  const signs = [];
  const unknown = [];
  for (let i = 0; i < parts.length; i++) {
    const key = parts[i].toLowerCase();
    const row = BY_SYLLABLE.get(key);
    if (!row) {
      unknown.push({ syllable: parts[i], position: i + 1 });
      signs.push(parts[i]);
    } else signs.push(row.char);
  }
  return {
    ok: unknown.length === 0,
    output: signs.join(""),
    parts: signs,
    unknown,
    error: unknown.length
      ? unknown.map((item) => `Unknown syllable "${item.syllable}" at position ${item.position}.`).join(" ")
      : "",
  };
}

export function signsToSyllables(text) {
  const raw = String(text || "");
  if (!raw.trim()) return { ok: false, error: "Paste one or more cuneiform signs." };
  const chars = [...raw];
  const out = [];
  const unknown = [];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (/\s|-/.test(ch)) continue;
    const row = BY_CHAR.get(ch);
    if (!row) {
      unknown.push({ sign: ch, position: i + 1 });
      out.push(ch);
    } else out.push(row.syllable);
  }
  if (!out.length) return { ok: false, error: "Paste one or more cuneiform signs." };
  return {
    ok: unknown.length === 0,
    output: out.join("-"),
    unknown,
    error: unknown.length
      ? unknown.map((item) => `Unknown sign at position ${item.position}.`).join(" ")
      : "",
  };
}
