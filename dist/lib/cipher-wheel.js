/**
 * Cipher wheel: outer ring is A–Z. Inner ring is a shifted or keyword alphabet.
 */

const AZ = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function keywordAlphabet(keyword) {
  const seen = new Set();
  let out = "";
  const raw = String(keyword || "").toUpperCase();
  for (let i = 0; i < raw.length; i++) {
    const ch = raw.charAt(i);
    if (ch < "A" || ch > "Z" || seen.has(ch)) continue;
    seen.add(ch);
    out += ch;
  }
  for (let i = 0; i < AZ.length; i++) {
    const ch = AZ.charAt(i);
    if (!seen.has(ch)) out += ch;
  }
  return out;
}

export function innerAlphabet(shift, keyword) {
  const base = keyword && String(keyword).trim() ? keywordAlphabet(keyword) : AZ;
  const n = ((Number(shift) % 26) + 26) % 26;
  return base.slice(n) + base.slice(0, n);
}

export function mappingTable(shift, keyword) {
  const inner = innerAlphabet(shift, keyword);
  const rows = [];
  for (let i = 0; i < 26; i++) rows.push({ plain: AZ.charAt(i), cipher: inner.charAt(i) });
  return rows;
}

export function wheelTransform(text, shift, keyword, mode) {
  const inner = innerAlphabet(shift, keyword);
  const decode = mode === "decode";
  let out = "";
  const raw = String(text || "");
  for (let i = 0; i < raw.length; i++) {
    const ch = raw.charAt(i);
    const up = ch.toUpperCase();
    const idx = AZ.indexOf(up);
    if (idx === -1) {
      if (decode) {
        const cidx = inner.indexOf(up);
        if (cidx === -1) out += ch;
        else {
          const plain = AZ.charAt(cidx);
          out += ch === up ? plain : plain.toLowerCase();
        }
      } else out += ch;
      continue;
    }
    if (decode) {
      const cidx = inner.indexOf(up);
      const plain = AZ.charAt(cidx);
      out += ch === up ? plain : plain.toLowerCase();
    } else {
      const cipher = inner.charAt(idx);
      out += ch === up ? cipher : cipher.toLowerCase();
    }
  }
  return { output: out, inner, table: mappingTable(shift, keyword) };
}
